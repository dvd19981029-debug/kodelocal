'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { isHalloweenSeasonActive, isCyberMondayPhaseActive } from '@/lib/halloweenPromo';
import { isChristmasThemeActive } from '@/lib/christmasTheme';
import { AnimatedWitchCauldronSVG } from '@/components/ecommerce/WitchCauldronHeaderBanner';

interface PromoSlide {
  id: string;
  imageUrl?: string;
  imageAlt: string;
  action:
    | 'ruleta-maniaka'
    | 'nuevos-ingresos'
    | 'bruja-halloween'
    | 'blog-como-hacer-perfume'
    | 'blog-importancia-macerar'
    | 'insumos'
    | 'emprendedor'
    | 'aromas'
    | 'arma-tu-perfume'
    | 'botes';
  customRender?: boolean;
  customType?: 'ruleta-maniaka' | 'halloween';
}

interface PromoBannerCarouselProps {
  onExploreCatalog?: () => void;
  onFilterCategory?: (category: string) => void;
  onFilterNewArrivals?: () => void;
}

export default function PromoBannerCarousel({ onExploreCatalog, onFilterCategory, onFilterNewArrivals }: PromoBannerCarouselProps) {
  const router = useRouter();
  // Inicializa en 1 porque el índice 0 es el clon del último slide (bucle infinito sin rebobinado)
  const [currentIndex, setCurrentIndex] = useState(1);
  const [isTransitionEnabled, setIsTransitionEnabled] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);

  const halloweenActive = isHalloweenSeasonActive();
  const isCyberMonday = isCyberMondayPhaseActive();
  const christmasActive = !halloweenActive && isChristmasThemeActive();

  const blogSlides: PromoSlide[] = [
    {
      id: 'promo-blog-como-hacer-perfume',
      imageUrl: '/images/promo/banner_guia_preparar.webp?v=2',
      imageAlt: 'Guía definitiva: Cómo hacer un perfume con esencias Aromaniak paso a paso',
      action: 'blog-como-hacer-perfume',
    },
    {
      id: 'promo-blog-importancia-macerar',
      imageUrl: '/images/promo/banner_importancia_macerar.webp?v=2',
      imageAlt: 'La Importancia de Macerar: Cómo mejorar la fijación, duración de 4 a 8 horas y proyección de tu perfume',
      action: 'blog-importancia-macerar',
    },
  ];

  const baseSlides: PromoSlide[] = [
    {
      id: 'promo-nuevos-insumos',
      imageUrl: '/images/promo/banner_nuevos_insumos.webp?v=3',
      imageAlt: 'Conoce los nuevos insumos: Piseta dosificadora, mini embudos, cajas y alcohol perfumero - Aromaniak',
      action: 'insumos',
    },
    {
      id: 'promo-emprendedor',
      imageUrl: '/images/promo/banner_emprendedor.webp',
      imageAlt: '¿Eres emprendedor? Opciones mayoristas para tu negocio - Aromaniak',
      action: 'emprendedor',
    },
    {
      id: 'promo-aromas',
      imageUrl: '/images/promo/banner_aromas.webp',
      imageAlt: 'Grandes fragancias, más cerca de ti - Explora nuestros aromas',
      action: 'aromas',
    },
    {
      id: 'promo-arma-tu-perfume',
      imageUrl: '/images/promo/banner_arma_tu_perfume.webp',
      imageAlt: 'Arma tu propio perfume - Crea tu fragancia',
      action: 'arma-tu-perfume',
    },
    {
      id: 'promo-botes',
      imageUrl: '/images/promo/banner_botes.webp',
      imageAlt: 'Botes premium para tus esencias',
      action: 'botes',
    },
  ];

  const blackWeekSlide: PromoSlide = {
    id: isCyberMonday ? 'promo-cyber-monday' : 'promo-black-week',
    imageUrl: isCyberMonday
      ? '/images/promo/banner_cyber_monday.jpg?v=1'
      : '/images/promo/banner_black_week.jpg?v=3',
    imageAlt: isCyberMonday
      ? 'Cyber Monday Aromaniak: Esencias seleccionadas de perfumería fina a $3.40 la Onza y $1.85 la Media Onza'
      : 'Black Week Aromaniak: Esencias seleccionadas de perfumería fina a $3.40 la Onza y $1.85 la Media Onza',
    action: 'aromas',
  };

  const blackWeekKitSlide: PromoSlide = {
    id: isCyberMonday ? 'promo-cyber-monday-kit' : 'promo-black-week-kit',
    imageUrl: isCyberMonday
      ? '/images/promo/banner_cyber_monday_arma_tu_perfume.jpg?v=1'
      : '/images/promo/banner_black_week_arma_tu_perfume.jpg?v=2',
    imageAlt: isCyberMonday
      ? 'Cyber Monday Aromaniak: Arma tu propio perfume 100 ml a $9.00 el Kit Normal y $10.00 el Kit Extrashot'
      : 'Black Week Aromaniak: Arma tu propio perfume 100 ml a $9.00 el Kit Normal y $10.00 el Kit Extrashot',
    action: 'arma-tu-perfume',
  };

  const christmasEssencesSlide: PromoSlide = {
    id: 'promo-navidad-esencias-350',
    imageUrl: '/images/promo/banner_navidad_esencias_350.jpg?v=1',
    imageAlt: 'Promoción Navideña Aromaniak: Todas las esencias a solo $3.50 (antes $3.75). Aplican restricciones.',
    action: 'aromas',
  };

  const christmasKitSlide: PromoSlide = {
    id: 'promo-navidad-arma-tu-perfume',
    imageUrl: '/images/promo/banner_navidad_arma_tu_perfume.jpg?v=1',
    imageAlt: 'Promo Navideña Aromaniak: Arma tu perfume ideal de 100 ml esta Navidad — Normal $9.00 y PLUS $11.00',
    action: 'arma-tu-perfume',
  };

  const newArrivalsSlide: PromoSlide = {
    id: 'promo-nuevos-ingresos',
    imageUrl: '/images/promo/banner_nuevos_ingresos.webp',
    imageAlt: 'Nuevos Ingresos en Aromaniak: Baccarat Rouge Extrait, Khamrah, Amber Oud, MYSLF y Hawas',
    action: 'nuevos-ingresos',
  };

  const ruletaManiakaSlide: PromoSlide = {
    id: 'promo-ruleta-maniaka',
    imageAlt: 'Ruleta Maniaka: Por cada dólar de compra recibe un giro para ganar stickers, botes y esencias gratis',
    action: 'ruleta-maniaka',
    customRender: true,
    customType: 'ruleta-maniaka',
  };

  const slides: PromoSlide[] = halloweenActive
    ? [ruletaManiakaSlide, blackWeekSlide, blackWeekKitSlide, newArrivalsSlide, ...blogSlides, ...baseSlides]
    : christmasActive
      ? [ruletaManiakaSlide, christmasEssencesSlide, christmasKitSlide, newArrivalsSlide, ...blogSlides, ...baseSlides]
      : [ruletaManiakaSlide, newArrivalsSlide, ...blogSlides, ...baseSlides];

  // Diapositivas extendidas con clones en ambos extremos para bucle infinito 100% continuo
  const extendedSlides = [
    { ...slides[slides.length - 1], id: `${slides[slides.length - 1].id}-clone-start` },
    ...slides,
    { ...slides[0], id: `${slides[0].id}-clone-end` },
  ];

  // Índice real del punto indicador activo
  const activeDotIndex = (currentIndex - 1 + slides.length) % slides.length;

  // Auto-slide: Ruleta Maniaka dura 10 segundos para visibilidad principal, los demás 5.5 segundos
  useEffect(() => {
    if (isPaused) return;
    const activeSlide = slides[activeDotIndex];
    const durationMs =
      activeSlide?.action === 'ruleta-maniaka' || activeSlide?.action === 'bruja-halloween'
        ? 10000
        : 5500;
    const timer = setTimeout(() => {
      handleNext();
    }, durationMs);
    return () => clearTimeout(timer);
  }, [isPaused, activeDotIndex, slides.length, halloweenActive]);

  // Al llegar al clon del extremo, resetear la posición instantáneamente sin animación
  const handleTransitionEnd = () => {
    if (currentIndex >= slides.length + 1) {
      setIsTransitionEnabled(false);
      setCurrentIndex(1);
    } else if (currentIndex <= 0) {
      setIsTransitionEnabled(false);
      setCurrentIndex(slides.length);
    }
  };

  // Re-habilitar la transición suave en el siguiente frame tras el reset instantáneo
  useEffect(() => {
    if (!isTransitionEnabled) {
      const frame = requestAnimationFrame(() => {
        setIsTransitionEnabled(true);
      });
      return () => cancelAnimationFrame(frame);
    }
  }, [isTransitionEnabled]);

  const handlePrev = () => {
    setIsTransitionEnabled(true);
    setCurrentIndex((prev) => (prev <= 0 ? prev : prev - 1));
  };

  const handleNext = () => {
    setIsTransitionEnabled(true);
    setCurrentIndex((prev) => (prev >= slides.length + 1 ? 2 : prev + 1));
  };

  const goToSlide = (slideIndex: number) => {
    setIsTransitionEnabled(true);
    setCurrentIndex(slideIndex + 1);
  };

  // Manejo de Swipe táctil en teléfonos
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.targetTouches[0].clientX;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    touchEndX.current = e.targetTouches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (!touchStartX.current || !touchEndX.current) return;
    const diff = touchStartX.current - touchEndX.current;
    if (diff > 40) {
      handleNext();
    } else if (diff < -40) {
      handlePrev();
    }
    touchStartX.current = null;
    touchEndX.current = null;
  };

  const handleSlideClick = (action: PromoSlide['action']) => {
    if (action === 'ruleta-maniaka') {
      router.push('/ruleta-maniaka');
      return;
    }
    if (action === 'nuevos-ingresos') {
      if (onFilterNewArrivals) {
        onFilterNewArrivals();
      } else if (onExploreCatalog) {
        onExploreCatalog();
      }
    } else if (action === 'bruja-halloween') {
      if (onFilterCategory) {
        onFilterCategory('Pociones de la Bruja');
      } else {
        window.location.href = '/pociones-halloween';
      }
    } else if (action === 'blog-como-hacer-perfume') {
      router.push('/blog/guia-como-preparar-perfume-con-esencias-aromaniak');
    } else if (action === 'blog-importancia-macerar') {
      router.push('/blog/la-importancia-de-macerar');
    } else if (action === 'emprendedor') {
      window.open(
        'https://wa.me/50360437496?text=' +
          encodeURIComponent('¡Hola Aromaniak! Soy emprendedor y me gustaría recibir información sobre las opciones y precios mayoristas para mi negocio.'),
        '_blank'
      );
    } else if (action === 'arma-tu-perfume') {
      if (onFilterCategory) {
        onFilterCategory('Arma tu perfume');
      }
    } else if (action === 'insumos') {
      if (onFilterCategory) {
        onFilterCategory('Insumos');
      }
    } else if (action === 'botes') {
      if (onFilterCategory) {
        onFilterCategory('Botes');
      }
    } else if (action === 'aromas') {
      if (onExploreCatalog) {
        onExploreCatalog();
      } else if (onFilterCategory) {
        onFilterCategory('Esencias para Perfume');
      }
    }
  };

  return (
    <div className="w-full flex justify-center">
      <div 
        className="clay-card relative w-full max-w-4xl overflow-hidden p-0 border border-white/90 select-none group bg-slate-900 shadow-md sm:shadow-xl rounded-2xl sm:rounded-3xl"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        style={{
          aspectRatio: '1024 / 571',
          width: '100%',
        }}
      >
        <style>{`
          @keyframes hwWitchBob {
            0%, 100% { transform: translate3d(0, 0, 0); }
            50% { transform: translate3d(0, -3px, 0); }
          }
          @keyframes hwLadleStir {
            0%, 100% { transform: translate3d(-4px, 0, 0) rotate(-6deg); transform-origin: 80px 95px; }
            50% { transform: translate3d(5px, -1px, 0) rotate(8deg); transform-origin: 80px 95px; }
          }
          @keyframes hwBubbleRise1 {
            0% { transform: translate3d(0, 4px, 0) scale(0.6); opacity: 0; }
            30% { opacity: 1; }
            100% { transform: translate3d(-8px, -28px, 0) scale(1.1); opacity: 0; }
          }
          @keyframes hwBubbleRise2 {
            0% { transform: translate3d(0, 4px, 0) scale(0.65); opacity: 0; }
            35% { opacity: 1; }
            100% { transform: translate3d(4px, -34px, 0) scale(1.15); opacity: 0; }
          }
          @keyframes hwBubbleRise3 {
            0% { transform: translate3d(0, 4px, 0) scale(0.6); opacity: 0; }
            30% { opacity: 1; }
            100% { transform: translate3d(9px, -26px, 0) scale(1.05); opacity: 0; }
          }
          @keyframes hwFlameFlicker {
            0%, 100% { transform: scaleY(1) translate3d(0, 0, 0); transform-origin: 80px 142px; }
            50% { transform: scaleY(1.12) translate3d(0, -1px, 0); transform-origin: 80px 142px; }
          }
          .hw-witch-bob { animation: hwWitchBob 2.8s ease-in-out infinite; will-change: transform; }
          .hw-ladle-stir { animation: hwLadleStir 1.8s ease-in-out infinite; will-change: transform; }
          .hw-bubble-1 { animation: hwBubbleRise1 2.2s ease-out infinite; will-change: transform, opacity; }
          .hw-bubble-2 { animation: hwBubbleRise2 2.6s ease-out 0.6s infinite; will-change: transform, opacity; }
          .hw-bubble-3 { animation: hwBubbleRise3 2.4s ease-out 1.2s infinite; will-change: transform, opacity; }
          .hw-bubble-4 { animation: hwBubbleRise1 2.0s ease-out 1.6s infinite; will-change: transform, opacity; }
          .hw-flame-flicker { animation: hwFlameFlicker 1.2s ease-in-out infinite; will-change: transform; }
        `}</style>

        {/* Carril deslizante horizontal infinito: siempre avanza hacia adelante de manera continua */}
        <div 
          className="flex w-full h-full will-change-transform"
          onTransitionEnd={handleTransitionEnd}
          style={{ 
            transform: `translateX(-${currentIndex * 100}%)`,
            transition: isTransitionEnabled 
              ? 'transform 700ms cubic-bezier(0.25, 1, 0.5, 1)' 
              : 'none'
          }}
        >
          {extendedSlides.map((slide, index) => {
            const isInitialVisible = index === 1;
            return (
              <div
                key={`${slide.id}-${index}`}
                onClick={() => {
                  if (touchStartX.current !== null && touchEndX.current !== null && Math.abs(touchStartX.current - touchEndX.current) > 15) {
                    return;
                  }
                  handleSlideClick(slide.action);
                }}
                className="min-w-full w-full h-full shrink-0 relative cursor-pointer overflow-hidden flex items-center justify-center bg-slate-900"
              >
                {slide.customRender && slide.customType === 'ruleta-maniaka' ? (
                  <div className="w-full h-full relative overflow-hidden bg-gradient-to-br from-[#3730a3] via-[#6d28d9] to-[#9333ea] flex items-center justify-between px-4 sm:px-9 md:px-12 py-3.5 sm:py-7 text-white">
                    {/* Destellos suaves violeta/fucsia (100% identidad Aromaniak, nada navideño) */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -left-16 -bottom-16 w-56 sm:w-80 h-56 sm:h-80 rounded-full bg-fuchsia-400/25 blur-3xl"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -right-10 -top-12 w-56 sm:w-80 h-56 sm:h-80 rounded-full bg-amber-300/20 blur-3xl"
                    />

                    {/* Columna Izquierda: Copy directo, emocionante y legible en móvil */}
                    <div className="relative z-10 flex-1 min-w-0 pr-3 sm:pr-6 space-y-1.5 sm:space-y-3">
                      <span className="inline-flex items-center px-2.5 py-0.5 sm:py-1 rounded-full bg-amber-300 text-indigo-950 text-[9px] sm:text-[11px] font-black uppercase tracking-wider shadow-xs">
                        $1 de compra = 1 crédito
                      </span>

                      <h2 className="text-xl sm:text-3xl md:text-4xl font-black leading-[1.04] tracking-tight text-white">
                        Ruleta Maniaka
                      </h2>

                      <p className="text-[10.5px] sm:text-sm md:text-base text-purple-100 font-medium max-w-md leading-snug">
                        Tira en nuestros slots y gana{' '}
                        <strong className="text-white font-extrabold">
                          botes y esencias a elegir, stickers y bonos de hasta +5 créditos
                        </strong>
                        .
                      </p>

                      <div className="pt-0.5 sm:pt-1.5 flex items-center gap-2.5">
                        <span className="px-3.5 sm:px-5 py-1.5 sm:py-2.5 rounded-xl bg-white text-indigo-900 font-black text-[10.5px] sm:text-xs md:text-sm inline-flex items-center gap-1.5 shadow-lg group-hover:bg-amber-300 group-hover:text-indigo-950 transition-colors">
                          <span>Jugar Ahora</span>
                          <span aria-hidden="true">→</span>
                        </span>
                        <span className="hidden sm:inline-block text-[11px] font-bold text-purple-200">
                          Exclusivo usuarios registrados
                        </span>
                      </div>
                    </div>

                    {/* Columna Derecha: Ventana de 3 Slots con productos reales de Aromaniak */}
                    <div className="relative z-10 shrink-0 flex flex-col items-center">
                      <div className="rounded-2xl bg-white/15 backdrop-blur-md p-2 sm:p-3 border border-white/30 shadow-2xl">
                        <div className="flex items-center justify-between px-1 pb-1.5 sm:pb-2">
                          <span className="text-[8px] sm:text-[10px] font-black uppercase tracking-widest text-amber-300">
                            AROMANIAK SLOTS
                          </span>
                          <span className="text-[8px] sm:text-[9.5px] font-black px-1.5 py-0.5 rounded bg-emerald-400 text-emerald-950">
                            PREMIOS GRATIS
                          </span>
                        </div>

                        <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                          <div className="w-11 h-16 xs:w-14 xs:h-20 sm:w-20 sm:h-28 rounded-xl bg-white p-1.5 flex flex-col items-center justify-center shadow-inner border-2 border-amber-300">
                            <img
                              src="/images/botes/bote_100ml_cilindrico_tapa_oro.jpg"
                              alt=""
                              className="w-8 h-9 sm:w-12 sm:h-14 object-contain"
                            />
                            <span className="mt-0.5 text-[7.5px] sm:text-[9.5px] font-black text-indigo-950 uppercase leading-none">
                              Bote
                            </span>
                          </div>

                          <div className="w-11 h-16 xs:w-14 xs:h-20 sm:w-20 sm:h-28 rounded-xl bg-white p-1.5 flex flex-col items-center justify-center shadow-inner border-2 border-amber-300">
                            <img
                              src="/images/essence_bottle_blank.webp"
                              alt=""
                              className="w-8 h-9 sm:w-12 sm:h-14 object-contain"
                            />
                            <span className="mt-0.5 text-[7.5px] sm:text-[9.5px] font-black text-indigo-950 uppercase leading-none">
                              Esencia
                            </span>
                          </div>

                          <div className="w-11 h-16 xs:w-14 xs:h-20 sm:w-20 sm:h-28 rounded-xl bg-gradient-to-b from-amber-200 to-amber-400 p-1.5 flex flex-col items-center justify-center shadow-inner border-2 border-white">
                            <span className="text-sm sm:text-2xl font-black font-mono text-indigo-950 leading-none">
                              +5
                            </span>
                            <span className="mt-1 text-[7px] sm:text-[9px] font-black text-indigo-950 uppercase leading-none">
                              Créditos
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : slide.customRender ? (
                  <div className="w-full h-full relative overflow-hidden bg-gradient-to-br from-[#120722] via-[#3b0764] to-[#c2410c] flex items-center justify-between px-3.5 sm:px-8 md:px-11 py-3 sm:py-6 text-white">
                    {/* Columna Izquierda: Textos de la Bruja Aromaniaka */}
                    <div className="relative z-10 flex-1 min-w-0 pr-2 sm:pr-4 space-y-1.5 sm:space-y-3">
                      <div className="inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-0.5 sm:py-1 rounded-full bg-orange-500/30 border border-amber-300/60 text-amber-200 text-[8.5px] sm:text-xs font-black uppercase tracking-wider">
                        <span>EVENTO HALLOWEEN • HASTA EL 31 DE OCTUBRE</span>
                      </div>

                      <h2 className="text-sm sm:text-2xl md:text-3xl font-black leading-[1.12] tracking-tight text-white drop-shadow-sm">
                        ¡La bruja Aromaniaka trajo{' '}
                        <span className="text-amber-300 underline decoration-orange-400/80">
                          pociones para ti!
                        </span>
                      </h2>

                      <div className="hidden xs:flex flex-wrap items-center gap-1 sm:gap-1.5 text-[9px] sm:text-xs font-extrabold text-orange-100/95">
                        <span className="px-1.5 sm:px-2 py-0.5 rounded-md bg-slate-950/45 border border-white/15">Poción de Amor</span>
                        <span className="px-1.5 sm:px-2 py-0.5 rounded-md bg-slate-950/45 border border-white/15">Poción de Atracción</span>
                        <span className="hidden md:inline-block px-2 py-0.5 rounded-md bg-slate-950/45 border border-white/15">Poción de Energía</span>
                      </div>

                      {/* Precios de las Pociones: 1 Oz $3.30 y 1/2 Oz $1.85 */}
                      <div className="flex flex-wrap items-center gap-1.5 sm:gap-3 pt-0.5">
                        <div className="bg-slate-950/65 border border-amber-400/80 rounded-xl px-2 sm:px-3.5 py-1 sm:py-1.5 flex items-center gap-2 sm:gap-3 shadow-md">
                          <div>
                            <span className="text-[8px] sm:text-[10px] font-bold text-rose-300 line-through block leading-none">
                              1 Oz Antes $3.75
                            </span>
                            <span className="text-xs sm:text-lg font-black text-amber-300 leading-tight">
                              1 Oz: $3.30
                            </span>
                          </div>
                          <div className="w-[1px] h-5 sm:h-7 bg-orange-400/40" />
                          <div>
                            <span className="text-[8px] sm:text-[10px] font-bold text-rose-300 line-through block leading-none">
                              ½ Oz Antes $1.90
                            </span>
                            <span className="text-xs sm:text-lg font-black text-orange-200 leading-tight">
                              ½ Oz: $1.85
                            </span>
                          </div>
                        </div>

                        <span className="px-2.5 sm:px-4 py-1.5 sm:py-2.5 rounded-xl bg-gradient-to-r from-[#facc15] via-[#f97316] to-[#ea580c] text-slate-950 font-black text-[9.5px] sm:text-xs inline-flex items-center gap-1 shadow-[0_4px_16px_rgba(250,204,21,0.45)] border border-yellow-200 group-hover:scale-105 transition-transform">
                          <Sparkles className="w-3 h-3 sm:w-4 sm:h-4 text-slate-950 shrink-0" />
                          <span>Ver las 10 Pociones →</span>
                        </span>
                      </div>
                    </div>

                    {/* Columna Derecha: Bruja Aromaniaka preparando pociones en su caldero (100% SVG/CSS) */}
                    <div className="relative z-10 shrink-0 flex flex-col items-center justify-center">
                      <div className="w-24 h-24 xs:w-28 xs:h-28 sm:w-44 sm:h-44 md:w-52 md:h-52 rounded-full bg-gradient-to-b from-orange-500/25 via-purple-600/20 to-transparent border border-orange-300/40 flex items-center justify-center shadow-inner">
                        <AnimatedWitchCauldronSVG className="w-24 h-24 xs:w-28 xs:h-28 sm:w-44 sm:h-44 md:w-52 md:h-52" />
                      </div>
                    </div>
                  </div>
                ) : (
                  <img
                    src={slide.imageUrl}
                    alt={slide.imageAlt}
                    className="w-full h-full object-fill transform group-hover:scale-[1.01] transition-transform duration-700"
                    loading="eager"
                    fetchPriority={isInitialVisible ? 'high' : 'auto'}
                    decoding="async"
                  />
                )}
              </div>
            );
          })}
        </div>

      {/* Flechas de Navegación Lateral en Computadora */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          handlePrev();
        }}
        className="hidden md:flex absolute left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/80 hover:bg-white text-slate-700 hover:text-purple-700 shadow-md backdrop-blur-md items-center justify-center border border-white/90 opacity-0 group-hover:opacity-100 transition-all duration-300 hover:scale-105 active:scale-95 cursor-pointer"
        aria-label="Banner anterior"
      >
        <ChevronLeft className="w-5 h-5 -ml-0.5" />
      </button>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          handleNext();
        }}
        className="hidden md:flex absolute right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/80 hover:bg-white text-slate-700 hover:text-purple-700 shadow-md backdrop-blur-md items-center justify-center border border-white/90 opacity-0 group-hover:opacity-100 transition-all duration-300 hover:scale-105 active:scale-95 cursor-pointer"
        aria-label="Siguiente banner"
      >
        <ChevronRight className="w-5 h-5 -mr-0.5" />
      </button>

      {/* Indicadores inferiores estilo Frosted Glass blanco con tonos púrpura de la marca */}
      <div className="absolute bottom-2 sm:bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 sm:gap-2 bg-white/85 backdrop-blur-md px-3 py-1 sm:py-1.5 rounded-full border border-white/90 shadow-[0_2px_10px_rgba(0,0,0,0.14)]">
        {slides.map((_, idx) => (
          <button
            key={idx}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              goToSlide(idx);
            }}
            className={`transition-all duration-300 rounded-full cursor-pointer p-0 border-0 block ${
              idx === activeDotIndex
                ? christmasActive
                  ? 'w-4 sm:w-6 h-1.5 sm:h-2 bg-gradient-to-r from-[#113d2e] to-[#17523e] shadow-xs'
                  : 'w-4 sm:w-6 h-1.5 sm:h-2 bg-gradient-to-r from-purple-600 to-indigo-600 shadow-xs'
                : 'w-1.5 sm:w-2 h-1.5 sm:h-2 bg-slate-300/90 hover:bg-slate-400'
            }`}
            aria-label={`Ir a diapositiva ${idx + 1}`}
          />
        ))}
      </div>
    </div>
  </div>
  );
}
