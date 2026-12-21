import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { validateWompiWebhookAsync } from '@/lib/wompi';
import { sendOrderConfirmationEmail } from '@/lib/orderEmailService';
import { getInspiracionPerfumeName } from '@/lib/perfumeNames';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const hashHeader = request.headers.get('wompi_hash');

    // SEC-03: Validar autenticidad de la notificación OBLIGATORIAMENTE con el header wompi_hash
    if (!hashHeader) {
      console.warn('⚠️ Webhook de Wompi descartado: encabezado wompi_hash ausente');
      return NextResponse.json({ success: false, error: 'Firma requerida' }, { status: 401 });
    }

    const isValid = await validateWompiWebhookAsync(rawBody, hashHeader);
    if (!isValid) {
      console.warn('⚠️ Webhook de Wompi descartado por firma inválida');
      return NextResponse.json({ success: false, error: 'Firma inválida' }, { status: 401 });
    }

    const payload = JSON.parse(rawBody);
    const {
      IdTransaccion,
      ResultadoTransaccion,
      CodigoAutorizacion,
      Monto,
      EnlacePago,
      EsProductiva
    } = payload;

    const orderNumber = EnlacePago?.IdentificadorEnlaceComercio;
    const isApproved = ResultadoTransaccion === 'ExitosaAprobada';

    console.log(`💳 Webhook Wompi recibido: Orden=${orderNumber} Resultado=${ResultadoTransaccion} Tx=${IdTransaccion} Real=${EsProductiva}`);

    if (orderNumber && isApproved) {
      // 1A. Sincronizar enlace en public.aromaniak_wompi_enlaces (Módulo de Caja POS Aromaniak)
      try {
        await prisma.$executeRawUnsafe(
          `UPDATE public.aromaniak_wompi_enlaces
           SET estado = 'PAGADO',
               transaccion_id = $1,
               codigo_autorizacion = $2,
               fecha_pago = NOW(),
               updated_at = NOW()
           WHERE referencia = $3 OR (id_enlace IS NOT NULL AND id_enlace = $4)`,
          IdTransaccion ? String(IdTransaccion) : null,
          CodigoAutorizacion ? String(CodigoAutorizacion) : null,
          orderNumber,
          EnlacePago?.IdEnlace ? Number(EnlacePago.IdEnlace) : null
        );
      } catch (aroErr) {
        console.error('Error actualizando aromaniak_wompi_enlaces en webhook:', aroErr);
      }

      // 1B. Sincronizar enlace en public.wompi_enlaces si corresponde al módulo KÖDE
      try {
        const { queryKode } = await import('@/lib/kodeDb');
        const updateKodeRes = await queryKode(
          `UPDATE public.wompi_enlaces
           SET estado = 'PAGADO',
               transaccion_id = $1,
               codigo_autorizacion = $2,
               fecha_pago = NOW(),
               updated_at = NOW()
           WHERE referencia = $3 OR (id_enlace IS NOT NULL AND id_enlace = $4)
           RETURNING id, referencia, estado, codigo_autorizacion`,
          [
            IdTransaccion ? String(IdTransaccion) : null,
            CodigoAutorizacion ? String(CodigoAutorizacion) : null,
            orderNumber,
            EnlacePago?.IdEnlace ? Number(EnlacePago.IdEnlace) : null,
          ]
        );

        if (updateKodeRes.rowCount && updateKodeRes.rowCount > 0) {
          console.log(`✅ Enlace KÖDE actualizado a PAGADO: ${orderNumber} (Auto: ${CodigoAutorizacion})`);
        }
      } catch (kodeErr) {
        console.error('Error actualizando wompi_enlaces en webhook:', kodeErr);
      }

      // 2. Buscar si corresponde a un pedido de ecommerce
      const order = await prisma.ecommerceOrder.findFirst({
        where: { orderNumber },
      });

      if (order) {
        // SEC-08: Control de idempotencia ante reintentos de red de Wompi
        const cleanWebhookTxId = IdTransaccion ? String(IdTransaccion).trim() : '';
        const alreadyHasTx = cleanWebhookTxId.length >= 4 && order.notes?.includes(cleanWebhookTxId);
        if (order.paymentStatus === 'COMPLETED' || alreadyHasTx) {
          if (order.orderStatus === 'CANCELADO') {
            await prisma.ecommerceOrder.update({
              where: { id: order.id },
              data: {
                orderStatus: 'NUEVO',
                notes: [
                  order.notes,
                  `[Reactivado automáticamente a NUEVO tras confirmación Wompi Tx: ${IdTransaccion || 'N/A'}]`,
                ].filter(Boolean).join(' '),
              },
            });
          }
          console.log(`ℹ️ Webhook Wompi: Orden ${orderNumber} ya fue procesada anteriormente. Respuesta idempotente.`);
          return NextResponse.json({ success: true, message: 'Transacción ya procesada' });
        }

        // Bloqueo Anti-Replay (Unicidad 1 a 1 en Base de Datos)
        if (cleanWebhookTxId.length >= 4) {
          const replayOrder = await prisma.ecommerceOrder.findFirst({
            where: {
              id: { not: order.id },
              notes: { contains: cleanWebhookTxId },
            },
            select: { id: true, orderNumber: true },
          });
          if (replayOrder) {
            console.error(`🚨 ALERTA ANTI-REPLAY WEBHOOK: IdTransaccion ${cleanWebhookTxId} ya está asignado a la orden ${replayOrder.orderNumber}`);
            return NextResponse.json({ success: false, error: 'Transacción ya utilizada en otro pedido' }, { status: 409 });
          }
        }

        // SEC-FINANCIAL: Validar que el monto cobrado por Wompi coincida con el total de la orden
        if (Monto !== undefined && Monto !== null) {
          const paid = Number(Monto);
          const expected = Number(order.total);
          if (paid < expected - 0.05) {
            console.error(`🚨 ALERTA FINANCIERA: Monto recibido en Wompi ($${paid}) es menor al esperado ($${expected}) para orden ${orderNumber}`);
            await prisma.ecommerceOrder.update({
              where: { id: order.id },
              data: {
                notes: [
                  order.notes,
                  `[ALERTA PAGO PARCIAL/DISCREPANCIA: Pagado $${paid} de esperado $${expected} - Tx: ${IdTransaccion}]`,
                ].filter(Boolean).join(' '),
              },
            });
            return NextResponse.json({ success: false, error: 'Monto insuficiente' }, { status: 400 });
          }
        }

        // Actualizar pedido a PAGADO (y reactivarlo a NUEVO si había sido marcado como CANCELADO por abandono previo)
        const wasCancelled = order.orderStatus === 'CANCELADO';
        const paidOrder = await prisma.ecommerceOrder.update({
          where: { id: order.id },
          data: {
            paymentStatus: 'COMPLETED',
            ...(wasCancelled ? { orderStatus: 'NUEVO' } : {}),
            notes: [
              order.notes,
              wasCancelled
                ? `[Reactivado automáticamente a NUEVO tras pago aprobado Wompi Tx: ${IdTransaccion || 'N/A'} - Cod: ${CodigoAutorizacion || 'N/A'}]`
                : `[Pago Aprobado Wompi Tx: ${IdTransaccion || 'N/A'} - Cod: ${CodigoAutorizacion || 'N/A'}]`,
            ].filter(Boolean).join(' '),
          },
          include: {
            items: {
              include: {
                product: true,
              },
            },
          },
        });

        // ====== DEDUCCIÓN DE KARDEX (SOLO SI NO SE DESCONTÓ AL CREAR EL PEDIDO) ======
        const existingDeductions = await prisma.stockMovement.count({
          where: {
            OR: [
              { reference: { contains: paidOrder.orderNumber } },
              { notes: { contains: paidOrder.orderNumber } },
            ],
          },
        });

        if (existingDeductions === 0 && paidOrder.items && paidOrder.items.length > 0) {
          const productIds = Array.from(new Set(paidOrder.items.map(it => it.productId).filter(Boolean)));
          
          if (productIds.length > 0) {
            const dbProducts = await prisma.product.findMany({
              where: { id: { in: productIds } }
            });
            const productMap = new Map(dbProducts.map(p => [p.id, p]));
            
            const stockDeltas = new Map();
            const halfDeltas = new Map();
            
            for (const it of paidOrder.items) {
              if (!it.productId) continue;
              const prod = productMap.get(it.productId);
              if (!prod) continue;

              const presLower = String(it.presentation || '').toLowerCase();
              const prodNameLower = String(it.productName || prod.name || '').toLowerCase();
              const isNonEssenceOrLitro =
                prodNameLower.includes('litro') ||
                presLower.includes('litro') ||
                prodNameLower.includes('alcohol') ||
                prod.unit !== 'Onza';
              const isKit =
                presLower.includes('arma tu propio perfume') ||
                prodNameLower.includes('arma tu propio perfume');
              const isKitPlus = isKit && (presLower.includes('plus') || presLower.includes('1.5'));
              const isHalfOz = !isKit && !isNonEssenceOrLitro && (presLower.includes('½') || presLower.includes('media'));
              const qty = Number(it.quantity || 0);
              
              if (isKit) {
                stockDeltas.set(prod.id, (stockDeltas.get(prod.id) || 0) + qty);
                if (isKitPlus) {
                  halfDeltas.set(prod.id, (halfDeltas.get(prod.id) || 0) + qty);
                }
              } else if (isHalfOz) {
                halfDeltas.set(prod.id, (halfDeltas.get(prod.id) || 0) + qty);
              } else {
                stockDeltas.set(prod.id, (stockDeltas.get(prod.id) || 0) + qty);
              }
            }

            // Ejecutar descuentos en Prisma
            for (const [prodId, deduct] of stockDeltas.entries()) {
               await prisma.product.update({
                 where: { id: prodId },
                 data: { stock: { decrement: deduct } }
               });
               const p = await prisma.product.findUnique({ where: { id: prodId }});
               if (p) {
                 await prisma.stockMovement.create({
                   data: {
                     productId: prodId,
                     type: 'OUT_SALE',
                     quantity: deduct,
                     previousStock: p.stock + deduct,
                     newStock: p.stock,
                     reference: `Web ${paidOrder.orderNumber}`,
                     notes: `Venta E-Commerce Webhook Wompi Tx: ${IdTransaccion}`
                   }
                 });
               }
            }
            
            for (const [prodId, deduct] of halfDeltas.entries()) {
               await prisma.product.update({
                 where: { id: prodId },
                 data: { stockHalf: { decrement: deduct } }
               });
               const p = await prisma.product.findUnique({ where: { id: prodId }});
               if (p) {
                 await prisma.stockMovement.create({
                   data: {
                     productId: prodId,
                     type: 'OUT_SALE',
                     quantity: deduct,
                     previousStock: p.stockHalf + deduct,
                     newStock: p.stockHalf,
                     reference: `Web ${paidOrder.orderNumber} (Media Onza)`,
                     notes: `Venta E-Commerce Webhook Wompi Tx: ${IdTransaccion}`
                   }
                 });
               }
            }
          }
        }
        // ==========================================

        // Enviar correo de confirmación de pago
        if (paidOrder.customerEmail) {
          try {
            await sendOrderConfirmationEmail({
              orderNumber: paidOrder.orderNumber,
              customerName: paidOrder.customerName,
              customerEmail: paidOrder.customerEmail,
              customerPhone: paidOrder.customerPhone,
              department: paidOrder.department,
              municipality: paidOrder.municipality,
              shippingAddress: paidOrder.shippingAddress,
              deliveryReference: paidOrder.deliveryReference,
              subtotal: Number(paidOrder.subtotal || 0),
              shippingCost: Number(paidOrder.shippingCost || 0),
              total: Number(paidOrder.total || 0),
              paymentMethod: 'CARD',
              paymentStatus: 'COMPLETED',
              items: (paidOrder.items || []).map((it) => {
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
            console.error('Error enviando correo Wompi:', err);
          }
        }
      }
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error procesando Webhook Wompi:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
