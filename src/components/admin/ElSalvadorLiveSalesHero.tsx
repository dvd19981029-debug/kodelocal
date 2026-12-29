'use client';

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { flushSync } from 'react-dom';
import {
  MapPin,
  Globe,
  Store,
  Truck,
} from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import {
  projectLatLngToMap,
  AROMANIAK_HQ_COORDS,
} from '@/lib/elSalvadorGeo';
import {
  SV_DEPARTMENT_PATHS,
  SV_VECTOR_VIEWBOX,
} from '@/lib/elSalvadorVectorPaths';
import type { LiveSaleOrderDto, LiveSaleHotspotDto } from '@/app/api/admin/live-sales/route';

interface LiveSalesApiResponse {
  success: boolean;
  period?: string;
  dateSv: string;
  serverTimeIso: string;
  summary: {
    totalSales: number;
    totalCost: number;
    totalProfit: number;
    marginPct: number;
    ordersCount: number;
    avgTicket: number;
    onlineOrdersCount: number;
    onlineSales: number;
    posOrdersCount: number;
    posSales: number;
    activePointsCount: number;
    activeDepartmentsCount: number;
    itemsSoldCount: number;
    ouncesSoldCount: number;
  };
  hotspots: LiveSaleHotspotDto[];
  orders: LiveSaleOrderDto[];
}

interface ElSalvadorLiveSalesHeroProps {
  period?: 'hoy' | 'ayer' | '7d' | 'mes' | 'anio' | 'todo';
  onLiveSaleArrived?: () => void;
}

function sanitizeTransitionName(id: string): string {
  return `svord-${id.replace(/[^a-zA-Z0-9_-]/g, '')}`;
}

const CITY_ANCHORS = [
  { label: 'Ahuachapán', lat: 13.94, lng: -89.86 },
  { label: 'Santa Ana', lat: 14.07, lng: -89.56 },
  { label: 'Sonsonate', lat: 13.73, lng: -89.73 },
  { label: 'Chalatenango', lat: 14.12, lng: -89.03 },
  { label: 'San Salvador', lat: 13.77, lng: -89.22 },
  { label: 'Usulután', lat: 13.38, lng: -88.46 },
  { label: 'San Miguel', lat: 13.55, lng: -88.18 },
  { label: 'La Unión', lat: 13.42, lng: -87.84 },
];

const LAKES_GEO = [
  { name: 'Lago de Ilopango', lat: 13.67, lng: -89.052, rx: 16, ry: 11 },
  { name: 'Lago de Coatepeque', lat: 13.864, lng: -89.547, rx: 9, ry: 8 },
  { name: 'Lago de Güija', lat: 14.265, lng: -89.545, rx: 12, ry: 8 },
];

