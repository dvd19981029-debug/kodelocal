import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyStaffRequest } from '@/lib/customerAuthToken';
import { resolveElSalvadorCoords } from '@/lib/elSalvadorGeo';

export const dynamic = 'force-dynamic';

export interface LiveSaleOrderDto {
  id: string;
  orderNumber: string;
  channel: 'ONLINE' | 'POS';
  isDomicilio: boolean;
  isStoreWalkIn: boolean;
  createdAt: string;
  timeLabel: string;
  customerName: string;
  department: string;
  municipality: string;
  deptCode: number;
  locationLabel: string;
  lat: number;
  lng: number;
  nx: number;
  ny: number;
  paymentMethod: string;
  orderStatus: string;
  itemsCount: number;
  ouncesCount: number;
  itemsPreview: string;
  total: number;
  cost: number;
  profit: number;
  marginPct: number;
}

export interface LiveSaleHotspotDto {
  key: string;
  locationLabel: string;
  department: string;
  municipality: string;
  deptCode: number;
  isStoreWalkIn: boolean;
  lat: number;
  lng: number;
  nx: number;
  ny: number;
  ordersCount: number;
  onlineCount: number;
  posCount: number;
  totalSales: number;
  totalProfit: number;
  latestOrderNumber: string;
  latestTimeLabel: string;
}

function cleanPreviewItemName(rawName: string, rawPres?: string | null): string {
  const trimmed = (rawName || 'Producto').trim();
  const lower = trimmed.toLowerCase();
  const pres = (rawPres || '').trim();
  const presLower = pres.toLowerCase();

  if (lower.includes('arma tu propio perfume') || presLower.includes('arma tu propio perfume')) {
    const baseFrag = trimmed
      .replace(/Arma tu propio perfume:\s*/i, '')
      .replace(/Arma tu propio perfume/i, '')
      .split('•')[0]
      .replace(/\s*\([^)]*\).*$/, '')
      .trim();
    const isPlus = lower.includes('plus') || lower.includes('1.5') || presLower.includes('plus') || presLower.includes('1.5');
    return `Kit 100ml: ${baseFrag || 'Personalizado'}${isPlus ? ' (PLUS)' : ''}`;
  }

  // Limpiar descripciones largas (ej. Caja Edición Fiestas)
  const shortBase = trimmed.split('(')[0].split('.')[0].trim();
  if (presLower.includes('½') || presLower.includes('0.5') || presLower.includes('media') || lower.includes('½')) {
    return `${shortBase} (½ Oz)`;
  }
  if (presLower.includes('10ml') || lower.includes('10ml')) {
    return `${shortBase} (10ml)`;
  }
  if (presLower.includes('onza') || presLower.includes('1 oz')) {
    return `${shortBase} (1 Oz)`;
  }
  return shortBase.length > 34 ? `${shortBase.slice(0, 32)}…` : shortBase;
}

let cachedLiveProducts: { ts: number; data: any[] } | null = null;
const LIVE_PRODUCTS_TTL_MS = 90_000;

function getPeriodRange(period: string): { gte: Date; lt?: Date } {
  const productionStart = new Date('2026-10-14T00:00:00-06:00');
  const now = new Date();
  const svDateStr = now.toLocaleDateString('en-CA', { timeZone: 'America/El_Salvador' });
  const [year, month] = svDateStr.split('-');

  if (period === 'ayer') {
    const todayStart = new Date(`${svDateStr}T00:00:00-06:00`);
    const yesterdayStart = new Date(todayStart.getTime() - 24 * 60 * 60 * 1000);
    return {
      gte: yesterdayStart < productionStart ? productionStart : yesterdayStart,
      lt: todayStart,
    };
  }

  let start = productionStart;
  if (period === 'hoy') {
    start = new Date(`${svDateStr}T00:00:00-06:00`);
  } else if (period === '7d') {
    start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  } else if (period === 'mes') {
    start = new Date(`${year}-${month}-01T00:00:00-06:00`);
  } else if (period === 'anio') {
    start = new Date(`${year}-01-01T00:00:00-06:00`);
  }

  return { gte: start < productionStart ? productionStart : start };
}

