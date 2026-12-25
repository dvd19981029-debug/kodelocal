'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import {
  Gift,
  LogIn,
  UserPlus,
  Download,
  MessageCircle,
  CheckCircle2,
  Clock,
  ShoppingBag,
  X,
  Store,
  ShieldCheck,
} from 'lucide-react';
import { useCustomerAuth } from '@/context/CustomerAuthContext';
import {
  RULETA_WHEEL_SEGMENTS,
  AROMANIAK_STORE_WHATSAPP,
  getPrizeDisplayMeta,
  type RouletteOutcomeType,
} from '@/lib/ruletaManiaka';

interface RouletteBalance {
  totalGranted: number;
  totalUsed: number;
  availableSpins: number;
  pendingConfirmationSpins?: number;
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
  spinsGranted: number;
  spinsUsed: number;
  remaining: number;
  createdAt: string;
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
  const H = 1280;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Fondo crema editorial de certificado
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#FCFBF7');
  bg.addColorStop(1, '#F1EAD9');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Marcos dobles elegantes
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 6;
  ctx.strokeRect(42, 42, W - 84, H - 84);

  ctx.strokeStyle = '#D97706';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(58, 58, W - 116, H - 116);

  // Cargar logotipo oficial de Aromaniak
  try {
    const logoImg = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = '/images/logo.png';
    });
    const targetH = 88;
    const targetW = (logoImg.width / Math.max(1, logoImg.height)) * targetH;
    ctx.drawImage(logoImg, (W - targetW) / 2, 110, targetW, targetH);
  } catch {
    ctx.fillStyle = '#1E293B';
    ctx.font = '900 56px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Aromaniak', W / 2, 170);
  }

  // Subtítulo Ruleta Maniaka
  ctx.textAlign = 'center';
  ctx.fillStyle = '#92400E';
  ctx.font = '800 24px system-ui, -apple-system, sans-serif';
  ctx.fillText('RULETA MANIAKA  ·  CERTIFICADO DE PREMIO', W / 2, 248);

  // Línea divisoria dorada
  ctx.strokeStyle = 'rgba(217, 119, 6, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(160, 280);
  ctx.lineTo(W - 160, 280);
  ctx.stroke();

  // Etiqueta "¡FELICIDADES!"
  ctx.fillStyle = '#475569';
  ctx.font = '700 28px system-ui, -apple-system, sans-serif';
  ctx.fillText('PREMIO OTORGADO A:', W / 2, 342);

  const cleanCustomer = (prize.customerName || 'Cliente Aromaniak').trim().slice(0, 36);
  ctx.fillStyle = '#0F172A';
  ctx.font = '900 42px system-ui, -apple-system, sans-serif';
  ctx.fillText(cleanCustomer, W / 2, 396);

  // Bloque central del Premio
  const meta = getPrizeDisplayMeta(prize.outcome);
  const badgeColor =
    prize.outcome === 'BOTTLE'
      ? '#065F46'
      : prize.outcome === 'ESSENCE'
      ? '#78350F'
      : '#312E81';

  ctx.fillStyle = badgeColor;
  ctx.beginPath();
  ctx.roundRect(110, 448, W - 220, 152, 24);
  ctx.fill();

  ctx.fillStyle = '#FDE68A';
  ctx.font = '800 22px system-ui, -apple-system, sans-serif';
  ctx.fillText('GANASTE EN RULETA MANIAKA', W / 2, 496);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 44px system-ui, -apple-system, sans-serif';
  ctx.fillText(meta.voucherHeadline, W / 2, 558);

  // Caja del Código Único
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(130, 646, W - 260, 224, 24);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#64748B';
  ctx.font = '800 23px system-ui, -apple-system, sans-serif';
  ctx.fillText('CÓDIGO ÚNICO DE VERIFICACIÓN', W / 2, 702);

  ctx.fillStyle = '#0F172A';
  ctx.font = '900 84px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  ctx.fillText(prize.claimCode, W / 2, 796);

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
  ctx.fillText(`Orden: ${prize.orderNumber}   ·   Fecha: ${formattedDate}`, W / 2, 846);

  // Instrucciones de canje impresas directamente en la imagen
  ctx.fillStyle = '#F8FAFC';
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(110, 916, W - 220, 232, 20);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#0F172A';
  ctx.font = '800 27px system-ui, -apple-system, sans-serif';
  ctx.fillText('CÓMO HACER EFECTIVO TU PREMIO', W / 2, 968);

  ctx.fillStyle = '#334155';
  ctx.font = '600 25px system-ui, -apple-system, sans-serif';
  ctx.fillText('1. Toma captura de pantalla a esta imagen con tu código.', W / 2, 1020);
  ctx.fillText('2. Preséntala en nuestra tienda física (C.C. El Rosal)', W / 2, 1062);
  ctx.fillText('o envíala a nuestro WhatsApp (+503 6043-7496).', W / 2, 1104);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '700 20px system-ui, -apple-system, sans-serif';
  ctx.fillText('Código válido para un único canje verificado en sistema Aromaniak', W / 2, 1192);

  return canvas.toDataURL('image/png');
}

