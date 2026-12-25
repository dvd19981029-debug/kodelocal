'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import {
  Gift,
  LogIn,
  UserPlus,
  Download,
  MessageCircle,
  Clock,
  ShoppingBag,
  X,
  Coins,
  Square,
  Play,
} from 'lucide-react';
import { useCustomerAuth } from '@/context/CustomerAuthContext';
import {
  AROMANIAK_STORE_WHATSAPP,
  getPrizeDisplayMeta,
  type RouletteOutcomeType,
  type SlotSymbolId,
} from '@/lib/ruletaManiaka';

interface SlotsBalance {
  purchasedCredits: number;
  bonusCredits: number;
  totalSpinsPlayed: number;
  availableCredits: number;
  playableSpins: number;
  pendingConfirmationCredits?: number;
}

interface RoulettePrizeItem {
  id: string;
  outcome: RouletteOutcomeType;
  prizeLabel: string;
  claimCode: string;
  claimStatus: string;
  claimedAt: string | null;
  orderNumber: string;
  customerName: string;
  createdAt: string;
}

interface RouletteGrantItem {
  id: string;
  orderNumber: string;
  orderAmount: number;
  creditsGranted: number;
  bonusCredits: number;
  spinsUsed: number;
  remainingCredits: number;
  createdAt: string;
}

interface PendingOutcomePayload {
  result: {
    spinId: string;
    outcome: RouletteOutcomeType;
    reels: [SlotSymbolId, SlotSymbolId, SlotSymbolId];
    isPhysicalPrize: boolean;
    bonusCreditsAwarded: number;
    prizeLabel: string | null;
    claimCode: string | null;
    claimStatus: string;
    orderNumber: string;
    customerName: string;
    createdAt: string;
  };
  balance: SlotsBalance;
}

const SYMBOL_POOL: SlotSymbolId[] = ['BOTTLE', 'ESSENCE', 'STICKER', 'KIT_GOLD', 'ALCOHOL', 'DROP', 'PISETA'];

const SYMBOL_VISUALS: Record<
  SlotSymbolId,
  {
    label: string;
    tag: string;
    imageSrc?: string;
    tagBg: string;
    tagText: string;
  }
> = {
  BOTTLE: {
    label: 'Bote 100ml',
    tag: 'A ELEGIR',
    imageSrc: '/images/botes/bote_100ml_cilindrico_tapa_oro.jpg',
    tagBg: 'bg-emerald-100',
    tagText: 'text-emerald-800',
  },
  ESSENCE: {
    label: 'Esencia 1 Oz',
    tag: 'A ELEGIR',
    imageSrc: '/images/essence_bottle_blank.webp',
    tagBg: 'bg-purple-100',
    tagText: 'text-purple-800',
  },
  STICKER: {
    label: 'Sticker',
    tag: 'GRATIS',
    imageSrc: '/images/stickers/sticker_1.webp',
    tagBg: 'bg-indigo-100',
    tagText: 'text-indigo-800',
  },
  KIT_GOLD: {
    label: 'Bono +5',
    tag: '+5 CRÉD.',
    tagBg: 'bg-amber-100',
    tagText: 'text-amber-900',
  },
  ALCOHOL: {
    label: 'Alcohol 1L',
    tag: '+1 CRÉD.',
    imageSrc: '/images/insumos/alcohol_perfumero_fijador_1l.jpg',
    tagBg: 'bg-sky-100',
    tagText: 'text-sky-800',
  },
  DROP: {
    label: 'Decant',
    tag: '+0.5 CRÉD.',
    imageSrc: '/images/insumos/decant_10ml_tapa_plateada.jpg',
    tagBg: 'bg-violet-100',
    tagText: 'text-violet-800',
  },
  PISETA: {
    label: 'Piseta',
    tag: 'INSUMO',
    imageSrc: '/images/insumos/piseta_dosificadora_250ml.jpg',
    tagBg: 'bg-slate-100',
    tagText: 'text-slate-600',
  },
};

// Altura fija de cada casilla del rodillo para deslizamiento real sin saltos de tamaño
const CELL_H = 124;
const VIEWPORT_H = 164; // Muestra 1 casilla completa centrada + 20px arriba y abajo asomando
const CENTER_OFFSET = (VIEWPORT_H - CELL_H) / 2;

function formatCredits(val: number): string {
  return Number.isInteger(val) ? val.toFixed(0) : val.toFixed(1);
}

function buildReelStrip(
  startSymbol: SlotSymbolId,
  finalSymbol: SlotSymbolId,
  travelSteps: number,
  seedOffset: number
): SlotSymbolId[] {
  // Ordenado para deslizar HACIA ABAJO (de arriba hacia abajo como tragamonedas real):
  // Índice 0: símbolo arriba del final, Índice 1: símbolo FINAL (destino)
  const aboveFinal = SYMBOL_POOL[(SYMBOL_POOL.indexOf(finalSymbol) + 6) % SYMBOL_POOL.length];
  const strip: SlotSymbolId[] = [aboveFinal, finalSymbol];

  // Símbolos intermedios que bajan deslizándose frente a la ventana
  for (let i = 0; i < travelSteps - 1; i++) {
    const pick = SYMBOL_POOL[(i * 3 + seedOffset) % SYMBOL_POOL.length];
    strip.push(pick);
  }

  // Símbolo inicial en (strip.length - 2) + 1 símbolo debajo asomándose al inicio
  strip.push(startSymbol);
  const belowStart = SYMBOL_POOL[(SYMBOL_POOL.indexOf(startSymbol) + 1) % SYMBOL_POOL.length];
  strip.push(belowStart);
  return strip;
}

