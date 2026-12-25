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
  Store,
  ShieldCheck,
  Coins,
} from 'lucide-react';
import { useCustomerAuth } from '@/context/CustomerAuthContext';
import {
  AROMANIAK_SLOT_SYMBOLS,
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

function formatCredits(val: number): string {
  return Number.isInteger(val) ? val.toFixed(0) : val.toFixed(1);
}

/** Ilustración vectorial temática de productos Aromaniak para cada casilla del slot */
function SlotProductGraphic({ symbolId }: { symbolId: SlotSymbolId }) {
  switch (symbolId) {
    case 'BOTTLE':
      return (
        <svg viewBox="0 0 80 80" className="w-12 h-12 sm:w-14 sm:h-14" aria-hidden="true">
          <rect x="31" y="9" width="18" height="12" rx="2.5" fill="#065F46" />
          <rect x="35" y="21" width="10" height="5" fill="#94A3B8" />
          <rect x="20" y="26" width="40" height="44" rx="8" fill="#ECFDF5" stroke="#065F46" strokeWidth="2.6" />
          <rect x="24" y="34" width="32" height="32" rx="5" fill="#FDE68A" fillOpacity="0.48" />
          <rect x="26" y="42" width="28" height="14" rx="2" fill="#FFFFFF" stroke="#065F46" strokeWidth="1.2" />
          <text x="40" y="52" fill="#065F46" fontSize="7.5" fontWeight="900" textAnchor="middle">
            100ML
          </text>
        </svg>
      );
    case 'ESSENCE':
      return (
        <svg viewBox="0 0 80 80" className="w-12 h-12 sm:w-14 sm:h-14" aria-hidden="true">
          <rect x="30" y="12" width="20" height="11" rx="2" fill="#F8FAFC" stroke="#78350F" strokeWidth="2" />
          <rect x="24" y="24" width="32" height="45" rx="6" fill="#FEF3C7" stroke="#92400E" strokeWidth="2.5" />
          <rect x="27" y="36" width="26" height="20" rx="2" fill="#FFFFFF" stroke="#D97706" strokeWidth="1.2" />
          <text x="40" y="49" fill="#78350F" fontSize="8" fontWeight="900" textAnchor="middle">
            1 OZ
          </text>
        </svg>
      );
    case 'STICKER':
      return (
        <svg viewBox="0 0 80 80" className="w-12 h-12 sm:w-14 sm:h-14" aria-hidden="true">
          <rect
            x="16"
            y="18"
            width="48"
            height="44"
            rx="9"
            fill="#312E81"
            stroke="#A5B4FC"
            strokeWidth="2.5"
          />
          <rect x="22" y="24" width="36" height="32" rx="5" fill="none" stroke="#FDE68A" strokeWidth="1.4" strokeDasharray="3 2" />
          <text x="40" y="43" fill="#FFFFFF" fontSize="8.5" fontWeight="900" textAnchor="middle">
            STICKER
          </text>
        </svg>
      );
    case 'KIT_GOLD':
      return (
        <svg viewBox="0 0 80 80" className="w-12 h-12 sm:w-14 sm:h-14" aria-hidden="true">
          <circle cx="40" cy="40" r="27" fill="#78350F" stroke="#FBBF24" strokeWidth="3.5" />
          <circle cx="40" cy="40" r="21" fill="#B45309" stroke="#FDE68A" strokeWidth="1.2" />
          <text x="40" y="39" fill="#FEF3C7" fontSize="16" fontWeight="900" textAnchor="middle">
            +5
          </text>
          <text x="40" y="51" fill="#FDE68A" fontSize="6.5" fontWeight="800" textAnchor="middle">
            CRÉDITOS
          </text>
        </svg>
      );
    case 'ALCOHOL':
      return (
        <svg viewBox="0 0 80 80" className="w-12 h-12 sm:w-14 sm:h-14" aria-hidden="true">
          <rect x="32" y="10" width="16" height="9" rx="2" fill="#0369A1" />
          <path
            d="M28 19 L52 19 L57 31 L57 67 A4 4 0 0 1 53 71 L27 71 A4 4 0 0 1 23 67 L23 31 Z"
            fill="#E0F2FE"
            stroke="#0369A1"
            strokeWidth="2.4"
          />
          <rect x="27" y="40" width="26" height="17" rx="2.5" fill="#FFFFFF" stroke="#0284C7" strokeWidth="1.2" />
          <text x="40" y="52" fill="#0369A1" fontSize="8.5" fontWeight="900" textAnchor="middle">
            +1 CR
          </text>
        </svg>
      );
    case 'DROP':
      return (
        <svg viewBox="0 0 80 80" className="w-12 h-12 sm:w-14 sm:h-14" aria-hidden="true">
          <path
            d="M40 13 C40 13 61 36 61 50 A21 21 0 1 1 19 50 C19 36 40 13 40 13 Z"
            fill="#6D28D9"
            stroke="#C4B5FD"
            strokeWidth="2.4"
          />
          <text x="40" y="53" fill="#FFFFFF" fontSize="10" fontWeight="900" textAnchor="middle">
            +0.5
          </text>
        </svg>
      );
    case 'PISETA':
    default:
      return (
        <svg viewBox="0 0 80 80" className="w-12 h-12 sm:w-14 sm:h-14" aria-hidden="true">
          <path d="M40 22 L40 11 L57 16" fill="none" stroke="#475569" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="33" y="21" width="14" height="7" rx="2" fill="#64748B" />
          <rect x="25" y="28" width="30" height="41" rx="7" fill="#F1F5F9" stroke="#64748B" strokeWidth="2.3" />
          <line x1="30" y1="42" x2="38" y2="42" stroke="#94A3B8" strokeWidth="2" />
          <line x1="30" y1="50" x2="41" y2="50" stroke="#94A3B8" strokeWidth="2" />
          <line x1="30" y1="58" x2="38" y2="58" stroke="#94A3B8" strokeWidth="2" />
        </svg>
      );
  }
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
  bg.addColorStop(0, '#FCFBF7');
  bg.addColorStop(1, '#F1EAD9');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 6;
  ctx.strokeRect(42, 42, W - 84, H - 84);

  ctx.strokeStyle = '#D97706';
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
    ctx.fillStyle = '#1E293B';
    ctx.font = '900 56px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Aromaniak', W / 2, 166);
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#92400E';
  ctx.font = '800 24px system-ui, -apple-system, sans-serif';
  ctx.fillText('RULETA MANIAKA  ·  CERTIFICADO DE PREMIO', W / 2, 244);

  ctx.strokeStyle = 'rgba(217, 119, 6, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(160, 276);
  ctx.lineTo(W - 160, 276);
  ctx.stroke();

  ctx.fillStyle = '#475569';
  ctx.font = '700 26px system-ui, -apple-system, sans-serif';
  ctx.fillText('GANADOR:', W / 2, 334);

  const cleanCustomer = (prize.customerName || 'Cliente Aromaniak').trim().slice(0, 36);
  ctx.fillStyle = '#0F172A';
  ctx.font = '900 42px system-ui, -apple-system, sans-serif';
  ctx.fillText(cleanCustomer, W / 2, 386);

  const meta = getPrizeDisplayMeta(prize.outcome);
  const badgeColor =
    prize.outcome === 'BOTTLE'
      ? '#065F46'
      : prize.outcome === 'ESSENCE'
      ? '#78350F'
      : '#312E81';

  ctx.fillStyle = badgeColor;
  ctx.beginPath();
  ctx.roundRect(100, 430, W - 200, 184, 24);
  ctx.fill();

  ctx.fillStyle = '#FDE68A';
  ctx.font = '800 22px system-ui, -apple-system, sans-serif';
  ctx.fillText('PREMIO OTORGADO EN SLOTS AROMANIAK', W / 2, 476);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 40px system-ui, -apple-system, sans-serif';
  ctx.fillText(meta.voucherHeadline, W / 2, 534);

  if (meta.voucherSubnote) {
    ctx.fillStyle = '#E2E8F0';
    ctx.font = '600 22px system-ui, -apple-system, sans-serif';
    ctx.fillText(meta.voucherSubnote, W / 2, 582);
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#1E293B';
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

const ALL_SYMBOL_IDS: SlotSymbolId[] = ['BOTTLE', 'ESSENCE', 'STICKER', 'KIT_GOLD', 'ALCOHOL', 'DROP', 'PISETA'];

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
  const [isLoadingData, setIsLoadingData] = useState(false);

  // Estado de los 3 rodillos del slot
  const [reelSymbols, setReelSymbols] = useState<[SlotSymbolId, SlotSymbolId, SlotSymbolId]>([
    'BOTTLE',
    'ESSENCE',
    'KIT_GOLD',
  ]);
  const [reelSpinning, setReelSpinning] = useState<[boolean, boolean, boolean]>([false, false, false]);
  const [isSpinning, setIsSpinning] = useState(false);
  const [suspenseGlow, setSuspenseGlow] = useState(false);
  const [lastBonusBanner, setLastBonusBanner] = useState<string | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [activeVoucherPrize, setActiveVoucherPrize] = useState<RoulettePrizeItem | null>(null);
  const [voucherImageUrl, setVoucherImageUrl] = useState<string>('');
  const [isGeneratingVoucher, setIsGeneratingVoucher] = useState(false);

  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const spinTimersRef = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const tickerIntervalsRef = useRef<Array<ReturnType<typeof setInterval>>>([]);
  const [reducedMotion, setReducedMotion] = useState(false);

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
      spinTimersRef.current.forEach(clearTimeout);
      tickerIntervalsRef.current.forEach(clearInterval);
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
    if (!customer?.id) return null;
    if (customer.sessionToken) return customer.sessionToken;
    try {
      const res = await fetch('/api/customer/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'get_token',
          customerId: customer.id,
          email: customer.email || '',
          phone: customer.phone || '',
        }),
      });
      const data = await res.json();
      return data?.sessionToken || null;
    } catch {
      return null;
    }
  }, [customer]);

  const fetchSlotsState = useCallback(async () => {
    if (!isLoggedIn || !customer?.id) return;
    setIsLoadingData(true);
    setErrorMessage(null);
    try {
      const token = await ensureSessionToken();
      if (!token) {
        setIsLoadingData(false);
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
      }
    } catch (err) {
      console.error('Error cargando créditos de slots:', err);
    } finally {
      setIsLoadingData(false);
    }
  }, [isLoggedIn, customer?.id, ensureSessionToken]);

  useEffect(() => {
    if (isLoggedIn && customer?.id) {
      fetchSlotsState();
    } else {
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
  }, [isLoggedIn, customer?.id, fetchSlotsState]);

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

  const handlePullSlot = async () => {
    if (isSpinning) return;
    if (!isLoggedIn || !customer) {
      openAuthModal('login');
      return;
    }
    if (balance.availableCredits < 1) {
      setErrorMessage(
        balance.availableCredits === 0.5
          ? 'Tienes 0.5 créditos acumulados. Realiza una compra en tienda online para completar tu siguiente tiro.'
          : 'No tienes créditos disponibles. Por cada $1 de compra en tienda online recibes 1 crédito.'
      );
      return;
    }

    setIsSpinning(true);
    setSuspenseGlow(false);
    setLastBonusBanner(null);
    setFeedbackMessage(null);
    setErrorMessage(null);

    // Descuento visual inmediato de -1.0 crédito al bajar la palanca
    setBalance((prev) => ({
      ...prev,
      availableCredits: Math.max(0, Number((prev.availableCredits - 1).toFixed(1))),
      playableSpins: Math.max(0, Math.floor(prev.availableCredits - 1)),
    }));

    try {
      const token = await ensureSessionToken();
      if (!token) {
        setErrorMessage('Tu sesión expiró. Vuelve a iniciar sesión para jugar.');
        setIsSpinning(false);
        fetchSlotsState();
        return;
      }

      // Arrancar giro visual de los 3 rodillos
      if (!reducedMotion) {
        setReelSpinning([true, true, true]);
        tickerIntervalsRef.current.forEach(clearInterval);
        tickerIntervalsRef.current = [0, 1, 2].map((colIdx) =>
          setInterval(() => {
            setReelSymbols((prev) => {
              const next: [SlotSymbolId, SlotSymbolId, SlotSymbolId] = [...prev];
              const curIdx = ALL_SYMBOL_IDS.indexOf(prev[colIdx]);
              next[colIdx] = ALL_SYMBOL_IDS[(curIdx + 1) % ALL_SYMBOL_IDS.length];
              return next;
            });
          }, 85 + colIdx * 12)
        );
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
        tickerIntervalsRef.current.forEach(clearInterval);
        setReelSpinning([false, false, false]);
        setErrorMessage(data?.error || 'No se pudo procesar la tirada.');
        setIsSpinning(false);
        fetchSlotsState();
        return;
      }

      const { result, balance: updatedBalance } = data;
      const targetReels: [SlotSymbolId, SlotSymbolId, SlotSymbolId] = result.reels;

      const finalizeSpinOutcome = () => {
        setSuspenseGlow(false);
        setIsSpinning(false);
        setBalance((prev) => ({
          ...prev,
          ...updatedBalance,
        }));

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
          setLastBonusBanner(`PREMIO GANADO: ${wonItem.prizeLabel.toUpperCase()}`);
          setFeedbackMessage(`Ganaste ${wonItem.prizeLabel}. Toma captura a tu código ${wonItem.claimCode}.`);
          openPrizeVoucherModal(wonItem);
        } else if (result.bonusCreditsAwarded > 0) {
          const bonusStr = formatCredits(result.bonusCreditsAwarded);
          setLastBonusBanner(`+${bonusStr} ${result.bonusCreditsAwarded === 1 ? 'CRÉDITO DE BONO' : 'CRÉDITOS DE BONO'}`);
          setFeedbackMessage(
            `Bono acreditado: +${bonusStr} ${
              result.bonusCreditsAwarded === 1 ? 'crédito sumado' : 'créditos sumados'
            } a tu saldo. Ahora tienes ${formatCredits(updatedBalance.availableCredits)} créditos.`
          );
        } else {
          const isNearMiss = targetReels[0] === targetReels[1];
          setFeedbackMessage(
            isNearMiss
              ? `Estuviste cerca con 2 símbolos iguales. Te quedan ${formatCredits(updatedBalance.availableCredits)} créditos.`
              : updatedBalance.availableCredits >= 1
              ? `Sin combinación ganadora. Te quedan ${formatCredits(updatedBalance.availableCredits)} créditos.`
              : updatedBalance.availableCredits === 0.5
              ? 'Te queda 0.5 crédito guardado en tu cuenta para tu próxima recarga o compra.'
              : 'Agotaste tus créditos disponibles.'
          );
        }

        fetchSlotsState();
      };

      if (reducedMotion) {
        setReelSymbols(targetReels);
        setReelSpinning([false, false, false]);
        finalizeSpinOutcome();
        return;
      }

      // Parada escalonada de casino: Rodillo 1 (950ms) -> Rodillo 2 (1650ms) -> Rodillo 3 (2450ms)
      spinTimersRef.current.forEach(clearTimeout);
      const t1 = setTimeout(() => {
        clearInterval(tickerIntervalsRef.current[0]);
        setReelSymbols((prev) => [targetReels[0], prev[1], prev[2]]);
        setReelSpinning((prev) => [false, prev[1], prev[2]]);
      }, 950);

      const t2 = setTimeout(() => {
        clearInterval(tickerIntervalsRef.current[1]);
        setReelSymbols((prev) => [targetReels[0], targetReels[1], prev[2]]);
        setReelSpinning((prev) => [false, false, prev[2]]);
        if (targetReels[0] === targetReels[1]) {
          setSuspenseGlow(true);
        }
      }, 1650);

      const t3 = setTimeout(() => {
        clearInterval(tickerIntervalsRef.current[2]);
        setReelSymbols(targetReels);
        setReelSpinning([false, false, false]);
        finalizeSpinOutcome();
      }, 2450);

      spinTimersRef.current = [t1, t2, t3];
    } catch (err) {
      console.error('Error al tirar en slots:', err);
      tickerIntervalsRef.current.forEach(clearInterval);
      setReelSpinning([false, false, false]);
      setErrorMessage('Error de conexión al procesar tu tirada.');
      setIsSpinning(false);
      fetchSlotsState();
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

  const getSymbolMeta = (id: SlotSymbolId) =>
    AROMANIAK_SLOT_SYMBOLS.find((s) => s.id === id) || AROMANIAK_SLOT_SYMBOLS[0];

  // Progreso visual de nivel de racha por cada 10 tiros jugados
  const streakStep = balance.totalSpinsPlayed % 10;
  const streakLevel = Math.floor(balance.totalSpinsPlayed / 10) + 1;
  const streakPct = Math.min(100, Math.round((streakStep / 10) * 100));

  return (
    <div className="max-w-5xl mx-auto space-y-6 sm:space-y-8 pb-10">
      {/* ================= MÁQUINA DE SLOTS CASINO AROMANIAK ================= */}
      <div className="clay-card p-4 sm:p-8 lg:p-9 bg-gradient-to-br from-[#FCFBF7] via-white to-[#F4EDE0] border border-amber-900/15">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-center">
          {/* Columna Izquierda (7/12): Gabinete de Slots de 3 Rodillos */}
          <div className="lg:col-span-7">
            <div
              className={`rounded-3xl p-3 sm:p-5 bg-gradient-to-b from-[#D97706] via-[#B45309] to-[#78350F] shadow-xl transition-shadow duration-300 ${
                suspenseGlow ? 'ring-4 ring-amber-300 shadow-[0_0_32px_rgba(251,191,36,0.55)]' : ''
              }`}
            >
              <div className="rounded-2xl bg-[#161538] p-3.5 sm:p-5 space-y-4 border border-amber-300/30">
                {/* Marquesina Superior con Medidor Digital de Créditos */}
                <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[#25225C] border border-amber-400/40">
                  <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-amber-200/85 block">
                      Aromaniak Casino Slots
                    </span>
                    <span className="text-xs sm:text-sm font-black text-white">
                      {lastBonusBanner || 'Alinea 3 productos para ganar premios o bonos'}
                    </span>
                  </div>

                  <div className="px-3 py-1.5 rounded-lg bg-[#0E0D26] border border-amber-400/50 text-right">
                    <span className="text-[9px] font-bold uppercase tracking-wider text-amber-300/80 block">
                      Créditos
                    </span>
                    <span className="text-lg sm:text-xl font-black font-mono text-amber-300 tabular-nums leading-none">
                      {isLoadingData ? '…' : formatCredits(balance.availableCredits)}
                    </span>
                  </div>
                </div>

                {/* Ventana de 3 Rodillos */}
                <div className="relative rounded-2xl bg-[#0D0C22] p-3 sm:p-4 border-2 border-amber-500/50">
                  {/* Indicadores laterales de línea central de pago */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute left-1 top-1/2 -translate-y-1/2 w-2 h-5 rounded-r bg-amber-400 z-10"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute right-1 top-1/2 -translate-y-1/2 w-2 h-5 rounded-l bg-amber-400 z-10"
                  />

                  <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5">
                    {reelSymbols.map((symId, idx) => {
                      const meta = getSymbolMeta(symId);
                      const spinning = reelSpinning[idx];
                      const prevSym =
                        ALL_SYMBOL_IDS[(ALL_SYMBOL_IDS.indexOf(symId) + ALL_SYMBOL_IDS.length - 1) % ALL_SYMBOL_IDS.length];
                      const nextSym = ALL_SYMBOL_IDS[(ALL_SYMBOL_IDS.indexOf(symId) + 1) % ALL_SYMBOL_IDS.length];

                      return (
                        <div
                          key={idx}
                          className={`relative rounded-xl overflow-hidden bg-[#FCFBF7] border-2 transition-all ${
                            spinning
                              ? 'border-amber-300'
                              : lastBonusBanner
                              ? 'border-emerald-400 shadow-[inset_0_0_16px_rgba(16,185,129,0.16)]'
                              : 'border-amber-600/60'
                          }`}
                        >
                          {/* Sombra cilindrica superior e inferior del rodillo */}
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-x-0 top-0 h-7 bg-gradient-to-b from-slate-900/20 to-transparent z-10"
                          />
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-x-0 bottom-0 h-7 bg-gradient-to-t from-slate-900/20 to-transparent z-10"
                          />

                          {/* Símbolo asomando arriba */}
                          <div className="h-7 sm:h-8 flex items-center justify-center opacity-25 scale-75 border-b border-slate-200/60">
                            <span className="text-[9px] font-extrabold text-slate-500 uppercase">
                              {getSymbolMeta(prevSym).name}
                            </span>
                          </div>

                          {/* Casilla central (Línea activa de pago) */}
                          <div
                            style={{ backgroundColor: spinning ? '#FFFFFF' : meta.bgHex }}
                            className={`py-3.5 sm:py-5 px-2 flex flex-col items-center justify-center text-center min-h-[118px] sm:min-h-[136px] transition-transform duration-150 ${
                              spinning ? 'opacity-80 scale-95' : 'scale-100'
                            }`}
                          >
                            <SlotProductGraphic symbolId={symId} />
                            <span
                              style={{ color: meta.accentHex }}
                              className="mt-1.5 text-[11px] sm:text-xs font-black leading-tight block"
                            >
                              {meta.name}
                            </span>
                            <span className="text-[9.5px] text-slate-500 font-semibold leading-tight mt-0.5 block">
                              {meta.subtitle}
                            </span>
                          </div>

                          {/* Símbolo asomando abajo */}
                          <div className="h-7 sm:h-8 flex items-center justify-center opacity-25 scale-75 border-t border-slate-200/60">
                            <span className="text-[9px] font-extrabold text-slate-500 uppercase">
                              {getSymbolMeta(nextSym).name}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Barra de Progreso / Nivel de Jugador & Botón de Tirada */}
                <div className="space-y-3">
                  {isLoggedIn && (
                    <div className="px-3 py-2 rounded-xl bg-white/[0.06] border border-white/10 space-y-1.5">
                      <div className="flex items-center justify-between text-[10.5px] font-bold text-slate-300">
                        <span>Nivel de Racha {streakLevel}</span>
                        <span className="font-mono text-amber-300">
                          {balance.totalSpinsPlayed} tiros · +{formatCredits(balance.bonusCredits)} créd. en bonos
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-300"
                          style={{ width: `${Math.max(6, streakPct)}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {!isLoggedIn ? (
                    <button
                      type="button"
                      onClick={() => openAuthModal('login')}
                      className="w-full py-3.5 px-6 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm sm:text-base transition-colors cursor-pointer"
                    >
                      Iniciar Sesión para Jugar Mis Créditos
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handlePullSlot}
                      disabled={isSpinning || balance.availableCredits < 1}
                      className={`w-full py-3.5 px-6 rounded-xl font-black text-sm sm:text-base transition-all flex items-center justify-center gap-2 ${
                        isSpinning
                          ? 'bg-amber-600/60 text-amber-100 cursor-wait'
                          : balance.availableCredits >= 1
                          ? 'bg-gradient-to-r from-amber-300 via-amber-400 to-amber-500 hover:from-amber-200 hover:to-amber-400 text-slate-950 shadow-md cursor-pointer active:scale-[0.99]'
                          : 'bg-slate-800 text-slate-400 cursor-not-allowed border border-slate-700'
                      }`}
                    >
                      <Coins className="w-4 h-4" />
                      {isSpinning ? (
                        <span>Girando rodillos...</span>
                      ) : balance.availableCredits >= 1 ? (
                        <span>
                          TIRAR SLOTS · 1 CRÉDITO ({formatCredits(balance.availableCredits)} disp.)
                        </span>
                      ) : balance.availableCredits === 0.5 ? (
                        <span>0.5 Créditos guardados (Necesitas 1.0 para tirar)</span>
                      ) : (
                        <span>Sin créditos disponibles</span>
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Columna Derecha (5/12): Saldo, Acceso, Tabla de Combinaciones y Reglas */}
          <div className="lg:col-span-5 space-y-4">
            <div>
              <span className="inline-block px-3 py-1 rounded-full bg-indigo-950 text-amber-200 text-[10.5px] font-extrabold uppercase tracking-wider">
                $1.00 de compra online = 1 Crédito
              </span>
              <h1 className="mt-2 text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                Ruleta Maniaka · Slots
              </h1>
              <p className="mt-1.5 text-xs sm:text-sm text-slate-600 leading-relaxed font-medium">
                Cada dólar de compra en nuestra tienda online te acredita <strong className="text-slate-900">1 crédito</strong>.
                Gana <strong className="text-slate-900">botes y esencias a elegir</strong>, stickers gratis y bonos de créditos extra para seguir jugando.
              </p>
            </div>

            {authLoading ? (
              <div className="p-4 rounded-2xl bg-white border border-slate-200 text-xs text-slate-500 font-medium">
                Verificando tu cuenta...
              </div>
            ) : !isLoggedIn ? (
              <div className="p-4 rounded-2xl bg-white border border-slate-200/90 space-y-3">
                <p className="text-xs sm:text-sm font-bold text-slate-800">
                  Accede a tu cuenta para usar tus créditos
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openAuthModal('login')}
                    className="px-4 py-2.5 rounded-xl bg-indigo-950 hover:bg-indigo-900 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Iniciar Sesión</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openAuthModal('register')}
                    className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5 text-indigo-700" />
                    <span>Crear Cuenta</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-2">
                  <div className="p-3 rounded-2xl bg-white border border-slate-200/90 text-center">
                    <span className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400 block">
                      Créditos
                    </span>
                    <span className="mt-0.5 text-xl sm:text-2xl font-black font-mono text-indigo-950 block tabular-nums">
                      {formatCredits(balance.availableCredits)}
                    </span>
                  </div>
                  <div className="p-3 rounded-2xl bg-amber-50/70 border border-amber-200 text-center">
                    <span className="text-[9.5px] font-bold uppercase tracking-wider text-amber-800 block">
                      Bonos
                    </span>
                    <span className="mt-0.5 text-xl sm:text-2xl font-black font-mono text-amber-900 block tabular-nums">
                      +{formatCredits(balance.bonusCredits)}
                    </span>
                  </div>
                  <div className="p-3 rounded-2xl bg-emerald-50/70 border border-emerald-200 text-center">
                    <span className="text-[9.5px] font-bold uppercase tracking-wider text-emerald-700 block">
                      Premios
                    </span>
                    <span className="mt-0.5 text-xl sm:text-2xl font-black font-mono text-emerald-800 block tabular-nums">
                      {prizes.length}
                    </span>
                  </div>
                </div>

                {Boolean(balance.pendingConfirmationCredits && balance.pendingConfirmationCredits > 0) && (
                  <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900 font-medium flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span>
                      Tienes <strong>{balance.pendingConfirmationCredits} créditos</strong> por activarse al confirmarse tu pedido reciente.
                    </span>
                  </div>
                )}

                {balance.availableCredits < 1 && !isSpinning && (
                  <Link
                    href="/"
                    className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-extrabold text-slate-700 flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <ShoppingBag className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Comprar en tienda online ($1 = 1 crédito)</span>
                  </Link>
                )}

                {feedbackMessage && (
                  <div className="p-3 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-800">
                    {feedbackMessage}
                  </div>
                )}

                {errorMessage && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700">
                    {errorMessage}
                  </div>
                )}
              </div>
            )}

            {/* Tabla de Combinaciones de Productos y Bonos */}
            <div className="rounded-2xl bg-white border border-slate-200/90 p-3.5 space-y-2">
              <span className="text-[10.5px] font-black uppercase tracking-wider text-slate-500 block">
                Combinaciones Ganadoras y Bonos
              </span>
              <div className="space-y-1.5 text-xs">
                <div className="flex items-center justify-between py-1 border-b border-slate-100">
                  <span className="font-bold text-slate-800">3× Bote 100 ml</span>
                  <span className="font-black text-emerald-700">Bote 100ml a elegir Gratis</span>
                </div>
                <div className="flex items-center justify-between py-1 border-b border-slate-100">
                  <span className="font-bold text-slate-800">3× Esencia 1 Oz</span>
                  <span className="font-black text-amber-800">Esencia 1 Oz a elegir Gratis</span>
                </div>
                <div className="flex items-center justify-between py-1 border-b border-slate-100">
                  <span className="font-bold text-slate-800">3× Sticker</span>
                  <span className="font-black text-indigo-700">Sticker a elegir Gratis</span>
                </div>
                <div className="flex items-center justify-between py-1 border-b border-slate-100">
                  <span className="font-semibold text-slate-700">3× Kit Dorado</span>
                  <span className="font-mono font-black text-amber-700">Bono Máx. +5.0 Créditos</span>
                </div>
                <div className="flex items-center justify-between py-1 border-b border-slate-100">
                  <span className="font-semibold text-slate-700">2× Alcohol 1L + Kit Dorado</span>
                  <span className="font-mono font-bold text-sky-700">+2.0 Créditos</span>
                </div>
                <div className="flex items-center justify-between py-1 border-b border-slate-100">
                  <span className="font-semibold text-slate-700">3× Alcohol 1L</span>
                  <span className="font-mono font-bold text-sky-700">+1.0 Crédito</span>
                </div>
                <div className="flex items-center justify-between pt-0.5">
                  <span className="font-semibold text-slate-700">3× Gota Pura</span>
                  <span className="font-mono font-bold text-violet-700">+0.5 Créditos</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-slate-500">
              <div className="flex items-start gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-indigo-700 shrink-0 mt-0.5" />
                <span>Los créditos usados se descuentan de inmediato y no pueden reutilizarse.</span>
              </div>
              <div className="flex items-start gap-1.5">
                <Store className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                <span>Eliges tu bote o esencia al canjear tu captura en tienda o WhatsApp.</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ================= MIS PREMIOS GANADOS (CÓDIGOS PARA CANJE MANUAL) ================= */}
      {isLoggedIn && prizes.length > 0 && (
        <div className="clay-card p-5 sm:p-6 bg-white space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm sm:text-base font-black text-slate-900 flex items-center gap-2">
                <Gift className="w-4 h-4 text-emerald-600" />
                <span>Mis Premios Ganados</span>
              </h2>
              <p className="text-xs text-slate-500">
                Abre la imagen de tu código, tómale captura e indícanos el bote, esencia o sticker que eliges al reclamarlo
              </p>
            </div>
            <span className="text-xs font-black font-mono px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              {prizes.length} {prizes.length === 1 ? 'premio' : 'premios'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {prizes.map((p) => {
              const isClaimed = p.claimStatus === 'ENTREGADO';
              return (
                <div
                  key={p.id}
                  className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-black px-2 py-0.5 rounded bg-indigo-950 text-amber-200">
                        {p.claimCode}
                      </span>
                      <span
                        className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded ${
                          isClaimed
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-900'
                        }`}
                      >
                        {isClaimed ? 'Canjeado' : 'Pendiente de canje'}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm font-black text-slate-900 truncate">{p.prizeLabel}</p>
                    <p className="text-[11px] text-slate-500 font-mono">Orden {p.orderNumber}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => openPrizeVoucherModal(p)}
                    className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-xs font-extrabold text-slate-800 shrink-0 cursor-pointer transition-colors"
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
        <div className="clay-card p-5 sm:p-6 bg-white space-y-3">
          <h2 className="text-xs sm:text-sm font-black text-slate-800 uppercase tracking-wider">
            Mis Compras y Créditos Acreditados
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px]">
                  <th className="py-2 px-3">Orden</th>
                  <th className="py-2 px-3">Compra</th>
                  <th className="py-2 px-3 text-center">Créditos Base</th>
                  <th className="py-2 px-3 text-center">Bonos Ganados</th>
                  <th className="py-2 px-3 text-center">Tiros Jugados</th>
                  <th className="py-2 px-3 text-right">Saldo Restante</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {grants.map((g) => (
                  <tr key={g.id}>
                    <td className="py-2.5 px-3 font-mono font-bold text-slate-800">{g.orderNumber}</td>
                    <td className="py-2.5 px-3 font-mono text-slate-600">${g.orderAmount.toFixed(2)}</td>
                    <td className="py-2.5 px-3 text-center font-mono font-bold text-slate-800">{g.creditsGranted}</td>
                    <td className="py-2.5 px-3 text-center font-mono font-bold text-amber-700">
                      +{formatCredits(g.bonusCredits)}
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono text-slate-500">{g.spinsUsed}</td>
                    <td className="py-2.5 px-3 text-right font-mono font-black text-indigo-700">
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

        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 font-medium leading-relaxed">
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
