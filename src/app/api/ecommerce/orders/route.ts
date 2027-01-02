import { NextResponse, after } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getWompiTransaction, getWompiPaymentLinkDetails } from '@/lib/wompi';
import { verifyCustomerToken, verifyStaffInternalToken, verifyStaffRequest } from '@/lib/customerAuthToken';
import { checkRateLimit } from '@/lib/rateLimit';
import { sanitizeText, sanitizeEmail, sanitizePhone, sanitizeDocument } from '@/lib/sanitize';
import { sendOrderConfirmationEmail } from '@/lib/orderEmailService';
import { getInspiracionPerfumeName } from '@/lib/perfumeNames';
import { resolveGiroMH, formatGiroOption } from '@/lib/svGirosCat019';
import { c807Client } from '@/lib/c807';
import {
  isHalloweenPromoProduct,
  isHalloweenSeasonActive,
  HALLOWEEN_PROMO_PRICE_1OZ,
  HALLOWEEN_PROMO_PRICE_HALF_OZ,
  BLACK_WEEK_KIT_BASE_PRICE,
  BLACK_WEEK_KIT_EXTRASHOT_ADDON,
} from '@/lib/halloweenPromo';
import {
  isChristmasKitPromoActive,
  isChristmasKitEligibleEssence,
  isChristmasEssencePromoProduct,
  CHRISTMAS_KIT_BASE_PRICE,
  CHRISTMAS_KIT_EXTRASHOT_ADDON,
  CHRISTMAS_ESSENCE_PROMO_PRICE_1OZ,
} from '@/lib/christmasTheme';
import { buildCustomerLookupOrConditions, consolidateCustomerDiscounts, isFixedPriceEssence } from '@/lib/customerDiscounts';
import { extractTransferReceiptUrl, stripTransferReceiptTag, upsertTransferReceiptInNotes } from '@/lib/bankAccounts';
import { restoreArmedPerfumeStickersOnCancel } from '@/lib/armedPerfumeStickerInventory';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

let ecomReadyAtColEnsured = false;
async function ensureEcommerceReadyAtColumn() {
  if (ecomReadyAtColEnsured) return;
  try {
    await prisma.$executeRawUnsafe(`ALTER TABLE public."EcommerceOrder" ADD COLUMN IF NOT EXISTS "readyAt" TIMESTAMP(3);`);
    ecomReadyAtColEnsured = true;
  } catch (_) {}
}