function SlotTile({ symbolId }: { symbolId: SlotSymbolId }) {
  const meta = SYMBOL_VISUALS[symbolId];
  return (
    <div
      style={{ height: `${CELL_H}px` }}
      className="w-full shrink-0 flex flex-col items-center justify-center px-1.5 select-none"
    >
      <div className="h-14 w-14 sm:h-16 sm:w-16 flex items-center justify-center shrink-0">
        {meta.imageSrc ? (
          <img
            src={meta.imageSrc}
            alt={meta.label}
            draggable={false}
            className="max-h-full max-w-full object-contain"
          />
        ) : (
          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-gradient-to-br from-amber-300 via-amber-400 to-amber-500 border-2 border-indigo-900 flex flex-col items-center justify-center shadow-sm">
            <span className="text-base sm:text-lg font-black font-mono text-indigo-950 leading-none">+5</span>
            <span className="text-[7px] font-black text-indigo-950 uppercase leading-none mt-0.5">CRÉD</span>
          </div>
        )}
      </div>

      <span className="mt-1.5 text-[11px] sm:text-xs font-black text-slate-800 leading-none truncate max-w-full">
        {meta.label}
      </span>

      <span
        className={`mt-1 px-1.5 py-0.5 rounded text-[9px] font-extrabold leading-none whitespace-nowrap ${meta.tagBg} ${meta.tagText}`}
      >
        {meta.tag}
      </span>
    </div>
  );
}

