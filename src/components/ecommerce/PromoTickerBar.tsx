'use client';

import React from 'react';
import { Truck, Droplets, Sparkles, ShieldCheck, Gift, Snowflake } from 'lucide-react';
import { useEcommerceCart } from '@/context/EcommerceCartContext';
import { isHalloweenSeasonActive, getActivePromoCampaignName } from '@/lib/halloweenPromo';
import { isChristmasThemeActive } from '@/lib/christmasTheme';

interface TickerMessage {
  id: string;
  badge?: string;
  icon: React.ComponentType<{ className?: string }>;
  text: string;
  highlight?: string;
}

const BLACK_WEEK_MESSAGE: TickerMessage = {
  id: 'black-week',
  badge: 'BLACK WEEK',
  icon: Sparkles,
  text: 'Esencias seleccionadas: 1 Oz a $3.40 y ½ Oz a $1.85 • Arma tu Perfume 100ml: Kit Normal a $9.00 y Extrashot a $10.00',
  highlight: 'Precios especiales exclusivos en web',
};

const TICKER_MESSAGES: TickerMessage[] = [
  {
    id: 'envios',
    badge: 'ENVÍOS',
    icon: Truck,
    text: 'Entregas a domicilio en los 14 departamentos de El Salvador o retiro en tienda',
  },
  {
    id: 'calidad',
    icon: Droplets,
    text: 'Esencias concentradas de perfumería fina',
    highlight: 'Venta por onza y media onza',
  },
  {
    id: 'insumos',
    icon: Sparkles,
    text: 'Envases de vidrio, atomizadores y materias primas',
    highlight: 'Venta al por mayor y detalle',
  },
  {
    id: 'seguridad',
    icon: ShieldCheck,
    text: 'Compra 100% protegida y pago seguro con tarjeta o transferencia bancaria',
  },
];

const CHRISTMAS_MESSAGES: TickerMessage[] = [
  {
    id: 'navidad-regalo',
    badge: 'NAVIDAD',
    icon: Gift,
    text: 'Arma tu Perfume 100 ml: Normal a $9.00 y PLUS a $11.00 (esencias de $3.75)',
    highlight: 'Promo navideña exclusiva en web',
  },
  {
    id: 'envios-navidad',
    badge: 'ENVÍOS',
    icon: Truck,
    text: 'Entregas a domicilio en los 14 departamentos de El Salvador o retiro en tienda',
  },
  {
    id: 'calidad-navidad',
    icon: Sparkles,
    text: 'Esencias concentradas de perfumería fina',
    highlight: 'Venta por onza y media onza',
  },
  {
    id: 'insumos-navidad',
    icon: Snowflake,
    text: 'Envases de vidrio, atomizadores y materias primas',
    highlight: 'Venta al por mayor y detalle',
  },
  {
    id: 'seguridad-navidad',
    icon: ShieldCheck,
    text: 'Compra 100% protegida y pago seguro con tarjeta o transferencia bancaria',
  },
];

export default function PromoTickerBar() {
  const { isArmaTuPerfumeActive } = useEcommerceCart();
  const isBlackWeek = isHalloweenSeasonActive();
  const isChristmas = !isBlackWeek && isChristmasThemeActive();
  const campaignName = getActivePromoCampaignName();
  const activeMessages = isBlackWeek
    ? [{ ...BLACK_WEEK_MESSAGE, badge: campaignName }, ...TICKER_MESSAGES]
    : isChristmas
      ? CHRISTMAS_MESSAGES
      : TICKER_MESSAGES;

  // Se oculta única y exclusivamente en la sección Arma tu propio perfume
  if (isArmaTuPerfumeActive) {
    return null;
  }

  const barBgClass = isBlackWeek
    ? 'bg-[#160d29] border-white/10'
    : isChristmas
      ? 'bg-gradient-to-r from-[#7f1d1d] via-[#991b1b] to-[#14532d] border-amber-300/35'
      : 'bg-[#4338ca] border-indigo-500/25';

  const iconColorClass = isChristmas ? 'text-amber-200' : 'text-purple-200';
  const badgeClass = isChristmas
    ? 'bg-amber-300/20 text-amber-100 text-[9px] font-extrabold px-1.5 py-0.5 rounded tracking-wider uppercase border border-amber-200/35'
    : 'bg-white/15 text-white text-[9px] font-extrabold px-1.5 py-0.5 rounded tracking-wider uppercase border border-white/20';
  const separatorChar = isChristmas ? '❄' : '✦';
  const separatorClass = isChristmas ? 'text-amber-200/55 text-xs ml-6' : 'text-purple-300/40 text-xs ml-6';

  return (
    <aside
      aria-label="Avisos y Beneficios de Aromaniak SV"
      className={`w-full ${barBgClass} text-white border-b overflow-hidden relative select-none pointer-events-none sm:pointer-events-auto z-30`}
    >
      <div className="relative py-2 sm:py-2.5 overflow-hidden flex items-center">
        {/* Pista continua con animación infinita sin cortes ni espacios en blanco */}
        <div className="ticker-track flex items-center whitespace-nowrap hover:[animation-play-state:paused]">
          {/* Primer bloque */}
          <div className="flex items-center gap-8 px-4 shrink-0">
            {activeMessages.map((msg) => {
              const Icon = msg.icon;
              return (
                <div key={`track1-${msg.id}`} className="inline-flex items-center gap-2 text-[11px] sm:text-xs font-semibold tracking-tight text-white/95">
                  <Icon className={`w-3.5 h-3.5 ${iconColorClass} shrink-0 stroke-[2.2]`} />
                  {msg.badge && (
                    <span className={badgeClass}>
                      {msg.badge}
                    </span>
                  )}
                  <span>
                    {msg.text}
                    {msg.highlight && (
                      <>
                        {' • '}
                        <strong className={`font-extrabold ${isChristmas ? 'text-amber-200' : 'text-white'}`}>{msg.highlight}</strong>
                      </>
                    )}
                  </span>
                  <span className={separatorClass} aria-hidden="true">{separatorChar}</span>
                </div>
              );
            })}
          </div>

          {/* Bloque duplicado idéntico para efecto infinito 100% continuo */}
          <div className="flex items-center gap-8 px-4 shrink-0" aria-hidden="true">
            {activeMessages.map((msg) => {
              const Icon = msg.icon;
              return (
                <div key={`track2-${msg.id}`} className="inline-flex items-center gap-2 text-[11px] sm:text-xs font-semibold tracking-tight text-white/95">
                  <Icon className={`w-3.5 h-3.5 ${iconColorClass} shrink-0 stroke-[2.2]`} />
                  {msg.badge && (
                    <span className={badgeClass}>
                      {msg.badge}
                    </span>
                  )}
                  <span>
                    {msg.text}
                    {msg.highlight && (
                      <>
                        {' • '}
                        <strong className={`font-extrabold ${isChristmas ? 'text-amber-200' : 'text-white'}`}>{msg.highlight}</strong>
                      </>
                    )}
                  </span>
                  <span className={separatorClass} aria-hidden="true">{separatorChar}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <style jsx>{`
        .ticker-track {
          display: flex;
          width: max-content;
          animation: seamlessTicker 25s linear infinite;
          will-change: transform;
        }
        @keyframes seamlessTicker {
          0% {
            transform: translate3d(0, 0, 0);
          }
          100% {
            transform: translate3d(-50%, 0, 0);
          }
        }
      `}</style>
    </aside>
  );
}
