'use client';

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { flushSync } from 'react-dom';
import {
  MapPin,
  TrendingUp,
  ShoppingBag,
  Globe,
  Store,
  Sparkles,
  DollarSign,
  Truck,
  Activity,
} from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import {
  getElSalvadorLightPixels,
  projectLatLngToMap,
  AROMANIAK_HQ_COORDS,
  SV_DEPARTMENT_HUBS,
  SV_MAP_BOUNDS,
} from '@/lib/elSalvadorGeo';
import type { LiveSaleOrderDto, LiveSaleHotspotDto } from '@/app/api/admin/live-sales/route';

interface LiveSalesApiResponse {
  success: boolean;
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

interface ShockwaveBurst {
  nx: number;
  ny: number;
  channel: 'ONLINE' | 'POS';
  startedAt: number;
}

interface HoveredMapSpot {
  screenX: number;
  screenY: number;
  title: string;
  subtitle: string;
  totalSales: number;
  totalProfit: number;
  marginPct: number;
  ordersCount: number;
  channel: 'ONLINE' | 'POS' | 'MIXED';
}

interface ElSalvadorLiveSalesHeroProps {
  onLiveSaleArrived?: () => void;
}

function useAnimatedMoney(target: number, reducedMotion: boolean): number {
  const [display, setDisplay] = useState(target);
  const currentRef = useRef(target);

  useEffect(() => {
    if (reducedMotion || Math.abs(target - currentRef.current) < 0.01) {
      currentRef.current = target;
      setDisplay(target);
      return;
    }

    const from = currentRef.current;
    const diff = target - from;
    const duration = 560;
    const start = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      const next = from + diff * eased;
      currentRef.current = next;
      setDisplay(next);
      if (p < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        currentRef.current = target;
        setDisplay(target);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, reducedMotion]);

  return display;
}

function sanitizeTransitionName(id: string): string {
  return `svord-${id.replace(/[^a-zA-Z0-9_-]/g, '')}`;
}

export default function ElSalvadorLiveSalesHero({ onLiveSaleArrived }: ElSalvadorLiveSalesHeroProps) {
  const [liveData, setLiveData] = useState<LiveSalesApiResponse | null>(null);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [highlightedOrderId, setHighlightedOrderId] = useState<string | null>(null);
  const [freshOrderIds, setFreshOrderIds] = useState<Record<string, number>>({});
  const [hoveredSpot, setHoveredSpot] = useState<HoveredMapSpot | null>(null);
  const [svClock, setSvClock] = useState<string>('');
  const [reducedMotion, setReducedMotion] = useState(false);

  const shellRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mapStageRef = useRef<HTMLDivElement | null>(null);
  const isSkippedByBrowserRef = useRef(false);
  const knownOrderIdsRef = useRef<Set<string> | null>(null);
  const burstsRef = useRef<ShockwaveBurst[]>([]);
  const liveDataRef = useRef<LiveSalesApiResponse | null>(null);
  const highlightedOrderIdRef = useRef<string | null>(null);
  const reducedMotionRef = useRef(false);
  const drawFrameRef = useRef<(() => void) | null>(null);
  const startLoopRef = useRef<(() => void) | null>(null);
  const stopLoopRef = useRef<(() => void) | null>(null);
  const onLiveSaleArrivedRef = useRef(onLiveSaleArrived);

  useEffect(() => {
    onLiveSaleArrivedRef.current = onLiveSaleArrived;
  }, [onLiveSaleArrived]);

  useEffect(() => {
    liveDataRef.current = liveData;
  }, [liveData]);

  useEffect(() => {
    highlightedOrderIdRef.current = highlightedOrderId;
    if (reducedMotionRef.current) {
      drawFrameRef.current?.();
    }
  }, [highlightedOrderId]);

  // Reloj en vivo de El Salvador (America/El_Salvador, UTC-6)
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

  // Detectar preferencia de movimiento reducido del sistema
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

  const fetchLiveSales = useCallback(async (opts: { silent?: boolean } = {}) => {
    if (!opts.silent) setIsInitialLoading(true);
    try {
      const res = await fetch('/api/admin/live-sales', { cache: 'no-store' });
      const json: LiveSalesApiResponse = await res.json();
      if (!json?.success) return;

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
        typeof (document as Document & { startViewTransition?: (cb: () => void) => unknown }).startViewTransition ===
          'function';

      if (canViewTransition) {
        (document as Document & { startViewTransition: (cb: () => void) => void }).startViewTransition(() => {
          flushSync(applyStateUpdate);
        });
      } else {
        applyStateUpdate();
      }

      if (newlyArrivedOrders.length > 0) {
        const nowPerf = performance.now();
        newlyArrivedOrders.forEach((ord) => {
          burstsRef.current.push({
            nx: ord.nx,
            ny: ord.ny,
            channel: ord.channel,
            startedAt: nowPerf,
          });
        });
        onLiveSaleArrivedRef.current?.();
      }

      if (reducedMotionRef.current) {
        requestAnimationFrame(() => drawFrameRef.current?.());
      }
    } catch (err) {
      console.warn('Error consultando ventas en vivo de Aromaniak:', err);
    } finally {
      if (!opts.silent) setIsInitialLoading(false);
    }
  }, []);

  // Limpiar etiqueta "NUEVA" pasados 14 segundos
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

  // Suscripción en tiempo real (Supabase EcommerceOrder + Sale + Broadcast POS + Heartbeat visible)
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
      if (isSkippedByBrowserRef.current) return;
      if (Date.now() - lastSyncTs >= 20000) {
        lastSyncTs = Date.now();
        fetchLiveSales({ silent: true });
      }
    }, 20000);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        if (Date.now() - lastSyncTs > 8000) {
          lastSyncTs = Date.now();
          fetchLiveSales({ silent: true });
        }
        startLoopRef.current?.();
      } else {
        stopLoopRef.current?.();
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

  // Geometría del mapa y loop eficiente en <canvas> con pausa automática fuera de pantalla
  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = mapStageRef.current;
    const shell = shellRef.current;
    if (!canvas || !stage || !shell) return;

    const pixels = getElSalvadorLightPixels();
    const hqNorm = projectLatLngToMap(AROMANIAK_HQ_COORDS.lat, AROMANIAK_HQ_COORDS.lng);
    const deptHubEntries = Object.entries(SV_DEPARTMENT_HUBS).map(([deptStr, info]) => ({
      dept: Number(deptStr),
      shortLabel: info.shortLabel,
      ...projectLatLngToMap(info.lat, info.lng),
    }));

    let rafId = 0;
    let isLoopRunning = false;
    let cssW = 0;
    let cssH = 0;

    const syncCanvasSize = () => {
      const rect = stage.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cssW = Math.max(280, Math.floor(rect.width));
      cssH = Math.max(240, Math.floor(rect.height));
      if (canvas.width !== Math.floor(cssW * dpr) || canvas.height !== Math.floor(cssH * dpr)) {
        canvas.width = Math.floor(cssW * dpr);
        canvas.height = Math.floor(cssH * dpr);
        const ctx = canvas.getContext('2d');
        if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    };

    const getMapViewport = () => {
      const padX = Math.max(18, cssW * 0.045);
      const padY = Math.max(20, cssH * 0.065);
      const availW = Math.max(120, cssW - padX * 2);
      const availH = Math.max(100, cssH - padY * 2);
      const targetAspect = SV_MAP_BOUNDS.aspectRatio;

      let mapW = availW;
      let mapH = mapW / targetAspect;
      if (mapH > availH) {
        mapH = availH;
        mapW = mapH * targetAspect;
      }
      const mapX = (cssW - mapW) * 0.5;
      const mapY = (cssH - mapH) * 0.5;
      return { mapX, mapY, mapW, mapH };
    };

    const drawScene = (nowMs: number) => {
      if (!cssW || !cssH) syncCanvasSize();
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssW, cssH);

      const { mapX, mapY, mapW, mapH } = getMapViewport();
      const t = reducedMotionRef.current ? 0 : nowMs * 0.001;
      const data = liveDataRef.current;
      const orders = data?.orders || [];
      const hotspots = data?.hotspots || [];
      const activeId = highlightedOrderIdRef.current;

      const activeDepts = new Set<number>();
      orders.forEach((o) => activeDepts.add(o.deptCode));

      // 1. Retícula telemétrica sutil de coordenadas (El Salvador 13.5°N–14.0°N / 89.5°W–88.5°W)
      ctx.save();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.06)';
      ctx.lineWidth = 1;
      [0.25, 0.5, 0.75].forEach((ratio) => {
        const gy = Math.round(mapY + mapH * ratio) + 0.5;
        ctx.beginPath();
        ctx.moveTo(12, gy);
        ctx.lineTo(cssW - 12, gy);
        ctx.stroke();
      });
      [0.2, 0.4, 0.6, 0.8].forEach((ratio) => {
        const gx = Math.round(mapX + mapW * ratio) + 0.5;
        ctx.beginPath();
        ctx.moveTo(gx, 12);
        ctx.lineTo(gx, cssH - 12);
        ctx.stroke();
      });
      ctx.restore();

      // 2. Halo ambiental detrás de la silueta de El Salvador
      const bgGlow = ctx.createRadialGradient(
        mapX + mapW * 0.48,
        mapY + mapH * 0.52,
        mapW * 0.04,
        mapX + mapW * 0.48,
        mapY + mapH * 0.52,
        mapW * 0.56
      );
      bgGlow.addColorStop(0, 'rgba(14, 165, 233, 0.13)');
      bgGlow.addColorStop(0.55, 'rgba(99, 102, 241, 0.06)');
      bgGlow.addColorStop(1, 'rgba(5, 8, 20, 0)');
      ctx.fillStyle = bgGlow;
      ctx.fillRect(0, 0, cssW, cssH);

      // 3. Matriz de 2,838 Píxeles de Luz de El Salvador
      const cellPitch = mapW / 96;
      const baseDotR = Math.max(1.1, Math.min(2.45, cellPitch * 0.29));
      const rimDotR = baseDotR * 1.18;

      for (let i = 0; i < pixels.length; i++) {
        const px = pixels[i];
        const x = mapX + px.nx * mapW;
        const y = mapY + px.ny * mapH;

        const deptHasSales = activeDepts.has(px.dept);
        const shimmer = reducedMotionRef.current
          ? 0.5
          : 0.5 + 0.5 * Math.sin(px.nx * 6.0 - px.ny * 2.8 - t * 1.35);

        // Iluminación local de los píxeles de luz cercanos a puntos de compra del día
        let proximityEnergy = 0;
        for (let h = 0; h < hotspots.length; h++) {
          const hs = hotspots[h];
          const dx = px.nx - hs.nx;
          const dy = (px.ny - hs.ny) * 0.56;
          const d2 = dx * dx + dy * dy;
          if (d2 < 0.0042) {
            const e = 1 - d2 / 0.0042;
            if (e > proximityEnergy) proximityEnergy = e;
          }
        }

        let r = baseDotR;
        if (px.edge === 2) {
          r = rimDotR + proximityEnergy * 0.45;
          const alpha = Math.min(0.96, 0.54 + shimmer * 0.2 + proximityEnergy * 0.3);
          ctx.fillStyle =
            proximityEnergy > 0.25
              ? `rgba(52, 211, 153, ${alpha.toFixed(3)})`
              : `rgba(56, 189, 248, ${alpha.toFixed(3)})`;
        } else if (px.edge === 1) {
          const alpha = Math.min(0.85, (deptHasSales ? 0.36 : 0.25) + shimmer * 0.1 + proximityEnergy * 0.36);
          ctx.fillStyle =
            proximityEnergy > 0.2
              ? `rgba(52, 211, 153, ${alpha.toFixed(3)})`
              : `rgba(129, 140, 248, ${alpha.toFixed(3)})`;
        } else {
          r = baseDotR * (0.94 + proximityEnergy * 0.26);
          const baseAlpha = deptHasSales ? 0.25 : 0.15;
          const alpha = Math.min(0.86, baseAlpha + shimmer * 0.09 + proximityEnergy * 0.46);
          ctx.fillStyle =
            proximityEnergy > 0.15 || deptHasSales
              ? `rgba(45, 212, 191, ${alpha.toFixed(3)})`
              : `rgba(56, 189, 248, ${alpha.toFixed(3)})`;
        }

        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Siglas departamentales discretas sobre la matriz
      ctx.save();
      ctx.font = '700 9px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let i = 0; i < deptHubEntries.length; i++) {
        const dh = deptHubEntries[i];
        const dx = mapX + dh.nx * mapW;
        const dy = mapY + dh.ny * mapH;
        const isActiveDept = activeDepts.has(dh.dept);
        ctx.fillStyle = isActiveDept ? 'rgba(167, 243, 208, 0.68)' : 'rgba(148, 163, 184, 0.32)';
        ctx.fillText(dh.shortLabel, dx, dy - 10);
      }
      ctx.restore();

      // 5. Nodo Central Aromaniak (Sucursal C.C. El Rosal, San Salvador)
      const hqX = mapX + hqNorm.nx * mapW;
      const hqY = mapY + hqNorm.ny * mapH;

      // 6. Arcos fotónicos desde Central San Salvador hacia compras con envío en todo el país
      for (let i = 0; i < orders.length; i++) {
        const ord = orders[i];
        if (ord.isStoreWalkIn) continue;
        const ox = mapX + ord.nx * mapW;
        const oy = mapY + ord.ny * mapH;
        const dist = Math.hypot(ox - hqX, oy - hqY);
        if (dist < 10) continue;

        const isSelected = activeId === ord.id;
        const midX = (hqX + ox) * 0.5;
        const midY = (hqY + oy) * 0.5 - Math.min(54, dist * 0.26);

        ctx.save();
        const grad = ctx.createLinearGradient(hqX, hqY, ox, oy);
        if (ord.channel === 'ONLINE') {
          grad.addColorStop(0, 'rgba(251, 191, 36, 0.16)');
          grad.addColorStop(0.5, isSelected ? 'rgba(56, 189, 248, 0.75)' : 'rgba(56, 189, 248, 0.28)');
          grad.addColorStop(1, isSelected ? 'rgba(56, 189, 248, 0.95)' : 'rgba(56, 189, 248, 0.48)');
        } else {
          grad.addColorStop(0, 'rgba(251, 191, 36, 0.16)');
          grad.addColorStop(0.5, isSelected ? 'rgba(16, 185, 129, 0.75)' : 'rgba(16, 185, 129, 0.28)');
          grad.addColorStop(1, isSelected ? 'rgba(16, 185, 129, 0.95)' : 'rgba(16, 185, 129, 0.48)');
        }
        ctx.strokeStyle = grad;
        ctx.lineWidth = isSelected ? 2 : 1.15;
        ctx.beginPath();
        ctx.moveTo(hqX, hqY);
        ctx.quadraticCurveTo(midX, midY, ox, oy);
        ctx.stroke();

        // Fotón viajero a lo largo del arco
        if (!reducedMotionRef.current && (isSelected || i < 10)) {
          const u = (t * 0.42 + i * 0.19) % 1;
          const inv = 1 - u;
          const pxArc = inv * inv * hqX + 2 * inv * u * midX + u * u * ox;
          const pyArc = inv * inv * hqY + 2 * inv * u * midY + u * u * oy;
          ctx.fillStyle = ord.channel === 'ONLINE' ? '#bae6fd' : '#a7f3d0';
          ctx.beginPath();
          ctx.arc(pxArc, pyArc, isSelected ? 2.4 : 1.6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Dibujar emblema diamante de Central El Rosal
      ctx.save();
      const hqGlow = ctx.createRadialGradient(hqX, hqY, 1, hqX, hqY, 14);
      hqGlow.addColorStop(0, 'rgba(251, 191, 36, 0.55)');
      hqGlow.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = hqGlow;
      ctx.beginPath();
      ctx.arc(hqX, hqY, 14, 0, Math.PI * 2);
      ctx.fill();

      ctx.translate(hqX, hqY);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#fbbf24';
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 1.2;
      ctx.fillRect(-3.6, -3.6, 7.2, 7.2);
      ctx.strokeRect(-3.6, -3.6, 7.2, 7.2);
      ctx.restore();

      // 7. Puntos luminosos por cada compra realizada en El Salvador hoy
      for (let i = orders.length - 1; i >= 0; i--) {
        const ord = orders[i];
        const ox = mapX + ord.nx * mapW;
        const oy = mapY + ord.ny * mapH;
        const isSelected = activeId === ord.id;
        const isLatest = i === 0;
        const isOnline = ord.channel === 'ONLINE';

        const coreRgb = isOnline ? '56, 189, 248' : '16, 185, 129';
        const brightHex = isOnline ? '#38bdf8' : '#10b981';

        // Halo radial de luz alrededor del punto de compra
        const haloR = isSelected ? 22 : isLatest ? 17 : 12;
        const halo = ctx.createRadialGradient(ox, oy, 1, ox, oy, haloR);
        halo.addColorStop(0, `rgba(${coreRgb}, ${isSelected ? '0.78' : '0.52'})`);
        halo.addColorStop(0.5, `rgba(${coreRgb}, ${isSelected ? '0.28' : '0.16'})`);
        halo.addColorStop(1, `rgba(${coreRgb}, 0)`);
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(ox, oy, haloR, 0, Math.PI * 2);
        ctx.fill();

        // Onda radar suave en la última compra y en la orden seleccionada
        if (!reducedMotionRef.current && (isSelected || isLatest)) {
          const phase = (t * 0.65 + (isSelected ? 0 : 0.35)) % 1;
          const ringR = 5 + phase * (isSelected ? 24 : 18);
          const ringAlpha = (1 - phase) * (isSelected ? 0.85 : 0.55);
          ctx.strokeStyle = `rgba(${coreRgb}, ${ringAlpha.toFixed(3)})`;
          ctx.lineWidth = isSelected ? 1.8 : 1.3;
          ctx.beginPath();
          ctx.arc(ox, oy, ringR, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Retícula tecnológica si el usuario está inspeccionando esta orden en la lista
        if (isSelected) {
          ctx.strokeStyle = `rgba(${coreRgb}, 0.9)`;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(ox, oy, 9.5, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Núcleo brillante del punto de compra
        ctx.fillStyle = brightHex;
        ctx.beginPath();
        ctx.arc(ox, oy, isSelected ? 4.8 : 3.7, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ox, oy, isSelected ? 2.2 : 1.65, 0, Math.PI * 2);
        ctx.fill();
      }

      // 8. Ondas expansivas de choque (shockwaves) cuando entra una orden nueva en tiempo real
      if (!reducedMotionRef.current && burstsRef.current.length > 0) {
        const activeBursts: ShockwaveBurst[] = [];
        for (const b of burstsRef.current) {
          const elapsed = (nowMs - b.startedAt) / 1000;
          if (elapsed > 3.2) continue;
          activeBursts.push(b);
          const bx = mapX + b.nx * mapW;
          const by = mapY + b.ny * mapH;
          const rgb = b.channel === 'ONLINE' ? '56, 189, 248' : '16, 185, 129';

          for (let waveIdx = 0; waveIdx < 2; waveIdx++) {
            const localT = elapsed - waveIdx * 0.35;
            if (localT < 0 || localT > 2.6) continue;
            const p = localT / 2.6;
            const radius = 6 + p * 54;
            const alpha = Math.pow(1 - p, 1.6) * 0.9;
            ctx.strokeStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 2.2 - p * 1.2;
            ctx.beginPath();
            ctx.arc(bx, by, radius, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
        burstsRef.current = activeBursts;
      }
    };

    drawFrameRef.current = () => drawScene(performance.now());

    const loop = (ts: number) => {
      if (!isLoopRunning) return;
      drawScene(ts);
      if (!reducedMotionRef.current) {
        rafId = requestAnimationFrame(loop);
      } else {
        isLoopRunning = false;
      }
    };

    const startLoop = () => {
      if (isSkippedByBrowserRef.current) return;
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      if (reducedMotionRef.current) {
        syncCanvasSize();
        drawScene(performance.now());
        return;
      }
      if (!isLoopRunning) {
        isLoopRunning = true;
        rafId = requestAnimationFrame(loop);
      }
    };

    const stopLoop = () => {
      isLoopRunning = false;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    startLoopRef.current = startLoop;
    stopLoopRef.current = stopLoop;

    syncCanvasSize();
    startLoop();

    const ro = new ResizeObserver(() => {
      syncCanvasSize();
      drawScene(performance.now());
    });
    ro.observe(stage);

    // Pausa eficiente cuando el navegador omite el renderizado al hacer scroll hacia abajo
    const handleContentVisibility = (ev: Event) => {
      const skipped = Boolean((ev as Event & { skipped?: boolean }).skipped);
      isSkippedByBrowserRef.current = skipped;
      if (skipped) {
        stopLoop();
      } else {
        startLoop();
      }
    };

    shell.addEventListener('contentvisibilityautostatechange', handleContentVisibility);

    let io: IntersectionObserver | null = null;
    if (typeof document !== 'undefined' && !('contentVisibility' in document.documentElement.style)) {
      io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            isSkippedByBrowserRef.current = !entry.isIntersecting;
            if (entry.isIntersecting) startLoop();
            else stopLoop();
          });
        },
        { rootMargin: '200px' }
      );
      io.observe(shell);
    }

    return () => {
      stopLoop();
      ro.disconnect();
      shell.removeEventListener('contentvisibilityautostatechange', handleContentVisibility);
      io?.disconnect();
    };
  }, [reducedMotion]);

  // Redibujar inmediatamente cuando llegan datos en modo reducedMotion
  useEffect(() => {
    if (reducedMotion) {
      drawFrameRef.current?.();
    }
  }, [liveData, reducedMotion]);

  // Interacción táctil / cursor sobre los puntos del mapa de El Salvador
  const handleCanvasPointerMove = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    const stage = mapStageRef.current;
    const data = liveDataRef.current;
    if (!stage || !data || data.orders.length === 0) {
      setHoveredSpot(null);
      return;
    }

    const rect = stage.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    const padX = Math.max(18, rect.width * 0.045);
    const padY = Math.max(20, rect.height * 0.065);
    const availW = Math.max(120, rect.width - padX * 2);
    const availH = Math.max(100, rect.height - padY * 2);
    let mapW = availW;
    let mapH = mapW / SV_MAP_BOUNDS.aspectRatio;
    if (mapH > availH) {
      mapH = availH;
      mapW = mapH * SV_MAP_BOUNDS.aspectRatio;
    }
    const mapX = (rect.width - mapW) * 0.5;
    const mapY = (rect.height - mapH) * 0.5;

    let closestOrd: LiveSaleOrderDto | null = null;
    let minDist = 24;

    for (const ord of data.orders) {
      const ox = mapX + ord.nx * mapW;
      const oy = mapY + ord.ny * mapH;
      const d = Math.hypot(px - ox, py - oy);
      if (d < minDist) {
        minDist = d;
        closestOrd = ord;
      }
    }

    if (!closestOrd) {
      setHoveredSpot(null);
      return;
    }

    setHighlightedOrderId(closestOrd.id);
    setHoveredSpot({
      screenX: Math.min(rect.width - 130, Math.max(130, mapX + closestOrd.nx * mapW)),
      screenY: Math.max(54, mapY + closestOrd.ny * mapH - 14),
      title: closestOrd.locationLabel,
      subtitle: `${closestOrd.orderNumber} · ${closestOrd.customerName}`,
      totalSales: closestOrd.total,
      totalProfit: closestOrd.profit,
      marginPct: closestOrd.marginPct,
      ordersCount: 1,
      channel: closestOrd.channel,
    });
  }, []);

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
  const animatedSales = useAnimatedMoney(summary.totalSales, reducedMotion);
  const animatedProfit = useAnimatedMoney(summary.totalProfit, reducedMotion);

  const formattedDateSv = useMemo(() => {
    try {
      return new Date().toLocaleDateString('es-SV', {
        timeZone: 'America/El_Salvador',
        weekday: 'short',
        day: 'numeric',
        month: 'short',
      });
    } catch {
      return liveData?.dateSv || '';
    }
  }, [liveData?.dateSv]);

  const highlightedOrder = useMemo(
    () => orders.find((o) => o.id === highlightedOrderId) || orders[0] || null,
    [orders, highlightedOrderId]
  );

  return (
    <section
      ref={shellRef}
      aria-label="Monitor en vivo de ventas y márgenes en El Salvador"
      className="sv-live-hero-shell relative overflow-hidden rounded-3xl bg-[#050814] text-slate-100 border border-cyan-500/20 shadow-[0_20px_50px_-15px_rgba(6,182,212,0.22)] p-4 sm:p-6"
    >
      {/* Auroras fotónicas de fondo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 -left-24 h-72 w-72 rounded-full bg-cyan-500/12 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 right-1/4 h-72 w-72 rounded-full bg-emerald-500/10 blur-3xl"
      />

      {/* ================= BARRA SUPERIOR: CABECERA LIVE & MÉTRICAS DE PRESUMIR ================= */}
      <div className="relative z-10 flex flex-col gap-4 pb-4 sm:pb-5 border-b border-white/10">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="relative flex h-2.5 w-2.5 shrink-0">
              <span className="sv-live-radar-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_10px_#34d399]" />
            </span>
            <span className="text-[11px] sm:text-xs font-black uppercase tracking-[0.2em] text-emerald-300">
              Aromaniak Live View
            </span>
            <span className="hidden sm:inline-block text-slate-600">·</span>
            <span className="hidden sm:inline-block text-xs font-semibold text-slate-400">
              El Salvador en Tiempo Real
            </span>
          </div>

          <div className="flex items-center gap-2 text-[11px] font-mono text-slate-400">
            <span className="capitalize text-slate-300 font-sans font-semibold">{formattedDateSv}</span>
            {svClock && (
              <span className="px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-cyan-300 font-bold">
                {svClock}
              </span>
            )}
          </div>
        </div>

        {/* 4 Tarjetas Ejecutivas Live (Ventas, Margen Real, Órdenes, Puntos Activos) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
          {/* 1. Ventas de Hoy */}
          <div className="rounded-2xl bg-white/[0.04] border border-white/10 px-3.5 py-3 sm:px-4 sm:py-3.5 backdrop-blur-xs">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Ventas de Hoy
              </span>
              <DollarSign className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            </div>
            <div className="mt-1 text-xl sm:text-3xl font-black font-mono tracking-tight text-white tabular-nums">
              ${animatedSales.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10px] sm:text-[11px] text-slate-400 font-medium">
              <span className="text-cyan-300 font-mono">Web ${summary.onlineSales.toFixed(2)}</span>
              <span className="text-slate-600">·</span>
              <span className="text-emerald-300 font-mono">POS ${summary.posSales.toFixed(2)}</span>
            </div>
          </div>

          {/* 2. Utilidad & Margen Real */}
          <div className="rounded-2xl bg-emerald-500/[0.07] border border-emerald-400/25 px-3.5 py-3 sm:px-4 sm:py-3.5 backdrop-blur-xs">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-emerald-200/80">
                Ganancia & Margen
              </span>
              <TrendingUp className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            </div>
            <div className="mt-1 flex items-baseline gap-2 flex-wrap">
              <span className="text-xl sm:text-3xl font-black font-mono tracking-tight text-emerald-300 tabular-nums">
                +${animatedProfit.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
              <span className="px-1.5 py-0.5 rounded-md bg-emerald-400/20 border border-emerald-400/30 text-[10px] sm:text-xs font-black font-mono text-emerald-200">
                {summary.marginPct.toFixed(1)}%
              </span>
            </div>
            <div className="mt-1.5 text-[10px] sm:text-[11px] text-slate-400 font-medium truncate">
              Costo directo: <span className="font-mono text-slate-300">${summary.totalCost.toFixed(2)}</span>
            </div>
          </div>

          {/* 3. Órdenes del Día & Ticket Promedio */}
          <div className="rounded-2xl bg-white/[0.04] border border-white/10 px-3.5 py-3 sm:px-4 sm:py-3.5 backdrop-blur-xs">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Órdenes Hoy
              </span>
              <ShoppingBag className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-xl sm:text-3xl font-black font-mono tracking-tight text-white tabular-nums">
                {summary.ordersCount}
              </span>
              <span className="text-[10px] sm:text-xs font-bold font-mono text-cyan-300 bg-cyan-500/15 px-1.5 py-0.5 rounded">
                ${summary.avgTicket.toFixed(2)} prom.
              </span>
            </div>
            <div className="mt-1.5 flex items-center gap-1.5 text-[10px] sm:text-[11px] text-slate-400 font-medium">
              <span>{summary.onlineOrdersCount} Online</span>
              <span className="text-slate-600">·</span>
              <span>{summary.posOrdersCount} POS</span>
            </div>
          </div>

          {/* 4. Puntos de Compra en El Salvador */}
          <div className="rounded-2xl bg-white/[0.04] border border-white/10 px-3.5 py-3 sm:px-4 sm:py-3.5 backdrop-blur-xs">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Mapa Activo Hoy
              </span>
              <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-xl sm:text-3xl font-black font-mono tracking-tight text-white tabular-nums">
                {summary.activePointsCount}
              </span>
              <span className="text-[10px] sm:text-xs font-bold text-slate-300">
                {summary.activePointsCount === 1 ? 'punto' : 'puntos'}
              </span>
            </div>
            <div className="mt-1.5 flex items-center gap-1.5 text-[10px] sm:text-[11px] text-slate-400 font-medium truncate">
              <span>{summary.activeDepartmentsCount}/14 deptos</span>
              <span className="text-slate-600">·</span>
              <span className="font-mono text-slate-300">{summary.ouncesSoldCount} oz</span>
            </div>
          </div>
        </div>
      </div>

      {/* ================= ESCENARIO PRINCIPAL: MAPA DE PÍXELES DE LUZ + STREAM DE ÓRDENES ================= */}
      <div className="relative z-10 mt-4 sm:mt-5 grid grid-cols-1 xl:grid-cols-12 gap-4 sm:gap-5 items-stretch">
        {/* COLUMNA IZQUIERDA (7/12): MAPA TECNOLÓGICO DE EL SALVADOR */}
        <div className="xl:col-span-7 flex flex-col justify-between rounded-2xl bg-[#070d1f]/90 border border-cyan-400/15 overflow-hidden relative min-h-[290px] sm:min-h-[390px]">
          {/* Barra HUD superior dentro del mapa */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-3.5 pb-1 z-10">
            <div className="flex items-center gap-2">
              <Activity className="w-3.5 h-3.5 text-cyan-400" />
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-200">
                Red Fotónica · El Salvador
              </span>
            </div>

            {highlightedOrder ? (
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/[0.06] border border-white/10 text-[11px] max-w-full truncate">
                <span
                  className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                    highlightedOrder.channel === 'ONLINE' ? 'bg-cyan-400' : 'bg-emerald-400'
                  }`}
                />
                <span className="text-slate-300 font-semibold truncate">
                  {highlightedOrder.locationLabel}
                </span>
                <span className="text-slate-500">·</span>
                <span className="font-mono font-black text-emerald-300 shrink-0">
                  ${highlightedOrder.total.toFixed(2)}
                </span>
              </div>
            ) : (
              <span className="text-[11px] text-slate-400 font-medium">
                14 departamentos monitoreados
              </span>
            )}
          </div>

          {/* Lienzo de 2,838 Píxeles de Luz */}
          <div ref={mapStageRef} className="relative flex-1 w-full min-h-[235px] sm:min-h-[325px]">
            <canvas
              ref={canvasRef}
              onPointerMove={handleCanvasPointerMove}
              onPointerLeave={() => setHoveredSpot(null)}
              aria-label="Mapa tecnológico de píxeles de luz de El Salvador con puntos de compra activos hoy"
              role="img"
              className="block w-full h-full cursor-crosshair touch-pan-y"
            />

            {/* Tooltip flotante al pasar el cursor o tocar un punto de compra */}
            {hoveredSpot && (
              <div
                style={{
                  left: `${hoveredSpot.screenX}px`,
                  top: `${hoveredSpot.screenY}px`,
                }}
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-full z-20 min-w-[195px] max-w-[240px] rounded-xl bg-slate-950/95 border border-cyan-400/35 px-3 py-2 shadow-xl backdrop-blur-md"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-black text-white truncate">{hoveredSpot.title}</span>
                  <span
                    className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded ${
                      hoveredSpot.channel === 'ONLINE'
                        ? 'bg-cyan-500/20 text-cyan-300'
                        : 'bg-emerald-500/20 text-emerald-300'
                    }`}
                  >
                    {hoveredSpot.channel === 'ONLINE' ? 'WEB' : 'POS'}
                  </span>
                </div>
                <p className="text-[10px] text-slate-400 truncate mt-0.5">{hoveredSpot.subtitle}</p>
                <div className="mt-1.5 pt-1.5 border-t border-white/10 flex items-center justify-between text-[11px] font-mono">
                  <span className="font-black text-white">${hoveredSpot.totalSales.toFixed(2)}</span>
                  <span className="font-bold text-emerald-300">
                    +${hoveredSpot.totalProfit.toFixed(2)} ({hoveredSpot.marginPct}%)
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Leyenda inferior del mapa */}
          <div className="px-4 py-2.5 border-t border-white/[0.06] bg-black/25 flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-slate-400">
            <div className="flex flex-wrap items-center gap-3.5">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-cyan-400 shadow-[0_0_8px_#38bdf8]" />
                <span>Compra Online</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#10b981]" />
                <span>Compra POS / Domicilio</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rotate-45 bg-amber-400 inline-block" />
                <span>Central El Rosal</span>
              </span>
            </div>
            <span className="font-mono text-[10px] text-slate-500">
              13.70°N · 89.22°W
            </span>
          </div>
        </div>

        {/* COLUMNA DERECHA (5/12): LISTA EN VIVO DE TODAS LAS ÓRDENES DEL DÍA (ESTILO SHOPIFY LIVE) */}
        <div className="xl:col-span-5 flex flex-col rounded-2xl bg-[#070d1f]/90 border border-white/10 overflow-hidden min-h-[290px] sm:min-h-[390px] max-h-[450px]">
          <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-2 bg-white/[0.02]">
            <div className="flex items-center gap-2 min-w-0">
              <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
              <div className="min-w-0">
                <h3 className="text-xs sm:text-sm font-black text-white truncate">
                  Órdenes del Día en Vivo
                </h3>
                <p className="text-[10.5px] text-slate-400 truncate">
                  Toca una orden para localizar su punto en el mapa
                </p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-[11px] font-black font-mono text-emerald-300 shrink-0">
              {orders.length} {orders.length === 1 ? 'orden' : 'órdenes'}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2 scrollbar-thin">
            {isInitialLoading && !liveData ? (
              <div className="h-full min-h-[220px] flex flex-col items-center justify-center text-center px-4 gap-2">
                <div className="h-6 w-6 rounded-full border-2 border-cyan-400/30 border-t-cyan-400 animate-spin" />
                <p className="text-xs text-slate-400 font-medium">
                  Sincronizando radar de ventas de hoy en El Salvador…
                </p>
              </div>
            ) : orders.length === 0 ? (
              <div className="h-full min-h-[240px] flex flex-col items-center justify-center text-center px-5 py-8 gap-2.5">
                <div className="h-11 w-11 rounded-2xl bg-cyan-500/10 border border-cyan-400/25 flex items-center justify-center text-cyan-300">
                  <MapPin className="w-5 h-5" />
                </div>
                <p className="text-xs sm:text-sm font-bold text-slate-200">
                  Esperando la primera compra del día
                </p>
                <p className="text-[11px] text-slate-400 max-w-[260px] leading-relaxed">
                  Cada venta registrada hoy en tienda online o POS encenderá su punto en el mapa y caerá aquí en tiempo real con su margen.
                </p>
              </div>
            ) : (
              orders.map((ord) => {
                const isSelected = highlightedOrder?.id === ord.id;
                const isFresh = Boolean(freshOrderIds[ord.id]);
                const isOnline = ord.channel === 'ONLINE';

                return (
                  <div
                    key={ord.id}
                    data-fresh={isFresh ? 'true' : undefined}
                    style={{ viewTransitionName: sanitizeTransitionName(ord.id) }}
                    onMouseEnter={() => setHighlightedOrderId(ord.id)}
                    onClick={() => setHighlightedOrderId(ord.id)}
                    className={`sv-live-order-card rounded-xl p-3 border cursor-pointer ${
                      isFresh
                        ? 'bg-emerald-500/15 border-emerald-400/50 shadow-[0_0_20px_rgba(16,185,129,0.22)]'
                        : isSelected
                        ? 'bg-white/[0.08] border-cyan-400/45 shadow-[0_4px_16px_rgba(56,189,248,0.12)]'
                        : 'bg-white/[0.03] border-white/[0.07] hover:bg-white/[0.06] hover:border-white/15'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      {/* Izquierda: Canal, Orden, Cliente, Municipio e Ítems */}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9.5px] font-black uppercase tracking-wider ${
                              isOnline
                                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/30'
                                : 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                            }`}
                          >
                            {isOnline ? (
                              <Globe className="w-2.5 h-2.5" />
                            ) : ord.isDomicilio ? (
                              <Truck className="w-2.5 h-2.5" />
                            ) : (
                              <Store className="w-2.5 h-2.5" />
                            )}
                            <span>{isOnline ? 'Online' : ord.isDomicilio ? 'POS Envío' : 'POS'}</span>
                          </span>

                          <span className="font-mono text-[11px] font-bold text-slate-300 truncate">
                            {ord.orderNumber}
                          </span>

                          <span className="text-[10px] text-slate-500 font-mono">
                            {ord.timeLabel}
                          </span>

                          {isFresh && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-400 text-slate-950 text-[9px] font-black uppercase tracking-wider">
                              Nueva
                            </span>
                          )}
                        </div>

                        <div className="mt-1 flex items-center gap-1.5 text-xs font-bold text-white truncate">
                          <span className="truncate">{ord.customerName}</span>
                        </div>

                        <div className="mt-0.5 flex items-center gap-1 text-[11px] text-cyan-200/85 font-medium truncate">
                          <MapPin className="w-3 h-3 text-cyan-400 shrink-0" />
                          <span className="truncate">{ord.locationLabel}</span>
                        </div>

                        <p className="mt-1 text-[10.5px] text-slate-400 truncate">
                          {ord.itemsPreview}
                        </p>
                      </div>

                      {/* Derecha: Monto Total y Margen Real ($ y %) */}
                      <div className="text-right shrink-0 flex flex-col items-end justify-between">
                        <span className="text-sm sm:text-base font-black font-mono text-white tabular-nums">
                          ${ord.total.toFixed(2)}
                        </span>
                        <span className="mt-1 inline-flex items-center px-1.5 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-400/25 text-[10px] font-black font-mono text-emerald-300 tabular-nums">
                          +${ord.profit.toFixed(2)} · {ord.marginPct.toFixed(0)}%
                        </span>
                        <span className="mt-1 text-[9.5px] font-mono text-slate-500">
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