async function generatePrizeVoucherPng(prize: {
  claimCode: string;
  outcome: RouletteOutcomeType;
  prizeLabel: string;
  customerName: string;
  orderNumber: string;
  createdAt: string;
}): Promise<string> {
  const W = 1080;
  const H = 1320;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#FFFFFF');
  bg.addColorStop(1, '#F5F3FF');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = '#4F46E5';
  ctx.lineWidth = 6;
  ctx.strokeRect(42, 42, W - 84, H - 84);

  ctx.strokeStyle = '#C4B5FD';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(58, 58, W - 116, H - 116);

  try {
    const logoImg = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = '/images/logo.png';
    });
    const targetH = 86;
    const targetW = (logoImg.width / Math.max(1, logoImg.height)) * targetH;
    ctx.drawImage(logoImg, (W - targetW) / 2, 106, targetW, targetH);
  } catch {
    ctx.fillStyle = '#1E1B4B';
    ctx.font = '900 56px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Aromaniak', W / 2, 166);
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#4F46E5';
  ctx.font = '800 24px system-ui, -apple-system, sans-serif';
  ctx.fillText('RULETA MANIAKA  ·  CERTIFICADO DE PREMIO', W / 2, 244);

  ctx.strokeStyle = 'rgba(79, 70, 229, 0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(160, 276);
  ctx.lineTo(W - 160, 276);
  ctx.stroke();

  ctx.fillStyle = '#64748B';
  ctx.font = '700 26px system-ui, -apple-system, sans-serif';
  ctx.fillText('GANADOR:', W / 2, 334);

  const cleanCustomer = (prize.customerName || 'Cliente Aromaniak').trim().slice(0, 36);
  ctx.fillStyle = '#0F172A';
  ctx.font = '900 42px system-ui, -apple-system, sans-serif';
  ctx.fillText(cleanCustomer, W / 2, 386);

  const meta = getPrizeDisplayMeta(prize.outcome);
  const badgeColor =
    prize.outcome === 'BOTTLE'
      ? '#059669'
      : prize.outcome === 'ESSENCE'
      ? '#6D28D9'
      : '#4F46E5';

  ctx.fillStyle = badgeColor;
  ctx.beginPath();
  ctx.roundRect(100, 430, W - 200, 184, 24);
  ctx.fill();

  ctx.fillStyle = '#FDE68A';
  ctx.font = '800 22px system-ui, -apple-system, sans-serif';
  ctx.fillText('PREMIO GANADO EN RULETA MANIAKA', W / 2, 476);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 40px system-ui, -apple-system, sans-serif';
  ctx.fillText(meta.voucherHeadline, W / 2, 534);

  if (meta.voucherSubnote) {
    ctx.fillStyle = '#E2E8F0';
    ctx.font = '600 22px system-ui, -apple-system, sans-serif';
    ctx.fillText(meta.voucherSubnote, W / 2, 582);
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#1E1B4B';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(130, 654, W - 260, 224, 24);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#64748B';
  ctx.font = '800 23px system-ui, -apple-system, sans-serif';
  ctx.fillText('CÓDIGO ÚNICO DE CANJE MANUAL', W / 2, 708);

  ctx.fillStyle = '#0F172A';
  ctx.font = '900 84px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  ctx.fillText(prize.claimCode, W / 2, 804);

  const formattedDate = (() => {
    try {
      return new Date(prize.createdAt).toLocaleString('es-SV', {
        timeZone: 'America/El_Salvador',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return prize.createdAt;
    }
  })();

  ctx.fillStyle = '#64748B';
  ctx.font = '600 22px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  ctx.fillText(`Orden: ${prize.orderNumber}   ·   Fecha: ${formattedDate}`, W / 2, 854);

  ctx.fillStyle = '#F8FAFC';
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(100, 920, W - 200, 250, 20);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#0F172A';
  ctx.font = '800 26px system-ui, -apple-system, sans-serif';
  ctx.fillText('INSTRUCCIONES PARA RECLAMAR TU PREMIO', W / 2, 970);

  ctx.fillStyle = '#334155';
  ctx.font = '600 24px system-ui, -apple-system, sans-serif';
  ctx.fillText('1. Toma captura de pantalla a esta imagen con tu código.', W / 2, 1020);
  ctx.fillText('2. Preséntala en tienda física (C.C. El Rosal) o envíala por', W / 2, 1060);
  ctx.fillText('WhatsApp (+503 6043-7496) e indícanos qué opción eliges.', W / 2, 1100);
  ctx.fillText('3. Nuestro equipo validará tu código y entregará tu premio.', W / 2, 1140);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '700 20px system-ui, -apple-system, sans-serif';
  ctx.fillText('Código válido para un único canje verificado en sistema Aromaniak', W / 2, 1222);

  return canvas.toDataURL('image/png');
}

interface ReelTrackState {
  strip: SlotSymbolId[];
  targetIdx: number;
  offsetY: number;
  durationMs: number;
  currentSymbol: SlotSymbolId;
}

function makeInitialReel(sym: SlotSymbolId): ReelTrackState {
  const prev = SYMBOL_POOL[(SYMBOL_POOL.indexOf(sym) + 6) % SYMBOL_POOL.length];
  const next = SYMBOL_POOL[(SYMBOL_POOL.indexOf(sym) + 1) % SYMBOL_POOL.length];
  return {
    strip: [prev, sym, next],
    targetIdx: 1,
    offsetY: -(1 * CELL_H - CENTER_OFFSET),
    durationMs: 0,
    currentSymbol: sym,
  };
}

export default function RuletaManiakaPage() {
  const { customer, isLoggedIn, isLoading: authLoading, openAuthModal } = useCustomerAuth();

  const [balance, setBalance] = useState<SlotsBalance>({
    purchasedCredits: 0,
    bonusCredits: 0,
    totalSpinsPlayed: 0,
    availableCredits: 0,
    playableSpins: 0,
    pendingConfirmationCredits: 0,
  });
  const [prizes, setPrizes] = useState<RoulettePrizeItem[]>([]);
  const [grants, setGrants] = useState<RouletteGrantItem[]>([]);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const cachedTokenRef = useRef<string | null>(null);
  const customerRef = useRef(customer);
  const loadedCustomerIdRef = useRef<string | null>(null);
  const quickStopQueuedRef = useRef(false);

  useEffect(() => {
    customerRef.current = customer;
    if (customer?.sessionToken) {
      cachedTokenRef.current = customer.sessionToken;
    }
  }, [customer]);

  const [reels, setReels] = useState<[ReelTrackState, ReelTrackState, ReelTrackState]>(() => [
    makeInitialReel('BOTTLE'),
    makeInitialReel('ESSENCE'),
    makeInitialReel('KIT_GOLD'),
  ]);
  const [spinPhase, setSpinPhase] = useState<'idle' | 'requesting' | 'spinning'>('idle');
  const [statusTone, setStatusTone] = useState<'neutral' | 'bonus' | 'win' | 'error'>('neutral');
  const [statusText, setStatusText] = useState<string>('Alinea 3 productos para ganar premios gratis o bonos de créditos');
  const [creditDeltaFlash, setCreditDeltaFlash] = useState<string | null>(null);
  const [reelWinOverlay, setReelWinOverlay] = useState<string | null>(null);

  const [activeVoucherPrize, setActiveVoucherPrize] = useState<RoulettePrizeItem | null>(null);
  const [voucherImageUrl, setVoucherImageUrl] = useState<string>('');
  const [isGeneratingVoucher, setIsGeneratingVoucher] = useState(false);

  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const settleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const deltaTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingOutcomeRef = useRef<PendingOutcomePayload | null>(null);
  const reelsRef = useRef(reels);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    reelsRef.current = reels;
  }, [reels]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    return () => {
      if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
      if (deltaTimerRef.current) clearTimeout(deltaTimerRef.current);
    };
  }, []);

  // Fallback de light-dismiss en navegadores sin soporte nativo de <dialog closedby="any">
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || typeof HTMLDialogElement === 'undefined') return;
    if ('closedBy' in HTMLDialogElement.prototype) return;

    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };

    let pressedOutside = false;
    const onDown = (e: PointerEvent) => {
      pressedOutside = e.target === dialog && isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && e.target === dialog && isOutside(e)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, []);

  const ensureSessionToken = useCallback(async (): Promise<string | null> => {
    const cur = customerRef.current;
    if (!cur?.id) return null;
    if (cur.sessionToken) {
      cachedTokenRef.current = cur.sessionToken;
      return cur.sessionToken;
    }
    if (cachedTokenRef.current) return cachedTokenRef.current;
    try {
      const res = await fetch('/api/customer/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'get_token',
          customerId: cur.id,
          email: cur.email || '',
          phone: cur.phone || '',
        }),
      });
      const data = await res.json();
      if (data?.sessionToken) cachedTokenRef.current = data.sessionToken;
      return data?.sessionToken || null;
    } catch {
      return null;
    }
  }, []);

  const fetchSlotsState = useCallback(async (opts: { silent?: boolean } = {}) => {
    const cur = customerRef.current;
    if (!cur?.id) return;
    if (!opts.silent) setIsLoadingData(true);
    try {
      const token = await ensureSessionToken();
      if (!token) {
        if (!opts.silent) setIsLoadingData(false);
        return;
      }
      const res = await fetch('/api/ruleta', {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });
      const data = await res.json();
      if (data?.success) {
        setBalance(data.balance);
        setPrizes(data.prizes || []);
        setGrants(data.grants || []);
        setHasLoadedOnce(true);
        try {
          sessionStorage.setItem(`ruleta_bal_${cur.id}`, JSON.stringify(data.balance));
        } catch {}
      }
    } catch (err) {
      console.error('Error cargando créditos:', err);
    } finally {
      if (!opts.silent) setIsLoadingData(false);
    }
  }, [ensureSessionToken]);

  // Cargar saldo UNA sola vez por cliente (nunca re-disparar al refrescar foco o token, evitando parpadeos)
  useEffect(() => {
    const cid = customer?.id || null;
    if (isLoggedIn && cid) {
      if (loadedCustomerIdRef.current === cid) return;
      loadedCustomerIdRef.current = cid;
      try {
        const cached = sessionStorage.getItem(`ruleta_bal_${cid}`);
        if (cached) {
          setBalance(JSON.parse(cached));
          setHasLoadedOnce(true);
        }
      } catch {}
      fetchSlotsState({ silent: false });
    } else if (!authLoading && !isLoggedIn) {
      loadedCustomerIdRef.current = null;
      cachedTokenRef.current = null;
      setHasLoadedOnce(false);
      setBalance({
        purchasedCredits: 0,
        bonusCredits: 0,
        totalSpinsPlayed: 0,
        availableCredits: 0,
        playableSpins: 0,
        pendingConfirmationCredits: 0,
      });
      setPrizes([]);
      setGrants([]);
    }
  }, [isLoggedIn, authLoading, customer?.id, fetchSlotsState]);

  const openPrizeVoucherModal = useCallback(async (prize: RoulettePrizeItem) => {
    setActiveVoucherPrize(prize);
    setIsGeneratingVoucher(true);
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
    try {
      const pngUrl = await generatePrizeVoucherPng(prize);
      setVoucherImageUrl(pngUrl);
    } finally {
      setIsGeneratingVoucher(false);
    }
  }, []);

  const commitOutcome = useCallback(
    (payload: PendingOutcomePayload) => {
      if (settleTimerRef.current) {
        clearTimeout(settleTimerRef.current);
        settleTimerRef.current = null;
      }
      pendingOutcomeRef.current = null;

      const { result, balance: updatedBalance } = payload;
      quickStopQueuedRef.current = false;
      setSpinPhase('idle');
      setBalance((prev) => {
        const merged = { ...prev, ...updatedBalance };
        try {
          if (customerRef.current?.id) {
            sessionStorage.setItem(`ruleta_bal_${customerRef.current.id}`, JSON.stringify(merged));
          }
        } catch {}
        return merged;
      });

      // Normalizar cada rodillo a una tira corta limpia centrada en el símbolo ganador (sin salto visual)
      setReels([
        makeInitialReel(result.reels[0]),
        makeInitialReel(result.reels[1]),
        makeInitialReel(result.reels[2]),
      ]);

      if (result.isPhysicalPrize && result.claimCode) {
        const wonItem: RoulettePrizeItem = {
          id: result.spinId,
          outcome: result.outcome,
          prizeLabel: result.prizeLabel || getPrizeDisplayMeta(result.outcome).title,
          claimCode: result.claimCode,
          claimStatus: result.claimStatus || 'PENDIENTE',
          claimedAt: null,
          orderNumber: result.orderNumber,
          customerName: result.customerName,
          createdAt: result.createdAt,
        };
        setPrizes((prev) => [wonItem, ...prev]);
        setStatusTone('win');
        setStatusText(`¡Ganaste ${wonItem.prizeLabel}! Código: ${wonItem.claimCode}`);
        setReelWinOverlay(`¡GANASTE ${wonItem.prizeLabel.toUpperCase()}!`);
        openPrizeVoucherModal(wonItem);
      } else if (result.bonusCreditsAwarded > 0) {
        const bonusStr = formatCredits(result.bonusCreditsAwarded);
        const unitWord = result.bonusCreditsAwarded === 1 ? 'crédito' : 'créditos';
        setStatusTone('bonus');
        setStatusText(
          `¡Ganaste +${bonusStr} ${unitWord} extra! Tu saldo subió a ${formatCredits(updatedBalance.availableCredits)} créditos.`
        );
        setReelWinOverlay(`+${bonusStr} ${unitWord.toUpperCase()} SUMADOS`);
        setCreditDeltaFlash(`+${bonusStr}`);
        if (deltaTimerRef.current) clearTimeout(deltaTimerRef.current);
        deltaTimerRef.current = setTimeout(() => setCreditDeltaFlash(null), 3200);
      } else {
        setStatusTone('neutral');
        setReelWinOverlay(null);
        const isNearMiss = result.reels[0] === result.reels[1];
        if (updatedBalance.availableCredits >= 1) {
          setStatusText(
            isNearMiss
              ? `¡Casi! Te faltó el último rodillo. Te quedan ${formatCredits(updatedBalance.availableCredits)} créditos.`
              : `Sin premio en este tiro. Te quedan ${formatCredits(updatedBalance.availableCredits)} créditos.`
          );
        } else if (updatedBalance.availableCredits === 0.5) {
          setStatusText('Te queda 0.5 crédito guardado en tu cuenta para tu próxima compra.');
        } else {
          setStatusText('Usaste todos tus créditos disponibles.');
        }
      }
    },
    [openPrizeVoucherModal]
  );

  // Botón único ágil: arranca el giro al instante (0ms) y permite frenar en cualquier momento
  const handleMainAction = async () => {
    // 1. Si está pidiendo al servidor, marcar freno inmediato apenas llegue la respuesta
    if (spinPhase === 'requesting') {
      quickStopQueuedRef.current = true;
      return;
    }

    // 2. Si los rodillos ya están en fase de aterrizaje, frenarlos al instante
    if (spinPhase === 'spinning' && pendingOutcomeRef.current) {
      const payload = pendingOutcomeRef.current;
      if (settleTimerRef.current) {
        clearTimeout(settleTimerRef.current);
        settleTimerRef.current = null;
      }
      setReels((prev) =>
        prev.map((r) => ({
          ...r,
          durationMs: 95,
          offsetY: -(r.targetIdx * CELL_H - CENTER_OFFSET),
        })) as [ReelTrackState, ReelTrackState, ReelTrackState]
      );
      settleTimerRef.current = setTimeout(() => {
        commitOutcome(payload);
      }, 105);
      return;
    }

    if (spinPhase !== 'idle') return;

    if (!isLoggedIn || !customer) {
      openAuthModal('login');
      return;
    }

    if (balance.availableCredits < 1) {
      setStatusTone('error');
      setStatusText(
        balance.availableCredits === 0.5
          ? 'Tienes 0.5 créditos guardados. Necesitas 1.0 crédito para tirar.'
          : 'No tienes créditos disponibles. Por cada $1 de compra online recibes 1 crédito.'
      );
      return;
    }

    // Arrancar rodillos en 0ms inmediatamente (sensación instantánea)
    quickStopQueuedRef.current = false;
    setSpinPhase('requesting');
    setReelWinOverlay(null);
    setCreditDeltaFlash('-1');
    if (deltaTimerRef.current) clearTimeout(deltaTimerRef.current);
    deltaTimerRef.current = setTimeout(() => setCreditDeltaFlash(null), 650);

    setStatusTone('neutral');
    setStatusText('Girando... toca Parar para ver el resultado al instante');

    setBalance((prev) => ({
      ...prev,
      availableCredits: Math.max(0, Number((prev.availableCredits - 1).toFixed(1))),
      playableSpins: Math.max(0, Math.floor(prev.availableCredits - 1)),
    }));

    try {
      const token = await ensureSessionToken();
      if (!token) {
        setStatusTone('error');
        setStatusText('Tu sesión expiró. Vuelve a iniciar sesión.');
        setSpinPhase('idle');
        fetchSlotsState({ silent: true });
        return;
      }

      const res = await fetch('/api/ruleta', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json();

      if (!res.ok || !data?.success) {
        setStatusTone('error');
        setStatusText(data?.error || 'No se pudo procesar el tiro.');
        setSpinPhase('idle');
        fetchSlotsState({ silent: true });
        return;
      }

      const payload: PendingOutcomePayload = {
        result: data.result,
        balance: data.balance,
      };
      pendingOutcomeRef.current = payload;

      if (reducedMotion || quickStopQueuedRef.current) {
        commitOutcome(payload);
        return;
      }

      const steps: [number, number, number] = [8, 12, 16];
      const durations: [number, number, number] = [620, 880, 1140];
      const seedBase = payload.result.spinId.charCodeAt(payload.result.spinId.length - 1) || 3;

      const preparedReels = [0, 1, 2].map((col) => {
        const startSym = reelsRef.current[col].currentSymbol;
        const endSym = payload.result.reels[col];
        const strip = buildReelStrip(startSym, endSym, steps[col], seedBase + col * 5);
        const startIdx = strip.length - 2;
        return {
          strip,
          targetIdx: 1,
          offsetY: -(startIdx * CELL_H - CENTER_OFFSET),
          durationMs: 0,
          currentSymbol: endSym,
        };
      }) as [ReelTrackState, ReelTrackState, ReelTrackState];

      setReels(preparedReels);
      setSpinPhase('spinning');

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setReels((prev) =>
            prev.map((r, col) => ({
              ...r,
              durationMs: durations[col],
              offsetY: -(r.targetIdx * CELL_H - CENTER_OFFSET),
            })) as [ReelTrackState, ReelTrackState, ReelTrackState]
          );
        });
      });

      settleTimerRef.current = setTimeout(() => {
        if (pendingOutcomeRef.current) {
          commitOutcome(pendingOutcomeRef.current);
        }
      }, durations[2] + 50);
    } catch (err) {
      console.error('Error al tirar:', err);
      setStatusTone('error');
      setStatusText('Error de conexión al procesar tu tirada.');
      setSpinPhase('idle');
      fetchSlotsState({ silent: true });
    }
  };

  const handleDownloadVoucher = () => {
    if (!voucherImageUrl || !activeVoucherPrize) return;
    const link = document.createElement('a');
    link.href = voucherImageUrl;
    link.download = `Premio_Aromaniak_${activeVoucherPrize.claimCode}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const whatsappClaimUrl = activeVoucherPrize
    ? `https://wa.me/${AROMANIAK_STORE_WHATSAPP}?text=${encodeURIComponent(
        `Hola Aromaniak, gané "${activeVoucherPrize.prizeLabel}" en Ruleta Maniaka. Mi código único es ${activeVoucherPrize.claimCode} (Orden ${activeVoucherPrize.orderNumber}). Adjunto mi captura para indicar el producto que elijo y reclamar mi premio.`
      )}`
    : '#';

  const isBusy = spinPhase !== 'idle';
  const canQuickStop = spinPhase === 'spinning' || spinPhase === 'requesting';
  const loopStrip: SlotSymbolId[] = [...SYMBOL_POOL, ...SYMBOL_POOL];

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      {/* ================= BURBUJA AMPLIA Y AIREADA DE LA RULETA MANIAKA ================= */}
      <section className="slot-no-select rounded-[28px] bg-white border border-slate-200/90 shadow-[0_14px_40px_-14px_rgba(79,70,229,0.14)] p-5 sm:p-8 lg:p-10 space-y-6">
        {/* Cabecera superior bien delimitada */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Ruleta Maniaka
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 font-medium mt-1">
              Cada $1 de compra online te da 1 crédito. Gana botes y esencias a elegir, stickers y bonos de créditos.
            </p>
          </div>

          {isLoggedIn && (
            <div className="flex items-center gap-2.5 shrink-0 self-start sm:self-auto">
              <div className="px-4 py-2 rounded-2xl bg-indigo-50/70 border border-indigo-200/80 flex items-center gap-2.5">
                <Coins className="w-4 h-4 text-indigo-600 shrink-0" />
                <div>
                  <span className="text-[9.5px] font-bold uppercase tracking-wider text-indigo-600/80 block leading-none">
                    Créditos
                  </span>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="text-xl font-black font-mono text-indigo-950 tabular-nums leading-none">
                      {!hasLoadedOnce && isLoadingData ? '…' : formatCredits(balance.availableCredits)}
                    </span>
                    <span
                      className={`text-[11px] font-black font-mono px-1.5 py-0.5 rounded transition-opacity duration-200 ${
                        creditDeltaFlash
                          ? creditDeltaFlash.startsWith('+')
                            ? 'bg-emerald-500 text-white opacity-100'
                            : 'bg-slate-200 text-slate-600 opacity-100'
                          : 'opacity-0 pointer-events-none'
                      }`}
                    >
                      {creditDeltaFlash || '+0'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="px-3.5 py-2 rounded-2xl bg-slate-50 border border-slate-200 text-center">
                <span className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400 block leading-none">
                  Bonos
                </span>
                <span className="text-xl font-black font-mono text-emerald-600 tabular-nums leading-none mt-0.5 block">
                  +{formatCredits(balance.bonusCredits)}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Zona central de los 3 rodillos con amplio espacio y marco claro */}
        <div className="relative rounded-2xl bg-slate-50/90 border border-indigo-200/70 p-4 sm:p-6">
          {/* Línea central de premio */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-4 sm:inset-x-6 top-1/2 -translate-y-1/2 h-[124px] rounded-2xl border-2 border-indigo-400/40 bg-indigo-50/20 z-10"
          />

          {/* Aviso flotante cuando cae bono de créditos o premio */}
          {reelWinOverlay && (
            <div className="pointer-events-none absolute inset-x-4 top-2.5 z-20 flex justify-center">
              <span
                className={`px-3.5 py-1 rounded-full text-[11px] sm:text-xs font-black tracking-wide shadow-md ${
                  statusTone === 'win'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-indigo-600 text-white'
                }`}
              >
                {reelWinOverlay}
              </span>
            </div>
          )}

          {/* 3 Rodillos amplios y limpios */}
          <div className="grid grid-cols-3 gap-2.5 sm:gap-5">
            {reels.map((reel, colIdx) => (
              <div
                key={colIdx}
                style={{ height: `${VIEWPORT_H}px` }}
                className="relative rounded-2xl bg-white border border-slate-200/90 shadow-xs overflow-hidden"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-7 bg-gradient-to-b from-white via-white/80 to-transparent z-10"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-7 bg-gradient-to-t from-white via-white/80 to-transparent z-10"
                />

                {spinPhase === 'requesting' && !reducedMotion ? (
                  <div className="flex flex-col w-full slot-reel-fast-loop">
                    {loopStrip.map((sym, itemIdx) => (
                      <SlotTile key={`loop-${colIdx}-${itemIdx}`} symbolId={sym} />
                    ))}
                  </div>
                ) : (
                  <div
                    style={{
                      transform: `translate3d(0, ${reel.offsetY}px, 0)`,
                      transition:
                        reel.durationMs > 0
                          ? `transform ${reel.durationMs}ms cubic-bezier(0.14, 0.88, 0.22, 1.02)`
                          : 'none',
                      willChange: 'transform',
                    }}
                    className="flex flex-col w-full"
                  >
                    {reel.strip.map((sym, itemIdx) => (
                      <SlotTile key={`${colIdx}-${itemIdx}`} symbolId={sym} />
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Barra de estado fija + botón centrado estilizado (nada bulky) */}
        <div className="flex flex-col items-center gap-4">
          <div
            className={`w-full h-11 px-4 rounded-xl border flex items-center justify-center text-center text-xs sm:text-sm font-bold transition-colors ${
              statusTone === 'win'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : statusTone === 'bonus'
                ? 'bg-indigo-50 border-indigo-200 text-indigo-800'
                : statusTone === 'error'
                ? 'bg-rose-50 border-rose-200 text-rose-700'
                : 'bg-slate-50/70 border-slate-200/80 text-slate-600'
            }`}
          >
            <span className="truncate">{statusText}</span>
          </div>

          {authLoading ? (
            <div className="h-11 px-8 rounded-xl bg-slate-100 flex items-center justify-center text-xs font-bold text-slate-500">
              Verificando sesión...
            </div>
          ) : !isLoggedIn ? (
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => openAuthModal('login')}
                className="h-11 px-6 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs sm:text-sm inline-flex items-center justify-center gap-2 shadow-sm cursor-pointer transition-colors"
              >
                <LogIn className="w-4 h-4" />
                <span>Iniciar Sesión</span>
              </button>
              <button
                type="button"
                onClick={() => openAuthModal('register')}
                className="h-11 px-6 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <UserPlus className="w-4 h-4 text-indigo-600" />
                <span>Crear Cuenta</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2.5 w-full">
              <button
                type="button"
                onClick={handleMainAction}
                disabled={!isBusy && balance.availableCredits < 1}
                className={`slot-no-select min-w-[215px] sm:min-w-[240px] h-11 px-7 rounded-xl font-black text-xs sm:text-sm transition-colors inline-flex items-center justify-center gap-2 shadow-sm ${
                  canQuickStop
                    ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer'
                    : balance.availableCredits >= 1
                    ? 'bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer'
                    : 'bg-slate-200 text-slate-500 cursor-not-allowed'
                }`}
              >
                {canQuickStop ? (
                  <>
                    <Square className="w-3.5 h-3.5 fill-current" />
                    <span className="pointer-events-none select-none">Parar ahora</span>
                  </>
                ) : balance.availableCredits >= 1 ? (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span className="pointer-events-none select-none">Girar · 1 crédito</span>
                  </>
                ) : (
                  <span className="pointer-events-none select-none">
                    Sin créditos ({formatCredits(balance.availableCredits)})
                  </span>
                )}
              </button>

              {Boolean(balance.pendingConfirmationCredits && balance.pendingConfirmationCredits > 0) && (
                <div className="px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 font-medium inline-flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>
                    Tienes <strong>{balance.pendingConfirmationCredits} créditos</strong> por activarse al confirmarse tu pedido reciente.
                  </span>
                </div>
              )}

              {balance.availableCredits < 1 && !isBusy && (
                <Link
                  href="/"
                  className="text-xs font-extrabold text-indigo-700 hover:text-indigo-900 inline-flex items-center gap-1.5 mt-1"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>Ir a la tienda para acumular créditos ($1 = 1 crédito)</span>
                </Link>
              )}
            </div>
          )}
        </div>
      </section>

      {/* ================= TABLA COMPACTA DE PREMIOS Y BONOS ================= */}
      <div className="rounded-2xl bg-white border border-slate-200/90 p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs sm:text-sm font-black text-slate-800 uppercase tracking-wider">
            Qué Puedes Ganar
          </h2>
          <span className="text-[11px] font-semibold text-slate-400">
            Canje manual en tienda física o WhatsApp
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
          <div className="flex items-center justify-between p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200/80">
            <span className="font-bold text-slate-800">3× Bote 100 ml</span>
            <span className="font-black text-emerald-700">Bote a elegir Gratis</span>
          </div>
          <div className="flex items-center justify-between p-2.5 rounded-xl bg-purple-50/70 border border-purple-200/80">
            <span className="font-bold text-slate-800">3× Esencia 1 Oz</span>
            <span className="font-black text-purple-700">Esencia a elegir Gratis</span>
          </div>
          <div className="flex items-center justify-between p-2.5 rounded-xl bg-indigo-50/70 border border-indigo-200/80">
            <span className="font-bold text-slate-800">3× Sticker</span>
            <span className="font-black text-indigo-700">Sticker a elegir Gratis</span>
          </div>
          <div className="flex items-center justify-between p-2.5 rounded-xl bg-amber-50/80 border border-amber-200/80">
            <span className="font-bold text-slate-800">3× Bono +5</span>
            <span className="font-mono font-black text-amber-800">+5.0 Créditos</span>
          </div>
          <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
            <span className="font-semibold text-slate-700">2× Alcohol + Bono +5</span>
            <span className="font-mono font-bold text-indigo-700">+2.0 Créditos</span>
          </div>
          <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
            <span className="font-semibold text-slate-700">3× Alcohol / 3× Decant</span>
            <span className="font-mono font-bold text-indigo-700">+1.0 / +0.5 Créditos</span>
          </div>
        </div>
      </div>

      {/* ================= MIS PREMIOS GANADOS ================= */}
      {isLoggedIn && prizes.length > 0 && (
        <div className="rounded-2xl bg-white border border-slate-200/90 p-4 sm:p-5 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm sm:text-base font-black text-slate-900 flex items-center gap-2">
                <Gift className="w-4 h-4 text-emerald-600" />
                <span>Mis Premios Ganados</span>
              </h2>
              <p className="text-xs text-slate-500">
                Abre tu imagen con código, tómale captura e indícanos el producto que eliges al canjearlo
              </p>
            </div>
            <span className="text-xs font-black font-mono px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              {prizes.length}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {prizes.map((p) => {
              const isClaimed = p.claimStatus === 'ENTREGADO';
              return (
                <div
                  key={p.id}
                  className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-mono text-xs font-black px-2 py-0.5 rounded bg-indigo-950 text-amber-200">
                        {p.claimCode}
                      </span>
                      <span
                        className={`text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded ${
                          isClaimed
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-900'
                        }`}
                      >
                        {isClaimed ? 'Canjeado' : 'Pendiente'}
                      </span>
                    </div>
                    <p className="mt-1 text-xs sm:text-sm font-black text-slate-900 truncate">{p.prizeLabel}</p>
                    <p className="text-[10.5px] text-slate-500 font-mono">{p.orderNumber}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => openPrizeVoucherModal(p)}
                    className="px-3 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-xs font-extrabold text-slate-800 shrink-0 cursor-pointer"
                  >
                    Ver Imagen
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ================= HISTORIAL DE ÓRDENES Y CRÉDITOS ================= */}
      {isLoggedIn && grants.length > 0 && (
        <div className="rounded-2xl bg-white border border-slate-200/90 p-4 sm:p-5 space-y-3">
          <h2 className="text-xs sm:text-sm font-black text-slate-800 uppercase tracking-wider">
            Mis Compras y Créditos
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px]">
                  <th className="py-2 px-2.5">Orden</th>
                  <th className="py-2 px-2.5 text-center">Base</th>
                  <th className="py-2 px-2.5 text-center">Bonos</th>
                  <th className="py-2 px-2.5 text-center">Tiros</th>
                  <th className="py-2 px-2.5 text-right">Saldo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {grants.map((g) => (
                  <tr key={g.id}>
                    <td className="py-2.5 px-2.5 font-mono font-bold text-slate-800">{g.orderNumber}</td>
                    <td className="py-2.5 px-2.5 text-center font-mono font-bold text-slate-800">{g.creditsGranted}</td>
                    <td className="py-2.5 px-2.5 text-center font-mono font-bold text-emerald-700">
                      +{formatCredits(g.bonusCredits)}
                    </td>
                    <td className="py-2.5 px-2.5 text-center font-mono text-slate-500">{g.spinsUsed}</td>
                    <td className="py-2.5 px-2.5 text-right font-mono font-black text-indigo-700">
                      {formatCredits(g.remainingCredits)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ================= MODAL NATIVO <dialog> CON IMAGEN PNG DEL CÓDIGO ================= */}
      <dialog
        ref={dialogRef}
        {...({ closedby: 'any' } as any)}
        aria-labelledby="ruleta-prize-dialog-title"
        className="ruleta-prize-dialog m-auto w-[92vw] max-w-md rounded-3xl bg-white p-4 sm:p-5 text-slate-900 shadow-2xl border border-slate-200 open:flex open:flex-col open:gap-4"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 id="ruleta-prize-dialog-title" className="text-base sm:text-lg font-black text-slate-900">
              Premio Ganado · Código de Canje
            </h1>
            <p className="text-[11px] text-slate-500 font-medium">
              Tómale captura a esta imagen y elige tu producto al reclamarlo
            </p>
          </div>
          <form method="dialog">
            <button
              type="submit"
              aria-label="Cerrar ventana de premio"
              className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </form>
        </div>

        <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-50 flex items-center justify-center min-h-[300px]">
          {isGeneratingVoucher || !voucherImageUrl ? (
            <span className="text-xs text-slate-500 font-medium py-12">Generando imagen de tu código...</span>
          ) : (
            <img
              src={voucherImageUrl}
              alt={`Certificado de premio ${activeVoucherPrize?.prizeLabel || ''} con código ${activeVoucherPrize?.claimCode || ''}`}
              className="w-full h-auto block select-all"
            />
          )}
        </div>

        <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200 text-xs text-indigo-950 font-medium leading-relaxed">
          <strong>Canje manual:</strong> Toma captura a la imagen y preséntala en nuestra{' '}
          <strong>tienda física (C.C. El Rosal)</strong> o escríbela por <strong>WhatsApp</strong> con el código{' '}
          <strong className="font-mono">{activeVoucherPrize?.claimCode}</strong> indicando qué modelo o aroma eliges.
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleDownloadVoucher}
            disabled={!voucherImageUrl}
            className="py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Guardar Imagen</span>
          </button>

          <a
            href={whatsappClaimUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black inline-flex items-center justify-center gap-1.5 transition-colors"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>Reclamar por WhatsApp</span>
          </a>
        </div>
      </dialog>
    </div>
  );
}