export async function GET(request: Request) {
  try {
    const { authorized } = verifyStaffRequest(request);
    if (!authorized) {
      return NextResponse.json(
        { success: false, error: 'No autorizado. Se requiere sesión activa de gerencia/personal.' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const period = (searchParams.get('period') || 'hoy') as 'hoy' | 'ayer' | '7d' | 'mes' | 'anio' | 'todo';

    const now = new Date();
    const svDateStr = now.toLocaleDateString('en-CA', { timeZone: 'America/El_Salvador' });
    const periodRange = getPeriodRange(period);

    const productsPromise =
      cachedLiveProducts && Date.now() - cachedLiveProducts.ts < LIVE_PRODUCTS_TTL_MS
        ? Promise.resolve(cachedLiveProducts.data)
        : prisma.product
            .findMany({
              select: {
                id: true,
                name: true,
                officialName: true,
                unit: true,
                price: true,
                cost: true,
                category: { select: { name: true } },
              },
            })
            .then((rows) => {
              cachedLiveProducts = { ts: Date.now(), data: rows };
              return rows;
            });

    const [orders, sales, products] = await Promise.all([
      prisma.ecommerceOrder.findMany({
        where: { createdAt: periodRange },
        include: {
          items: true,
          customer: {
            select: {
              name: true,
              department: true,
              municipality: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.sale.findMany({
        where: { createdAt: periodRange },
        include: {
          items: true,
          customer: {
            select: {
              name: true,
              department: true,
              municipality: true,
              address: true,
            },
          },
          shipments: {
            select: {
              department: true,
              municipality: true,
              address: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      productsPromise,
    ]);

    // Mapas de costos reales por producto y catálogo de botes para kits "Arma tu propio perfume"
    const productCostMap = new Map<string, number>();
    const bottleCostEntries: Array<{ normName: string; cost: number }> = [];

    products.forEach((p) => {
      if (p.id === 'ENVIO-DOM' || (p.unit || '').toLowerCase() === 'servicio') return;
      const rawCost = Number(p.cost || 0);
      const isEssence =
        p.id.startsWith('esencia') ||
        (p.unit || '').toLowerCase() === 'onza' ||
        (p.category?.name || '').toLowerCase().includes('esencia');

      let resolvedCost = rawCost;
      if (resolvedCost <= 0) {
        if (p.id === 'alcohol-perfumero-fijador-1l') {
          resolvedCost = 2.15;
        } else if (isEssence) {
          resolvedCost = 1.95;
        } else {
          resolvedCost = Number(p.price || 0) * 0.45;
        }
      }

      productCostMap.set(p.id, resolvedCost);
      productCostMap.set(p.name.toLowerCase().trim(), resolvedCost);
      if (p.officialName) {
        productCostMap.set(p.officialName.toLowerCase().trim(), resolvedCost);
      }

      const isBottle =
        p.id.startsWith('bote-') ||
        (p.category?.name || '').toLowerCase() === 'botes' ||
        p.name.toLowerCase().startsWith('bote ');
      if (isBottle && resolvedCost > 0) {
        bottleCostEntries.push({
          normName: p.name.toLowerCase().replace(/\s+/g, ' ').trim(),
          cost: resolvedCost,
        });
      }
    });

    // 1. Filtrar órdenes válidas del día sin duplicar pedidos web facturados en POS
    const validOrders = orders.filter(
      (o) => o.orderStatus !== 'CANCELADO' && (o.paymentMethod !== 'CARD' || o.paymentStatus === 'COMPLETED')
    );
    const ecomOrderNumbers = new Set(validOrders.map((o) => o.orderNumber));
    const ecomSaleIds = new Set(validOrders.map((o) => o.saleId).filter((id): id is string => Boolean(id)));

    const validSales = sales.filter((s) => {
      const st = String(s.orderStatus || '').toUpperCase();
      if (st === 'CANCELADO' || st === 'CANCELLED' || st === 'ANULADA') return false;
      if (ecomOrderNumbers.has(s.saleNumber) || ecomSaleIds.has(s.id)) return false;
      return true;
    });

    const computeItemsMetrics = (
      rawItems: Array<{
        productId?: string | null;
        productName: string;
        presentation?: string | null;
        unit?: string | null;
        quantity: number;
        total: unknown;
      }>,
      extraShippingCost: number
    ) => {
      let cogs = 0;
      let shippingLineTotal = 0;
      let itemsCount = 0;
      let ouncesCount = 0;
      const previewNames: string[] = [];

      rawItems.forEach((it) => {
        const rawName = it.productName || 'Producto';
        const rawLower = rawName.toLowerCase();
        const presRaw = String(it.presentation || it.unit || '');
        const presLower = presRaw.toLowerCase();
        const qty = Math.max(1, Number(it.quantity || 1));
        const rev = Number(it.total || 0);

        // Cargo de envío: costo passthrough de courier (no infla utilidad falsa)
        if (
          it.productId === 'ENVIO-DOM' ||
          presLower === 'servicio' ||
          rawLower.includes('servicio de envío') ||
          rawLower.includes('envío a domicilio')
        ) {
          shippingLineTotal += rev;
          cogs += rev;
          return;
        }

        itemsCount += qty;
        if (previewNames.length < 2) {
          const cleanLabel = cleanPreviewItemName(rawName, presRaw);
          previewNames.push(qty > 1 ? `${qty}× ${cleanLabel}` : cleanLabel);
        }

        const combinedLower = `${rawLower} ${presLower}`;

        // Caso A: Kit 100ml "Arma tu propio perfume"
        if (combinedLower.includes('arma tu propio perfume')) {
          const isPlus = combinedLower.includes('plus') || combinedLower.includes('1.5');
          const ozPerKit = isPlus ? 1.5 : 1.0;
          ouncesCount += ozPerKit * qty;

          const essenceCost = (it.productId && productCostMap.get(it.productId)) || 1.95;
          const matchedBottle = bottleCostEntries.find((b) => combinedLower.includes(b.normName));
          const bottleCost = matchedBottle ? matchedBottle.cost : 0.65;
          const alcoholAndSticker = 0.16 + (combinedLower.includes('con etiqueta') ? 0.05 : 0);

          cogs += qty * (ozPerKit * essenceCost + bottleCost + alcoholAndSticker);
          return;
        }

        const cleanName = rawName.replace(/\s*\([^)]*\)/g, '').trim();
        const nameLower = cleanName.toLowerCase();
        const pid = String(it.productId || '').toLowerCase();

        const isNonEssence =
          nameLower.includes('litro') ||
          presLower.includes('litro') ||
          rawLower.includes('litro') ||
          nameLower.includes('alcohol') ||
          nameLower.includes('bote') ||
          nameLower.includes('caja') ||
          nameLower.includes('sticker') ||
          rawLower.includes('sticker') ||
          nameLower.includes('piseta') ||
          nameLower.includes('embudo') ||
          nameLower.includes('galaxolide') ||
          nameLower.includes('dipropilenglicol') ||
          pid.startsWith('bote-') ||
          pid.startsWith('alcohol-') ||
          pid.startsWith('sticker-') ||
          pid.startsWith('caja-') ||
          pid.startsWith('ins-');

        if (!isNonEssence) {
          let oz = 1.0 * qty;
          if (
            presLower.includes('½') ||
            presLower.includes('0.5') ||
            presLower.includes('media') ||
            rawLower.includes('½') ||
            rawLower.includes('media onza')
          ) {
            oz = 0.5 * qty;
          } else if (combinedLower.includes('10ml') || combinedLower.includes('decant')) {
            oz = 0.34 * qty;
          } else if (presLower.includes('1.5')) {
            oz = 1.5 * qty;
          }
          ouncesCount += oz;

          const baseEssenceCost =
            (it.productId && productCostMap.get(it.productId)) ||
            productCostMap.get(nameLower) ||
            1.85;

          // Si es un SKU específico de decant cuyo costo unitario ya está en < $1.00, usar costo unitario directo
          if ((combinedLower.includes('10ml') || combinedLower.includes('decant')) && baseEssenceCost < 1.0) {
            cogs += baseEssenceCost * qty;
          } else {
            cogs += baseEssenceCost * oz;
          }
          return;
        }

        // Caso C: Insumos, botes, alcohol, cajas, stickers, equipo
        const unitCost =
          (it.productId && productCostMap.get(it.productId)) ||
          productCostMap.get(nameLower) ||
          (rev > 0 ? (rev / qty) * 0.45 : 0.5);
        cogs += unitCost * qty;
      });

      // Si la orden cobra envío fuera de las líneas de productos (ej. EcommerceOrder.shippingCost)
      if (extraShippingCost > 0 && shippingLineTotal === 0) {
        cogs += extraShippingCost;
      }

      const extraItemsCount = Math.max(0, rawItems.filter((i) => i.productId !== 'ENVIO-DOM').length - previewNames.length);
      const itemsPreview =
        previewNames.length === 0
          ? 'Pedido Aromaniak'
          : extraItemsCount > 0
          ? `${previewNames.join(' · ')} +${extraItemsCount} más`
          : previewNames.join(' · ');

      return {
        cogs,
        itemsCount,
        ouncesCount: Number(ouncesCount.toFixed(1)),
        itemsPreview,
      };
    };

    const formatSvTime = (dt: Date) =>
      period === 'hoy'
        ? dt.toLocaleTimeString('es-SV', {
            timeZone: 'America/El_Salvador',
            hour: '2-digit',
            minute: '2-digit',
            hour12: true,
          })
        : dt.toLocaleString('es-SV', {
            timeZone: 'America/El_Salvador',
            day: '2-digit',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit',
            hour12: true,
          });

    const unifiedOrders: LiveSaleOrderDto[] = [];

    // Procesar pedidos Online (EcommerceOrder)
    validOrders.forEach((o) => {
      const total = Number(o.total || 0);
      const shipCost = Number(o.shippingCost || 0);
      const { cogs, itemsCount, ouncesCount, itemsPreview } = computeItemsMetrics(o.items, shipCost);
      const safeCost = Math.min(total, Math.max(0, Number(cogs.toFixed(2))));
      const profit = Number((total - safeCost).toFixed(2));
      const marginPct = total > 0 ? Number(((profit / total) * 100).toFixed(1)) : 0;

      const geo = resolveElSalvadorCoords({
        department: o.department || o.customer?.department || 'San Salvador',
        municipality: o.municipality || o.customer?.municipality || '',
        address: o.shippingAddress,
        isWalkInFallback: false,
        seed: o.id,
      });

      unifiedOrders.push({
        id: `web-${o.id}`,
        orderNumber: o.orderNumber,
        channel: 'ONLINE',
        isDomicilio: true,
        isStoreWalkIn: false,
        createdAt: o.createdAt.toISOString(),
        timeLabel: formatSvTime(o.createdAt),
        customerName: (o.customerName || o.customer?.name || 'Cliente Online').trim(),
        department: geo.department,
        municipality: geo.municipality,
        deptCode: geo.deptCode,
        locationLabel: geo.locationLabel,
        lat: geo.lat,
        lng: geo.lng,
        nx: geo.nx,
        ny: geo.ny,
        paymentMethod: o.paymentMethod,
        orderStatus: o.orderStatus,
        itemsCount,
        ouncesCount,
        itemsPreview,
        total: Number(total.toFixed(2)),
        cost: safeCost,
        profit,
        marginPct,
      });
    });

    // Procesar ventas POS (Mostrador + POS Domicilio)
    validSales.forEach((s) => {
      const total = Number(s.total || 0);
      const shipCost = Number(s.shippingCost || 0);
      const { cogs, itemsCount, ouncesCount, itemsPreview } = computeItemsMetrics(s.items, shipCost);
      const safeCost = Math.min(total, Math.max(0, Number(cogs.toFixed(2))));
      const profit = Number((total - safeCost).toFixed(2));
      const marginPct = total > 0 ? Number(((profit / total) * 100).toFixed(1)) : 0;

      let parsedNotes: Record<string, any> | null = null;
      if (s.notes && s.notes.trim().startsWith('{')) {
        try {
          parsedNotes = JSON.parse(s.notes);
        } catch {
          parsedNotes = null;
        }
      }

      const dom = parsedNotes?.domicilio || null;
      const isDomicilio = Boolean(
        parsedNotes?.isDomicilio ||
          dom?.isDomicilio ||
          dom?.department ||
          dom?.departamento ||
          (s.shipments && s.shipments.length > 0) ||
          shipCost > 0
      );

      const rawCustName = (
        dom?.customerName ||
        dom?.nombre ||
        s.customer?.name ||
        parsedNotes?.cliente?.nombre ||
        ''
      ).trim();

      const isGenericConsumer =
        !rawCustName ||
        rawCustName.toLowerCase().includes('consumidor final') ||
        rawCustName.toLowerCase().includes('mostrador');

      const resolvedDept =
        dom?.department ||
        dom?.departamento ||
        s.shipments?.[0]?.department ||
        (!isGenericConsumer ? s.customer?.department || parsedNotes?.cliente?.departamento : '') ||
        '';

      const resolvedMuni =
        dom?.municipality ||
        dom?.municipio ||
        s.shipments?.[0]?.municipality ||
        (!isGenericConsumer ? s.customer?.municipality || parsedNotes?.cliente?.municipio : '') ||
        '';

      const resolvedAddr =
        dom?.shippingAddress ||
        dom?.direccion ||
        s.shipments?.[0]?.address ||
        s.customer?.address ||
        '';

      const geo = resolveElSalvadorCoords({
        department: resolvedDept || null,
        municipality: resolvedMuni || null,
        address: resolvedAddr || null,
        isWalkInFallback: !isDomicilio && !resolvedDept && !resolvedMuni,
        seed: s.id,
      });

      unifiedOrders.push({
        id: `pos-${s.id}`,
        orderNumber: s.saleNumber,
        channel: 'POS',
        isDomicilio,
        isStoreWalkIn: geo.isStoreWalkIn,
        createdAt: s.createdAt.toISOString(),
        timeLabel: formatSvTime(s.createdAt),
        customerName: isGenericConsumer ? 'Cliente en Sucursal' : rawCustName,
        department: geo.department,
        municipality: geo.municipality,
        deptCode: geo.deptCode,
        locationLabel: geo.locationLabel,
        lat: geo.lat,
        lng: geo.lng,
        nx: geo.nx,
        ny: geo.ny,
        paymentMethod: s.paymentMethod,
        orderStatus: s.orderStatus || 'COMPLETED',
        itemsCount,
        ouncesCount,
        itemsPreview,
        total: Number(total.toFixed(2)),
        cost: safeCost,
        profit,
        marginPct,
      });
    });

    // Ordenar de más reciente a más antigua
    unifiedOrders.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    // Agrupar puntos calientes del mapa (hotspots por municipio / sucursal)
    const hotspotMap = new Map<string, LiveSaleHotspotDto>();
    unifiedOrders.forEach((ord) => {
      const key = ord.isStoreWalkIn
        ? 'HQ-EL-ROSAL'
        : `${ord.deptCode}:${ord.municipality.toUpperCase()}`;
      const existing = hotspotMap.get(key);
      if (!existing) {
        // Usar coordenada central sin jitter para el centro del cluster
        const centerGeo = resolveElSalvadorCoords({
          department: ord.department,
          municipality: ord.municipality,
          isWalkInFallback: ord.isStoreWalkIn,
        });
        hotspotMap.set(key, {
          key,
          locationLabel: ord.locationLabel,
          department: ord.department,
          municipality: ord.municipality,
          deptCode: ord.deptCode,
          isStoreWalkIn: ord.isStoreWalkIn,
          lat: centerGeo.lat,
          lng: centerGeo.lng,
          nx: centerGeo.nx,
          ny: centerGeo.ny,
          ordersCount: 1,
          onlineCount: ord.channel === 'ONLINE' ? 1 : 0,
          posCount: ord.channel === 'POS' ? 1 : 0,
          totalSales: ord.total,
          totalProfit: ord.profit,
          latestOrderNumber: ord.orderNumber,
          latestTimeLabel: ord.timeLabel,
        });
      } else {
        existing.ordersCount += 1;
        if (ord.channel === 'ONLINE') existing.onlineCount += 1;
        else existing.posCount += 1;
        existing.totalSales = Number((existing.totalSales + ord.total).toFixed(2));
        existing.totalProfit = Number((existing.totalProfit + ord.profit).toFixed(2));
      }
    });

    const hotspots = Array.from(hotspotMap.values()).sort((a, b) => b.totalSales - a.totalSales);

    const totalSales = Number(unifiedOrders.reduce((acc, o) => acc + o.total, 0).toFixed(2));
    const totalCost = Number(unifiedOrders.reduce((acc, o) => acc + o.cost, 0).toFixed(2));
    const totalProfit = Number((totalSales - totalCost).toFixed(2));
    const marginPct = totalSales > 0 ? Number(((totalProfit / totalSales) * 100).toFixed(1)) : 0;
    const ordersCount = unifiedOrders.length;
    const avgTicket = ordersCount > 0 ? Number((totalSales / ordersCount).toFixed(2)) : 0;

    const onlineOrders = unifiedOrders.filter((o) => o.channel === 'ONLINE');
    const posOrders = unifiedOrders.filter((o) => o.channel === 'POS');
    const activeDeptSet = new Set(unifiedOrders.map((o) => o.deptCode));

    return NextResponse.json({
      success: true,
      period,
      dateSv: svDateStr,
      serverTimeIso: now.toISOString(),
      summary: {
        totalSales,
        totalCost,
        totalProfit,
        marginPct,
        ordersCount,
        avgTicket,
        onlineOrdersCount: onlineOrders.length,
        onlineSales: Number(onlineOrders.reduce((a, b) => a + b.total, 0).toFixed(2)),
        posOrdersCount: posOrders.length,
        posSales: Number(posOrders.reduce((a, b) => a + b.total, 0).toFixed(2)),
        activePointsCount: hotspots.length,
        activeDepartmentsCount: activeDeptSet.size,
        itemsSoldCount: unifiedOrders.reduce((a, b) => a + b.itemsCount, 0),
        ouncesSoldCount: Number(unifiedOrders.reduce((a, b) => a + b.ouncesCount, 0).toFixed(1)),
      },
      hotspots,
      orders: unifiedOrders.slice(0, 150),
    });
  } catch (error: any) {
    console.error('Error en /api/admin/live-sales:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Error interno al consultar ventas en vivo' },
      { status: 500 }
    );
  }
}
