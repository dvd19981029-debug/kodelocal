import { NextResponse } from 'next/server';
import { queryKode } from '@/lib/kodeDb';
import { c807KodeClient } from '@/lib/c807';
import { emitirDteKode, buildKodeDteItemsFromPedido } from '@/lib/facturalamaKode';

export const dynamic = 'force-dynamic';

const inFlightKodeGuia = new Map<string, number>();
const GUIA_LOCK_TTL_MS = 45000;

export async function POST(request: Request) {
  let lockedPedidoId: string | null = null;
  try {
    const body = await request.json();
    const {
      pedido_id,
      modo = 'automatico', // 'automatico' | 'manual'
      c807_guia_numero,
      c807_link_rastreo,
      c807_estado = 'Generada',
    } = body;

    if (!pedido_id) {
      return NextResponse.json(
        { success: false, error: 'pedido_id es obligatorio' },
        { status: 400 }
      );
    }

    const nowMs = Date.now();
    const existingLock = inFlightKodeGuia.get(String(pedido_id));
    if (existingLock && nowMs - existingLock < GUIA_LOCK_TTL_MS) {
      return NextResponse.json(
        { success: false, error: 'Generación de guía y DTE ya en curso para este pedido. Por favor espera unos segundos.' },
        { status: 409 }
      );
    }
    inFlightKodeGuia.set(String(pedido_id), nowMs);
    lockedPedidoId = String(pedido_id);

    // 1. Obtener datos completos del pedido y cliente
    const pedidoRes = await queryKode(
      `SELECT 
        p.id,
        p.numero_pedido,
        p.estado,
        p.tipo_pago,
        p.subtotal,
        p.descuento,
        p.costo_envio,
        p.total,
        p.monto_cobrar_cce,
        p.c807_guia_numero,
        p.c807_link_rastreo,
        p.dte_codigo_generacion,
        p.dte_estado,
        p.notas,
        c.nombre_completo AS cliente_nombre,
        c.telefono_whatsapp AS cliente_telefono,
        c.direccion_entrega AS cliente_direccion,
        c.departamento AS cliente_departamento,
        c.municipio AS cliente_municipio,
        c.punto_referencia AS cliente_referencia
       FROM public.pedidos p
       JOIN public.clientes c ON p.cliente_id = c.id
       WHERE p.id = $1 LIMIT 1`,
      [pedido_id]
    );

    if (pedidoRes.rowCount === 0) {
      return NextResponse.json(
        { success: false, error: 'Pedido no encontrado en la base de datos' },
        { status: 404 }
      );
    }

    const pedido = pedidoRes.rows[0];

    const estadoNorm = String(pedido.estado || '').trim().toUpperCase();
    if (estadoNorm === 'CANCELADO') {
      return NextResponse.json(
        { success: false, error: 'No se puede generar o asignar una guía a un pedido cancelado.' },
        { status: 400 }
      );
    }

    // Consultar los ítems del pedido para armar el campo "Contenido" de C807 y los ítems de DTE
    const itemsRes = await queryKode(
      `SELECT 
        COALESCE(cat.codigo, 'KODE-01') AS kodigo,
        COALESCE(cat.contratipo, 'Fragancia') AS nombre_mh,
        COALESCE(pi.version, 'Normal') AS version,
        pi.cantidad,
        pi.precio_unitario
       FROM public.pedido_items pi
       LEFT JOIN public.catalogo cat ON pi.catalogo_id = cat.id
       WHERE pi.pedido_id = $1
       ORDER BY pi.created_at ASC`,
      [pedido_id]
    );

    const codeTokens: string[] = [];
    for (const row of itemsRes.rows || []) {
      const rawCode = String(row.kodigo || '').trim();
      if (!rawCode) continue;
      const ver = String(row.version || '').trim().toLowerCase();
      const isPlus = ver.includes('plus') || ver.includes('extra');
      const token = isPlus && !rawCode.endsWith('+') ? `${rawCode}+` : rawCode;
      const qty = Math.max(1, parseInt(String(row.cantidad || 1), 10) || 1);
      for (let i = 0; i < qty; i++) {
        codeTokens.push(token);
      }
    }

    const contenidoGuia =
      codeTokens.length === 0
        ? 'Fragancias Kode'
        : codeTokens.length === 1
        ? codeTokens[0]
        : `${codeTokens.slice(0, -1).join(' ')} y ${codeTokens[codeTokens.length - 1]}`;

    let finalGuia = c807_guia_numero?.trim();
    let finalLink = c807_link_rastreo?.trim();
    let rawC807Response = null;

    // 2. MODO AUTOMÁTICO: Conexión directa con la API de C807 Express
    if (modo === 'automatico' || !finalGuia) {
      // Validar si ya tiene una guía asignada para no duplicar en C807
      if (pedido.c807_guia_numero && pedido.c807_guia_numero !== 'PENDIENTE' && pedido.c807_guia_numero !== 'GENERANDO') {
        return NextResponse.json({
          success: false,
          error: `Este pedido ya tiene una guía generada: ${pedido.c807_guia_numero}`,
          guia_existente: pedido.c807_guia_numero,
          link_rastreo: pedido.c807_link_rastreo,
        }, { status: 409 });
      }

      // Reclamo atómico en base de datos para evitar doble generación entre instancias serverless
      const claimRes = await queryKode(
        `UPDATE public.pedidos
         SET c807_guia_numero = 'GENERANDO', updated_at = NOW()
         WHERE id = $1
           AND (
             c807_guia_numero IS NULL
             OR c807_guia_numero = ''
             OR c807_guia_numero = 'PENDIENTE'
             OR (c807_guia_numero = 'GENERANDO' AND updated_at < NOW() - INTERVAL '45 seconds')
           )
         RETURNING id`,
        [pedido_id]
      );
      if (claimRes.rowCount === 0) {
        return NextResponse.json(
          { success: false, error: 'Otra petición ya está generando o ya generó la guía para este pedido.' },
          { status: 409 }
        );
      }

      // Calcular el monto exacto a cobrar contra entrega (CCE) independientemente del orden
      // en que se registraron las líneas de pago (primero, en medio o al final) y considerando abonos posteriores
      const pagosRes = await queryKode(
        `SELECT
          pg.forma_pago_id,
          pg.monto,
          pg.estado_pago,
          fp.nombre AS forma_pago_nombre,
          fp.tipo AS forma_pago_tipo
         FROM public.pagos pg
         LEFT JOIN public.formas_pago fp ON fp.id = pg.forma_pago_id
         WHERE pg.pedido_id = $1`,
        [pedido_id]
      );

      let ccePendientePagos = 0;
      let totalPagadoConfirmado = 0;
      for (const pg of pagosRes.rows || []) {
        const estadoPg = String(pg.estado_pago || '').trim().toLowerCase();
        if (estadoPg === 'anulado' || estadoPg === 'cancelado') continue;
        const montoPg = Math.max(0, Number(pg.monto) || 0);
        if (montoPg <= 0) continue;

        const fpId = String(pg.forma_pago_id || '').trim();
        const fpTipo = String(pg.forma_pago_tipo || '').trim().toUpperCase();
        const fpNombre = String(pg.forma_pago_nombre || '').trim().toLowerCase();
        const esLineaCce =
          fpId === '1003' ||
          fpTipo === 'CONTRA_ENTREGA' ||
          fpNombre.includes('contra entrega');

        if (esLineaCce) {
          if (estadoPg === 'confirmado') {
            totalPagadoConfirmado += montoPg;
          } else {
            ccePendientePagos += montoPg;
          }
        } else {
          totalPagadoConfirmado += montoPg;
        }
      }

      const totalPedido = Math.max(0, Number(pedido.total || 0));
      const saldoReal = Math.max(0, Number((totalPedido - totalPagadoConfirmado).toFixed(2)));
      const tipoPagoNorm = String(pedido.tipo_pago || '').trim().toUpperCase();
      const montoCceColumna =
        pedido.monto_cobrar_cce !== null && pedido.monto_cobrar_cce !== undefined
          ? Math.max(0, Number(pedido.monto_cobrar_cce) || 0)
          : null;

      let montoCobrarCceFinal = 0;
      if (ccePendientePagos > 0) {
        montoCobrarCceFinal = Math.max(0, Number(Math.min(ccePendientePagos, saldoReal).toFixed(2)));
      } else if (tipoPagoNorm === 'MIXTO') {
        montoCobrarCceFinal = Math.max(
          0,
          Number((montoCceColumna !== null ? Math.min(montoCceColumna, saldoReal) : saldoReal).toFixed(2))
        );
      } else if (tipoPagoNorm === 'CONTRAENTREGA') {
        montoCobrarCceFinal = Math.max(
          0,
          Number((montoCceColumna !== null && montoCceColumna > 0 ? Math.min(montoCceColumna, saldoReal) : saldoReal).toFixed(2))
        );
      } else if (montoCceColumna !== null && montoCceColumna > 0 && saldoReal > 0) {
        montoCobrarCceFinal = Math.max(0, Number(Math.min(montoCceColumna, saldoReal).toFixed(2)));
      }

      const c807Result = await c807KodeClient.generarGuia({
        numero_pedido: pedido.numero_pedido,
        cliente_nombre: pedido.cliente_nombre,
        cliente_direccion: pedido.cliente_direccion,
        cliente_telefono: pedido.cliente_telefono,
        cliente_departamento: pedido.cliente_departamento,
        cliente_municipio: pedido.cliente_municipio,
        cliente_referencia: pedido.cliente_referencia,
        tipo_pago: pedido.tipo_pago,
        total: totalPedido,
        monto_cobrar_cce: montoCobrarCceFinal,
        observaciones: contenidoGuia,
      });

      if (!c807Result.success) {
        await queryKode(
          `UPDATE public.pedidos SET c807_guia_numero = NULL, updated_at = NOW() WHERE id = $1 AND c807_guia_numero = 'GENERANDO'`,
          [pedido_id]
        );
        return NextResponse.json({
          success: false,
          error: c807Result.error || 'Error al generar la guía en C807 Express',
          rawResponse: c807Result.rawResponse,
        }, { status: 502 });
      }

      finalGuia = c807Result.numero_guia;
      finalLink = c807Result.link_rastreo;
      rawC807Response = c807Result.rawResponse;
    }

    // Asegurar link de rastreo oficial
    if (!finalLink || finalLink.includes('app.c807.com')) {
      finalLink = `https://c807xpress.com/tracking/?guia=${encodeURIComponent(finalGuia)}`;
    }

    // 3. Persistir en la base de datos de Kode
    const updateRes = await queryKode(
      `UPDATE public.pedidos
       SET 
         c807_guia_numero = $1,
         c807_link_rastreo = $2,
         c807_estado = $3,
         c807_fecha_guia = NOW(),
         estado = 'Enviado',
         updated_at = NOW()
       WHERE id = $4
       RETURNING id, numero_pedido, estado, c807_guia_numero, c807_link_rastreo, c807_estado`,
      [finalGuia, finalLink, c807_estado, pedido_id]
    );

    // 4. Emitir Factura Electrónica (DTE) con Factura Llama si aún no ha sido emitida
    let dteResult: any = null;
    if (!pedido.dte_codigo_generacion) {
      try {
        const itemsFormatted = buildKodeDteItemsFromPedido(
          itemsRes.rows || [],
          pedido.total,
          pedido.descuento
        );

        dteResult = await emitirDteKode({
          id_pedido: pedido.numero_pedido,
          cliente_nombre: pedido.cliente_nombre,
          cliente_direccion: pedido.cliente_direccion,
          cliente_departamento: pedido.cliente_departamento,
          cliente_municipio: pedido.cliente_municipio,
          items: itemsFormatted,
          comentarios: `Guía C807: ${finalGuia} | Pedido: ${pedido.numero_pedido}`,
        });

        if (dteResult && dteResult.success) {
          await queryKode(
            `UPDATE public.pedidos SET
              dte_estado = $1,
              dte_codigo_generacion = $2,
              dte_numero_control = $3,
              dte_sello_recepcion = $4,
              dte_pdf_url = $5,
              dte_json_url = $6,
              dte_fecha_emision = NOW(),
              updated_at = NOW()
            WHERE id = $7`,
            [
              dteResult.estado || 'PROCESADO',
              dteResult.codigo_generacion,
              dteResult.numero_control || null,
              dteResult.sello_recepcion || null,
              dteResult.pdf_url || null,
              dteResult.json_url || null,
              pedido_id,
            ]
          );
        }
      } catch (dteErr) {
        console.error('Error emitiendo DTE automático al generar guía:', dteErr);
      }
    }

    return NextResponse.json({
      success: true,
      message: dteResult?.success
        ? `Guía ${finalGuia} y Factura DTE generadas exitosamente`
        : 'Guía C807 generada y asignada exitosamente (Estado Azul)',
      pedido: updateRes.rows[0],
      numero_guia: finalGuia,
      link_rastreo: finalLink,
      dte: dteResult,
      rawResponse: rawC807Response,
    });
  } catch (error: any) {
    if (lockedPedidoId) {
      await queryKode(
        `UPDATE public.pedidos SET c807_guia_numero = NULL, updated_at = NOW() WHERE id = $1 AND c807_guia_numero = 'GENERANDO'`,
        [lockedPedidoId]
      ).catch(() => {});
    }
    console.error('Error procesando guía C807:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  } finally {
    if (lockedPedidoId) {
      inFlightKodeGuia.delete(lockedPedidoId);
    }
  }
}