export default function ElSalvadorLiveSalesHero({
  period = 'hoy',
  onLiveSaleArrived,
}: ElSalvadorLiveSalesHeroProps) {
  const [liveData, setLiveData] = useState<LiveSalesApiResponse | null>(null);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [highlightedOrderId, setHighlightedOrderId] = useState<string | null>(null);
  const [hoveredHotspotKey, setHoveredHotspotKey] = useState<string | null>(null);
  const [freshOrderIds, setFreshOrderIds] = useState<Record<string, number>>({});
  const [svClock, setSvClock] = useState<string>('');
  const [reducedMotion, setReducedMotion] = useState(false);

  const knownOrderIdsRef = useRef<Set<string> | null>(null);
  const reducedMotionRef = useRef(false);
  const onLiveSaleArrivedRef = useRef(onLiveSaleArrived);
  const periodCacheRef = useRef<Record<string, { ts: number; data: LiveSalesApiResponse }>>({});
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    onLiveSaleArrivedRef.current = onLiveSaleArrived;
  }, [onLiveSaleArrived]);

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setSvClock(
        now.toLocaleTimeString('es-SV', {
          timeZone: 'America/El_Salvador',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true,
        })
      );
    };
    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      reducedMotionRef.current = mq.matches;
      setReducedMotion(mq.matches);
    };
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const fetchLiveSales = useCallback(
    async (opts: { silent?: boolean } = {}) => {
      if (abortRef.current) {
        abortRef.current.abort();
      }
      const controller = new AbortController();
      abortRef.current = controller;

      const cached = periodCacheRef.current[period];
      const hasFreshCache = Boolean(cached && Date.now() - cached.ts < 120_000);
      if (hasFreshCache && cached && !opts.silent) {
        setLiveData(cached.data);
        setIsInitialLoading(false);
      } else if (!opts.silent) {
        setIsInitialLoading(true);
      }

      try {
        const res = await fetch(`/api/admin/live-sales?period=${encodeURIComponent(period)}`, {
          cache: 'no-store',
          signal: controller.signal,
        });
        const json: LiveSalesApiResponse = await res.json();
        if (!json?.success || controller.signal.aborted) return;

        periodCacheRef.current[period] = { ts: Date.now(), data: json };

        const incomingIds = new Set(json.orders.map((o) => o.id));
        const previousKnown = knownOrderIdsRef.current;
        const newlyArrivedOrders: LiveSaleOrderDto[] = [];

        if (previousKnown !== null) {
          json.orders.forEach((ord) => {
            if (!previousKnown.has(ord.id)) {
              newlyArrivedOrders.push(ord);
            }
          });
        }
        knownOrderIdsRef.current = incomingIds;

        const applyStateUpdate = () => {
          setLiveData(json);
          if (newlyArrivedOrders.length > 0) {
            const ts = Date.now();
            setFreshOrderIds((prev) => {
              const next = { ...prev };
              newlyArrivedOrders.forEach((o) => {
                next[o.id] = ts;
              });
              return next;
            });
            setHighlightedOrderId(newlyArrivedOrders[0].id);
          }
        };

        const canViewTransition =
          newlyArrivedOrders.length > 0 &&
          !reducedMotionRef.current &&
          typeof document !== 'undefined' &&
          document.visibilityState === 'visible' &&
          typeof (document as Document & { startViewTransition?: (cb: () => void) => unknown })
            .startViewTransition === 'function';

        if (canViewTransition) {
          (document as Document & { startViewTransition: (cb: () => void) => void }).startViewTransition(
            () => {
              flushSync(applyStateUpdate);
            }
          );
        } else {
          applyStateUpdate();
        }

        if (newlyArrivedOrders.length > 0) {
          onLiveSaleArrivedRef.current?.();
        }
      } catch (err: any) {
        if (err?.name !== 'AbortError') {
          console.warn('Error consultando ventas en vivo:', err);
        }
      } finally {
        if (!opts.silent && !controller.signal.aborted) setIsInitialLoading(false);
      }
    },
    [period]
  );

  useEffect(() => {
    knownOrderIdsRef.current = null;
    setHighlightedOrderId(null);
    setHoveredHotspotKey(null);
  }, [period]);

  useEffect(() => {
    const keys = Object.keys(freshOrderIds);
    if (keys.length === 0) return;
    const timer = setTimeout(() => {
      const cutoff = Date.now() - 14000;
      setFreshOrderIds((prev) => {
        const next: Record<string, number> = {};
        for (const [k, ts] of Object.entries(prev)) {
          if (ts > cutoff) next[k] = ts;
        }
        return next;
      });
    }, 14500);
    return () => clearTimeout(timer);
  }, [freshOrderIds]);

  useEffect(() => {
    let lastSyncTs = Date.now();
    let debounceTimer: ReturnType<typeof setTimeout> | null = null;

    fetchLiveSales({ silent: false });

    const scheduleRealtimeRefresh = () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        lastSyncTs = Date.now();
        fetchLiveSales({ silent: true });
      }, 350);
    };

    const chEcom = supabase
      .channel('admin-live-hero-ecommerce')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'EcommerceOrder' }, scheduleRealtimeRefresh)
      .subscribe();

    const chSales = supabase
      .channel('admin-live-hero-sales')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'Sale' }, scheduleRealtimeRefresh)
      .subscribe();

    const chBroadcast = supabase
      .channel('kodelocal-live-broadcast')
      .on('broadcast', { event: 'order_sync' }, scheduleRealtimeRefresh)
      .subscribe();

    const pollInterval = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      if (Date.now() - lastSyncTs >= 20000) {
        lastSyncTs = Date.now();
        fetchLiveSales({ silent: true });
      }
    }, 20000);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastSyncTs > 8000) {
        lastSyncTs = Date.now();
        fetchLiveSales({ silent: true });
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      clearInterval(pollInterval);
      document.removeEventListener('visibilitychange', handleVisibility);
      supabase.removeChannel(chEcom);
      supabase.removeChannel(chSales);
      supabase.removeChannel(chBroadcast);
    };
  }, [fetchLiveSales]);

  const summary = liveData?.summary || {
    totalSales: 0,
    totalCost: 0,
    totalProfit: 0,
    marginPct: 0,
    ordersCount: 0,
    avgTicket: 0,
    onlineOrdersCount: 0,
    onlineSales: 0,
    posOrdersCount: 0,
    posSales: 0,
    activePointsCount: 0,
    activeDepartmentsCount: 0,
    itemsSoldCount: 0,
    ouncesSoldCount: 0,
  };

  const orders = liveData?.orders || [];
  const hotspots = liveData?.hotspots || [];

  const periodLabel =
    period === 'hoy'
      ? 'Hoy'
      : period === 'ayer'
      ? 'Ayer'
      : period === '7d'
      ? 'Últimos 7 días'
      : period === 'mes'
      ? 'Este mes'
      : period === 'anio'
      ? 'Este año'
      : 'Histórico completo';

  const highlightedOrder = useMemo(
    () => orders.find((o) => o.id === highlightedOrderId) || orders[0] || null,
    [orders, highlightedOrderId]
  );

  const activeDepts = useMemo(() => {
    const s = new Set<number>();
    hotspots.forEach((h) => s.add(h.deptCode));
    return s;
  }, [hotspots]);

  const hoveredHotspot = useMemo(
    () => hotspots.find((h) => h.key === hoveredHotspotKey) || null,
    [hotspots, hoveredHotspotKey]
  );

  const VB_W = SV_VECTOR_VIEWBOX.width;
  const VB_H = SV_VECTOR_VIEWBOX.height;

  const hqSvg = useMemo(() => {
    const p = projectLatLngToMap(AROMANIAK_HQ_COORDS.lat, AROMANIAK_HQ_COORDS.lng);
    return { x: p.nx * VB_W, y: p.ny * VB_H };
  }, [VB_W, VB_H]);

  const activeRoutePath = useMemo(() => {
    if (!highlightedOrder || highlightedOrder.isStoreWalkIn) return null;
    const sx = highlightedOrder.nx * VB_W;
    const sy = highlightedOrder.ny * VB_H;
    const dist = Math.hypot(sx - hqSvg.x, sy - hqSvg.y);
    if (dist < 18) return null;
    const midX = (hqSvg.x + sx) * 0.5;
    const midY = (hqSvg.y + sy) * 0.5 - Math.min(52, dist * 0.22);
    return {
      d: `M ${hqSvg.x.toFixed(1)} ${hqSvg.y.toFixed(1)} Q ${midX.toFixed(1)} ${midY.toFixed(1)} ${sx.toFixed(1)} ${sy.toFixed(1)}`,
      color: highlightedOrder.channel === 'ONLINE' ? '#2563eb' : '#059669',
    };
  }, [highlightedOrder, hqSvg, VB_W, VB_H]);

  const sortedHotspots = useMemo(
    () => [...hotspots].sort((a, b) => a.ordersCount - b.ordersCount),
    [hotspots]
  );

  const handleSelectHotspot = (hs: LiveSaleHotspotDto) => {
    setHoveredHotspotKey(hs.key);
    const match = orders.find((o) =>
      hs.isStoreWalkIn
        ? o.isStoreWalkIn
        : !o.isStoreWalkIn &&
          o.deptCode === hs.deptCode &&
          o.municipality.toUpperCase() === hs.municipality.toUpperCase()
    );
    if (match) setHighlightedOrderId(match.id);
  };

  return (
    <section
      aria-label="Mapa de compras en El Salvador"
      className="clay-card p-4 sm:p-6 bg-white border border-slate-200/80"
    >
      {/* Cabecera compacta */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <span className="relative flex h-2.5 w-2.5 shrink-0">
            <span className="sv-live-radar-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
          </span>
          <h2 className="text-sm sm:text-base font-black text-slate-900 tracking-tight">
            Mapa de Compras en El Salvador · {periodLabel}
          </h2>
        </div>

        <div className="flex items-center gap-2 text-[11px] font-mono text-slate-500">
          <span className="font-sans font-semibold text-slate-600">
            {summary.activePointsCount} {summary.activePointsCount === 1 ? 'punto' : 'puntos'} ·{' '}
            {summary.activeDepartmentsCount}/14 deptos
          </span>
          {svClock && (
            <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-700 font-bold">
              {svClock}
            </span>
          )}
        </div>
      </div>

      {/* Mapa Vectorial Normal de El Salvador + Lista de órdenes */}
      <div className="mt-4 grid grid-cols-1 xl:grid-cols-12 gap-4 sm:gap-5 items-stretch">
        {/* Mapa Vectorial (7/12) */}
        <div className="xl:col-span-7 flex flex-col justify-between rounded-2xl bg-slate-50/70 border border-slate-200/80 overflow-hidden relative min-h-[290px] sm:min-h-[390px]">
          <div className="flex flex-wrap items-center justify-end gap-2 px-4 pt-3 pb-0 z-10 min-h-[34px]">
            {highlightedOrder && (
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-slate-200 text-[11px] max-w-full truncate shadow-2xs">
                <span
                  className={`h-2 w-2 rounded-full shrink-0 ${
                    highlightedOrder.isStoreWalkIn
                      ? 'bg-amber-600'
                      : highlightedOrder.channel === 'ONLINE'
                      ? 'bg-blue-600'
                      : 'bg-emerald-600'
                  }`}
                />
                <span className="text-slate-700 font-semibold truncate">
                  {highlightedOrder.locationLabel}
                </span>
                <span className="text-slate-300">·</span>
                <span className="font-mono font-black text-slate-900 shrink-0">
                  ${highlightedOrder.total.toFixed(2)}
                </span>
              </div>
            )}
          </div>

          {/* Mapa SVG limpio de los 14 departamentos */}
          <div
            className="relative flex-1 w-full flex items-center justify-center px-3 sm:px-5 py-2"
            onMouseLeave={() => setHoveredHotspotKey(null)}
          >
            <svg
              viewBox={`-16 -14 ${VB_W + 32} ${VB_H + 28}`}
              role="img"
              aria-label="Mapa vectorial de los 14 departamentos de El Salvador con puntos de compra"
              className="w-full h-auto max-h-[340px] select-none"
            >
              <defs>
                <filter id="svCountryShadow" x="-5%" y="-5%" width="110%" height="115%">
                  <feDropShadow dx="0" dy="6" stdDeviation="6" floodColor="#4f46e5" floodOpacity="0.12" />
                </filter>
                <filter id="svPinShadow" x="-40%" y="-40%" width="180%" height="180%">
                  <feDropShadow dx="0" dy="2" stdDeviation="2.5" floodColor="#0f172a" floodOpacity="0.28" />
                </filter>
              </defs>

              {/* Silueta oficial de los 14 departamentos de El Salvador */}
              <g filter="url(#svCountryShadow)">
                {SV_DEPARTMENT_PATHS.map((dept) => {
                  const hasSales = activeDepts.has(dept.dept);
                  const isSelectedDept = highlightedOrder?.deptCode === dept.dept;
                  const fill = isSelectedDept
                    ? '#C4B5FD'
                    : hasSales
                    ? '#DDD6FE'
                    : '#EDE9FE';

                  return (
                    <path
                      key={dept.dept}
                      d={dept.d}
                      fill={fill}
                      stroke="#FFFFFF"
                      strokeWidth="2.2"
                      strokeLinejoin="round"
                      className="transition-colors duration-200"
                    >
                      <title>{dept.name}</title>
                    </path>
                  );
                })}
              </g>

              {/* Lagos principales (Ilopango, Coatepeque, Güija) */}
              <g aria-hidden="true">
                {LAKES_GEO.map((lake) => {
                  const pt = projectLatLngToMap(lake.lat, lake.lng);
                  return (
                    <ellipse
                      key={lake.name}
                      cx={pt.nx * VB_W}
                      cy={pt.ny * VB_H}
                      rx={lake.rx}
                      ry={lake.ry}
                      fill="#E0F2FE"
                      stroke="#BAE6FD"
                      strokeWidth="1.2"
                    />
                  );
                })}
              </g>

              {/* Etiquetas limpias de ciudades principales */}
              <g aria-hidden="true">
                {CITY_ANCHORS.map((city) => {
                  const pt = projectLatLngToMap(city.lat, city.lng);
                  const cx = pt.nx * VB_W;
                  const cy = pt.ny * VB_H;
                  return (
                    <text
                      key={city.label}
                      x={cx}
                      y={cy}
                      textAnchor="middle"
                      fontSize="12"
                      fontWeight="700"
                      fill="#475569"
                      stroke="#FFFFFF"
                      strokeWidth="3.5"
                      paintOrder="stroke"
                      style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}
                    >
                      {city.label}
                    </text>
                  );
                })}
              </g>

              {/* Ruta punteada limpia solo para la orden seleccionada */}
              {activeRoutePath && (
                <path
                  d={activeRoutePath.d}
                  fill="none"
                  stroke={activeRoutePath.color}
                  strokeWidth="2.4"
                  strokeDasharray="6 5"
                  strokeLinecap="round"
                  opacity="0.72"
                />
              )}

              {/* Puntos de compra (Hotspots con aro blanco y contador) */}
              <g>
                {sortedHotspots.map((hs) => {
                  const hx = hs.nx * VB_W;
                  const hy = hs.ny * VB_H;
                  const isOnlineDominant = hs.onlineCount >= hs.posCount;
                  const fillHex = hs.isStoreWalkIn
                    ? '#D97706'
                    : isOnlineDominant
                    ? '#2563EB'
                    : '#059669';

                  const isSelectedSpot = Boolean(
                    highlightedOrder &&
                      ((hs.isStoreWalkIn && highlightedOrder.isStoreWalkIn) ||
                        (!hs.isStoreWalkIn &&
                          !highlightedOrder.isStoreWalkIn &&
                          hs.deptCode === highlightedOrder.deptCode &&
                          hs.municipality.toUpperCase() === highlightedOrder.municipality.toUpperCase()))
                  );

                  const pinR =
                    hs.ordersCount >= 15
                      ? 14
                      : hs.ordersCount >= 5
                      ? 12
                      : hs.ordersCount >= 2
                      ? 10
                      : 7;

                  return (
                    <g
                      key={hs.key}
                      transform={`translate(${hx.toFixed(1)}, ${hy.toFixed(1)})`}
                      className="cursor-pointer"
                      onMouseEnter={() => handleSelectHotspot(hs)}
                      onClick={() => handleSelectHotspot(hs)}
                    >
                      {isSelectedSpot && !reducedMotion && (
                        <circle
                          r={pinR + 9}
                          fill={fillHex}
                          opacity="0.18"
                        />
                      )}
                      <circle
                        r={pinR + 2.8}
                        fill="#FFFFFF"
                        filter="url(#svPinShadow)"
                      />
                      <circle r={pinR} fill={fillHex} />
                      {hs.ordersCount >= 2 ? (
                        <text
                          y="1"
                          textAnchor="middle"
                          dominantBaseline="middle"
                          fill="#FFFFFF"
                          fontSize={hs.ordersCount >= 100 ? '9.5' : '11'}
                          fontWeight="800"
                          style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace' }}
                        >
                          {hs.ordersCount}
                        </text>
                      ) : (
                        <circle r="2.4" fill="#FFFFFF" />
                      )}
                    </g>
                  );
                })}
              </g>
            </svg>

            {/* Tooltip limpio al pasar cursor o tocar un pin */}
            {hoveredHotspot && (
              <div className="pointer-events-none absolute left-4 bottom-3 z-20 min-w-[205px] max-w-[260px] rounded-xl bg-white border border-slate-200 px-3 py-2.5 shadow-lg">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-slate-900 truncate">
                    {hoveredHotspot.locationLabel}
                  </span>
                  <span className="text-[10px] font-black font-mono px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700">
                    {hoveredHotspot.ordersCount} {hoveredHotspot.ordersCount === 1 ? 'compra' : 'compras'}
                  </span>
                </div>
                <p className="text-[10.5px] text-slate-500 mt-0.5">
                  {hoveredHotspot.onlineCount} online · {hoveredHotspot.posCount} local
                </p>
                <div className="mt-1.5 pt-1.5 border-t border-slate-100 flex items-center justify-between text-xs font-mono">
                  <span className="font-black text-slate-900">${hoveredHotspot.totalSales.toFixed(2)}</span>
                  <span className="font-bold text-emerald-700">
                    +${hoveredHotspot.totalProfit.toFixed(2)} (
                    {hoveredHotspot.totalSales > 0
                      ? ((hoveredHotspot.totalProfit / hoveredHotspot.totalSales) * 100).toFixed(0)
                      : 0}
                    %)
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="px-4 py-2.5 border-t border-slate-200/70 bg-white flex flex-wrap items-center gap-4 text-[10.5px] text-slate-600 font-semibold">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-blue-600 ring-2 ring-white shadow-2xs" />
              <span>Online</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-600 ring-2 ring-white shadow-2xs" />
              <span>Local / Envío POS</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-600 ring-2 ring-white shadow-2xs" />
              <span>Sucursal El Rosal</span>
            </span>
          </div>
        </div>

        {/* Lista de órdenes del período (5/12) */}
        <div className="xl:col-span-5 flex flex-col rounded-2xl bg-slate-50/80 border border-slate-200/80 overflow-hidden min-h-[290px] sm:min-h-[390px] max-h-[450px]">
          <div className="px-4 py-3 border-b border-slate-200/80 flex items-center justify-between gap-2 bg-white">
            <div className="min-w-0">
              <h3 className="text-xs sm:text-sm font-black text-slate-900 truncate">
                Órdenes · {periodLabel}
              </h3>
              <p className="text-[10.5px] text-slate-500 truncate">
                Web y sucursal ({summary.ordersCount} en el período)
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-[11px] font-black font-mono text-slate-700 shrink-0">
              {summary.ordersCount} {summary.ordersCount === 1 ? 'orden' : 'órdenes'}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2 scrollbar-thin">
            {isInitialLoading && !liveData ? (
              <div className="h-full min-h-[220px] flex flex-col items-center justify-center text-center px-4 gap-2">
                <div className="h-6 w-6 rounded-full border-2 border-indigo-200 border-t-indigo-600 animate-spin" />
                <p className="text-xs text-slate-500 font-medium">Cargando órdenes...</p>
              </div>
            ) : orders.length === 0 ? (
              <div className="h-full min-h-[240px] flex flex-col items-center justify-center text-center px-5 py-8 gap-2">
                <div className="h-10 w-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-400">
                  <MapPin className="w-5 h-5" />
                </div>
                <p className="text-xs sm:text-sm font-bold text-slate-700">
                  Sin órdenes en este período
                </p>
                <p className="text-[11px] text-slate-500 max-w-[260px] leading-relaxed">
                  Las compras en tienda online y en el local aparecerán aquí automáticamente con su ubicación y margen.
                </p>
              </div>
            ) : (
              orders.map((ord) => {
                const isSelected = highlightedOrder?.id === ord.id;
                const isFresh = Boolean(freshOrderIds[ord.id]);
                const isOnline = ord.channel === 'ONLINE';
                const statusUpper = String(ord.orderStatus || '').toUpperCase();
                const isInPrep = statusUpper === 'PENDING_PREPARATION' || statusUpper === 'READY_AT_WINDOW';

                return (
                  <div
                    key={ord.id}
                    data-fresh={isFresh ? 'true' : undefined}
                    style={{ viewTransitionName: sanitizeTransitionName(ord.id) }}
                    onMouseEnter={() => setHighlightedOrderId(ord.id)}
                    onClick={() => setHighlightedOrderId(ord.id)}
                    className={`sv-live-order-card rounded-xl p-3 border cursor-pointer ${
                      isFresh
                        ? 'bg-emerald-50 border-emerald-300 shadow-xs'
                        : isSelected
                        ? 'bg-white border-indigo-300 shadow-xs'
                        : 'bg-white border-slate-200/80 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9.5px] font-black uppercase tracking-wider ${
                              isOnline
                                ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            }`}
                          >
                            {isOnline ? (
                              <Globe className="w-2.5 h-2.5" />
                            ) : ord.isDomicilio ? (
                              <Truck className="w-2.5 h-2.5" />
                            ) : (
                              <Store className="w-2.5 h-2.5" />
                            )}
                            <span>{isOnline ? 'Online' : ord.isDomicilio ? 'Local Envío' : 'Local'}</span>
                          </span>

                          <span className="font-mono text-[11px] font-bold text-slate-700 truncate">
                            {ord.orderNumber}
                          </span>

                          <span className="text-[10px] text-slate-400 font-mono">
                            {ord.timeLabel}
                          </span>

                          {isInPrep && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-700 text-[9px] font-bold uppercase">
                              En local
                            </span>
                          )}

                          {isFresh && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[9px] font-black uppercase">
                              Nueva
                            </span>
                          )}
                        </div>

                        <div className="mt-1 text-xs font-bold text-slate-900 truncate">
                          {ord.customerName}
                        </div>

                        <div className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-600 font-medium truncate">
                          <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                          <span className="truncate">{ord.locationLabel}</span>
                        </div>

                        <p className="mt-1 text-[10.5px] text-slate-500 truncate">
                          {ord.itemsPreview}
                        </p>
                      </div>

                      <div className="text-right shrink-0 flex flex-col items-end justify-between">
                        <span className="text-sm sm:text-base font-black font-mono text-slate-900 tabular-nums">
                          ${ord.total.toFixed(2)}
                        </span>
                        <span className="mt-1 inline-flex items-center px-1.5 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-[10px] font-black font-mono text-emerald-700 tabular-nums">
                          +${ord.profit.toFixed(2)} · {ord.marginPct.toFixed(0)}%
                        </span>
                        <span className="mt-1 text-[9.5px] font-mono text-slate-400">
                          {ord.itemsCount} {ord.itemsCount === 1 ? 'ud' : 'uds'}
                          {ord.ouncesCount > 0 ? ` · ${ord.ouncesCount}oz` : ''}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
