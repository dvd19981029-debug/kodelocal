import { NextResponse } from 'next/server';
import { queryKode, kodePool } from '@/lib/kodeDb';
import { verifyStaffRequest } from '@/lib/customerAuthToken';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    await ensurePedidosSchema();
    const { searchParams } = new URL(request.url);
    const estado = searchParams.get('estado')?.trim() || '';
    const q = searchParams.get('q')?.trim() || '';
    const catalogoId = searchParams.get('catalogo_id')?.trim() || '';
    const codigoPerfume = searchParams.get('codigo')?.trim() || '';

    let sql = `
      SELECT 
        p.id,
        p.numero_pedido,
        p.estado,
        p.tipo_pago,
        p.estado_pago,
        p.subtotal,
        COALESCE(p.descuento, 0)::float AS descuento,
        p.costo_envio,
        p.total,
        p.monto_cobrar_cce,
        COALESCE((SELECT SUM(pg.monto) FROM public.pagos pg WHERE pg.pedido_id = p.id AND (pg.forma_pago_id != '1003' OR pg.estado_pago = 'Confirmado')), 0)::float AS total_pagado,
        COALESCE(
          (
            SELECT json_agg(
              json_build_object(
                'id', pg.id,
                'monto', pg.monto,
                'fecha_pago', pg.fecha_pago,
                'forma_pago_id', pg.forma_pago_id,
                'forma_pago_nombre', fp.nombre,
                'num_documento_auto', pg.num_documento_auto,
                'comprobante_url', pg.comprobante_url,
                'estado_pago', pg.estado_pago,
                'usuario', pg.usuario
              ) ORDER BY pg.created_at ASC
            )
            FROM public.pagos pg
            LEFT JOIN public.formas_pago fp ON pg.forma_pago_id = fp.id
            WHERE pg.pedido_id = p.id
          ), '[]'::json
        ) AS pagos,
        p.c807_guia_numero,
        p.c807_link_rastreo,
        p.c807_estado,
        p.c807_fecha_guia,
        p.c807_guia_impresa_at,
        p.dte_estado,
        p.dte_codigo_generacion,
        p.dte_numero_control,
        p.dte_pdf_url,
        p.notas,
        p.created_at,
        p.updated_at,
        c.id AS cliente_id,
        c.nombre_completo AS cliente_nombre,
        c.telefono_whatsapp AS cliente_telefono,
        c.direccion_entrega AS cliente_direccion,
        c.departamento AS cliente_departamento,
        c.municipio AS cliente_municipio,
        c.punto_referencia AS cliente_referencia,
        c.tipo_documento AS cliente_tipo_documento,
        c.numero_documento AS cliente_numero_documento,
        c.email AS cliente_email,
        u.id AS vendedora_id,
        u.nombre AS vendedora_nombre,
        u.email AS vendedora_email,
        COALESCE(
          json_agg(
            json_build_object(
              'id', pi.id,
              'catalogo_id', pi.catalogo_id,
              'codigo', cat.codigo,
              'contratipo', cat.contratipo,
              'marca', cat.marca_inspirada,
              'genero', cat.genero,
              'version', pi.version,
              'cantidad', pi.cantidad,
              'precio_unitario', pi.precio_unitario,
              'subtotal', pi.subtotal,
              'insumo_comprado', pi.insumo_comprado,
              'fecha_compra_insumo', pi.fecha_compra_insumo
            ) ORDER BY pi.created_at ASC
          ) FILTER (WHERE pi.id IS NOT NULL), '[]'::json
        ) AS items
      FROM public.pedidos p
      JOIN public.clientes c ON p.cliente_id = c.id
      LEFT JOIN public.usuarios u ON p.vendedora_id = u.id
      LEFT JOIN public.pedido_items pi ON p.id = pi.pedido_id
      LEFT JOIN public.catalogo cat ON pi.catalogo_id = cat.id
      WHERE 1=1
    `;

    const params: any[] = [];

    if (estado && estado !== 'TODOS') {
      if (estado === 'Registrado' || estado === 'PENDIENTE_COMPRA') {
        sql += ` AND (p.estado = 'Registrado' OR p.estado = 'PENDIENTE_COMPRA')`;
      } else if (estado === 'Insumos comprados' || estado === 'Preparado' || estado === 'PENDIENTE_PREPARAR') {
        sql += ` AND (p.estado = 'Insumos comprados' OR p.estado = 'Preparado' OR p.estado = 'PENDIENTE_PREPARAR')`;
      } else if (estado === 'Enviado' || estado === 'GUIA_CREADA') {
        sql += ` AND (p.estado = 'Enviado' OR p.estado = 'GUIA_CREADA')`;
      } else if (estado === 'Entregado' || estado === 'ENTREGADO') {
        sql += ` AND (p.estado = 'Entregado' OR p.estado = 'ENTREGADO')`;
      } else if (estado === 'Cancelado' || estado === 'CANCELADO') {
        sql += ` AND (p.estado = 'Cancelado' OR p.estado = 'CANCELADO')`;
      } else {
        params.push(estado);
        sql += ` AND p.estado = $${params.length}`;
      }
    }

    if (q) {
      params.push(`%${q}%`);
      sql += ` AND (
        p.numero_pedido ILIKE $${params.length} 
        OR c.nombre_completo ILIKE $${params.length} 
        OR c.telefono_whatsapp ILIKE $${params.length}
        OR p.c807_guia_numero ILIKE $${params.length}
      )`;
    }

    if (catalogoId || codigoPerfume) {
      params.push(catalogoId);
      params.push(codigoPerfume);
      sql += ` AND EXISTS (
        SELECT 1 FROM public.pedido_items pi_f
        LEFT JOIN public.catalogo cat_f ON pi_f.catalogo_id = cat_f.id
        WHERE pi_f.pedido_id = p.id
          AND (
            ($${params.length - 1} <> '' AND pi_f.catalogo_id::text = $${params.length - 1})
            OR ($${params.length} <> '' AND cat_f.codigo = $${params.length})
          )
      )`;
    }

    sql += `
      GROUP BY p.id, c.id, u.id
      ORDER BY p.created_at DESC
      LIMIT 1000;
    `;

    const result = await queryKode(sql, params);
    return NextResponse.json({ success: true, pedidos: result.rows });
  } catch (error: any) {
    console.error('Error fetching KODE pedidos:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

let schemaEnsured = false;
async function ensurePedidosSchema() {
  if (schemaEnsured) return;
  try {
    await queryKode(`
      ALTER TABLE public.pedido_items ADD COLUMN IF NOT EXISTS usuario VARCHAR(100);
      ALTER TABLE public.pedido_items ADD COLUMN IF NOT EXISTS version VARCHAR(20) DEFAULT 'Normal';
      ALTER TABLE public.pedido_items ADD COLUMN IF NOT EXISTS comprado_por VARCHAR(100);
      ALTER TABLE public.pedidos ADD COLUMN IF NOT EXISTS monto_cobrar_cce NUMERIC;
      ALTER TABLE public.pedidos ADD COLUMN IF NOT EXISTS descuento NUMERIC DEFAULT 0;
      ALTER TABLE public.pedidos ADD COLUMN IF NOT EXISTS dte_estado VARCHAR(30) DEFAULT 'PENDIENTE';
      ALTER TABLE public.pedidos ADD COLUMN IF NOT EXISTS dte_codigo_generacion VARCHAR(100);
      ALTER TABLE public.pedidos ADD COLUMN IF NOT EXISTS dte_numero_control VARCHAR(100);
      ALTER TABLE public.pedidos ADD COLUMN IF NOT EXISTS dte_pdf_url TEXT;
      ALTER TABLE public.pagos ADD COLUMN IF NOT EXISTS comprobante_url TEXT;

      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1
          FROM information_schema.columns
          WHERE table_schema = 'public'
            AND table_name = 'pedidos'
            AND column_name = 'c807_guia_impresa_at'
        ) THEN
          ALTER TABLE public.pedidos ADD COLUMN c807_guia_impresa_at TIMESTAMPTZ;
          UPDATE public.pedidos
          SET c807_guia_impresa_at = COALESCE(c807_fecha_guia, updated_at, created_at, NOW())
          WHERE c807_guia_numero IS NOT NULL
            AND c807_guia_numero NOT IN ('', 'PENDIENTE', 'GENERANDO');
        END IF;
      END $$;

      UPDATE public.pedidos
      SET c807_link_rastreo = 'https://c807xpress.com/tracking/?guia=' || c807_guia_numero
      WHERE c807_guia_numero IS NOT NULL 
        AND c807_guia_numero != ''
        AND (c807_link_rastreo IS NULL OR c807_link_rastreo LIKE '%app.c807.com%');
    `);
    schemaEnsured = true;
  } catch (e) {
    console.error('Error ensuring pedidos schema:', e);
  }
}

export async function POST(request: Request) {
  const client = await kodePool.connect();
  try {
    const body = await request.json();
    const {
      cliente,
      items,
      tipo_pago,
      estado_pago = 'PENDIENTE',
      costo_envio = 0,
      vendedora_id,
      notas = '',
    } = body;

    const clientName = cliente?.nombre_completo || cliente?.nombre || '';
    const clientPhone = cliente?.telefono_whatsapp || cliente?.telefono || '';
    const clientAddress = cliente?.direccion_entrega || cliente?.direccion || '';
    const clientDepto = cliente?.departamento || '';
    const clientMuni = cliente?.municipio || '';
    const clientRef = cliente?.punto_referencia || cliente?.referencia || '';
    const clientTipoDoc = cliente?.tipo_documento || 'DUI';
    const clientNumDoc = cliente?.numero_documento || null;
    const clientEmail = cliente?.email || null;

    if (!clientName.trim() || !clientPhone.toString().trim()) {
      return NextResponse.json(
        { success: false, error: 'Datos del cliente incompletos (nombre y teléfono requeridos)' },
        { status: 400 }
      );
    }

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Debe agregar al menos una fragancia al pedido' },
        { status: 400 }
      );
    }

    await client.query('BEGIN');

    // 1. Buscar o crear cliente
    let clienteId: string;
    const cleanPhone = clientPhone.toString().replace(/\D/g, '');

    // Bloqueo transaccional por teléfono del cliente para serializar peticiones concurrentes
    await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [cleanPhone]);

    const existingClient = await client.query(
      'SELECT id FROM public.clientes WHERE telefono_whatsapp = $1 LIMIT 1',
      [cleanPhone]
    );

    if (existingClient.rowCount && existingClient.rowCount > 0) {
      clienteId = existingClient.rows[0].id;
      // Actualizar datos de dirección si cambiaron
      await client.query(
        `UPDATE public.clientes 
         SET nombre_completo = $1,
             direccion_entrega = $2,
             departamento = $3,
             municipio = $4,
             punto_referencia = $5,
             tipo_documento = COALESCE($6, tipo_documento),
             numero_documento = COALESCE($7, numero_documento),
             email = COALESCE($8, email),
             updated_at = NOW()
         WHERE id = $9`,
        [
          clientName.trim(),
          clientAddress.trim(),
          clientDepto.trim(),
          clientMuni.trim(),
          clientRef.trim() || null,
          clientTipoDoc ? clientTipoDoc.trim() : null,
          clientNumDoc ? clientNumDoc.trim() : null,
          clientEmail ? clientEmail.trim() : null,
          clienteId,
        ]
      );
    } else {
      const newClient = await client.query(
        `INSERT INTO public.clientes (
          nombre_completo,
          telefono_whatsapp,
          direccion_entrega,
          departamento,
          municipio,
          punto_referencia,
          tipo_documento,
          numero_documento,
          email,
          created_at,
          updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW(), NOW())
        RETURNING id`,
        [
          clientName.trim(),
          cleanPhone,
          clientAddress.trim(),
          clientDepto.trim(),
          clientMuni.trim(),
          clientRef.trim() || null,
          clientTipoDoc ? clientTipoDoc.trim() : 'DUI',
          clientNumDoc ? clientNumDoc.trim() : null,
          clientEmail ? clientEmail.trim() : null,
        ]
      );
      clienteId = newClient.rows[0].id;
    }

    // 2. Generar número de pedido único KOD-YYYYMMDD-XXXX
    const now = new Date();
    const dateStr = now.toISOString().slice(0, 10).replace(/-/g, '');
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const numeroPedido = `KOD-${dateStr}-${randomSuffix}`;

    // 3. Calcular montos y formas de pago (soporte para pagos mixtos)
    let subtotal = 0;
    for (const it of items) {
      const cant = Math.max(1, parseInt(it.cantidad, 10) || 1);
      const precio = parseFloat(it.precio_unitario) || 20.0;
      subtotal += cant * precio;
    }
    const descuento = Math.max(0, parseFloat(body.descuento) || 0);
    const envio = parseFloat(costo_envio) || 0;
    const total = Math.max(0, subtotal - descuento) + envio;

    // 2.5 Idempotencia anti-doble-clic: si este mismo cliente registró un pedido por el mismo total hace menos de 60 segundos (en estado Registrado), devolverlo sin duplicar
    const recentDup = await client.query(
      `SELECT id, numero_pedido, estado, total
       FROM public.pedidos
       WHERE cliente_id = $1
         AND ABS(total - $2) < 0.01
         AND estado = 'Registrado'
         AND created_at >= NOW() - INTERVAL '60 seconds'
       ORDER BY created_at DESC
       LIMIT 1`,
      [clienteId, total]
    );
    if (recentDup.rowCount && recentDup.rowCount > 0) {
      await client.query('COMMIT');
      const dupRow = recentDup.rows[0];
      return NextResponse.json({
        success: true,
        alreadyExists: true,
        message: 'Pedido ya registrado (protección anti-doble-clic)',
        pedido: {
          id: dupRow.id,
          numero_pedido: dupRow.numero_pedido,
          estado: dupRow.estado || 'Registrado',
          total: Number(dupRow.total),
        },
      });
    }

    // Procesar lista de pagos (soporte multi-pago / mixto, independiente del orden)
    interface PagoInputItem {
      forma_pago_id: string;
      forma_pago_nombre?: string;
      forma_pago_tipo?: string;
      monto: number;
      num_documento_auto?: string;
      comprobante_url?: string | null;
      observaciones?: string;
      estado_pago?: string;
    }

    const esPagoContraEntregaItem = (p: { forma_pago_id?: string; forma_pago_nombre?: string; forma_pago_tipo?: string }) => {
      const fpId = String(p.forma_pago_id || '').trim();
      const fpTipo = String(p.forma_pago_tipo || '').trim().toUpperCase();
      const fpNombre = String(p.forma_pago_nombre || '').trim().toLowerCase();
      return fpId === '1003' || fpTipo === 'CONTRA_ENTREGA' || fpNombre.includes('contra entrega');
    };

    let listaPagos: PagoInputItem[] = [];

    if (Array.isArray(body.pagos) && body.pagos.length > 0) {
      listaPagos = body.pagos
        .map((p: any) => {
          const itemBase = {
            forma_pago_id: String(p.forma_pago_id || '').trim(),
            forma_pago_nombre: String(p.forma_pago_nombre || '').trim(),
            forma_pago_tipo: String(p.forma_pago_tipo || '').trim(),
          };
          const esCce = esPagoContraEntregaItem(itemBase);
          return {
            ...itemBase,
            monto: Math.max(0, parseFloat(p.monto) || 0),
            num_documento_auto: String(p.num_documento_auto || '').trim(),
            comprobante_url: p.comprobante_url ? String(p.comprobante_url).trim() : null,
            observaciones: String(p.observaciones || '').trim(),
            estado_pago: p.estado_pago || (esCce ? 'Pendiente' : 'Confirmado'),
          };
        })
        .filter((p: PagoInputItem) => p.forma_pago_id && p.monto > 0);
    } else {
      // Compatibilidad con formulario previo o simple
      const anticipo = Math.max(0, parseFloat(body.anticipo_monto || body.monto_pagado) || 0);
      if (anticipo > 0 && body.forma_pago_id) {
        const esCce = esPagoContraEntregaItem({ forma_pago_id: String(body.forma_pago_id) });
        listaPagos.push({
          forma_pago_id: body.forma_pago_id,
          monto: anticipo,
          num_documento_auto: (body.num_documento_auto || '').trim(),
          comprobante_url: body.comprobante_url ? String(body.comprobante_url).trim() : null,
          observaciones: 'Anticipo inicial registrado al crear pedido',
          estado_pago: esCce ? 'Pendiente' : 'Confirmado',
        });
      }
    }

    if (listaPagos.length === 0) {
      await client.query('ROLLBACK');
      return NextResponse.json(
        { success: false, error: 'Debes registrar al menos una forma de pago para guardar el pedido' },
        { status: 400 }
      );
    }

    // Consultar tipos reales en formas_pago para clasificar CCE vs anticipo sin importar orden
    const allFpIds = Array.from(new Set(listaPagos.map((p) => p.forma_pago_id)));
    const fpCheckRes = await client.query(
      `SELECT id, nombre, tipo FROM public.formas_pago WHERE id = ANY($1::varchar[])`,
      [allFpIds]
    );
    const fpMap = new Map<string, { nombre: string; tipo: string }>();
    for (const r of fpCheckRes.rows) {
      fpMap.set(String(r.id), { nombre: r.nombre, tipo: r.tipo });
    }

    const isCceLine = (p: PagoInputItem) => {
      const dbFp = fpMap.get(p.forma_pago_id);
      return esPagoContraEntregaItem({
        forma_pago_id: p.forma_pago_id,
        forma_pago_nombre: p.forma_pago_nombre || dbFp?.nombre,
        forma_pago_tipo: p.forma_pago_tipo || dbFp?.tipo,
      });
    };

    // Categorizar pagos: anticipados (bancos/efectivo) vs contraentrega
    const pagosAnticipo = listaPagos.filter((p) => !isCceLine(p));
    const pagosContraEntrega = listaPagos.filter((p) => isCceLine(p));

    // Validar que todo pago de tipo BANCO lleve comprobante_url
    for (const p of pagosAnticipo) {
      const fpInfo = fpMap.get(p.forma_pago_id);
      if (fpInfo?.tipo === 'BANCO' && (!p.comprobante_url || !p.comprobante_url.trim())) {
        await client.query('ROLLBACK');
        return NextResponse.json(
          {
            success: false,
            error: `Es obligatorio adjuntar la captura del comprobante para pagos en ${fpInfo.nombre}`,
          },
          { status: 400 }
        );
      }
    }

    const totalAnticipo = Number(pagosAnticipo.reduce((acc, p) => acc + p.monto, 0).toFixed(2));
    const totalContraEntrega = Number(pagosContraEntrega.reduce((acc, p) => acc + p.monto, 0).toFixed(2));
    const saldoPendienteReal = Math.max(0, Number((total - totalAnticipo).toFixed(2)));
    const montoCobrarCce =
      totalContraEntrega > 0
        ? Math.max(0, Number(Math.min(totalContraEntrega, saldoPendienteReal).toFixed(2)))
        : 0;

    let finalTipoPago = 'CONTRAENTREGA';
    if (pagosAnticipo.length > 0 && montoCobrarCce > 0) {
      finalTipoPago = 'MIXTO';
    } else if (montoCobrarCce > 0) {
      finalTipoPago = 'CONTRAENTREGA';
    } else if (pagosAnticipo.length > 0) {
      finalTipoPago = tipo_pago || 'TRANSFERENCIA';
    }

    let finalEstadoPago = 'PENDIENTE';
    if (totalAnticipo >= total) {
      finalEstadoPago = 'PAGADO';
    } else if (totalAnticipo > 0) {
      finalEstadoPago = 'PARCIAL';
    } else {
      finalEstadoPago = 'PENDIENTE';
    }

    // 4. Resolver el vendedor de la sesión activa en public.usuarios
    let finalVendedoraId: string | null = null;
    let finalVendedoraNombre: string = 'KÖDE';

    const { authorized, payload: sessionUser } = verifyStaffRequest(request);
    const candidateEmail = String(sessionUser?.email || '').trim().toLowerCase();
    const candidateName = String(sessionUser?.name || '').trim().toLowerCase();
    const candidateId = String(sessionUser?.id || vendedora_id || '').trim();

    if (candidateId || candidateEmail || candidateName) {
      const vendRes = await client.query(
        `SELECT id, nombre FROM public.usuarios
         WHERE id::text = $1
            OR ($2 != '' AND LOWER(email) = $2)
            OR ($3 != '' AND LOWER(nombre) = $3)
            OR ($4 != '' AND id::text = $4)
         LIMIT 1`,
        [candidateId, candidateEmail, candidateName, String(vendedora_id || '').trim()]
      );
      if (vendRes.rows.length > 0) {
        finalVendedoraId = vendRes.rows[0].id;
        finalVendedoraNombre = vendRes.rows[0].nombre || finalVendedoraNombre;
      }
    }

    // Crear el pedido (Estado inicial: Registrado / Rojo)
    const newOrderRes = await client.query(
      `INSERT INTO public.pedidos (
        numero_pedido, cliente_id, vendedora_id, estado, tipo_pago, estado_pago, subtotal, descuento, costo_envio, total, monto_cobrar_cce, notas
      ) VALUES ($1, $2, $3, 'Registrado', $4, $5, $6, $7, $8, $9, $10, $11)
      RETURNING id, numero_pedido, estado`,
      [
        numeroPedido,
        clienteId,
        finalVendedoraId,
        finalTipoPago,
        finalEstadoPago,
        subtotal,
        descuento,
        envio,
        total,
        montoCobrarCce,
        notas,
      ]
    );

    const pedidoId = newOrderRes.rows[0].id;

    // 5. Registrar cada uno de los pagos en la tabla public.pagos
    for (const p of listaPagos) {
      await client.query(
        `INSERT INTO public.pagos (
          pedido_id, cliente_id, forma_pago_id, monto, fecha_pago, num_documento_auto, comprobante_url, estado_pago, usuario, observaciones
        ) VALUES ($1, $2, $3, $4, CURRENT_DATE, $5, $6, $7, $8, $9)`,
        [
          pedidoId,
          clienteId,
          p.forma_pago_id,
          p.monto,
          (p.num_documento_auto || '').trim(),
          p.comprobante_url || null,
          p.estado_pago || (p.forma_pago_id === '1003' ? 'Pendiente' : 'Confirmado'),
          finalVendedoraNombre || finalVendedoraId || 'KÖDE',
          p.observaciones || (p.forma_pago_id === '1003' ? 'Cobro contra entrega C807' : 'Pago registrado al crear pedido'),
        ]
      );
    }

    // 6. Insertar items del pedido
    for (const it of items) {
      const cant = Math.max(1, parseInt(it.cantidad, 10) || 1);
      const precio = parseFloat(it.precio_unitario) || 20.0;
      const itemSubtotal = cant * precio;
      const version = (it.version === 'Plus' || it.version === 'EXTRA_SHOT') ? 'Plus' : 'Normal';
      const usuario = finalVendedoraNombre || finalVendedoraId || 'WhatsApp';

      await client.query(
        `INSERT INTO public.pedido_items (
          pedido_id, catalogo_id, version, cantidad, precio_unitario, subtotal, insumo_comprado, usuario
        ) VALUES ($1, $2, $3, $4, $5, $6, FALSE, $7)`,
        [pedidoId, it.catalogo_id, version, cant, precio, itemSubtotal, usuario]
      );
    }

    await client.query('COMMIT');

    return NextResponse.json({
      success: true,
      message: 'Pedido registrado con éxito en estado Registrado',
      pedido: {
        id: pedidoId,
        numero_pedido: numeroPedido,
        estado: 'Registrado',
        total,
      },
    });
  } catch (error: any) {
    await client.query('ROLLBACK');
    console.error('Error creating KODE order:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  } finally {
    client.release();
  }
}