export async function GET(request: Request) {
  try {
    await ensureEcommerceReadyAtColumn();
    const { searchParams } = new URL(request.url);
    const queryCustomerId = searchParams.get('customerId');
    const queryOrderNumbers = searchParams.get('orderNumbers');
    const queryOrderNumber = searchParams.get('orderNumber');
    const status = searchParams.get('status');
    const includeIncomplete = searchParams.get('includeIncomplete') === 'true';

    // Manejo de consulta de pedidos para INVITADOS (Guest Mode) por números de orden
    const guestNumbersRaw = [
      ...(queryOrderNumbers ? queryOrderNumbers.split(',') : []),
      ...(queryOrderNumber ? [queryOrderNumber] : [])
    ]
      .map(num => num.trim().toUpperCase())
      .filter(num => num.length > 0 && /^[A-Z0-9\-]+$/.test(num))
      .slice(0, 20);

    const isGuestQuery = guestNumbersRaw.length > 0;

    // 1. Verificar autenticación: Staff vs Cliente (omitido si es consulta explícita de invitado con números de orden)
    const authHeader = request.headers.get('authorization') || '';
    const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.substring(7).trim() : null;
    const staffHeaderToken = request.headers.get('x-staff-token');

    const isStaff =
      verifyStaffRequest(request).authorized ||
      verifyStaffInternalToken(staffHeaderToken) ||
      verifyStaffInternalToken(bearerToken);
    const customerPayload = verifyCustomerToken(bearerToken);

    // SEC-BOLA-01: Proteger consultas de invitados contra ataques de fuerza bruta / scraping
    if (isGuestQuery && !isStaff && !customerPayload) {
      const rl = await checkRateLimit(request, {
        keyPrefix: 'guest_order_lookup',
        maxRequests: 30,
        windowMs: 60 * 1000,
      });
      if (!rl.allowed) {
        return NextResponse.json(
          {
            success: false,
            error: `Has superado el límite de consultas de pedidos. Por favor espera ${rl.resetSeconds} segundos.`,
          },
          {
            status: 429,
            headers: { 'Retry-After': String(rl.resetSeconds) },
          }
        );
      }
    }

    if (!isGuestQuery && !isStaff && !customerPayload) {
      return NextResponse.json(
        {
          success: false,
          error: 'Acceso no autorizado. Se requiere autenticación de cliente o personal para consultar pedidos.',
        },
        { status: 401 }
      );
    }

    // 2. Determinar el customerId efectivo
    // Si es un cliente autenticado, FORZAR su propio customerId (inmune a BOLA / IDOR / spoofing)
    // Si es staff operativo, puede consultar pedidos globales o filtrar por un customerId específico
    let targetCustomerId: string | undefined = undefined;
    if (customerPayload) {
      targetCustomerId = customerPayload.customerId;
    } else if (isStaff && queryCustomerId) {
      targetCustomerId = queryCustomerId;
    }

    if (targetCustomerId) {
      try {
        const custRecord = await prisma.customer.findUnique({
          where: { id: targetCustomerId },
          select: { id: true, email: true, documentNum: true },
        });
        if (custRecord) {
          const cleanEmail = custRecord.email?.trim();
          const cleanDoc = custRecord.documentNum?.trim();
          if (cleanEmail) {
            await prisma.ecommerceOrder.updateMany({
              where: {
                customerId: null,
                customerEmail: { equals: cleanEmail, mode: 'insensitive' },
              },
              data: { customerId: custRecord.id },
            });
            await prisma.sale.updateMany({
              where: {
                customerId: null,
                OR: [
                  { notes: { contains: cleanEmail, mode: 'insensitive' } },
                  { dteDocument: { requestJson: { contains: cleanEmail, mode: 'insensitive' } } },
                ],
              },
              data: { customerId: custRecord.id },
            });
          }
          if (cleanDoc && cleanDoc !== '00000000-0') {
            await prisma.sale.updateMany({
              where: {
                customerId: null,
                OR: [
                  { notes: { contains: cleanDoc } },
                  { dteDocument: { requestJson: { contains: cleanDoc } } },
                ],
              },
              data: { customerId: custRecord.id },
            });
          }
        }
      } catch (_) {}
    }

    const ordersLimit = Math.min(Math.max(parseInt(searchParams.get('limit') || '100', 10), 1), 250);

    const orders = await prisma.ecommerceOrder.findMany({
      where: {
        ...(isGuestQuery ? {
          orderNumber: { in: guestNumbersRaw },
        } : {
          ...(targetCustomerId ? {
            customerId: targetCustomerId,
            // Para el cliente, excluir intentos de pago con tarjeta abandonados o nunca pagados
            ...(!includeIncomplete ? {
              NOT: {
                AND: [
                  { paymentMethod: 'CARD' },
                  { OR: [{ paymentStatus: 'PENDING' }, { paymentStatus: 'CANCELLED' }] },
                ],
              },
            } : {}),
          } : {}),
        }),
        ...(status ? { orderStatus: status as any } : {}),
      },
      include: {
        customer: true,
        sale: {
          include: {
            dteDocument: {
              select: {
                id: true,
                saleId: true,
                tipoDte: true,
                version: true,
                codigoGeneracion: true,
                numeroControl: true,
                selloRecepcion: true,
                estado: true,
                fhProcesamiento: true,
                mensajeRespuesta: true,
                observaciones: true,
                createdAt: true,
                updatedAt: true,
              },
            },
          },
        },
        items: {
          include: {
            product: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: ordersLimit,
    });

    // Sincronizar en tiempo real con C807 cualquier pedido Ecommerce con guía activa
    const skipC807Sync = searchParams.get('skipC807Sync') === '1' || searchParams.get('skipC807Sync') === 'true';
    if (!skipC807Sync) {
      try {
        const activeWithGuide = orders
          .filter(
            (o) =>
              Boolean(o.trackingNumber && o.trackingNumber.trim()) &&
              o.orderStatus !== 'ENTREGADO' &&
              o.orderStatus !== 'CANCELADO'
          )
          .slice(0, 15);

        if (activeWithGuide.length > 0) {
          await Promise.all(
            activeWithGuide.map(async (o) => {
              const trackNum = String(o.trackingNumber || '').trim();
              if (!trackNum) return;
              const c807Live = await c807Client.consultarEstadoGuia(trackNum);
              if (!c807Live.found) return;

              const nextOrderStatus = c807Live.esEntregado ? 'ENTREGADO' : 'EN_RUTA';
              if (o.orderStatus !== nextOrderStatus) {
                o.orderStatus = nextOrderStatus as any;
                await prisma.ecommerceOrder.update({
                  where: { id: o.id },
                  data: { orderStatus: nextOrderStatus as any },
                });
              }
            })
          );
        }
      } catch (syncErr) {
        console.warn('Error sincronizando estados C807 en GET /api/ecommerce/orders:', syncErr);
      }
    }

    const formatted = orders.map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      customerId: o.customerId,
      customerName: o.customerName,
      customerEmail: o.customerEmail,
      customerPhone: o.customerPhone,
      department: o.department,
      municipality: o.municipality,
      shippingAddress: o.shippingAddress,
      deliveryReference: o.deliveryReference,
      subtotal: Number(o.subtotal || 0),
      shippingCost: Number(o.shippingCost || 0),
      total: Number(o.total || 0),
      paymentMethod: o.paymentMethod,
      paymentStatus: o.paymentStatus,
      orderStatus: o.orderStatus,
      trackingNumber: o.trackingNumber,
      courierName: o.courierName,
      whatsappNotified: o.whatsappNotified,
      notes: stripTransferReceiptTag(o.notes) || null,
      transferReceiptUrl: extractTransferReceiptUrl(o),
      createdAt: o.createdAt.toISOString(),
      updatedAt: o.updatedAt.toISOString(),
      readyAt: (o as any).readyAt ? new Date((o as any).readyAt).toISOString() : null,
      customer: isStaff ? o.customer : undefined,
      sale: isStaff ? o.sale : undefined,
      items: (o.items || []).map((it) => {
        const prod = it.product;
        const officialName = prod?.officialName?.trim();
        const isKitItem =
          String(it.productName || '').toLowerCase().includes('arma tu propio perfume') ||
          String(it.presentation || '').toLowerCase().includes('arma tu propio perfume');
        const displayName = isKitItem
          ? (String(it.productName || '').toLowerCase().includes('arma tu propio perfume')
              ? it.productName
              : `Arma tu propio perfume: ${officialName || prod?.name || it.productName}`)
          : (officialName || it.productName);
        const isEssence = isKitItem ||
                          String(it.presentation || '').toLowerCase().includes('onza') ||
                          Boolean(prod?.name && prod?.name !== officialName);
        const inspired = isEssence && prod ? getInspiracionPerfumeName(prod) : null;
        return {
          id: it.id,
          orderId: it.orderId,
          productId: it.productId,
          productName: displayName,
          inspiredBy: inspired,
          presentation: it.presentation,
          unitPrice: Number(it.unitPrice || 0),
          quantity: Number(it.quantity || 1),
          total: Number(it.total || 0),
          product: prod ? {
            ...prod,
            price: Number(prod.price || 0),
            cost: isStaff ? Number(prod.cost || 0) : undefined,
          } : null,
        };
      }),
    }));

    // Si se consulta un cliente específico, incluir también sus compras en tienda física (POS) para unificar su historial
    let formattedSales: any[] = [];
    if (targetCustomerId) {
      try {
        const posSales = await prisma.sale.findMany({
          where: {
            customerId: targetCustomerId,
            channel: 'POS',
            NOT: {
              OR: [
                { orderStatus: 'CANCELLED' },
                { orderStatus: 'CANCELADO' },
                { orderStatus: 'ANULADA' },
              ],
            },
          },
          include: {
            dteDocument: true,
            items: true,
          },
          orderBy: { createdAt: 'desc' },
        });

        formattedSales = posSales.map((s) => ({
          id: s.id,
          orderNumber: s.saleNumber,
          customerId: s.customerId,
          customerName: s.cashierName || 'Venta Mostrador',
          customerEmail: null,
          customerPhone: '',
          department: 'San Salvador',
          municipality: 'San Salvador',
          shippingAddress: 'Compra en Tienda Física (POS)',
          deliveryReference: 'Venta de Mostrador',
          subtotal: Number(s.subtotal || 0),
          shippingCost: 0,
          total: Number(s.total || 0),
          paymentMethod: s.paymentMethod,
          paymentStatus: s.paymentStatus,
          orderStatus: s.orderStatus === 'COMPLETED' ? 'ENTREGADO' : (s.orderStatus || 'ENTREGADO'),
          trackingNumber: null,
          courierName: 'Mostrador / Sucursal',
          whatsappNotified: false,
          channel: 'POS',
          origin: 'Tienda Física (POS)',
          notes: stripTransferReceiptTag(s.notes) || (s.tipoComprobante === '03' ? 'Crédito Fiscal (CCF)' : 'Factura (FC)'),
          transferReceiptUrl: extractTransferReceiptUrl(s),
          createdAt: s.createdAt.toISOString(),
          updatedAt: s.createdAt.toISOString(),
          sale: s,
          items: (s.items || []).map((it) => ({
            id: it.id,
            orderId: s.id,
            productId: it.productId,
            productName: it.productName,
            presentation:
              (it as any).unit ||
              (!it.productName.toLowerCase().includes('litro') && it.productName.includes('½') ? '½ Onza' : '1 Onza'),
            unitPrice: Number(it.unitPrice || 0),
            quantity: Number(it.quantity || 1),
            total: Number(it.total || 0),
          })),
        }));
      } catch (salesErr) {
        console.error('Error fetching POS sales for customer history:', salesErr);
      }
    }

    const allPurchases = [...formatted, ...formattedSales].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    return NextResponse.json({ success: true, orders: allPurchases });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    await ensureEcommerceReadyAtColumn();
    const body = await request.json();
    const {
      orderId,
      orderNumber,
      orderStatus,
      paymentStatus,
      courierName,
      trackingNumber,
      notes,
      restock,
      department,
      municipality,
      shippingAddress,
      deliveryReference,
      transferReceiptUrl: rawTransferReceiptUrl,
    } = body;
    const transferReceiptUrl = typeof rawTransferReceiptUrl === 'string' && rawTransferReceiptUrl.trim()
      ? rawTransferReceiptUrl.trim()
      : undefined;

    if (!orderId && !orderNumber) {
      return NextResponse.json({ success: false, error: 'orderId o orderNumber es requerido' }, { status: 400 });
    }

    const order = await prisma.ecommerceOrder.findFirst({
      where: {
        OR: [
          ...(orderId ? [{ id: orderId }] : []),
          ...(orderNumber ? [{ orderNumber }] : []),
        ],
      },
      include: { items: true },
    });

    if (!order) {
      return NextResponse.json({ success: false, error: 'Pedido no encontrado' }, { status: 404 });
    }

    // Autenticación de la solicitud: ¿Es personal interno (bodega/admin) o cliente?
    const authHeader = request.headers.get('authorization') || '';
    const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.substring(7).trim() : null;
    const staffHeaderToken = request.headers.get('x-staff-token');
    const isStaff =
      verifyStaffRequest(request).authorized ||
      verifyStaffInternalToken(staffHeaderToken) ||
      verifyStaffInternalToken(bearerToken);
    const customerPayload = verifyCustomerToken(bearerToken);

    const isUpdatingDeliveryDetails = Boolean(
      department !== undefined ||
      municipality !== undefined ||
      shippingAddress !== undefined ||
      deliveryReference !== undefined
    );

    // SEC-02: Control de autorización de despacho (BOLA / IDOR)
    // Solo personal autorizado con token de staff puede modificar estado de entrega, despachar, cambiar courier o editar datos de entrega
    const isUpdatingStaffFields = Boolean(
      courierName ||
      trackingNumber ||
      isUpdatingDeliveryDetails ||
      (orderStatus && ['PROCESANDO', 'LISTO_ENTREGA', 'EN_RUTA', 'ENTREGADO'].includes(orderStatus))
    );
    if (isUpdatingStaffFields && !isStaff) {
      return NextResponse.json(
        { success: false, error: 'Acceso no autorizado: Se requieren permisos de personal para actualizar el estado logístico de la orden.' },
        { status: 403 }
      );
    }

    const cleanDepartment = department !== undefined ? sanitizeText(department, 50) : undefined;
    const cleanMunicipality = municipality !== undefined ? sanitizeText(municipality, 60) : undefined;
    const cleanShippingAddress = shippingAddress !== undefined ? sanitizeText(shippingAddress, 250) : undefined;
    const cleanDeliveryReference = deliveryReference !== undefined ? (sanitizeText(deliveryReference, 120) || null) : undefined;

    // Si se intenta cancelar, validar que sea staff o sea el checkout de tarjeta pendiente del propio usuario
    const isAttemptingCancellation = orderStatus === 'CANCELADO' || paymentStatus === 'CANCELLED' || paymentStatus === 'REJECTED';
    if (isAttemptingCancellation && !isStaff) {
      const isPendingCardAttempt = order.paymentMethod === 'CARD' && order.paymentStatus === 'PENDING';
      const isOwnerCustomer = customerPayload && order.customerId === customerPayload.customerId;
      if (!isPendingCardAttempt && !isOwnerCustomer) {
        return NextResponse.json(
          { success: false, error: 'No autorizado para cancelar este pedido.' },
          { status: 403 }
        );
      }
    }

    // SEC-01: Protección contra marcado arbitrario de pedidos como COMPLETED (excepto personal de Caja/POS autorizado)
    if (paymentStatus === 'COMPLETED' && !isStaff) {
      if (order.paymentStatus === 'COMPLETED') {
        return NextResponse.json({ success: true, order });
      }

      // Exigir ID de transacción y verificarla directamente con la API oficial de Wompi
      const rawTxId = body.transactionId || body.idTransaccion;
      const cleanTxId = String(rawTxId || '').trim();
      if (!cleanTxId || cleanTxId.length < 4 || !/^[a-zA-Z0-9\-_]+$/.test(cleanTxId)) {
        return NextResponse.json(
          { success: false, error: 'No autorizado: se requiere comprobante/ID de transacción bancaria verificado.' },
          { status: 403 }
        );
      }

      // 1. Bloqueo Anti-Replay (Unicidad 1 a 1 en Base de Datos): verificar que este transactionId jamás haya sido usado en otra orden
      const replayOrder = await prisma.ecommerceOrder.findFirst({
        where: {
          id: { not: order.id },
          notes: { contains: cleanTxId },
        },
        select: { id: true, orderNumber: true },
      });
      if (replayOrder) {
        console.error(`🚨 ALERTA ANTI-REPLAY: Intento de reutilizar transacción Wompi ${cleanTxId} (ya usada en ${replayOrder.orderNumber}) para la orden ${order.orderNumber}`);
        return NextResponse.json(
          { success: false, error: 'Esta transacción bancaria ya fue utilizada en otro pedido.' },
          { status: 403 }
        );
      }

      try {
        const storedIdEnlaceMatch = (order.notes || '').match(/\[Wompi idEnlace:\s*(\d+)\]/i);
        const storedIdEnlace = storedIdEnlaceMatch ? storedIdEnlaceMatch[1] : '';
        const orderTotal = Number(order.total);

        let isApproved = false;
        let numMatches = false;
        let txMonto = 0;

        try {
          const txData = await getWompiTransaction(cleanTxId);
          isApproved =
            txData.esAprobada === true ||
            txData.EsAprobada === true ||
            txData.resultadoTransaccion === 'ExitosaAprobada' ||
            txData.ResultadoTransaccion === 'ExitosaAprobada';

          const txMerchantRef = String(
            txData.identificadorEnlaceComercio ||
            txData.IdentificadorEnlaceComercio ||
            txData.enlacePago?.identificadorEnlaceComercio ||
            txData.enlacePago?.IdentificadorEnlaceComercio ||
            txData.EnlacePago?.IdentificadorEnlaceComercio ||
            txData.EnlacePago?.identificadorEnlaceComercio ||
            ''
          ).trim();

          const txIdEnlace = String(
            txData.idEnlace ||
            txData.IdEnlace ||
            txData.enlacePago?.idEnlace ||
            txData.enlacePago?.IdEnlace ||
            txData.EnlacePago?.IdEnlace ||
            txData.EnlacePago?.idEnlace ||
            ''
          ).trim();

          numMatches =
            (txMerchantRef !== '' && txMerchantRef === order.orderNumber) ||
            (txIdEnlace !== '' && storedIdEnlace !== '' && txIdEnlace === storedIdEnlace);

          txMonto = Number(txData.monto ?? txData.Monto ?? 0);
        } catch (txErr) {
          console.warn('Aviso consultando TransaccionCompra en Wompi, intentando por EnlacePago:', txErr);
        }

        // Fallback oficial por EnlacePago/{idEnlace} cuando TransaccionCompra no devuelve el objeto enlacePago
        if ((!isApproved || !numMatches) && storedIdEnlace) {
          const linkDetails = await getWompiPaymentLinkDetails(storedIdEnlace);
          const linkRef = String(
            linkDetails?.identificadorEnlaceComercio ||
            linkDetails?.IdentificadorEnlaceComercio ||
            ''
          ).trim();
          const txs: any[] =
            linkDetails?.transaccionesCompra ||
            linkDetails?.TransaccionesCompra ||
            (linkDetails?.transaccionCompra ? [linkDetails.transaccionCompra] : []) ||
            [];
          const approvedTx = Array.isArray(txs)
            ? txs.find((t: any) => {
                const approved =
                  t?.resultadoTransaccion === 'ExitosaAprobada' ||
                  t?.ResultadoTransaccion === 'ExitosaAprobada' ||
                  t?.esAprobada === true ||
                  t?.EsAprobada === true;
                if (!approved) return false;
                const tId = String(t?.idTransaccion || t?.IdTransaccion || '').trim();
                return !tId || !cleanTxId || tId.toLowerCase() === cleanTxId.toLowerCase();
              })
            : null;

          if (approvedTx) {
            isApproved = true;
            numMatches = !linkRef || linkRef === order.orderNumber;
            txMonto = Number(approvedTx.monto ?? approvedTx.Monto ?? linkDetails?.monto ?? linkDetails?.Monto ?? orderTotal);
          }
        }

        if (!isApproved || !numMatches) {
          return NextResponse.json(
            { success: false, error: 'Transacción denegada o no corresponde a esta orden.' },
            { status: 403 }
          );
        }

        // SEC-FINANCIAL: Exigir obligatoriamente monto > 0 y que cubra el total de la orden
        if (!(txMonto > 0) || txMonto < orderTotal - 0.05) {
          return NextResponse.json(
            { success: false, error: `El monto pagado ($${txMonto}) es menor al total de la orden ($${orderTotal}).` },
            { status: 403 }
          );
        }
      } catch (err: any) {
        console.error('Error validando transacción bancaria en Wompi:', err);
        return NextResponse.json(
          { success: false, error: 'Error verificando la autenticidad del pago con la pasarela bancaria.' },
          { status: 502 }
        );
      }
    }

    // SEC-01: Prohibir cancelaciones no autorizadas por parte de clientes
    if (!isStaff && (orderStatus === 'CANCELADO' || paymentStatus === 'CANCELLED' || paymentStatus === 'REJECTED')) {
      if (order.paymentStatus === 'COMPLETED') {
        return NextResponse.json(
          { success: false, error: 'No se puede cancelar una orden con pago ya procesado y completado.' },
          { status: 400 }
        );
      }
      if (order.orderStatus === 'EN_RUTA' || order.orderStatus === 'ENTREGADO') {
        return NextResponse.json(
          { success: false, error: 'No se puede cancelar una orden en tránsito o entregada.' },
          { status: 400 }
        );
      }
    }

    // Si se cancela o rechaza el pedido y no estaba cancelado previamente (o se fuerza restock), restaurar existencias una única vez
    // IMPORTANTE: Solo devolver inventario si el pedido realmente llegó a descontar existencias en StockMovement (OUT_SALE).
    const isAlreadyCancelled = order.orderStatus === 'CANCELADO' || order.paymentStatus === 'CANCELLED';
    const isCancelling = (orderStatus === 'CANCELADO' || paymentStatus === 'CANCELLED' || paymentStatus === 'REJECTED' || restock === true) && !isAlreadyCancelled;
    if (isCancelling && order.items && order.items.length > 0 && restock !== false) {
      const [existingReturn, existingOutSaleCount] = await Promise.all([
        prisma.stockMovement.findFirst({
          where: {
            reference: `Devolución Web #${order.orderNumber}`,
            type: 'RETURN',
          },
        }),
        prisma.stockMovement.count({
          where: {
            type: 'OUT_SALE',
            OR: [
              { reference: { contains: order.orderNumber } },
              { notes: { contains: order.orderNumber } },
            ],
          },
        }),
      ]);
      if (!existingReturn && existingOutSaleCount > 0) {
        for (const it of order.items) {
          if (it.productId) {
            const qty = Math.max(1, it.quantity || 1);
            const presLower = String(it.presentation || '').toLowerCase();
            const prodNameLower = String(it.productName || '').toLowerCase();
            const isNonEssenceOrLitro =
              prodNameLower.includes('litro') ||
              presLower.includes('litro') ||
              prodNameLower.includes('alcohol');
            const isKit =
              presLower.includes('arma tu propio perfume') ||
              prodNameLower.includes('arma tu propio perfume');
            const isKitPlus = isKit && (presLower.includes('plus') || presLower.includes('1.5'));
            const isHalfRestore = !isKit && !isNonEssenceOrLitro && (presLower.includes('media') || presLower.includes('½'));
            try {
              const updatedProd = await prisma.product.update({
                where: { id: it.productId },
                data: isHalfRestore
                  ? { stockHalf: { increment: qty } }
                  : isKitPlus
                  ? { stock: { increment: qty }, stockHalf: { increment: qty } }
                  : { stock: { increment: qty } },
              });
              
              await prisma.stockMovement.create({
                data: {
                  productId: it.productId,
                  type: 'RETURN',
                  quantity: qty,
                  previousStock: isHalfRestore ? (updatedProd as any).stockHalf - qty : updatedProd.stock - qty,
                  newStock: isHalfRestore ? (updatedProd as any).stockHalf : updatedProd.stock,
                  reference: `Devolución Web #${order.orderNumber}`,
                  notes: isHalfRestore ? '½ Onza • Reversión de pedido cancelado/rechazado' : 'Reversión de pedido cancelado/rechazado',
                  userName: 'Sistema',
                }
              });

              if (isKitPlus) {
                await prisma.stockMovement.create({
                  data: {
                    productId: it.productId,
                    type: 'RETURN',
                    quantity: qty,
                    previousStock: (updatedProd as any).stockHalf - qty,
                    newStock: (updatedProd as any).stockHalf,
                    reference: `Devolución Web #${order.orderNumber} (Media Onza PLUS)`,
                    notes: '½ Onza PLUS • Reversión de pedido cancelado/rechazado',
                    userName: 'Sistema',
                  }
                });
              }
            } catch (stockErr) {
              console.warn(`No se pudo restaurar inventario para producto ${it.productId}:`, stockErr);
            }
          }
        }
      }

      await restoreArmedPerfumeStickersOnCancel(prisma, {
        saleNumber: order.orderNumber,
        userName: 'Sistema',
      });
    }

    let resolvedTracking = trackingNumber;
    let resolvedCourier = courierName;
    let resolvedOrderStatus = isCancelling ? 'CANCELADO' : orderStatus;

    const isPickupOrder =
      /retiro/i.test(order.deliveryReference || '') ||
      /retiro/i.test(order.shippingAddress || '') ||
      /retiro/i.test(order.notes || '') ||
      Number(order.shippingCost ?? 1) === 0;

    let extraInternalNote: string | null = null;

    if (body.generarGuiaC807 && isStaff) {
      if (isPickupOrder) {
        return NextResponse.json(
          { success: false, error: 'No se permite generar guía C807 para pedidos con retiro en sucursal.' },
          { status: 400 }
        );
      }
      if (order.trackingNumber) {
        return NextResponse.json(
          { success: false, error: `Este pedido ya tiene guía generada: ${order.trackingNumber}` },
          { status: 409 }
        );
      }
      const rawPaymentMode = String(body.c807PaymentMode || '').toUpperCase().trim();
      const effOrderPaymentMethod = String(order.paymentMethod || '').toUpperCase().trim();
      let resolvedTipoPagoC807: 'CONTRAENTREGA' | 'TARJETA' | 'TRANSFERENCIA' = 'CONTRAENTREGA';
      if (rawPaymentMode === 'TARJETA' || rawPaymentMode === 'YA_PAGADO_TARJETA') {
        resolvedTipoPagoC807 = 'TARJETA';
      } else if (rawPaymentMode === 'TRANSFERENCIA' || rawPaymentMode === 'YA_PAGADO_TRANSFERENCIA') {
        resolvedTipoPagoC807 = 'TRANSFERENCIA';
      } else if (rawPaymentMode === 'CONTRA_ENTREGA' || rawPaymentMode === 'CONTRAENTREGA') {
        resolvedTipoPagoC807 = 'CONTRAENTREGA';
      } else if (effOrderPaymentMethod === 'CARD' || effOrderPaymentMethod === 'WOMPI' || effOrderPaymentMethod === 'TARJETA') {
        resolvedTipoPagoC807 = 'TARJETA';
      } else if (effOrderPaymentMethod === 'TRANSFER' || effOrderPaymentMethod === 'TRANSFERENCIA') {
        resolvedTipoPagoC807 = 'TRANSFERENCIA';
      } else {
        resolvedTipoPagoC807 = 'CONTRAENTREGA';
      }

      const c807Res = await c807Client.generarGuia({
        numero_pedido: order.orderNumber,
        cliente_nombre: order.customerName,
        cliente_direccion: cleanShippingAddress || order.shippingAddress,
        cliente_telefono: order.customerPhone,
        cliente_correo: order.customerEmail || undefined,
        cliente_departamento: cleanDepartment || order.department,
        cliente_municipio: cleanMunicipality || order.municipality,
        cliente_referencia: (cleanDeliveryReference !== undefined ? cleanDeliveryReference : order.deliveryReference) || undefined,
        tipo_pago: resolvedTipoPagoC807,
        total: Number(order.total || 0),
        observaciones: `Pedido Aromaniak #${order.orderNumber}`,
      });
      if (!c807Res.success) {
        return NextResponse.json(
          { success: false, error: c807Res.error || 'Error al generar guía en C807 Express' },
          { status: 502 }
        );
      }
      resolvedTracking = c807Res.numero_guia;
      resolvedCourier = 'C807 Express';
      resolvedOrderStatus = 'EN_RUTA';
    } else if (resolvedTracking && String(resolvedTracking).trim() && !isCancelling) {
      // Si se pegó o actualizó una guía manualmente, validar el estado en vivo en C807 Xpress
      const cleanManualTrack = String(resolvedTracking).trim();
      resolvedTracking = cleanManualTrack;
      resolvedCourier = resolvedCourier || order.courierName || 'C807 Express';
      const c807Live = await c807Client.consultarEstadoGuia(cleanManualTrack);
      resolvedOrderStatus = c807Live.esEntregado ? 'ENTREGADO' : 'EN_RUTA';
    } else if (!isPickupOrder && !isCancelling) {
      // Protección para pedidos con ENVÍO A DOMICILIO:
      // - Facturar en Caja POS o despachar en ventanilla NO significa que el cliente ya recibió el paquete.
      // - Solo pasa a ENTREGADO cuando C807 confirma entrega (código 15) o con confirmarEntregaCliente=true.
      const hasExistingTracking = Boolean(order.trackingNumber && String(order.trackingNumber).trim());
      if (resolvedOrderStatus === 'ENTREGADO' && !body.confirmarEntregaCliente) {
        resolvedOrderStatus = hasExistingTracking ? 'EN_RUTA' : 'EN_PREPARACION';
        if (
          !String(notes || '').includes('[Cobrado en Caja POS') &&
          !String(order.notes || '').includes('[Despachado a Logística]')
        ) {
          extraInternalNote = '[Despachado a Logística]';
        }
      } else if (resolvedOrderStatus === 'EN_RUTA' && !hasExistingTracking) {
        // Si Bodega lo marcó listo en ventanilla antes de generar guía C807,
        // guardar readyAt para ventanilla pero mostrar EN_PREPARACION al cliente hasta tener guía.
        resolvedOrderStatus = 'EN_PREPARACION';
      }
    }

    const safePaymentStatus = (paymentStatus === 'REJECTED' || paymentStatus === 'CANCELLED' || isCancelling) ? 'CANCELLED' : paymentStatus;
    const safeOrderStatus = resolvedOrderStatus;

    let mergedNotes = order.notes || null;
    if (notes) {
      mergedNotes = [mergedNotes, notes].filter(Boolean).join(' ');
    }
    if (extraInternalNote) {
      mergedNotes = [mergedNotes, extraInternalNote].filter(Boolean).join(' ');
    }
    if (transferReceiptUrl) {
      mergedNotes = upsertTransferReceiptInNotes(mergedNotes, transferReceiptUrl);
    }

    const resolvedReadyAt =
      safeOrderStatus === 'EN_RUTA' || body.readyAt
        ? (body.readyAt && !isNaN(new Date(body.readyAt).getTime()) ? new Date(body.readyAt) : ((order as any).readyAt || new Date()))
        : undefined;

    const effectiveOrderStatus =
      safeOrderStatus ||
      (safePaymentStatus === 'COMPLETED' && order.orderStatus === 'CANCELADO' ? 'NUEVO' : undefined);

    const updated = await prisma.ecommerceOrder.update({
      where: { id: order.id },
      data: {
        ...(effectiveOrderStatus ? { orderStatus: effectiveOrderStatus } : {}),
        ...(resolvedReadyAt ? { readyAt: resolvedReadyAt } : {}),
        ...(safePaymentStatus ? { paymentStatus: safePaymentStatus } : {}),
        ...(resolvedCourier ? { courierName: resolvedCourier } : {}),
        ...(resolvedTracking ? { trackingNumber: resolvedTracking } : {}),
        ...(cleanDepartment ? { department: cleanDepartment } : {}),
        ...(cleanMunicipality ? { municipality: cleanMunicipality } : {}),
        ...(cleanShippingAddress ? { shippingAddress: cleanShippingAddress } : {}),
        ...(cleanDeliveryReference !== undefined ? { deliveryReference: cleanDeliveryReference } : {}),
        ...(notes || extraInternalNote || transferReceiptUrl ? { notes: mergedNotes } : {}),
      },
      include: {
        items: {
          include: {
            product: true,
          },
        },
        customer: true,
      },
    });

    // Si el pedido con tarjeta (CARD) pasa a COMPLETED en PATCH y aún no se había descontado su inventario, descontarlo ahora de forma idempotente
    if (
      safePaymentStatus === 'COMPLETED' &&
      order.paymentStatus !== 'COMPLETED' &&
      updated.items &&
      updated.items.length > 0
    ) {
      try {
        const existingDeductions = await prisma.stockMovement.count({
          where: {
            type: 'OUT_SALE',
            OR: [
              { reference: { contains: updated.orderNumber } },
              { notes: { contains: updated.orderNumber } },
            ],
          },
        });
        if (existingDeductions === 0) {
          for (const it of updated.items) {
            if (!it.productId) continue;
            const qty = Math.max(1, Number(it.quantity || 1));
            const presLower = String(it.presentation || '').toLowerCase();
            const prodNameLower = String(it.productName || '').toLowerCase();
            const isNonEssenceOrLitro =
              prodNameLower.includes('litro') ||
              presLower.includes('litro') ||
              prodNameLower.includes('alcohol');
            const isKit =
              presLower.includes('arma tu propio perfume') ||
              prodNameLower.includes('arma tu propio perfume');
            const isKitPlus = isKit && (presLower.includes('plus') || presLower.includes('1.5'));
            const isHalfOz = !isKit && !isNonEssenceOrLitro && (presLower.includes('media') || presLower.includes('½') || presLower.includes('half'));

            if (isHalfOz) {
              const p = await prisma.product.update({
                where: { id: it.productId },
                data: { stockHalf: { decrement: qty } },
              });
              await prisma.stockMovement.create({
                data: {
                  productId: it.productId,
                  type: 'OUT_SALE',
                  quantity: qty,
                  previousStock: ((p as any).stockHalf || 0) + qty,
                  newStock: (p as any).stockHalf || 0,
                  reference: `Pedido Web #${updated.orderNumber}`,
                  notes: `½ Onza • Venta Ecommerce (${updated.paymentMethod})`,
                  userName: updated.customerName,
                },
              });
            } else {
              const p = await prisma.product.update({
                where: { id: it.productId },
                data: isKitPlus
                  ? { stock: { decrement: qty }, stockHalf: { decrement: qty } }
                  : { stock: { decrement: qty } },
              });
              await prisma.stockMovement.create({
                data: {
                  productId: it.productId,
                  type: 'OUT_SALE',
                  quantity: qty,
                  previousStock: p.stock + qty,
                  newStock: p.stock,
                  reference: `Pedido Web #${updated.orderNumber}`,
                  notes: `Venta Ecommerce (${updated.paymentMethod})`,
                  userName: updated.customerName,
                },
              });
              if (isKitPlus) {
                await prisma.stockMovement.create({
                  data: {
                    productId: it.productId,
                    type: 'OUT_SALE',
                    quantity: qty,
                    previousStock: ((p as any).stockHalf || 0) + qty,
                    newStock: (p as any).stockHalf || 0,
                    reference: `Pedido Web #${updated.orderNumber}`,
                    notes: `½ Onza PLUS • Venta Ecommerce (${updated.paymentMethod})`,
                    userName: updated.customerName,
                  },
                });
              }
            }
          }
        }
      } catch (deductErr) {
        console.error('Error descontando inventario al confirmar pago tarjeta en PATCH:', deductErr);
      }
    }

    // Enviar confirmación por correo solo si es un pago con tarjeta (Wompi) que acaba de completarse
    // (los pedidos por transferencia o contra entrega ya envían su correo al crearse en POST; validar transferencia solo marca que ya transfirió)
    if (
      safePaymentStatus === 'COMPLETED' &&
      order.paymentStatus !== 'COMPLETED' &&
      order.paymentMethod !== 'TRANSFER' &&
      order.paymentMethod !== 'CASH' &&
      updated.customerEmail
    ) {
      try {
        await sendOrderConfirmationEmail({
          orderNumber: updated.orderNumber,
          customerName: updated.customerName,
          customerEmail: updated.customerEmail,
          customerPhone: updated.customerPhone,
          department: updated.department,
          municipality: updated.municipality,
          shippingAddress: updated.shippingAddress,
          deliveryReference: updated.deliveryReference,
          subtotal: Number(updated.subtotal || 0),
          shippingCost: Number(updated.shippingCost || 0),
          total: Number(updated.total || 0),
          paymentMethod: updated.paymentMethod,
          paymentStatus: updated.paymentStatus,
          items: (updated.items || []).map((it) => {
            const prod = (it as any).product;
            const officialName = prod?.officialName?.trim();
            const isKitItem =
              String(it.productName || '').toLowerCase().includes('arma tu propio perfume') ||
              String(it.presentation || '').toLowerCase().includes('arma tu propio perfume');
            const displayName = isKitItem
              ? (String(it.productName || '').toLowerCase().includes('arma tu propio perfume')
                  ? it.productName
                  : `Arma tu propio perfume: ${officialName || prod?.name || it.productName}`)
              : (officialName || it.productName);
            const isEssence = isKitItem ||
                              String(it.presentation || '').toLowerCase().includes('onza') ||
                              Boolean(prod?.name && prod?.name !== officialName);
            const inspired = isEssence && prod ? getInspiracionPerfumeName(prod) : null;
            return {
              productName: displayName,
              inspiredBy: inspired,
              presentation: it.presentation,
              quantity: it.quantity,
              unitPrice: Number(it.unitPrice || 0),
              total: Number(it.total || 0),
            };
          }),
        });
      } catch (err) {
        console.error('Error enviando correo de confirmación de pedido (PATCH):', err);
      }
    }

    return NextResponse.json({
      success: true,
      order: {
        ...updated,
        notes: stripTransferReceiptTag(updated.notes) || null,
        transferReceiptUrl: extractTransferReceiptUrl(updated),
      },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    // 0. Rate Limiting para creación de pedidos (SEC-05 / REQ-SEC-01)
    const rl = await checkRateLimit(request, {
      keyPrefix: 'ecommerce_orders_create',
      maxRequests: 10,
      windowMs: 60 * 1000,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: `Has alcanzado el límite de creación de pedidos. Por favor espera ${rl.resetSeconds} segundos antes de intentar nuevamente.`,
        },
        {
          status: 429,
          headers: { 'Retry-After': String(rl.resetSeconds) },
        }
      );
    }

    const body = await request.json();
    let {
      orderNumber,
      customerId,
      customerName,
      customerEmail,
      customerPhone,
      department,
      municipality,
      shippingAddress,
      deliveryReference,
      subtotal,
      shippingCost,
      total,
      paymentMethod,
      items,
      notes,
      numDoc,
      nrc,
      giro,
      tipoComprobante,
      businessName,
      fiscalAddress,
    } = body;

    // Sanitización estricta de entradas (SEC-07 + Límites Oficiales C807)
    const cleanCustomerName = sanitizeText(customerName, 75) || 'Cliente Online';
    const cleanBusinessName = sanitizeText(businessName, 75) || null;
    const cleanCustomerEmail = sanitizeEmail(customerEmail);
    const cleanCustomerPhone = sanitizePhone(customerPhone) || '';
    const cleanDepartment = sanitizeText(department, 50) || 'San Salvador';
    const cleanMunicipality = sanitizeText(municipality, 60) || 'San Salvador Centro';
    const cleanShippingAddress = sanitizeText(shippingAddress, 250);
    const cleanFiscalAddress = sanitizeText(fiscalAddress, 250) || null;
    const cleanDeliveryReference = sanitizeText(deliveryReference, 120) || null;
    const cleanNotes = sanitizeText(notes, 500) || null;
    const cleanNumDoc = sanitizeDocument(numDoc, 30) || '00000000-0';
    const cleanNrc = sanitizeDocument(nrc, 30) || null;
    const cleanGiro = sanitizeText(giro, 200) || null;
    const resolvedGiro = resolveGiroMH(cleanGiro);
    const resolvedActivityCode = resolvedGiro?.code || null;
    const resolvedActivityDesc = resolvedGiro ? formatGiroOption(resolvedGiro) : cleanGiro;
    const cleanTipoComprobante = sanitizeText(tipoComprobante, 10) || '01';

    // Verificar si el comprador tiene sesión autenticada de cliente o de personal
    const authHeader = request.headers.get('authorization') || '';
    const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.substring(7).trim() : (body.sessionToken || null);
    const staffHeaderToken = request.headers.get('x-staff-token');
    const isStaff = verifyStaffInternalToken(staffHeaderToken) || verifyStaffInternalToken(bearerToken);
    const verifiedCustomer = verifyCustomerToken(bearerToken);

    let resolvedCustomerId = verifiedCustomer ? verifiedCustomer.customerId : (customerId || null);
    let dbCustomer: any = null;

    if (resolvedCustomerId || cleanCustomerEmail || cleanCustomerPhone || cleanCustomerName) {
      try {
        const candidateConditions = buildCustomerLookupOrConditions({
          id: resolvedCustomerId,
          extraIds: [verifiedCustomer?.customerId, customerId],
          email: cleanCustomerEmail,
          phone: cleanCustomerPhone,
          documentNum: cleanNumDoc,
          nrc: cleanNrc,
        });

        const matchedCustomers = candidateConditions.length > 0
          ? await prisma.customer.findMany({
              where: { OR: candidateConditions },
              include: { tier: true, bottleTier: true, suppliesTier: true },
            })
          : [];

        const primaryMatch =
          (resolvedCustomerId ? matchedCustomers.find((c) => c.id === resolvedCustomerId) : null) ||
          (cleanCustomerEmail
            ? matchedCustomers.find((c) => c.email && c.email.trim().toLowerCase() === cleanCustomerEmail)
            : null) ||
          matchedCustomers[0] ||
          null;

        const consolidated = consolidateCustomerDiscounts(primaryMatch, matchedCustomers);
        const isCcfOrder = cleanTipoComprobante === '03' || Boolean(cleanNrc);

        if (primaryMatch && consolidated) {
          const updatedCust = await prisma.customer.update({
            where: { id: primaryMatch.id },
            include: { tier: true, bottleTier: true, suppliesTier: true },
            data: {
              ...(cleanCustomerEmail && !primaryMatch.email ? { email: cleanCustomerEmail } : {}),
              ...(cleanCustomerPhone ? { phone: cleanCustomerPhone } : {}),
              ...(cleanBusinessName ? { businessName: cleanBusinessName, name: cleanBusinessName } : {}),
              ...(isCcfOrder && cleanCustomerName && cleanCustomerName !== 'Cliente Online'
                ? { tradeName: cleanCustomerName }
                : {}),
              ...(cleanNumDoc && cleanNumDoc !== '00000000-0'
                ? {
                    documentNum: cleanNumDoc,
                    documentType: isCcfOrder ? 'NIT' : (primaryMatch.documentType || 'DUI'),
                  }
                : {}),
              ...(cleanNrc ? { nrc: cleanNrc } : {}),
              ...(resolvedActivityCode ? { activityCode: resolvedActivityCode } : {}),
              ...(resolvedActivityDesc ? { activityDesc: resolvedActivityDesc } : {}),
              ...(isCcfOrder ? { preferredDoc: '03' } : (cleanTipoComprobante ? { preferredDoc: cleanTipoComprobante } : {})),
              ...(cleanFiscalAddress || cleanShippingAddress ? { address: cleanFiscalAddress || cleanShippingAddress } : {}),
              ...(cleanDepartment ? { department: cleanDepartment } : {}),
              ...(cleanMunicipality ? { municipality: cleanMunicipality } : {}),
              // Persistir descuentos heredados de registros hermanos si faltaban en el primario
              ...(!primaryMatch.tierId && consolidated.tierId ? { tierId: consolidated.tierId } : {}),
              ...(primaryMatch.customDiscountPct == null && consolidated.customDiscountPct != null
                ? { customDiscountPct: consolidated.customDiscountPct }
                : {}),
              ...(!primaryMatch.bottleTierId && consolidated.bottleTierId ? { bottleTierId: consolidated.bottleTierId } : {}),
              ...(primaryMatch.bottleCustomDiscountPct == null && consolidated.bottleCustomDiscountPct != null
                ? { bottleCustomDiscountPct: consolidated.bottleCustomDiscountPct }
                : {}),
              ...(!primaryMatch.suppliesTierId && consolidated.suppliesTierId
                ? { suppliesTierId: consolidated.suppliesTierId }
                : {}),
              ...(primaryMatch.suppliesCustomDiscountPct == null && consolidated.suppliesCustomDiscountPct != null
                ? { suppliesCustomDiscountPct: consolidated.suppliesCustomDiscountPct }
                : {}),
              ...(primaryMatch.specialEssencePrice == null && consolidated.specialEssencePrice != null
                ? { specialEssencePrice: consolidated.specialEssencePrice }
                : {}),
              ...((primaryMatch as any).specialHalfEssencePrice == null && (consolidated as any).specialHalfEssencePrice != null
                ? { specialHalfEssencePrice: (consolidated as any).specialHalfEssencePrice }
                : {}),
              ...(primaryMatch.specialBottlePrice == null && consolidated.specialBottlePrice != null
                ? { specialBottlePrice: consolidated.specialBottlePrice }
                : {}),
              ...((primaryMatch as any).specialKitNormalPrice == null && (consolidated as any).specialKitNormalPrice != null
                ? { specialKitNormalPrice: (consolidated as any).specialKitNormalPrice }
                : {}),
              ...((primaryMatch as any).specialKitPlusPrice == null && (consolidated as any).specialKitPlusPrice != null
                ? { specialKitPlusPrice: (consolidated as any).specialKitPlusPrice }
                : {}),
            },
          });
          resolvedCustomerId = updatedCust.id;
          dbCustomer = consolidateCustomerDiscounts(updatedCust, matchedCustomers);
        } else {
          const createdCust = await prisma.customer.create({
            include: { tier: true, bottleTier: true, suppliesTier: true },
            data: {
              name: cleanBusinessName || cleanCustomerName,
              businessName: cleanBusinessName || (isCcfOrder ? cleanCustomerName : null),
              tradeName: isCcfOrder ? cleanCustomerName : (cleanBusinessName || null),
              email: cleanCustomerEmail || null,
              phone: cleanCustomerPhone || null,
              documentType: isCcfOrder ? 'NIT' : 'DUI',
              documentNum: cleanNumDoc,
              nrc: cleanNrc,
              activityCode: resolvedActivityCode,
              activityDesc: resolvedActivityDesc,
              preferredDoc: cleanTipoComprobante,
              department: cleanDepartment,
              municipality: cleanMunicipality,
              address: cleanFiscalAddress || cleanShippingAddress || null,
            },
          });
          resolvedCustomerId = createdCust.id;
          dbCustomer = createdCust;
        }
      } catch (custErr) {
        console.error('Error asociando cliente a la orden:', custErr);
      }
    }

    const newOrder = await prisma.$transaction(async (tx) => {
      // 1. Validar existencias y verificar precios legítimos directamente en la base de datos
      const verifiedItems: {
        productId: string;
        productName: string;
        presentation: string;
        unitPrice: number;
        quantity: number;
        total: number;
      }[] = [];

      let verifiedSubtotal = 0;

      // Obtener configuración global de kit de perfume (base y extra shot)
      let dynamicKitBasePrice = 15.00;
      let dynamicExtraShotPrice = 3.00;
      try {
        const catConfig = await tx.category.findFirst({
          where: {
            OR: [
              { name: 'Esencias para Perfume' },
              { slug: 'esencias-para-perfume' },
            ],
          },
        });
        if (catConfig?.description) {
          try {
            const parsed = JSON.parse(catConfig.description);
            if (typeof parsed.basePrice === 'number' && !isNaN(parsed.basePrice) && parsed.basePrice > 0) {
              dynamicKitBasePrice = parsed.basePrice;
            }
            if (typeof parsed.extraShotPrice === 'number' && !isNaN(parsed.extraShotPrice) && parsed.extraShotPrice >= 0) {
              dynamicExtraShotPrice = parsed.extraShotPrice;
            }
          } catch (_) {}
        }
      } catch (_) {}

      // 1. Identificar todos los productos referenciados para consulta en lote (REQ-DB-03)
      const requestedItems = Array.isArray(items) ? items : [];
      const productIdsToFetch = new Set<string>();

      const parseKitIdsFromItem = (it: any) => {
        const rawId = String(it?.productId || '').trim();
        let essenceId = String(it?.kitDetails?.essenceId || '').trim();
        let bottleId = String(it?.kitDetails?.bottleId || it?.selectedBottle?.id || '').trim();
        let hasLabel: boolean | undefined =
          typeof it?.kitDetails?.hasLabel === 'boolean' ? it.kitDetails.hasLabel : undefined;
        let isPlus: boolean | undefined =
          typeof it?.kitDetails?.isPlus === 'boolean' ? it.kitDetails.isPlus : undefined;

        if (rawId.startsWith('kit-')) {
          const fullMatch = rawId.match(/^kit-(.+?)-(bote-[a-z0-9-]+|bottle-\d+)-(label|nolabel)-(plus|std)$/i);
          if (fullMatch) {
            if (!essenceId) essenceId = fullMatch[1];
            if (!bottleId) bottleId = fullMatch[2];
            if (hasLabel === undefined) hasLabel = fullMatch[3].toLowerCase() === 'label';
            if (isPlus === undefined) isPlus = fullMatch[4].toLowerCase() === 'plus';
          } else {
            const shortMatch = rawId.match(/^kit-(.+?)-(label|nolabel)-(plus|std)$/i);
            if (shortMatch && !essenceId) {
              essenceId = shortMatch[1];
              if (hasLabel === undefined) hasLabel = shortMatch[2].toLowerCase() === 'label';
              if (isPlus === undefined) isPlus = shortMatch[3].toLowerCase() === 'plus';
            }
          }
        }

        return { essenceId, bottleId, hasLabel, isPlus };
      };

      for (const it of requestedItems) {
        if (!it.productId && !it.kitDetails) continue;
        if ((it.productId && String(it.productId).startsWith('kit-')) || it.kitDetails) {
          const { essenceId, bottleId } = parseKitIdsFromItem(it);
          if (essenceId) productIdsToFetch.add(essenceId);
          if (bottleId) productIdsToFetch.add(bottleId);
        } else if (it.productId) {
          productIdsToFetch.add(it.productId);
        }
      }

      // Consulta en lote de todos los productos del carrito en una sola llamada SQL
      const fetchedProducts = productIdsToFetch.size > 0
        ? await tx.product.findMany({
            where: { id: { in: Array.from(productIdsToFetch) } },
            include: { category: true },
          })
        : [];
      const productMap = new Map(fetchedProducts.map((p) => [p.id, p]));

      // Acumulador de deducción de stock por producto (unifica múltiples items que compartan la misma esencia)
      const stockDeltas = new Map<string, number>();
      const halfDeltas = new Map<string, number>();

      for (const it of requestedItems) {
        const qty = Math.max(1, parseInt(it.quantity || 1, 10));
        const presentationStr = String(it.presentation || it.presentationName || '1 Onza').trim();
        const presLower = presentationStr.toLowerCase();

        // Si es un kit preparado de "Arma tu propio perfume"
        const isKitRequest =
          (it.productId && String(it.productId).startsWith('kit-')) ||
          Boolean(it.kitDetails) ||
          presLower.includes('arma tu propio perfume') ||
          String(it.productName || '').toLowerCase().includes('arma tu propio perfume');

        if (isKitRequest) {
          const parsedKit = parseKitIdsFromItem(it);
          const isPlus =
            typeof parsedKit.isPlus === 'boolean'
              ? parsedKit.isPlus
              : presLower.includes('plus') || presLower.includes('1.5');
          const hasLabel =
            typeof parsedKit.hasLabel === 'boolean'
              ? parsedKit.hasLabel
              : presLower.includes('sin etiqueta')
              ? false
              : true;

          let essenceProd = parsedKit.essenceId ? productMap.get(parsedKit.essenceId) : undefined;
          if (!essenceProd) {
            const cleanEssenceName = String(
              it.kitDetails?.essenceName || it.productName || it.name || ''
            )
              .replace(/^Arma tu propio perfume:\s*/i, '')
              .replace(/\s*\(Arma tu propio perfume[\s\S]*$/i, '')
              .replace(/\s*\|[\s\S]*$/, '')
              .trim();

            if (cleanEssenceName) {
              const foundByName = await tx.product.findFirst({
                where: {
                  id: { not: 'cmvfrqz7v0003jp08y8bmrnpz' },
                  OR: [
                    { officialName: { equals: cleanEssenceName, mode: 'insensitive' } },
                    { name: { equals: cleanEssenceName, mode: 'insensitive' } },
                  ],
                },
                include: { category: true },
              });
              if (foundByName) {
                essenceProd = foundByName;
                productMap.set(foundByName.id, foundByName);
              }
            }
          }

          if (!essenceProd) {
            throw new Error('La esencia seleccionada para Arma tu propio perfume ya no se encuentra disponible.');
          }

          const bottleProd = parsedKit.bottleId ? productMap.get(parsedKit.bottleId) : undefined;

          const targetProductId = essenceProd.id;
          const isBlackWeekKitPromo = isHalloweenSeasonActive() && isHalloweenPromoProduct(essenceProd);
          const isChristmasKitPromo = !isBlackWeekKitPromo && isChristmasKitPromoActive() && isChristmasKitEligibleEssence(essenceProd);
          const isActiveKitPromo = isBlackWeekKitPromo || isChristmasKitPromo;
          let baseKitPrice = isBlackWeekKitPromo
            ? BLACK_WEEK_KIT_BASE_PRICE
            : isChristmasKitPromo
              ? CHRISTMAS_KIT_BASE_PRICE
              : dynamicKitBasePrice;
          if (!isActiveKitPromo && essenceProd.finishedPerfumePrice != null) {
            baseKitPrice = Number(essenceProd.finishedPerfumePrice);
          }
          const effectiveExtraShotPrice = isBlackWeekKitPromo
            ? BLACK_WEEK_KIT_EXTRASHOT_ADDON
            : isChristmasKitPromo
              ? CHRISTMAS_KIT_EXTRASHOT_ADDON
              : dynamicExtraShotPrice;

          stockDeltas.set(essenceProd.id, (stockDeltas.get(essenceProd.id) || 0) + qty);
          if (isPlus) {
            halfDeltas.set(essenceProd.id, (halfDeltas.get(essenceProd.id) || 0) + qty);
          }
          if (bottleProd) {
            stockDeltas.set(bottleProd.id, (stockDeltas.get(bottleProd.id) || 0) + qty);
          }

          let kitUnitPrice = isPlus ? Number((baseKitPrice + effectiveExtraShotPrice).toFixed(2)) : baseKitPrice;
          let hasSpecialKitPrice = false;
          if (!isActiveKitPromo) {
            if (isPlus && (dbCustomer as any)?.specialKitPlusPrice != null && Number((dbCustomer as any).specialKitPlusPrice) > 0) {
              kitUnitPrice = Number(Number((dbCustomer as any).specialKitPlusPrice).toFixed(2));
              hasSpecialKitPrice = true;
            } else if (!isPlus && (dbCustomer as any)?.specialKitNormalPrice != null && Number((dbCustomer as any).specialKitNormalPrice) > 0) {
              kitUnitPrice = Number(Number((dbCustomer as any).specialKitNormalPrice).toFixed(2));
              hasSpecialKitPrice = true;
            }
          }
          if (!isActiveKitPromo && !hasSpecialKitPrice && dbCustomer?.tier) {
            let appliedPct = 0;
            if (dbCustomer.tier.name === 'Personalizado' && dbCustomer.customDiscountPct) {
              appliedPct = Number(dbCustomer.customDiscountPct);
            } else if (dbCustomer.tier.discountPct) {
              appliedPct = Number(dbCustomer.tier.discountPct);
            }
            if (appliedPct > 0) {
              const discountAmt = kitUnitPrice * (appliedPct / 100);
              kitUnitPrice = Number((kitUnitPrice - discountAmt).toFixed(2));
            }
          } else if (!isActiveKitPromo && !hasSpecialKitPrice && dbCustomer?.customDiscountPct && Number(dbCustomer.customDiscountPct) > 0) {
            const appliedPct = Number(dbCustomer.customDiscountPct);
            const discountAmt = kitUnitPrice * (appliedPct / 100);
            kitUnitPrice = Number((kitUnitPrice - discountAmt).toFixed(2));
          }
          const lineTotal = Number((kitUnitPrice * qty).toFixed(2));
          verifiedSubtotal += lineTotal;

          const essenceDisplayName = essenceProd.officialName?.trim() || essenceProd.name;
          const bottleDisplayName =
            String(
              it.kitDetails?.bottleName ||
              it.selectedBottle?.name ||
              bottleProd?.name ||
              bottleProd?.officialName ||
              ''
            ).trim() ||
            (presentationStr.match(/(?:Frasco|Bote):\s*([^|•)\]]+)/i)?.[1]?.trim() || 'Bote Rey Luis 100ml Rosca');
          const bottlePuesto =
            String(it.kitDetails?.bottlePuesto || bottleProd?.puesto || '').trim() ||
            (presentationStr.match(/\[([A-Z0-9-]+)\]/)?.[1]?.trim() || 'B6');
          const labelDisplay = hasLabel ? 'Con etiqueta' : 'Sin etiqueta';
          const formulaDisplay = isPlus
            ? 'Arma tu propio perfume PLUS (1.5 oz)'
            : 'Arma tu propio perfume (1 oz)';
          const fullKitPresentation = `${formulaDisplay} | Frasco: ${bottleDisplayName} [${bottlePuesto}] | ${labelDisplay}`;

          verifiedItems.push({
            productId: targetProductId,
            productName: `Arma tu propio perfume: ${essenceDisplayName}`,
            presentation: fullKitPresentation,
            unitPrice: kitUnitPrice,
            quantity: qty,
            total: lineTotal,
          });
          continue;
        }

        if (!it.productId) continue;

        const prod = productMap.get(it.productId);
        if (!prod) {
          throw new Error(`El producto solicitado ya no se encuentra disponible.`);
        }

        // Determinar precio unitario legítimo según categoría, presentación y precios especiales del cliente
        let legitimateUnitPrice = Number(prod.price || 0);
        const catName = prod.category?.name || '';
        const prodNameLower = prod.name.toLowerCase();
        const isNonEssenceOrLitro =
          prodNameLower.includes('litro') ||
          presLower.includes('litro') ||
          prodNameLower.includes('alcohol');
        const isEssence =
          !isNonEssenceOrLitro &&
          (catName === 'Esencias para Perfume' || catName === 'Esencias & Fragancias' || prod.unit === 'Onza' || !catName);
        const isBottle = !isEssence && (catName === 'Botes' || catName === 'Botes & Envases' || catName === 'Envases & Botes' || prodNameLower.includes('bote') || prodNameLower.includes('frasco'));

        const isHalfOunce = isEssence && (presLower.includes('media') || presLower.includes('½') || presLower.includes('half'));
        const isHalloweenPromo = isEssence && isHalloweenPromoProduct(prod);
        const isChristmasEssencePromo = !isHalloweenSeasonActive() && isEssence && !isHalfOunce && isChristmasEssencePromoProduct(prod);
        const isFixedEssence = isEssence && isFixedPriceEssence(prod);

        if (isHalloweenPromo) {
          legitimateUnitPrice = isHalfOunce ? HALLOWEEN_PROMO_PRICE_HALF_OZ : HALLOWEEN_PROMO_PRICE_1OZ;
        } else if (isChristmasEssencePromo) {
          const specialPrice =
            dbCustomer?.specialEssencePrice != null && Number(dbCustomer.specialEssencePrice) > 0
              ? Number(Number(dbCustomer.specialEssencePrice).toFixed(2))
              : null;
          legitimateUnitPrice =
            specialPrice != null && specialPrice < CHRISTMAS_ESSENCE_PROMO_PRICE_1OZ
              ? specialPrice
              : CHRISTMAS_ESSENCE_PROMO_PRICE_1OZ;
        } else if (isFixedEssence) {
          legitimateUnitPrice = isHalfOunce
            ? (prod.priceHalfOunce != null ? Number(prod.priceHalfOunce) : Number((Number(prod.price) / 2).toFixed(2)))
            : Number(prod.price);
        } else {
          let hasSpecialFixedPrice = false;
          if (isEssence) {
            if (isHalfOunce) {
              if ((dbCustomer as any)?.specialHalfEssencePrice) {
                legitimateUnitPrice = Number((dbCustomer as any).specialHalfEssencePrice);
                hasSpecialFixedPrice = true;
              } else {
                legitimateUnitPrice = prod.priceHalfOunce != null ? Number(prod.priceHalfOunce) : 1.90;
              }
            } else if (dbCustomer?.specialEssencePrice) {
              legitimateUnitPrice = Number(dbCustomer.specialEssencePrice);
              hasSpecialFixedPrice = true;
            }
          } else if (isBottle && dbCustomer?.specialBottlePrice) {
            legitimateUnitPrice = Number(dbCustomer.specialBottlePrice);
            hasSpecialFixedPrice = true;
          }

          // Aplicar descuento por nivel VIP solo si el cliente NO tiene ya un precio fijo especial ($3.50 / $3.25)
          const activeCategoryTier = hasSpecialFixedPrice
            ? null
            : isEssence
            ? dbCustomer?.tier
            : isBottle
            ? dbCustomer?.bottleTier
            : dbCustomer?.suppliesTier;
          const activeCategoryCustomPct = hasSpecialFixedPrice
            ? null
            : isEssence
            ? dbCustomer?.customDiscountPct
            : isBottle
            ? dbCustomer?.bottleCustomDiscountPct
            : dbCustomer?.suppliesCustomDiscountPct;

          if (activeCategoryTier) {
            let appliedPct = 0;
            if (activeCategoryTier.name === 'Personalizado' && activeCategoryCustomPct) {
              appliedPct = Number(activeCategoryCustomPct);
            } else if (activeCategoryTier.discountPct) {
              appliedPct = Number(activeCategoryTier.discountPct);
            }
            if (appliedPct > 0) {
              const discountAmt = legitimateUnitPrice * (appliedPct / 100);
              legitimateUnitPrice = Number((legitimateUnitPrice - discountAmt).toFixed(2));
            }
          } else if (activeCategoryCustomPct && Number(activeCategoryCustomPct) > 0) {
            const appliedPct = Number(activeCategoryCustomPct);
            const discountAmt = legitimateUnitPrice * (appliedPct / 100);
            legitimateUnitPrice = Number((legitimateUnitPrice - discountAmt).toFixed(2));
          }
        }

        const lineTotal = Number((legitimateUnitPrice * qty).toFixed(2));
        verifiedSubtotal += lineTotal;

        // Descontar existencias: acumular en stockDeltas para ejecución atómica (solo esencias en ½ onza descuentan de stockHalf)
        const isHalfLine = isHalfOunce;
        if (isHalfLine) {
          halfDeltas.set(prod.id, (halfDeltas.get(prod.id) || 0) + qty);
        } else {
          stockDeltas.set(prod.id, (stockDeltas.get(prod.id) || 0) + qty);
        }

        verifiedItems.push({
          productId: prod.id,
          productName: prod.officialName?.trim() || prod.name,
          presentation: presentationStr,
          unitPrice: legitimateUnitPrice,
          quantity: qty,
          total: lineTotal,
        });
      }

      // 2. Control estricto anti-overselling y descuento atómico de existencias en PostgreSQL (REQ-DB-02)
      // IMPORTANTE: Para pagos con TARJETA (CARD), solo se valida la existencia aquí; el descuento real de stock ocurre únicamente cuando Wompi confirma el pago (COMPLETED).
      const isCardCheckoutAttempt = String(paymentMethod || '').toUpperCase() === 'CARD';

      for (const [prodId, deductQty] of stockDeltas.entries()) {
        const prod = productMap.get(prodId);
        const prodName = prod?.officialName?.trim() || prod?.name || 'Producto';

        if (isCardCheckoutAttempt) {
          if (!prod || prod.stock < deductQty) {
            throw new Error(`INSUFFICIENT_STOCK: Inventario insuficiente para "${prodName}".`);
          }
          continue;
        }

        const updatedRows: Array<{ stock: number }> = await tx.$queryRaw`
          UPDATE "Product"
          SET "stock" = "stock" - ${deductQty},
              "updatedAt" = NOW()
          WHERE "id" = ${prodId} AND "stock" >= ${deductQty}
          RETURNING "stock"
        `;

        if (!updatedRows || updatedRows.length === 0) {
          throw new Error(`INSUFFICIENT_STOCK: Inventario insuficiente para "${prodName}".`);
        }

        const newStock = updatedRows[0].stock;
        await tx.stockMovement.create({
          data: {
            productId: prodId,
            type: 'OUT_SALE',
            quantity: deductQty,
            previousStock: newStock + deductQty,
            newStock,
            reference: `Pedido Web #${orderNumber || 'Pendiente'}`,
            notes: `Venta Ecommerce (${paymentMethod})`,
            userName: cleanCustomerName,
          }
        });
      }

      for (const [prodId, deductHalf] of halfDeltas.entries()) {
        const prod = productMap.get(prodId);
        const prodName = prod?.officialName?.trim() || prod?.name || 'Producto';

        if (isCardCheckoutAttempt) {
          if (!prod || ((prod as any).stockHalf ?? 0) < deductHalf) {
            throw new Error(`INSUFFICIENT_STOCK: Inventario de ½ onza insuficiente para "${prodName}".`);
          }
          continue;
        }

        const rows: Array<{ stockHalf: number }> = await tx.$queryRaw`
          UPDATE "Product"
          SET "stockHalf" = "stockHalf" - ${deductHalf},
              "updatedAt" = NOW()
          WHERE "id" = ${prodId} AND "stockHalf" >= ${deductHalf}
          RETURNING "stockHalf"
        `;
        if (!rows || rows.length === 0) {
          throw new Error(`INSUFFICIENT_STOCK: Inventario de ½ onza insuficiente para "${prodName}".`);
        }

        const newStockHalf = rows[0].stockHalf;
        await tx.stockMovement.create({
          data: {
            productId: prodId,
            type: 'OUT_SALE',
            quantity: deductHalf,
            previousStock: newStockHalf + deductHalf,
            newStock: newStockHalf,
            reference: `Pedido Web #${orderNumber || 'Pendiente'}`,
            notes: `½ Onza • Venta Ecommerce (${paymentMethod})`,
            userName: cleanCustomerName,
          }
        });
      }

      verifiedSubtotal = Number(verifiedSubtotal.toFixed(2));

      // Determinar costo de envío legítimo en el servidor
      const isRetiro = (cleanDeliveryReference && cleanDeliveryReference.includes('Retiro')) ||
                       (cleanShippingAddress && cleanShippingAddress.includes('Retiro')) ||
                       (cleanNotes && cleanNotes.includes('Retiro'));
      const verifiedShippingCost = isRetiro ? 0.00 : 2.90;
      const verifiedTotal = Number((verifiedSubtotal + verifiedShippingCost).toFixed(2));

      // 3. Garantizar folio único WEB-YYMMDD-L9999 en la base de datos antes de crear la orden
      const generateWebOrderNumber = () => {
        const svDateParts = new Intl.DateTimeFormat('en-CA', {
          timeZone: 'America/El_Salvador',
          year: '2-digit',
          month: '2-digit',
          day: '2-digit',
        }).formatToParts(new Date());
        const yy = svDateParts.find((p) => p.type === 'year')?.value || '26';
        const mm = svDateParts.find((p) => p.type === 'month')?.value || '01';
        const dd = svDateParts.find((p) => p.type === 'day')?.value || '01';
        const letter = String.fromCharCode(65 + Math.floor(Math.random() * 26));
        const digits4 = String(Math.floor(Math.random() * 10000)).padStart(4, '0');
        return `WEB-${yy}${mm}${dd}-${letter}${digits4}`;
      };

      if (!orderNumber) {
        orderNumber = generateWebOrderNumber();
      }
      for (let attempt = 0; attempt < 15; attempt++) {
        const existingWeb = await tx.ecommerceOrder.findUnique({
          where: { orderNumber },
          select: { id: true },
        });
        if (!existingWeb) break;
        orderNumber = generateWebOrderNumber();
      }

      // Crear la orden oficial de ecommerce con los precios y totales verificados
      return await tx.ecommerceOrder.create({
        data: {
          orderNumber,
          customerId: resolvedCustomerId || null,
          customerName: cleanCustomerName,
          customerEmail: cleanCustomerEmail || null,
          customerPhone: cleanCustomerPhone,
          department: cleanDepartment,
          municipality: cleanMunicipality,
          shippingAddress: cleanShippingAddress,
          deliveryReference: cleanDeliveryReference,
          subtotal: verifiedSubtotal,
          shippingCost: verifiedShippingCost,
          total: verifiedTotal,
          paymentMethod: paymentMethod || 'CASH',
          paymentStatus: 'PENDING',
          orderStatus: 'NUEVO',
          notes: cleanNotes,
          items: {
            create: verifiedItems.map((it) => ({
              productId: it.productId,
              productName: it.productName,
              presentation: it.presentation,
              unitPrice: it.unitPrice,
              quantity: it.quantity,
              total: it.total,
            })),
          },
        },
        include: {
          items: {
            include: {
              product: true,
            },
          },
          customer: true,
        },
      });
    }, {
      maxWait: 10000, // Tiempo máximo para obtener conexión del pool (10s)
      timeout: 20000, // Tiempo máximo de ejecución para carritos con múltiples productos (20s)
    });

    // Enviar confirmación por correo en segundo plano (after) sin bloquear ni demorar la respuesta al cliente
    if (newOrder.customerEmail && (newOrder.paymentMethod === 'CASH' || newOrder.paymentMethod === 'TRANSFER')) {
      const emailPayload = {
        orderNumber: newOrder.orderNumber,
        customerName: newOrder.customerName,
        customerEmail: newOrder.customerEmail,
        customerPhone: newOrder.customerPhone,
        department: newOrder.department,
        municipality: newOrder.municipality,
        shippingAddress: newOrder.shippingAddress,
        deliveryReference: newOrder.deliveryReference,
        subtotal: Number(newOrder.subtotal || 0),
        shippingCost: Number(newOrder.shippingCost || 0),
        total: Number(newOrder.total || 0),
        paymentMethod: newOrder.paymentMethod,
        paymentStatus: newOrder.paymentStatus,
        items: (newOrder.items || []).map((it) => {
          const prod = (it as any).product;
          const officialName = prod?.officialName?.trim();
          const isKitItem =
            String(it.productName || '').toLowerCase().includes('arma tu propio perfume') ||
            String(it.presentation || '').toLowerCase().includes('arma tu propio perfume');
          const displayName = isKitItem
            ? (String(it.productName || '').toLowerCase().includes('arma tu propio perfume')
                ? it.productName
                : `Arma tu propio perfume: ${officialName || prod?.name || it.productName}`)
            : (officialName || it.productName);
          const isEssence = isKitItem ||
                            String(it.presentation || '').toLowerCase().includes('onza') ||
                            Boolean(prod?.name && prod?.name !== officialName);
          const inspired = isEssence && prod ? getInspiracionPerfumeName(prod) : null;
          return {
            productName: displayName,
            inspiredBy: inspired,
            presentation: it.presentation,
            quantity: it.quantity,
            unitPrice: Number(it.unitPrice || 0),
            total: Number(it.total || 0),
          };
        }),
      };

      try {
        after(async () => {
          try {
            await sendOrderConfirmationEmail(emailPayload);
          } catch (err) {
            console.error('Error enviando correo de confirmación de pedido (POST after):', err);
          }
        });
      } catch {
        sendOrderConfirmationEmail(emailPayload).catch((err) =>
          console.error('Error enviando correo de confirmación de pedido (POST fallback):', err)
        );
      }
    }

    return NextResponse.json({ success: true, order: newOrder });
  } catch (error: any) {
    console.error('Error creating ecommerce order:', error);
    const isInsufficientStock = String(error?.message || '').includes('INSUFFICIENT_STOCK');
    const status = isInsufficientStock ? 409 : 400;
    return NextResponse.json({ success: false, error: error.message }, { status });
  }
}
