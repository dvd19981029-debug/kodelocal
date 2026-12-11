import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyStaffRequest } from '@/lib/customerAuthToken';

export const dynamic = 'force-dynamic';

type TrendRange = '14d' | '30d' | '60d' | 'todo';

const PRODUCTION_START = new Date('2026-10-14T00:00:00-06:00');
const SV_TZ = 'America/El_Salvador';

function toSvDateKey(date: Date): string {
  return date.toLocaleDateString('en-CA', { timeZone: SV_TZ }); // YYYY-MM-DD
}

function getMondayKey(svDateKey: string): string {
  const [y, m, d] = svDateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const day = dt.getUTCDay(); // 0=Sun, 1=Mon...
  const diff = day === 0 ? -6 : 1 - day;
  dt.setUTCDate(dt.getUTCDate() + diff);
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

function formatShortLabel(dateKey: string, granularity: 'day' | 'week'): string {
  const [, m, d] = dateKey.split('-').map(Number);
  const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  const label = `${d} ${months[(m || 1) - 1] || ''}`;
  return granularity === 'week' ? `Sem ${label}` : label;
}

function normalizeStr(s: string): string {
  return (s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildBuckets(startDate: Date, endDate: Date, granularity: 'day' | 'week') {
  const buckets: Array<{ key: string; label: string }> = [];
  const seen = new Set<string>();

  const startKey = toSvDateKey(startDate);
  const endKey = toSvDateKey(endDate);

  const [sy, sm, sd] = startKey.split('-').map(Number);
  const [ey, em, ed] = endKey.split('-').map(Number);
  const cursor = new Date(Date.UTC(sy, sm - 1, sd));
  const endUtc = new Date(Date.UTC(ey, em - 1, ed));

  while (cursor <= endUtc) {
    const yy = cursor.getUTCFullYear();
    const mm = String(cursor.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(cursor.getUTCDate()).padStart(2, '0');
    const dayKey = `${yy}-${mm}-${dd}`;
    const key = granularity === 'week' ? getMondayKey(dayKey) : dayKey;

    if (!seen.has(key)) {
      seen.add(key);
      buckets.push({ key, label: formatShortLabel(key, granularity) });
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  return buckets;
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
    const rawRange = searchParams.get('range') || '30d';
    const range: TrendRange =
      rawRange === '14d' || rawRange === '30d' || rawRange === '60d' || rawRange === 'todo'
        ? rawRange
        : '30d';

    const now = new Date();
    let startDate = new Date(PRODUCTION_START);
    if (range === '14d') {
      startDate = new Date(now.getTime() - 13 * 24 * 60 * 60 * 1000);
    } else if (range === '30d') {
      startDate = new Date(now.getTime() - 29 * 24 * 60 * 60 * 1000);
    } else if (range === '60d') {
      startDate = new Date(now.getTime() - 59 * 24 * 60 * 60 * 1000);
    }
    if (startDate < PRODUCTION_START) {
      startDate = new Date(PRODUCTION_START);
    }

    const totalDays = Math.max(1, Math.ceil((now.getTime() - startDate.getTime()) / (24 * 60 * 60 * 1000)));
    const granularity: 'day' | 'week' = totalDays > 35 ? 'week' : 'day';
    const buckets = buildBuckets(startDate, now, granularity);
    const bucketIndexMap = new Map<string, number>();
    buckets.forEach((b, idx) => bucketIndexMap.set(b.key, idx));

    const [products, orders, sales] = await Promise.all([
      prisma.product.findMany({
        where: { isActive: true },
        include: { category: true },
        orderBy: { name: 'asc' },
      }),
      prisma.ecommerceOrder.findMany({
        where: { createdAt: { gte: startDate } },
        include: { items: true },
        orderBy: { createdAt: 'asc' },
      }),
      prisma.sale.findMany({
        where: { createdAt: { gte: startDate } },
        include: { items: true },
        orderBy: { createdAt: 'asc' },
      }),
    ]);

    // Filtrar solo esencias activas
    const essences = products.filter((p) => {
      const cat = p.category?.name || '';
      const unit = (p.unit || '').toLowerCase();
      return (
        cat === 'Esencias para Perfume' ||
        cat === 'Esencias & Fragancias' ||
        unit === 'onza'
      );
    });

    // Índices de resolución para atribuir ventas (POS, Web y Kits) a su esencia exacta
    const byId = new Map<string, string>();
    const bySku = new Map<string, string>();
    const byName = new Map<string, string>();

    interface EssenceAgg {
      id: string;
      sku: string;
      name: string;
      officialName: string | null;
      brand: string | null;
      gender: string;
      stock: number;
      stockHalf: number;
      imageUrl: string | null;
      seriesOz: number[];
      seriesRev: number[];
      seriesOrderSets: Array<Set<string>>;
      orderIds: Set<string>;
      totalOunces: number;
      totalRevenue: number;
    }

    const aggMap = new Map<string, EssenceAgg>();

    for (const p of essences) {
      const id = p.id;
      const sku = String(p.sku || '').trim();
      byId.set(id, id);
      if (sku) bySku.set(sku.toLowerCase(), id);
      if (p.name) byName.set(normalizeStr(p.name), id);
      if (p.officialName) byName.set(normalizeStr(p.officialName), id);

      aggMap.set(id, {
        id,
        sku,
        name: p.name,
        officialName: p.officialName || null,
        brand: p.brand || null,
        gender: p.gender || 'Unisex',
        stock: Number(p.stock || 0),
        stockHalf: Number(p.stockHalf || 0),
        imageUrl: p.imageUrl || null,
        seriesOz: new Array(buckets.length).fill(0),
        seriesRev: new Array(buckets.length).fill(0),
        seriesOrderSets: Array.from({ length: buckets.length }, () => new Set<string>()),
        orderIds: new Set<string>(),
        totalOunces: 0,
        totalRevenue: 0,
      });
    }

    const resolveEssenceId = (productId?: string | null, productName?: string | null): string | null => {
      const pid = String(productId || '').trim();
      if (pid) {
        if (byId.has(pid)) return pid;
        // Kit formato: kit-<essenceId>-bote-...
        const kitMatch = pid.match(/^kit-(.+?)-(bote-[a-z0-9-]+|bottle-\d+)-/i);
        if (kitMatch && byId.has(kitMatch[1])) return kitMatch[1];
      }

      const raw = String(productName || '');
      const clean = raw
        .replace(/^arma tu propio perfume\s*[-–:]\s*/i, '')
        .replace(/\s*\([^)]*\)/g, '')
        .replace(/\s*-\s*(1\s*oz|½\s*oz|media\s*onza|100ml|plus|normal).*$/i, '')
        .trim();

      const normClean = normalizeStr(clean);
      if (normClean && byName.has(normClean)) return byName.get(normClean)!;

      // Coincidencia por prefijo/contenido con nombres de catálogo
      if (normClean.length >= 3) {
        for (const [k, essenceId] of byName.entries()) {
          if (k.length >= 4 && (normClean === k || normClean.includes(k))) {
            return essenceId;
          }
        }
      }

      // SKU dentro de nombre tipo "#100 ..."
      const skuMatch = raw.match(/#([a-z0-9-]+)/i);
      if (skuMatch && bySku.has(skuMatch[1].toLowerCase())) {
        return bySku.get(skuMatch[1].toLowerCase())!;
      }

      return null;
    };

    // Filtrar órdenes/ventas válidas sin duplicar pedidos web cobrados en POS
    const validOrders = orders.filter(
      (o) => o.orderStatus !== 'CANCELADO' && (o.paymentMethod !== 'CARD' || o.paymentStatus === 'COMPLETED')
    );
    const ecomOrderNumbers = new Set(validOrders.map((o) => o.orderNumber));
    const validSales = sales.filter((s) => {
      const st = String(s.orderStatus || '').toUpperCase();
      if (st === 'CANCELADO' || st === 'CANCELLED' || st === 'ANULADA') return false;
      if (st === 'PENDING_PREPARATION' || st === 'READY_AT_WINDOW') return false;
      if (s.paymentStatus !== 'COMPLETED' && st !== 'COMPLETED') return false;
      if (ecomOrderNumbers.has(s.saleNumber)) return false;
      return true;
    });

    const processLine = (
      it: {
        productId?: string | null;
        productName?: string | null;
        presentation?: string | null;
        unit?: string | null;
        quantity?: number | null;
        total?: any;
      },
      createdAt: Date,
      parentOrderKey: string
    ) => {
      const rawName = String(it.productName || '');
      const rawLower = rawName.toLowerCase();
      const pres = String(it.presentation || it.unit || '').toLowerCase();

      if (
        it.productId === 'ENVIO-DOM' ||
        pres === 'servicio' ||
        rawLower.includes('litro') ||
        pres.includes('litro') ||
        rawLower.includes('alcohol') ||
        rawLower.includes('sticker') ||
        rawLower.includes('caja') ||
        (it.productId &&
          (it.productId.startsWith('bote-') ||
            it.productId.startsWith('alcohol-') ||
            it.productId.startsWith('sticker-')))
      ) {
        return;
      }

      const essenceId = resolveEssenceId(it.productId, rawName);
      if (!essenceId) return;

      const agg = aggMap.get(essenceId);
      if (!agg) return;

      const qty = Number(it.quantity || 1);
      const rev = Number(it.total || 0);

      let oz = 1.0 * qty;
      if (
        pres.includes('½') ||
        pres.includes('0.5') ||
        pres.includes('media') ||
        rawLower.includes('½') ||
        rawLower.includes('media onza')
      ) {
        oz = 0.5 * qty;
      } else if (pres.includes('1.5') || (rawLower.includes('arma tu propio perfume') && pres.includes('plus'))) {
        oz = 1.5 * qty;
      }

      const svKey = toSvDateKey(createdAt);
      const bKey = granularity === 'week' ? getMondayKey(svKey) : svKey;
      const bIdx = bucketIndexMap.get(bKey);

      agg.totalOunces += oz;
      agg.totalRevenue += rev;
      agg.orderIds.add(parentOrderKey);

      if (bIdx !== undefined) {
        agg.seriesOz[bIdx] += oz;
        agg.seriesRev[bIdx] += rev;
        agg.seriesOrderSets[bIdx].add(parentOrderKey);
      }
    };

    validOrders.forEach((o) =>
      o.items.forEach((it) => processLine(it, o.createdAt, `web-${o.id}`))
    );
    validSales.forEach((s) =>
      s.items.forEach((it) => processLine(it, s.createdAt, `pos-${s.id}`))
    );

    const midIdx = Math.max(1, Math.floor(buckets.length / 2));

    let withSales = 0;
    let withoutSales = 0;
    let growing = 0;
    let declining = 0;

    const fragrances = Array.from(aggMap.values()).map((agg) => {
      const firstHalfOunces = Number(
        agg.seriesOz.slice(0, midIdx).reduce((a, b) => a + b, 0).toFixed(2)
      );
      const secondHalfOunces = Number(
        agg.seriesOz.slice(midIdx).reduce((a, b) => a + b, 0).toFixed(2)
      );
      const firstHalfRevenue = Number(
        agg.seriesRev.slice(0, midIdx).reduce((a, b) => a + b, 0).toFixed(2)
      );
      const secondHalfRevenue = Number(
        agg.seriesRev.slice(midIdx).reduce((a, b) => a + b, 0).toFixed(2)
      );

      let trendPct: number | null = null;
      let trendDirection: 'up' | 'down' | 'flat' | 'zero' = 'zero';

      if (agg.totalOunces === 0) {
        trendDirection = 'zero';
        withoutSales += 1;
      } else {
        withSales += 1;
        if (firstHalfOunces === 0 && secondHalfOunces > 0) {
          trendPct = 100;
          trendDirection = 'up';
          growing += 1;
        } else if (firstHalfOunces > 0) {
          const pct = Math.round(((secondHalfOunces - firstHalfOunces) / firstHalfOunces) * 100);
          trendPct = pct;
          if (pct > 5) {
            trendDirection = 'up';
            growing += 1;
          } else if (pct < -5) {
            trendDirection = 'down';
            declining += 1;
          } else {
            trendDirection = 'flat';
          }
        }
      }

      return {
        id: agg.id,
        sku: agg.sku,
        name: agg.name,
        officialName: agg.officialName,
        brand: agg.brand,
        gender: agg.gender,
        stock: agg.stock,
        stockHalf: agg.stockHalf,
        imageUrl: agg.imageUrl,
        totalOunces: Number(agg.totalOunces.toFixed(2)),
        totalRevenue: Number(agg.totalRevenue.toFixed(2)),
        totalOrders: agg.orderIds.size,
        firstHalfOunces,
        secondHalfOunces,
        firstHalfRevenue,
        secondHalfRevenue,
        trendPct,
        trendDirection,
        series: buckets.map((_, idx) => ({
          ounces: Number(agg.seriesOz[idx].toFixed(2)),
          revenue: Number(agg.seriesRev[idx].toFixed(2)),
          orders: agg.seriesOrderSets[idx].size,
        })),
      };
    });

    return NextResponse.json({
      success: true,
      range,
      granularity,
      buckets,
      summary: {
        totalFragrances: fragrances.length,
        withSales,
        withoutSales,
        growing,
        declining,
      },
      fragrances,
    });
  } catch (error: any) {
    console.error('Error en /api/admin/fragrance-trends:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Error calculando tendencia de fragancias' },
      { status: 500 }
    );
  }
}