export async function PUT(request: Request) {
  const client = await kodePool.connect();

  try {
    const body = await request.json();
    const {
      id: pedidoId,
      cliente,
      items,
      tipo_pago,
      estado_pago,
      pagos,
      costo_envio = 0,
      descuento: descuentoBody,
      notas = '',
      vendedora_id = null,
      vendedora_nombre = null,
    } = body;

    if (!pedidoId) {
      return NextResponse.json(
        { success: false, error: 'El ID del pedido es obligatorio para editar.' },
        { status: 400 }
      );
    }

    if (!cliente?.nombre_completo || !cliente?.telefono_whatsapp || !items?.length) {
      return NextResponse.json(
        { success: false, error: 'Datos de cliente y al menos 1 producto son obligatorios.' },
        { status: 400 }
      );
    }

    const { payload: sessionUser } = verifyStaffRequest(request);
    const finalVendedoraId = String(sessionUser?.id || vendedora_id || '') || null;
    const finalVendedoraNombre = String(sessionUser?.name || vendedora_nombre || 'KÖDE');

    await client.query('BEGIN');

    // 1. Verificar que el pedido exista y NO tenga movimiento vía webhook de C807
    const existingRes = await client.query(
      `SELECT id, numero_pedido, cliente_id, estado, c807_guia_numero, c807_estado
       FROM public.pedidos
       WHERE id = $1
       FOR UPDATE`,
      [pedidoId]
    );

    if (existingRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return NextResponse.json(
        { success: false, error: 'El pedido no existe.' },
        { status: 404 }
      );
    }

    const existingOrder = existingRes.rows[0];
    const estPedido = (existingOrder.estado || '').trim().toUpperCase();
    const c807Est = (existingOrder.c807_estado || '').trim().toLowerCase();

    const sinMovimientoWebhook =
      !c807Est ||
      c807Est === 'generada' ||
      c807Est === 'pendiente' ||
      c807Est === 'pendiente guia' ||
      c807Est === 'pendiente guía';

    if (estPedido === 'ENTREGADO' || estPedido === 'CANCELADO' || !sinMovimientoWebhook) {
      await client.query('ROLLBACK');
      return NextResponse.json(
        {
          success: false,
          error: `No se puede modificar el pedido ${existingOrder.numero_pedido} porque la guía C807 ya registra movimiento (${existingOrder.c807_estado || existingOrder.estado}).`,
        },
        { status: 400 }
      );
    }

    // 2. Actualizar datos del cliente asociado al pedido
    const clienteId = cliente.id || existingOrder.cliente_id;
    const telefonoNorm = String(cliente.telefono_whatsapp || '').replace(/\D/g, '');

    if (clienteId) {
      await client.query(
        `UPDATE public.clientes SET
          nombre_completo = $1,
          telefono_whatsapp = $2,
          direccion_entrega = $3,
          departamento = $4,
          municipio = $5,
          punto_referencia = $6,
          tipo_documento = $7,
          numero_documento = $8,
          email = $9,
          updated_at = NOW()
        WHERE id = $10`,
        [
          cliente.nombre_completo.trim(),
          telefonoNorm,
          (cliente.direccion_entrega || '').trim(),
          (cliente.departamento || 'San Salvador').trim(),
          (cliente.municipio || 'San Salvador').trim(),
          (cliente.punto_referencia || '').trim() || null,
          (cliente.tipo_documento || 'DUI').trim(),
          (cliente.numero_documento || '').trim() || null,
          (cliente.email || '').trim() || null,
          clienteId,
        ]
      );
    }

    // 3. Recalcular montos y promoción
    let subtotal = 0;
    let totalFrascos = 0;
    for (const it of items) {
      const cant = Math.max(1, parseInt(it.cantidad, 10) || 1);
      const precio = parseFloat(it.precio_unitario) || 20.0;
      subtotal += cant * precio;
      totalFrascos += cant;
    }
    const envio = parseFloat(costo_envio) || 0;
    const descuentoPromoAuto = totalFrascos >= 2 ? (totalFrascos - 1) * 5 : 0;
    const descuento =
      descuentoBody !== undefined && descuentoBody !== null
        ? Math.max(0, parseFloat(descuentoBody) || 0)
        : descuentoPromoAuto;
    const total = Math.max(0, subtotal - descuento) + envio;

    // 4. Procesar pagos (misma estructura que POST)
    let finalTipoPago = 'CONTRAENTREGA';
    let finalEstadoPago = 'PENDIENTE';
    let montoCobrarCce = total;

    const listaPagos: Array<{
      forma_pago_id: string;
      forma_pago_nombre: string;
      monto: number;
      num_documento_auto?: string;
      comprobante_url?: string | null;
      estado_pago: string;
      observaciones?: string;
    }> = [];

    if (Array.isArray(pagos) && pagos.length > 0) {
      let sumaAnticipo = 0;
      let sumaCce = 0;

      for (const p of pagos) {
        const m = parseFloat(p.monto) || 0;
        if (m <= 0) continue;
        const fpId = String(p.forma_pago_id || '1003');
        const fpNombre = p.forma_pago_nombre || (fpId === '1003' ? 'Contra Entrega' : 'Transferencia');
        const esContraEntrega =
          fpId === '1003' ||
          fpNombre.toLowerCase().includes('contra entrega') ||
          p.forma_pago_tipo === 'CONTRA_ENTREGA';

        if (esContraEntrega) {
          sumaCce += m;
        } else {
          sumaAnticipo += m;
        }

        listaPagos.push({
          forma_pago_id: fpId,
          forma_pago_nombre: fpNombre,
          monto: m,
          num_documento_auto: (p.num_documento_auto || '').trim(),
          comprobante_url: p.comprobante_url || null,
          estado_pago: esContraEntrega ? 'Pendiente' : 'Confirmado',
          observaciones: p.observaciones || '',
        });
      }

      const saldoRestanteReal = Math.max(0, Number((total - sumaAnticipo).toFixed(2)));
      const cceEfectivo =
        sumaCce > 0 ? Math.max(0, Number(Math.min(sumaCce, saldoRestanteReal).toFixed(2))) : 0;

      if (cceEfectivo > 0 && sumaAnticipo > 0) {
        finalTipoPago = 'MIXTO';
        finalEstadoPago = 'PARCIAL';
        montoCobrarCce = cceEfectivo;
      } else if (cceEfectivo > 0 && sumaAnticipo === 0) {
        finalTipoPago = 'CONTRAENTREGA';
        finalEstadoPago = 'PENDIENTE';
        montoCobrarCce = cceEfectivo;
      } else if (sumaAnticipo >= total) {
        finalTipoPago = tipo_pago || 'TRANSFERENCIA';
        finalEstadoPago = 'PAGADO';
        montoCobrarCce = 0;
      } else {
        finalTipoPago = tipo_pago || 'TRANSFERENCIA';
        finalEstadoPago = saldoRestanteReal > 0 ? 'PARCIAL' : 'PAGADO';
        montoCobrarCce = saldoRestanteReal;
      }
    } else {
      const esCce =
        !tipo_pago ||
        tipo_pago === 'CONTRAENTREGA' ||
        tipo_pago === 'CONTRA_ENTREGA' ||
        tipo_pago.toLowerCase().includes('contra');
      finalTipoPago = esCce ? 'CONTRAENTREGA' : tipo_pago;
      finalEstadoPago = estado_pago || (esCce ? 'PENDIENTE' : 'PAGADO');
      montoCobrarCce = esCce ? total : 0;
      listaPagos.push({
        forma_pago_id: esCce ? '1003' : '1001',
        forma_pago_nombre: esCce ? 'Contra Entrega' : finalTipoPago,
        monto: total,
        num_documento_auto: '',
        comprobante_url: null,
        estado_pago: esCce ? 'Pendiente' : 'Confirmado',
        observaciones: 'Actualizado al editar pedido',
      });
    }

    // 5. Preservar estado de insumo_comprado de items previos que coincidan
    const prevItemsRes = await client.query(
      `SELECT id, catalogo_id, version, insumo_comprado, comprado_por, fecha_compra_insumo, usuario
       FROM public.pedido_items
       WHERE pedido_id = $1`,
      [pedidoId]
    );
    const prevItemsPool = [...prevItemsRes.rows];

    await client.query(`DELETE FROM public.pedido_items WHERE pedido_id = $1`, [pedidoId]);

    let todosComprados = items.length > 0;
    for (const it of items) {
      const cant = Math.max(1, parseInt(it.cantidad, 10) || 1);
      const precio = parseFloat(it.precio_unitario) || 20.0;
      const itemSubtotal = cant * precio;
      const version = it.version === 'Plus' || it.version === 'EXTRA_SHOT' ? 'Plus' : 'Normal';
      const usuario = finalVendedoraNombre || finalVendedoraId || 'WhatsApp';

      // Buscar coincidencia en prevItemsPool (primero por id si viene, luego por catalogo_id + version)
      let matchIdx = -1;
      if (it.id) {
        matchIdx = prevItemsPool.findIndex((p) => String(p.id) === String(it.id));
      }
      if (matchIdx === -1) {
        matchIdx = prevItemsPool.findIndex(
          (p) =>
            String(p.catalogo_id) === String(it.catalogo_id) &&
            (p.version === 'Plus' || p.version === 'EXTRA_SHOT' ? 'Plus' : 'Normal') === version
        );
      }

      let insumoComprado = Boolean(it.insumo_comprado);
      let compradoPor: string | null = null;
      let fechaCompraInsumo: any = null;

      if (matchIdx !== -1) {
        const matched = prevItemsPool.splice(matchIdx, 1)[0];
        insumoComprado = Boolean(matched.insumo_comprado);
        compradoPor = matched.comprado_por || null;
        fechaCompraInsumo = matched.fecha_compra_insumo || null;
      }

      if (!insumoComprado) {
        todosComprados = false;
      }

      await client.query(
        `INSERT INTO public.pedido_items (
          pedido_id, catalogo_id, version, cantidad, precio_unitario, subtotal,
          insumo_comprado, comprado_por, fecha_compra_insumo, usuario
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [
          pedidoId,
          it.catalogo_id,
          version,
          cant,
          precio,
          itemSubtotal,
          insumoComprado,
          compradoPor,
          fechaCompraInsumo,
          usuario,
        ]
      );
    }

    // Si el pedido estaba en etapa de fabricación ('Registrado' o 'Insumos comprados'), ajustar según insumos
    let nuevoEstadoPedido = existingOrder.estado;
    if (
      existingOrder.estado === 'Registrado' ||
      existingOrder.estado === 'Insumos comprados'
    ) {
      nuevoEstadoPedido = todosComprados ? 'Insumos comprados' : 'Registrado';
    }

    // 6. Actualizar el registro principal en public.pedidos
    await client.query(
      `UPDATE public.pedidos SET
        tipo_pago = $1,
        estado_pago = $2,
        subtotal = $3,
        descuento = $4,
        costo_envio = $5,
        total = $6,
        monto_cobrar_cce = $7,
        notas = $8,
        estado = $9,
        updated_at = NOW()
      WHERE id = $10`,
      [
        finalTipoPago,
        finalEstadoPago,
        subtotal,
        descuento,
        envio,
        total,
        montoCobrarCce,
        notas,
        nuevoEstadoPedido,
        pedidoId,
      ]
    );

    // 7. Reemplazar los pagos del pedido en public.pagos
    await client.query(`DELETE FROM public.pagos WHERE pedido_id = $1`, [pedidoId]);

    for (const p of listaPagos) {
      await client.query(
        `INSERT INTO public.pagos (
          pedido_id, cliente_id, forma_pago_id, monto, fecha_pago, num_documento_auto, comprobante_url, estado_pago, usuario, observaciones
        ) VALUES ($1, $2, $3, $4, CURRENT_DATE, $5, $6, $7, $8, $9)`,
        [
          pedidoId,
          clienteId,
          p.forma_pago_id,
          p.monto,
          (p.num_documento_auto || '').trim(),
          p.comprobante_url || null,
          p.estado_pago || (p.forma_pago_id === '1003' ? 'Pendiente' : 'Confirmado'),
          finalVendedoraNombre || finalVendedoraId || 'KÖDE',
          p.observaciones || (p.forma_pago_id === '1003' ? 'Cobro contra entrega C807' : 'Pago actualizado al editar pedido'),
        ]
      );
    }

    await client.query('COMMIT');

    return NextResponse.json({
      success: true,
      message: `Pedido ${existingOrder.numero_pedido} actualizado con éxito`,
      pedido: {
        id: pedidoId,
        numero_pedido: existingOrder.numero_pedido,
        estado: nuevoEstadoPedido,
        total,
      },
    });
  } catch (error: any) {
    await client.query('ROLLBACK');
    console.error('Error updating KODE order:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  } finally {
    client.release();
  }
}