export default function RuletaManiakaPage() {
  const { customer, isLoggedIn, isLoading: authLoading, openAuthModal } = useCustomerAuth();

  const [balance, setBalance] = useState<RouletteBalance>({
    totalGranted: 0,
    totalUsed: 0,
    availableSpins: 0,
    pendingConfirmationSpins: 0,
  });
  const [prizes, setPrizes] = useState<RoulettePrizeItem[]>([]);
  const [grants, setGrants] = useState<RouletteGrantItem[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(false);

  const [wheelRotation, setWheelRotation] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [activeVoucherPrize, setActiveVoucherPrize] = useState<RoulettePrizeItem | null>(null);
  const [voucherImageUrl, setVoucherImageUrl] = useState<string>('');
  const [isGeneratingVoucher, setIsGeneratingVoucher] = useState(false);

  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const rotationRef = useRef(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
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

  const fetchRouletteState = useCallback(async () => {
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
      console.error('Error cargando estado de Ruleta Maniaka:', err);
    } finally {
      setIsLoadingData(false);
    }
  }, [isLoggedIn, customer?.id, ensureSessionToken]);

  useEffect(() => {
    if (isLoggedIn && customer?.id) {
      fetchRouletteState();
    } else {
      setBalance({ totalGranted: 0, totalUsed: 0, availableSpins: 0, pendingConfirmationSpins: 0 });
      setPrizes([]);
      setGrants([]);
    }
  }, [isLoggedIn, customer?.id, fetchRouletteState]);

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

  const handleSpin = async () => {
    if (isSpinning) return;
    if (!isLoggedIn || !customer) {
      openAuthModal('login');
      return;
    }
    if (balance.availableSpins <= 0) {
      setErrorMessage('No tienes giros disponibles. Por cada $1 de compra en tienda online recibes 1 giro.');
      return;
    }

    setIsSpinning(true);
    setFeedbackMessage(null);
    setErrorMessage(null);

    try {
      const token = await ensureSessionToken();
      if (!token) {
        setErrorMessage('Tu sesión expiró. Vuelve a iniciar sesión para girar.');
        setIsSpinning(false);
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
        setErrorMessage(data?.error || 'No se pudo procesar el giro.');
        setIsSpinning(false);
        fetchRouletteState();
        return;
      }

      const { result, balance: updatedBalance } = data;
      const segIdx: number = result.segmentIndex;

      // Ángulo exacto para que el segmento segIdx quede bajo la aguja superior (12 en punto)
      const sliceCenterDeg = segIdx * 45 + 22.5;
      const jitterDeg = ((result.spinId.charCodeAt(result.spinId.length - 1) % 15) - 7); // -7°..+7° dentro de los 45°
      const targetMod = (360 - sliceCenterDeg + jitterDeg + 360) % 360;
      const currentMod = ((rotationRef.current % 360) + 360) % 360;
      const deltaToTarget = (targetMod - currentMod + 360) % 360;
      const extraSpins = reducedMotion ? 0 : 360 * 6;
      const nextRotation = rotationRef.current + extraSpins + deltaToTarget;

      rotationRef.current = nextRotation;
      setWheelRotation(nextRotation);

      const waitMs = reducedMotion ? 120 : 4450;
      setTimeout(() => {
        setBalance((prev) => ({
          ...prev,
          ...updatedBalance,
        }));
        setIsSpinning(false);

        if (result.isWinner && result.claimCode) {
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
          setFeedbackMessage(`Ganaste: ${wonItem.prizeLabel} (${wonItem.claimCode})`);
          openPrizeVoucherModal(wonItem);
        } else {
          setFeedbackMessage(
            updatedBalance.availableSpins > 0
              ? `Sigue intentando. Te quedan ${updatedBalance.availableSpins} ${
                  updatedBalance.availableSpins === 1 ? 'giro disponible' : 'giros disponibles'
                }.`
              : 'Esta tirada no tuvo premio. Realiza una compra en tienda online para sumar más giros.'
          );
        }

        // Refrescar detalle de órdenes acreditadas en segundo plano
        fetchRouletteState();
      }, waitMs);
    } catch (err) {
      console.error('Error al girar la ruleta:', err);
      setErrorMessage('Error de conexión al procesar tu giro. Verifica tu internet.');
      setIsSpinning(false);
    }
  };

  const handleDownloadVoucher = () => {
    if (!voucherImageUrl || !activeVoucherPrize) return;
    const link = document.createElement('a');
    link.href = voucherImageUrl;
    link.download = `Premio_Ruleta_Maniaka_${activeVoucherPrize.claimCode}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const whatsappClaimUrl = activeVoucherPrize
    ? `https://wa.me/${AROMANIAK_STORE_WHATSAPP}?text=${encodeURIComponent(
        `Hola Aromaniak, gané "${activeVoucherPrize.prizeLabel}" en la Ruleta Maniaka. Mi código único es ${activeVoucherPrize.claimCode} (Orden ${activeVoucherPrize.orderNumber}). Adjunto mi captura para reclamar mi premio.`
      )}`
    : '#';

  return (
    <div className="max-w-5xl mx-auto space-y-6 sm:space-y-8 pb-10">
      {/* ================= CABECERA PRINCIPAL & RULETA ================= */}
      <div className="clay-card p-5 sm:p-8 lg:p-10 bg-gradient-to-br from-[#FCFBF7] via-white to-[#F5EFE2] border border-amber-900/10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Columna Izquierda (6/12): La Ruleta Física Boutique */}
          <div className="lg:col-span-6 flex flex-col items-center justify-center">
            <div className="relative w-full max-w-[330px] sm:max-w-[380px] aspect-square flex items-center justify-center">
              {/* Sombra suave inferior */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-3 w-3/4 h-7 rounded-full bg-slate-900/15 blur-lg"
              />

              {/* Indicador fijo superior (12 en punto) */}
              <div
                aria-hidden="true"
                className="absolute -top-2 left-1/2 -translate-x-1/2 z-20 drop-shadow-md"
              >
                <svg width="36" height="34" viewBox="0 0 36 34">
                  <polygon
                    points="18,32 3,4 33,4"
                    fill="#B45309"
                    stroke="#FEF3C7"
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>

              {/* Bisel exterior estático + Disco giratorio */}
              <svg viewBox="0 0 360 360" className="w-full h-full drop-shadow-xl select-none">
                <defs>
                  <linearGradient id="ruletaMainGold" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#FDE68A" />
                    <stop offset="45%" stopColor="#D97706" />
                    <stop offset="100%" stopColor="#78350F" />
                  </linearGradient>
                </defs>

                {/* Aro exterior metálico */}
                <circle cx="180" cy="180" r="172" fill="url(#ruletaMainGold)" />
                <circle cx="180" cy="180" r="159" fill="#1E1B4B" />

                {/* Pines del aro */}
                {Array.from({ length: 16 }).map((_, idx) => {
                  const ang = (idx * 22.5 * Math.PI) / 180;
                  const px = 180 + 165.5 * Math.cos(ang);
                  const py = 180 + 165.5 * Math.sin(ang);
                  return <circle key={idx} cx={px} cy={py} r="3" fill="#FFFBEB" />;
                })}

                {/* Rueda rotatoria */}
                <g
                  style={{
                    transform: `rotate(${wheelRotation}deg)`,
                    transformOrigin: '180px 180px',
                    transition: isSpinning
                      ? reducedMotion
                        ? 'none'
                        : 'transform 4.4s cubic-bezier(0.12, 0.84, 0.18, 1)'
                      : 'none',
                  }}
                >
                  {RULETA_WHEEL_SEGMENTS.map((seg) => {
                    const startRad = (seg.index * 45 - 90) * (Math.PI / 180);
                    const endRad = ((seg.index + 1) * 45 - 90) * (Math.PI / 180);
                    const r = 153;
                    const x0 = 180 + r * Math.cos(startRad);
                    const y0 = 180 + r * Math.sin(startRad);
                    const x1 = 180 + r * Math.cos(endRad);
                    const y1 = 180 + r * Math.sin(endRad);
                    const midDeg = seg.index * 45 + 22.5;

                    return (
                      <g key={seg.index}>
                        <path
                          d={`M 180 180 L ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r} ${r} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)} Z`}
                          fill={seg.bgHex}
                          stroke="#D97706"
                          strokeWidth="1.6"
                        />
                        <g transform={`rotate(${midDeg} 180 180)`}>
                          <text
                            x="180"
                            y="68"
                            fill={seg.textHex}
                            fontSize="12.5"
                            fontWeight="900"
                            textAnchor="middle"
                            style={{ letterSpacing: '0.03em' }}
                          >
                            {seg.shortTitle.toUpperCase()}
                          </text>
                          <text
                            x="180"
                            y="84"
                            fill={seg.accentHex}
                            fontSize="10.5"
                            fontWeight="700"
                            textAnchor="middle"
                          >
                            {seg.subLabel}
                          </text>
                        </g>
                      </g>
                    );
                  })}
                </g>

                {/* Centro fijo de latón dorado */}
                <circle cx="180" cy="180" r="32" fill="url(#ruletaMainGold)" stroke="#FFFBEB" strokeWidth="2.5" />
                <circle cx="180" cy="180" r="21" fill="#1E1B4B" />
                <circle cx="180" cy="180" r="7" fill="#FDE68A" />
              </svg>
            </div>
          </div>

          {/* Columna Derecha (6/12): Controles, Saldo de Giros y Reglas */}
          <div className="lg:col-span-6 space-y-5">
            <div>
              <span className="inline-block px-3 py-1 rounded-full bg-indigo-950 text-amber-200 text-[11px] font-extrabold uppercase tracking-wider">
                Promoción Exclusiva Ecommerce
              </span>
              <h1 className="mt-2.5 text-2xl sm:text-4xl font-black text-slate-900 tracking-tight">
                Ruleta Maniaka
              </h1>
              <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed font-medium">
                Por cada <strong className="text-slate-900">$1.00 de compra</strong> en nuestra tienda en línea recibes{' '}
                <strong className="text-slate-900">1 giro</strong>. Participa para ganar stickers, botes de perfume de 100 ml y esencias gratis.
              </p>
            </div>

            {/* Estado según sesión del cliente */}
            {authLoading ? (
              <div className="p-5 rounded-2xl bg-white border border-slate-200 text-xs text-slate-500 font-medium">
                Verificando tu sesión...
              </div>
            ) : !isLoggedIn ? (
              <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-3.5">
                <p className="text-xs sm:text-sm font-bold text-slate-800">
                  Inicia sesión o crea tu cuenta para usar tus giros
                </p>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Tus compras realizadas en la tienda online con tu cuenta acreditan automáticamente tus tiradas disponibles.
                </p>
                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => openAuthModal('login')}
                    className="px-4 py-2.5 rounded-xl bg-indigo-950 hover:bg-indigo-900 text-white text-xs font-black inline-flex items-center gap-2 cursor-pointer transition-colors"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>Iniciar Sesión</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openAuthModal('register')}
                    className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer transition-colors"
                  >
                    <UserPlus className="w-4 h-4 text-indigo-700" />
                    <span>Crear Cuenta</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Tarjetas de Saldo */}
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 text-center shadow-2xs">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                      Disponibles
                    </span>
                    <span className="mt-1 text-2xl sm:text-3xl font-black font-mono text-indigo-900 block tabular-nums">
                      {isLoadingData ? '…' : balance.availableSpins}
                    </span>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 text-center shadow-2xs">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                      Usados
                    </span>
                    <span className="mt-1 text-2xl sm:text-3xl font-black font-mono text-slate-700 block tabular-nums">
                      {balance.totalUsed}
                    </span>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200 text-center shadow-2xs">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 block">
                      Premios
                    </span>
                    <span className="mt-1 text-2xl sm:text-3xl font-black font-mono text-emerald-800 block tabular-nums">
                      {prizes.length}
                    </span>
                  </div>
                </div>

                {Boolean(balance.pendingConfirmationSpins && balance.pendingConfirmationSpins > 0) && (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 font-medium flex items-center gap-2">
                    <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>
                      Tienes <strong>{balance.pendingConfirmationSpins} giros</strong> pendientes que se activarán al confirmarse tu pedido reciente.
                    </span>
                  </div>
                )}

                {/* Botón Principal de Giro */}
                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={handleSpin}
                    disabled={isSpinning || balance.availableSpins <= 0}
                    className={`w-full py-3.5 px-6 rounded-2xl font-black text-sm sm:text-base transition-all flex items-center justify-center gap-2 ${
                      isSpinning
                        ? 'bg-slate-800 text-amber-200 cursor-wait'
                        : balance.availableSpins > 0
                        ? 'bg-indigo-950 hover:bg-indigo-900 text-white shadow-lg border border-amber-400/40 cursor-pointer active:scale-[0.99]'
                        : 'bg-slate-200 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {isSpinning ? (
                      <span>Girando ruleta...</span>
                    ) : balance.availableSpins > 0 ? (
                      <span>
                        Girar Ruleta ({balance.availableSpins}{' '}
                        {balance.availableSpins === 1 ? 'tiro disponible' : 'tiros disponibles'})
                      </span>
                    ) : (
                      <span>Sin giros disponibles</span>
                    )}
                  </button>

                  {balance.availableSpins === 0 && !isSpinning && (
                    <Link
                      href="/"
                      className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-extrabold text-slate-700 flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <ShoppingBag className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Ir a la tienda para acumular giros ($1 = 1 giro)</span>
                    </Link>
                  )}
                </div>

                {feedbackMessage && (
                  <div className="p-3.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-800">
                    {feedbackMessage}
                  </div>
                )}

                {errorMessage && (
                  <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700">
                    {errorMessage}
                  </div>
                )}
              </div>
            )}

            {/* Resumen de Cómo Reclamar */}
            <div className="pt-2 border-t border-slate-200/70 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px] text-slate-600">
              <div className="flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-indigo-700 shrink-0 mt-0.5" />
                <span>Cada giro es único y se descuenta automáticamente al usarse.</span>
              </div>
              <div className="flex items-start gap-2">
                <Store className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <span>Si ganas, toma captura a tu código y reclámalo en tienda física o por WhatsApp.</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ================= MIS PREMIOS GANADOS (CON ACCESO PERMANENTE A LA IMAGEN/CÓDIGO) ================= */}
      {isLoggedIn && prizes.length > 0 && (
        <div className="clay-card p-5 sm:p-6 bg-white space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm sm:text-base font-black text-slate-900 flex items-center gap-2">
                <Gift className="w-4 h-4 text-emerald-600" />
                <span>Mis Premios Ganados</span>
              </h2>
              <p className="text-xs text-slate-500">
                Abre la imagen de tu premio para tomarle captura y presentarla en tienda física o por WhatsApp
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
                        {isClaimed ? 'Entregado' : 'Pendiente de canje'}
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

      {/* ================= HISTORIAL DE ÓRDENES ACREDITADAS ================= */}
      {isLoggedIn && grants.length > 0 && (
        <div className="clay-card p-5 sm:p-6 bg-white space-y-3">
          <h2 className="text-xs sm:text-sm font-black text-slate-800 uppercase tracking-wider">
            Mis Compras con Giros Acreditados
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px]">
                  <th className="py-2 px-3">Orden</th>
                  <th className="py-2 px-3">Compra</th>
                  <th className="py-2 px-3 text-center">Giros Otorgados</th>
                  <th className="py-2 px-3 text-center">Usados</th>
                  <th className="py-2 px-3 text-right">Disponibles</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {grants.map((g) => (
                  <tr key={g.id}>
                    <td className="py-2.5 px-3 font-mono font-bold text-slate-800">{g.orderNumber}</td>
                    <td className="py-2.5 px-3 font-mono text-slate-600">${g.orderAmount.toFixed(2)}</td>
                    <td className="py-2.5 px-3 text-center font-mono font-bold text-slate-800">{g.spinsGranted}</td>
                    <td className="py-2.5 px-3 text-center font-mono text-slate-500">{g.spinsUsed}</td>
                    <td className="py-2.5 px-3 text-right font-mono font-black text-indigo-700">{g.remaining}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ================= MODAL NATIVO <dialog> CON LA IMAGEN DEL PREMIO Y CÓDIGO ================= */}
      <dialog
        ref={dialogRef}
        {...({ closedby: 'any' } as any)}
        aria-labelledby="ruleta-prize-dialog-title"
        className="ruleta-prize-dialog m-auto w-[92vw] max-w-md rounded-3xl bg-white p-4 sm:p-5 text-slate-900 shadow-2xl border border-slate-200 open:flex open:flex-col open:gap-4"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 id="ruleta-prize-dialog-title" className="text-base sm:text-lg font-black text-slate-900">
              Premio Ganado en Ruleta Maniaka
            </h1>
            <p className="text-[11px] text-slate-500 font-medium">
              Tómale captura a esta imagen para reclamar tu premio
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

        {/* Imagen PNG real renderizada con el código para tomar captura o guardar */}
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
          <strong>Instrucciones:</strong> Toma captura de pantalla a la imagen de arriba y preséntala en nuestra{' '}
          <strong>tienda física (C.C. El Rosal)</strong> o escríbela a nuestro <strong>WhatsApp</strong> para validar tu código{' '}
          <strong className="font-mono">{activeVoucherPrize?.claimCode}</strong>.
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
