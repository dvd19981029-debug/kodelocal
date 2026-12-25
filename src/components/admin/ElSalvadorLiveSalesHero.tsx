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
  channel: 'ONLINE' | 'POS';
}

interface ElSalvadorLiveSalesHeroProps {
  period?: 'hoy' | '7d' | 'mes' | 'anio' | 'todo';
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
    const duration = 500;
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

export default function ElSalvadorLiveSalesHero({
  period = 'hoy',
  onLiveSaleArrived,
}: ElSalvadorLiveSalesHeroProps) {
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

  const fetchLiveSales = useCallback(async (opts: { silent?: boolean } = {}) => {
    if (!opts.silent) setIsInitialLoading(true);
    try {
      const res = await fetch(`/api/admin/live-sales?period=${encodeURIComponent(period)}`, { cache: 'no-store' });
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
  }, [period]);

  // Reiniciar baseline de IDs conocidos al cambiar de período para no disparar ondas falsas
  useEffect(() => {
    knownOrderIdsRef.current = null;
    setHighlightedOrderId(null);
    setHoveredSpot(null);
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

  // Renderizado del mapa de píxeles de luz en modo claro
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

      // 1. Matriz uniforme en morado claro suave (fondo limpio sin ruido visual que opaque los puntos)
      const cellPitch = mapW / 96;
      const dotR = Math.max(1.2, Math.min(1.9, cellPitch * 0.24));

      for (let i = 0; i < pixels.length; i++) {
        const px = pixels[i];
        const x = mapX + px.nx * mapW;
        const y = mapY + px.ny * mapH;

        const deptHasSales = activeDepts.has(px.dept);

        if (px.edge === 2) {
          // Contorno nacional y costas en morado claro definido
          ctx.fillStyle = 'rgba(139, 92, 246, 0.58)';
          ctx.beginPath();
          ctx.arc(x, y, dotR * 1.12, 0, Math.PI * 2);
          ctx.fill();
        } else if (px.edge === 1) {
          // Divisiones departamentales muy sutiles
          ctx.fillStyle = 'rgba(167, 139, 250, 0.42)';
          ctx.beginPath();
          ctx.arc(x, y, dotR * 0.92, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Relleno interior morado pastel limpio y homogéneo
          ctx.fillStyle = deptHasSales
            ? 'rgba(167, 139, 250, 0.36)'
            : 'rgba(196, 181, 253, 0.32)';
          ctx.beginPath();
          ctx.arc(x, y, dotR * 0.9, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 2. Referencias limpias de las 4 ciudades principales con halo blanco para máxima lectura
      const keyAnchors = [
        { label: 'Santa Ana', lat: 14.08, lng: -89.56 },
        { label: 'San Salvador', lat: 13.78, lng: -89.22 },
        { label: 'San Miguel', lat: 13.57, lng: -88.18 },
        { label: 'La Unión', lat: 13.42, lng: -87.84 },
      ];
      ctx.save();
      ctx.font = '700 10.5px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      for (const anchor of keyAnchors) {
        const pt = projectLatLngToMap(anchor.lat, anchor.lng);
        const ax = mapX + pt.nx * mapW;
        const ay = mapY + pt.ny * mapH;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.lineWidth = 3.5;
        ctx.strokeText(anchor.label, ax, ay);
        ctx.fillStyle = 'rgba(71, 85, 105, 0.78)';
        ctx.fillText(anchor.label, ax, ay);
      }
      ctx.restore();

      // 3. Sucursal Central (C.C. El Rosal, San Salvador)
      const hqX = mapX + hqNorm.nx * mapW;
      const hqY = mapY + hqNorm.ny * mapH;

      // 4. Mostrar arco limpio SOLO para la orden seleccionada/activa (cero telaraña de líneas)
      const selectedOrder = orders.find((o) => o.id === activeId) || orders[0] || null;
      if (selectedOrder && !selectedOrder.isStoreWalkIn) {
        const sx = mapX + selectedOrder.nx * mapW;
        const sy = mapY + selectedOrder.ny * mapH;
        const dist = Math.hypot(sx - hqX, sy - hqY);
        if (dist >= 12) {
          const midX = (hqX + sx) * 0.5;
          const midY = (hqY + sy) * 0.5 - Math.min(46, dist * 0.24);
          ctx.save();
          ctx.strokeStyle = selectedOrder.channel === 'ONLINE' ? 'rgba(37, 99, 235, 0.65)' : 'rgba(5, 150, 105, 0.65)';
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 4]);
          ctx.beginPath();
          ctx.moveTo(hqX, hqY);
          ctx.quadraticCurveTo(midX, midY, sx, sy);
          ctx.stroke();
          ctx.setLineDash([]);

          if (!reducedMotionRef.current) {
            const u = (t * 0.45) % 1;
            const inv = 1 - u;
            const pxArc = inv * inv * hqX + 2 * inv * u * midX + u * u * sx;
            const pyArc = inv * inv * hqY + 2 * inv * u * midY + u * u * sy;
            ctx.fillStyle = selectedOrder.channel === 'ONLINE' ? '#2563eb' : '#059669';
            ctx.beginPath();
            ctx.arc(pxArc, pyArc, 3.2, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }

      // 5. Puntos agrupados por municipio (alto contraste con borde blanco nítido y contador)
      const sortedHotspots = [...hotspots].sort((a, b) => a.ordersCount - b.ordersCount);
      for (const hs of sortedHotspots) {
        const hx = mapX + hs.nx * mapW;
        const hy = mapY + hs.ny * mapH;
        const isOnlineDominant = hs.onlineCount >= hs.posCount;
        const isSelectedSpot = Boolean(
          selectedOrder &&
            ((hs.isStoreWalkIn && selectedOrder.isStoreWalkIn) ||
              (!hs.isStoreWalkIn &&
                !selectedOrder.isStoreWalkIn &&
                hs.deptCode === selectedOrder.deptCode &&
                hs.municipality.toUpperCase() === selectedOrder.municipality.toUpperCase()))
        );

        const fillHex = hs.isStoreWalkIn
          ? '#d97706'
          : isOnlineDominant
          ? '#2563eb'
          : '#059669';
        const rgb = hs.isStoreWalkIn
          ? '217, 119, 6'
          : isOnlineDominant
          ? '37, 99, 235'
          : '5, 150, 105';

        const pinRadius =
          hs.ordersCount >= 15
            ? 12.5
            : hs.ordersCount >= 5
            ? 10.5
            : hs.ordersCount >= 2
            ? 8.5
            : 6;

        // Onda pulso suave solo en el punto seleccionado
        if (!reducedMotionRef.current && isSelectedSpot) {
          const phase = (t * 0.65) % 1;
          const ringR = pinRadius + 2 + phase * 18;
          const ringAlpha = (1 - phase) * 0.65;
          ctx.strokeStyle = `rgba(${rgb}, ${ringAlpha.toFixed(3)})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(hx, hy, ringR, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Sombra limpia para despegar el pin del fondo morado claro
        ctx.save();
        ctx.shadowColor = 'rgba(15, 23, 42, 0.25)';
        ctx.shadowBlur = 7;
        ctx.shadowOffsetY = 2;

        // Aro blanco grueso de contraste
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(hx, hy, pinRadius + 2.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Círculo sólido de alto contraste
        ctx.fillStyle = fillHex;
        ctx.beginPath();
        ctx.arc(hx, hy, pinRadius, 0, Math.PI * 2);
        ctx.fill();

        // Número de compras dentro si hay 2+ compras en ese punto
        if (hs.ordersCount >= 2) {
          ctx.fillStyle = '#ffffff';
          ctx.font = `800 ${hs.ordersCount >= 100 ? 8.5 : 9.5}px ui-monospace, SFMono-Regular, Menlo, monospace`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(hs.ordersCount), hx, hy + 0.5);
        } else {
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(hx, hy, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 6. Ondas al entrar una compra nueva en vivo
      if (!reducedMotionRef.current && burstsRef.current.length > 0) {
        const activeBursts: ShockwaveBurst[] = [];
        for (const b of burstsRef.current) {
          const elapsed = (nowMs - b.startedAt) / 1000;
          if (elapsed > 3.2) continue;
          activeBursts.push(b);
          const bx = mapX + b.nx * mapW;
          const by = mapY + b.ny * mapH;
          const rgb = b.channel === 'ONLINE' ? '37, 99, 235' : '5, 150, 105';

          for (let waveIdx = 0; waveIdx < 2; waveIdx++) {
            const localT = elapsed - waveIdx * 0.35;
            if (localT < 0 || localT > 2.6) continue;
            const p = localT / 2.6;
            const radius = 8 + p * 44;
            const alpha = Math.pow(1 - p, 1.6) * 0.8;
            ctx.strokeStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 2.2 - p * 1.1;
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

  useEffect(() => {
    if (reducedMotion) {
      drawFrameRef.current?.();
    }
  }, [liveData, reducedMotion]);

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

    let closestHotspot: LiveSaleHotspotDto | null = null;
    let minDist = 26;

    for (const hs of data.hotspots) {
      const hx = mapX + hs.nx * mapW;
      const hy = mapY + hs.ny * mapH;
      const d = Math.hypot(px - hx, py - hy);
      if (d < minDist) {
        minDist = d;
        closestHotspot = hs;
      }
    }

    if (!closestHotspot) {
      setHoveredSpot(null);
      return;
    }

    const matchingOrder = data.orders.find((o) =>
      closestHotspot!.isStoreWalkIn
        ? o.isStoreWalkIn
        : !o.isStoreWalkIn &&
          o.deptCode === closestHotspot!.deptCode &&
          o.municipality.toUpperCase() === closestHotspot!.municipality.toUpperCase()
    );
    if (matchingOrder) setHighlightedOrderId(matchingOrder.id);

    const marginPct =
      closestHotspot.totalSales > 0
        ? Number(((closestHotspot.totalProfit / closestHotspot.totalSales) * 100).toFixed(1))
        : 0;

    setHoveredSpot({
      screenX: Math.min(rect.width - 130, Math.max(130, mapX + closestHotspot.nx * mapW)),
      screenY: Math.max(58, mapY + closestHotspot.ny * mapH - 16),
      title: closestHotspot.locationLabel,
      subtitle: `${closestHotspot.ordersCount} ${
        closestHotspot.ordersCount === 1 ? 'compra' : 'compras'
      } (${closestHotspot.onlineCount} web · ${closestHotspot.posCount} local)`,
      totalSales: closestHotspot.totalSales,
      totalProfit: closestHotspot.totalProfit,
      marginPct,
      channel: closestHotspot.onlineCount >= closestHotspot.posCount ? 'ONLINE' : 'POS',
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

  const periodLabel =
    period === 'hoy'
      ? 'Hoy'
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

  return (
    <section
      ref={shellRef}
      aria-label="Mapa de ventas en vivo en El Salvador"
      className="sv-live-hero-shell clay-card p-4 sm:p-6 bg-white border border-slate-200/80"
    >
      {/* Cabecera compacta sin duplicar los KPIs financieros principales */}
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
            {summary.activePointsCount} {summary.activePointsCount === 1 ? 'punto' : 'puntos'} · {summary.activeDepartmentsCount}/14 deptos
          </span>
          {svClock && (
            <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-700 font-bold">
              {svClock}
            </span>
          )}
        </div>
      </div>

      {/* Mapa de El Salvador + Lista de órdenes del período */}
      <div className="mt-4 grid grid-cols-1 xl:grid-cols-12 gap-4 sm:gap-5 items-stretch">
        {/* Mapa (7/12) */}
        <div className="xl:col-span-7 flex flex-col justify-between rounded-2xl bg-white border border-slate-200/80 overflow-hidden relative min-h-[290px] sm:min-h-[390px]">
          <div className="flex flex-wrap items-center justify-end gap-2 px-4 pt-3 pb-0 z-10 min-h-[34px]">
            {highlightedOrder && (
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-50 border border-slate-200 text-[11px] max-w-full truncate">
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

          <div ref={mapStageRef} className="relative flex-1 w-full min-h-[235px] sm:min-h-[325px]">
            <canvas
              ref={canvasRef}
              onPointerMove={handleCanvasPointerMove}
              onPointerLeave={() => setHoveredSpot(null)}
              aria-label="Mapa de El Salvador con puntos de compra activos hoy"
              role="img"
              className="block w-full h-full cursor-crosshair touch-pan-y"
            />

            {hoveredSpot && (
              <div
                style={{
                  left: `${hoveredSpot.screenX}px`,
                  top: `${hoveredSpot.screenY}px`,
                }}
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-full z-20 min-w-[195px] max-w-[240px] rounded-xl bg-white border border-slate-200 px-3 py-2 shadow-lg"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-black text-slate-900 truncate">{hoveredSpot.title}</span>
                  <span
                    className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded ${
                      hoveredSpot.channel === 'ONLINE'
                        ? 'bg-indigo-100 text-indigo-700'
                        : 'bg-emerald-100 text-emerald-700'
                    }`}
                  >
                    {hoveredSpot.channel === 'ONLINE' ? 'Web' : 'Local'}
                  </span>
                </div>
                <p className="text-[10px] text-slate-500 truncate mt-0.5">{hoveredSpot.subtitle}</p>
                <div className="mt-1.5 pt-1.5 border-t border-slate-100 flex items-center justify-between text-[11px] font-mono">
                  <span className="font-black text-slate-900">${hoveredSpot.totalSales.toFixed(2)}</span>
                  <span className="font-bold text-emerald-700">
                    +${hoveredSpot.totalProfit.toFixed(2)} ({hoveredSpot.marginPct}%)
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="px-4 py-2.5 border-t border-slate-100 bg-slate-50/70 flex flex-wrap items-center gap-4 text-[10.5px] text-slate-600 font-semibold">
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

        {/* Lista de órdenes del día (5/12) */}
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
                <p className="text-xs text-slate-500 font-medium">
                  Cargando órdenes de hoy...
                </p>
              </div>
            ) : orders.length === 0 ? (
              <div className="h-full min-h-[240px] flex flex-col items-center justify-center text-center px-5 py-8 gap-2">
                <div className="h-10 w-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-400">
                  <MapPin className="w-5 h-5" />
                </div>
                <p className="text-xs sm:text-sm font-bold text-slate-700">
                  Sin órdenes registradas hoy todavía
                </p>
                <p className="text-[11px] text-slate-500 max-w-[260px] leading-relaxed">
                  Las compras de hoy en tienda online y en el local aparecerán aquí automáticamente con su ubicación y margen.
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
                                ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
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
