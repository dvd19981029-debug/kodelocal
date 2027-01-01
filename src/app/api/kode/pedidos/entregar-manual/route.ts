import { NextResponse } from 'next/server';
import { kodePool, queryKode } from '@/lib/kodeDb';
import { verifyStaffRequest } from '@/lib/customerAuthToken';

export const dynamic = 'force-dynamic';

const MEDIOS_VALIDOS = new Set([
  'Retiro en tienda',
  'Mensajero propio',
  'Uber / PedidosYa',
  'Entrega directa',
  'Otro',
]);

export async function POST(request: Request) {
  try {
    const auth = verifyStaffRequest(request);
    if (!auth.authorized || !auth.payload) {
      return NextResponse.json(
        { success: false, error: 'No autorizado. Inicia sesión nuevamente.' },
        { status: 401 }
      );
    }

    // Verificar estrictamente que sea ADMIN / Gerencia
    let isAdmin = String(auth.payload.role || '').toUpperCase() === 'ADMIN';
    let adminNombre = auth.payload.name || 'Admin';
    const cleanEmail = String(auth.payload.email || '').trim().toLowerCase();

    if (cleanEmail) {
      try {
        const uRes = await queryKode(
          `SELECT nombre, rol, activo FROM public.usuarios WHERE LOWER(email) = $1 LIMIT 1`,
          [cleanEmail]
        );
        if (uRes.rows.length > 0) {
          if (uRes.rows[0].activo === false) {
            return NextResponse.json(
              { success: false, error: 'Tu usuario está inactivo.' },
              { status: 403 }
            );
          }
          isAdmin = String(uRes.rows[0].rol || '').toUpperCase() === 'ADMIN';
          adminNombre = uRes.rows[0].nombre || adminNombre;
        }
      } catch {}
    }

    if (!isAdmin) {
      return NextResponse.json(
        { success: false, error: 'Solo usuarios Administrador / Gerencia pueden confirmar entregas manuales.' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const {
      pedido_id,
      medio_entrega = 'Entrega directa',
      nota = '',
      confirmar_pago_saldo = false,
      forma_pago_id = '',
      num_documento_auto = '',
    } = body || {};

    if (!pedido_id || !String(pedido_id).trim()) {
      return NextResponse.json(
        { success: false, error: 'El ID del pedido es obligatorio.' },
        { status: 400 }
      );
    }

    const medioLimpio = MEDIOS_VALIDOS.has(String(medio_entrega).trim())
      ? String(medio_entrega).trim()
      : 'Entrega directa';
    const notaLimpia = String(nota || '').trim().slice(0, 300);

    const client = await kodePool.connect();
    try {
      await client.query('BEGIN');

      const pedRes = await client.query(
        `SELECT
          id,
          numero_pedido,
          cliente_id,
          estado,
          tipo_pago,
          estado_pago,
          total,
          monto_cobrar_cce,
          c807_guia_numero,
          c807_estado,
          dte_codigo_generacion,
          notas
         FROM public.pedidos
         WHERE id = $1
         LIMIT 1
         FOR UPDATE`,
        [String(pedido_id).trim()]
      );

      if (pedRes.rowCount === 0) {
        await client.query('ROLLBACK');
        return NextResponse.json(
          { success: false, error: 'Pedido no encontrado.' },
          { status: 404 }
        );
      }

      const pedido = pedRes.rows[0];
      const estUpper = String(pedido.estado || '').trim().toUpperCase();
      if (estUpper === 'CANCELADO') {
        await client.query('ROLLBACK');
        return NextResponse.json(
          { success: false, error: 'No se puede confirmar entrega en un pedido cancelado.' },
          { status: 400 }
        );
      }
      if (estUpper === 'ENTREGADO') {
        await client.query('ROLLBACK');
        return NextResponse.json(
          { success: false, error: `El pedido ${pedido.numero_pedido} ya está marcado como Entregado.` },
          { status: 409 }
        );
      }

      const sumRes = await client.query(
        `SELECT COALESCE(SUM(monto), 0)::float AS total_pagado
         FROM public.pagos
         WHERE pedido_id = $1
           AND (forma_pago_id != '1003' OR estado_pago = 'Confirmado')
           AND LOWER(COALESCE(estado_pago, '')) NOT IN ('anulado', 'cancelado')`,
        [pedido.id]
      );

      const totalPedido = Math.max(0, Number(pedido.total || 0));
      const totalPagadoActual = Math.max(0, Number(sumRes.rows[0]?.total_pagado || 0));
      const saldoPendiente = Math.max(0, Number((totalPedido - totalPagadoActual).toFixed(2)));

      let nuevoEstadoPago = pedido.estado_pago || (saldoPendiente <= 0 ? 'PAGADO' : totalPagadoActual > 0 ? 'PARCIAL' : 'PENDIENTE');
      let nuevoMontoCce = Math.max(0, Number(pedido.monto_cobrar_cce || 0));
      let pagoRegistradoMonto = 0;

      if (confirmar_pago_saldo && saldoPendiente > 0) {
        const chosenFpId = String(forma_pago_id || '1004').trim();
        if (chosenFpId === '1003') {
          await client.query('ROLLBACK');
          return NextResponse.json(
            { success: false, error: 'Selecciona la forma de pago real con la que se cobró el saldo (Efectivo, Banco o Wompi).' },
            { status: 400 }
          );
        }

        const fpRes = await client.query(
          `SELECT id, nombre FROM public.formas_pago WHERE id = $1 LIMIT 1`,
          [chosenFpId]
        );
        if (fpRes.rowCount === 0) {
          await client.query('ROLLBACK');
          return NextResponse.json(
            { success: false, error: 'Forma de pago no válida.' },
            { status: 400 }
          );
        }

        // Eliminar el placeholder pendiente de Contra Entrega C807 (1003) ya que el cobro se recibió directo
        await client.query(
          `DELETE FROM public.pagos
           WHERE pedido_id = $1
             AND forma_pago_id = '1003'
             AND LOWER(COALESCE(estado_pago, '')) <> 'confirmado'`,
          [pedido.id]
        );

        await client.query(
          `INSERT INTO public.pagos (
            pedido_id,
            cliente_id,
            forma_pago_id,
            monto,
            fecha_pago,
            num_documento_auto,
            comprobante_url,
            estado_pago,
            usuario,
            observaciones
          ) VALUES ($1, $2, $3, $4, CURRENT_DATE, $5, NULL, 'Confirmado', $6, $7)`,
          [
            pedido.id,
            pedido.cliente_id,
            chosenFpId,
            saldoPendiente,
            String(num_documento_auto || '').trim(),
            adminNombre,
            `Cobro confirmado en entrega manual (${medioLimpio})${notaLimpia ? ` - ${notaLimpia}` : ''}`,
          ]
        );

        nuevoEstadoPago = 'PAGADO';
        nuevoMontoCce = 0;
        pagoRegistradoMonto = saldoPendiente;
      }

      const auditTag = `[Entrega manual: ${medioLimpio} | Confirmado por ${adminNombre}${notaLimpia ? ` | ${notaLimpia}` : ''}]`;
      const notasActualizadas = [String(pedido.notas || '').trim(), auditTag]
        .filter(Boolean)
        .join(' | ');
      const c807EstadoFinal = `Entrega manual (${medioLimpio})`;

      await client.query(
        `UPDATE public.pedidos
         SET estado = 'Entregado',
             c807_estado = $1,
             estado_pago = $2,
             monto_cobrar_cce = $3,
             notas = $4,
             updated_at = NOW()
         WHERE id = $5`,
        [c807EstadoFinal, nuevoEstadoPago, nuevoMontoCce, notasActualizadas, pedido.id]
      );

      await client.query('COMMIT');

      return NextResponse.json({
        success: true,
        message:
          pagoRegistradoMonto > 0
            ? `Pedido ${pedido.numero_pedido} marcado como Entregado (${medioLimpio}) y cobro de $${pagoRegistradoMonto.toFixed(2)} confirmado.`
            : `Pedido ${pedido.numero_pedido} marcado como Entregado (${medioLimpio}). Ya cuenta para comisión.`,
        pedido: {
          id: pedido.id,
          numero_pedido: pedido.numero_pedido,
          estado: 'Entregado',
          c807_estado: c807EstadoFinal,
          estado_pago: nuevoEstadoPago,
          monto_cobrar_cce: nuevoMontoCce,
        },
        pagoRegistradoMonto,
      });
    } catch (txErr) {
      await client.query('ROLLBACK');
      throw txErr;
    } finally {
      client.release();
    }
  } catch (error: any) {
    console.error('Error confirmando entrega manual KÖDE:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Error al confirmar la entrega manual.' },
      { status: 500 }
    );
  }
}
