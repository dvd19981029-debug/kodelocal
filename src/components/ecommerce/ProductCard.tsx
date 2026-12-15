'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ShoppingBag, Check, Sparkles, Plus, Minus, Wand2, ChevronRight } from 'lucide-react';
import { ProductItem, INITIAL_PRODUCTS } from '@/lib/store';
import { useEcommerceCart, getPresentationsForProduct, ProductPresentation, getEssenceDiscreteStock, getBottleAvailableStock } from '@/context/EcommerceCartContext';
import { useCustomerAuth } from '@/context/CustomerAuthContext';
import { getProductImage } from '@/lib/perfumeImages';
import { getInspiracionPerfumeName, formatPerfumeDisplayName, getBottleLabelConfig, isIncomingEssence, isNewEssence } from '@/lib/perfumeNames';
import { getProductUrl } from '@/lib/productUrl';
import {
  isHalloweenPromoProduct,
  isHalloweenSeasonActive,
  BLACK_WEEK_KIT_BASE_PRICE,
  getActivePromoCampaignName,
  HALLOWEEN_ORIGINAL_PRICE_1OZ,
  HALLOWEEN_ORIGINAL_PRICE_HALF_OZ,
} from '@/lib/halloweenPromo';
import { CRICUT_STICKER_SPECS, STICKER_BOTTLE_MOCKUPS } from '@/lib/cricutStickers';
import { isChristmasThemeActive, isChristmasEssencePromoProduct, CHRISTMAS_ESSENCE_ORIGINAL_PRICE_1OZ } from '@/lib/christmasTheme';
import StickerBottlePreview from '@/components/ecommerce/StickerBottlePreview';

interface ProductCardProps {
  product: ProductItem;
  availableBottles?: ProductItem[];
  priority?: boolean;
  onBuildPerfume?: (product: ProductItem) => void;
}

function ProductCardComponent({ product, priority = false, onBuildPerfume }: ProductCardProps) {
  const { cart, addToCart, updateQuantity, kitConfig } = useEcommerceCart();
  const { customer } = useCustomerAuth();
  const presentations = getPresentationsForProduct(product, customer);
  const isHalloweenPromo = isHalloweenPromoProduct(product);
  const isChristmas = !isHalloweenSeasonActive() && isChristmasThemeActive();
  const isChristmasEssencePromo = isChristmas && isChristmasEssencePromoProduct(product);
  
  const isEssence = product.category === 'Esencias para Perfume';
  const totalStock = typeof product.stock === 'number' ? product.stock : 0;
  const totalStockHalf = typeof product.stockHalf === 'number' ? product.stockHalf : 0;

  // Presentación por defecto: 'ONZA_COMPLETA' (o 'MEDIA_ONZA' si las onzas completas están agotadas pero aún quedan medias onzas)
  const defaultPres: ProductPresentation = isEssence
    ? totalStock <= 0 && totalStockHalf > 0
      ? 'MEDIA_ONZA'
      : 'ONZA_COMPLETA'
    : 'UNIDAD';

  const [selectedPresentation, setSelectedPresentation] = useState<ProductPresentation>(defaultPres);
  const [justAdded, setJustAdded] = useState(false);
  const [isCardPulsing, setIsCardPulsing] = useState(false);

  const activeOption = presentations.find(p => p.id === selectedPresentation) || presentations[0];

  // Filtrar únicamente los ítems del carrito que afectan a este producto específico para evitar re-cálculos innecesarios
  const relevantCartItems = React.useMemo(() => {
    return cart.filter(item => 
      item.product?.id === product.id || 
      (item.kitDetails && (item.kitDetails.essenceId === product.id || item.kitDetails.bottleId === product.id)) ||
      (item.selectedBottle && item.selectedBottle.id === product.id)
    );
  }, [cart, product.id]);

  // Cálculo de inventario discreto 80/20 (80% onzas completas, 20% medias onzas)
  const isOutOfStock = isEssence ? totalStock <= 0 && totalStockHalf <= 0 : totalStock <= 0;

  const discreteStock = React.useMemo(() => {
    return isEssence ? getEssenceDiscreteStock(totalStock, relevantCartItems, product.id, undefined, totalStockHalf) : null;
  }, [isEssence, totalStock, totalStockHalf, relevantCartItems, product.id]);

  // Si se agotan las onzas completas (ya sea en inventario o porque el cliente agregó las últimas al carrito) y quedan medias onzas, pasar automáticamente a MEDIA_ONZA
  React.useEffect(() => {
    if (!isEssence || !discreteStock) return;
    if (
      selectedPresentation === 'ONZA_COMPLETA' &&
      discreteStock.available1oz <= 0 &&
      discreteStock.availableHalfOz > 0
    ) {
      const has1ozInCart = relevantCartItems.some(
        (item) => item.product?.id === product.id && item.presentation === 'ONZA_COMPLETA' && !item.kitDetails && item.quantity > 0
      );
      if (!has1ozInCart) {
        setSelectedPresentation('MEDIA_ONZA');
      }
    }
  }, [isEssence, discreteStock, selectedPresentation, relevantCartItems, product.id]);

  // Unidades disponibles según la presentación actualmente seleccionada
  const availableUnits = isEssence
    ? (selectedPresentation === 'MEDIA_ONZA' ? (discreteStock?.availableHalfOz ?? 0) : (discreteStock?.available1oz ?? 0))
    : getBottleAvailableStock(totalStock, relevantCartItems, product.id);

  const canAddMore = availableUnits >= 1;

  // Umbral de stock mínimo de alerta definido en la tabla de productos
  const minStockThreshold = typeof product.minStock === 'number' && product.minStock > 0
    ? product.minStock
    : 15;
  const isBelowMinAlert = availableUnits > 0 && availableUnits <= minStockThreshold;

  // Buscar si esta presentación específica ya está en el carrito
  const matchingCartItems = React.useMemo(() => {
    return selectedPresentation
      ? relevantCartItems.filter(item => item.product?.id === product.id && item.presentation === selectedPresentation && !item.kitDetails)
      : [];
  }, [selectedPresentation, relevantCartItems, product.id]);

  const currentQuantity = React.useMemo(() => {
    return matchingCartItems.reduce((acc, it) => acc + it.quantity, 0);
  }, [matchingCartItems]);

  const triggerCardPulse = () => {
    setIsCardPulsing(true);
    setTimeout(() => setIsCardPulsing(false), 700);
  };

  const handleIncrement = () => {
    if (!canAddMore) return;
    if (matchingCartItems.length > 0) {
      const target = matchingCartItems[0];
      updateQuantity(target.id, target.quantity + 1);
      triggerCardPulse();
    } else {
      handleAdd();
    }
  };

  const handleDecrement = () => {
    if (matchingCartItems.length > 0) {
      const target = matchingCartItems[matchingCartItems.length - 1];
      updateQuantity(target.id, target.quantity - 1);
      triggerCardPulse();
    }
  };

  const handleAdd = () => {
    if (isOutOfStock || !canAddMore || !selectedPresentation) return;

    // Onza completa, media onza u otros productos individuales
    addToCart(product, selectedPresentation, 1);
    setJustAdded(true);
    triggerCardPulse();
    setTimeout(() => setJustAdded(false), 1200);
  };

  const isBottle = product.category === 'Botes' || product.category === 'Botes & Envases';
  const isSticker = product.category === 'Stickers' || String(product.id || '').startsWith('sticker-');
  const isIncoming = isBottle || (isEssence && isIncomingEssence(product));
  const isNewEssenceItem = isEssence && isNewEssence(product);
  const [stickerBottleIdx, setStickerBottleIdx] = useState<number | null>(null);
  const activeStickerBottle =
    isSticker && stickerBottleIdx !== null
      ? STICKER_BOTTLE_MOCKUPS[stickerBottleIdx % STICKER_BOTTLE_MOCKUPS.length]
      : null;

  const getGenderBadge = (gender?: string) => {
    if (isBottle) {
      return (
        <span className="bg-white/95 backdrop-blur-xs text-slate-800 border border-slate-200 text-[8.5px] sm:text-[9.5px] font-extrabold py-0.5 px-1.5 rounded-md shadow-xs shrink-0 tracking-wide uppercase">
          100 ML
        </span>
      );
    }
    if (!gender) return null;
    const g = gender.toLowerCase();
    if (g.includes('caballero') || g.includes('hombre')) {
      return (
        <span className="bg-white/95 backdrop-blur-xs text-blue-900 text-[8.5px] sm:text-[9.5px] font-extrabold py-0.5 px-1.5 rounded-md shadow-xs shrink-0 tracking-wide uppercase">
          Hombre
        </span>
      );
    }
    if (g.includes('dama') || g.includes('mujer')) {
      return (
        <span className="bg-white/95 backdrop-blur-xs text-pink-900 text-[8.5px] sm:text-[9.5px] font-extrabold py-0.5 px-1.5 rounded-md shadow-xs shrink-0 tracking-wide uppercase">
          Dama
        </span>
      );
    }
    return (
      <span className="bg-white/95 backdrop-blur-xs text-purple-900 text-[8.5px] sm:text-[9.5px] font-extrabold py-0.5 px-1.5 rounded-md shadow-xs shrink-0 tracking-wide uppercase">
        Unisex
      </span>
    );
  };

  // Nombre oficial de contratipo (muestra contratipo comercial) con sufijo de género H / F
  const displayName = formatPerfumeDisplayName(product);
  const productImage = getProductImage(product);

  // Nombre de inspiración (contratipo) y cálculo dinámico de escala de texto
  const inspiracionPerfumeName = getInspiracionPerfumeName(product);
  const inspiracionNameLength = inspiracionPerfumeName.length;

  // Si el nombre es largo, ajustamos el tamaño manteniendo alta legibilidad
  const inspiredSizeClass = inspiracionNameLength > 32
    ? 'text-[10.5px] sm:text-[11.5px]'
    : inspiracionNameLength > 22
    ? 'text-[11px] sm:text-xs'
    : 'text-xs sm:text-[13px]';

  const handleProductLinkClick = () => {
    if (typeof window !== 'undefined' && window.location.pathname === '/') {
      try {
        sessionStorage.setItem(
          'kodelocal_ecommerce_return_scroll_v1',
          JSON.stringify({
            scrollY: window.scrollY,
            productId: product.id,
            ts: Date.now(),
          })
        );
      } catch {}
    }
  };

  return (
    <>
      <div
        id={`product-card-${product.id}`}
        className={`h-full flex flex-col justify-between transition-all duration-300 group relative ${
          isOutOfStock ? 'opacity-85' : ''
        }`}
      >
        
        {/* Sección Superior: Imagen y Datos del Producto */}
        <div className="flex-1 flex flex-col">
          {/* Contenedor de Imagen de Frasco con estilo Tarjeta Burbuja Claymórfica */}
          <Link 
            href={getProductUrl(product)}
            onClick={handleProductLinkClick}
            className={`block relative w-full aspect-square @container clay-card overflow-hidden mb-2 sm:mb-2.5 flex items-center justify-center cursor-pointer transition-all duration-300 shrink-0 ${
              isOutOfStock 
                ? 'opacity-85 border-slate-200/90 bg-[#f8fafc]' 
                : isCardPulsing
                ? 'scale-[1.02] ring-3 ring-purple-500/70 shadow-[0_6px_20px_rgba(124,58,237,0.22)]'
                : currentQuantity > 0
                ? 'ring-1.5 ring-purple-400/60 shadow-[0_4px_14px_rgba(124,58,237,0.1)]'
                : 'hover:scale-[1.015] hover:shadow-[4px_8px_16px_rgba(88,28,135,0.15)]'
            }`}
          >
            {activeStickerBottle ? (
              <div className="w-full h-full transition-transform duration-500 group-hover:scale-105">
                <StickerBottlePreview
                  stickerImageUrl={productImage}
                  bottleConfig={activeStickerBottle}
                  alt={`${displayName} en ${activeStickerBottle.name}`}
                />
              </div>
            ) : (
              <img
                src={productImage}
                alt={displayName}
                loading={priority ? 'eager' : 'lazy'}
                fetchPriority={priority ? 'high' : undefined}
                decoding="async"
                onError={(e) => {
                  e.currentTarget.src = product.category === 'Botes' 
                    ? '/images/botes/bote_100ml_degrade_azul_noche.jpg'
                    : '/images/essence_bottle_blank.webp';
                }}
                className={`w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-108 ${
                  isOutOfStock && !isSticker ? 'grayscale-[35%]' : ''
                }`}
              />
            )}
            {/* Texto superpuesto dinámico mediante HTML/CSS para esencias */}
            {productImage === '/images/essence_bottle_blank.webp' && (() => {
              const { lines, fontSize } = getBottleLabelConfig(displayName);
              return (
                <div className="absolute inset-0 pointer-events-none transition-transform duration-500 group-hover:scale-[1.08] origin-center">
                  <div className="absolute flex flex-col items-center justify-center w-full -translate-y-1/2" style={{ top: '65%', left: '0%' }}>
                    <div className="flex flex-col items-center justify-center w-[35%] max-w-[35%] text-center px-0.5">
                      <div
                        className="flex flex-col items-center justify-center text-[#111111] font-[800] tracking-wide leading-[1.12]"
                        style={{ fontSize }}
                      >
                        {lines.map((line, idx) => (
                          <span key={idx} className="block whitespace-nowrap">
                            {line}
                          </span>
                        ))}
                      </div>
                      <div className="mt-[1.2cqw] w-[30%] h-[2px] bg-[#111111]/80"></div>
                    </div>
                  </div>
                </div>
              );
            })()}


            {/* Badge de género limpio sobre la foto */}
            <div className="absolute top-2 left-2 z-10 flex flex-col items-start gap-1 max-w-[85%]">
              {getGenderBadge(product.gender)}
              {isSticker && (
                <span className="bg-white/95 backdrop-blur-xs text-slate-900 border border-slate-200 text-[8px] sm:text-[9px] font-black py-0.5 px-1.5 rounded-md shadow-xs shrink-0 tracking-tight">
                  5.3 × 5.0 CM
                </span>
              )}
            </div>

            {/* Selector rápido en tarjeta de Sticker para previsualizar en nuestros botes */}
            {isSticker && (
              <div className="absolute bottom-2 left-2 z-20 flex items-center gap-1">
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setStickerBottleIdx((prev) =>
                      prev === null ? 0 : prev + 1 < 4 ? prev + 1 : null
                    );
                  }}
                  className="bg-slate-900/90 hover:bg-purple-700 text-white text-[8.5px] sm:text-[9.5px] font-black py-1 px-2 rounded-lg shadow-md transition-colors cursor-pointer"
                >
                  {activeStickerBottle
                    ? `${activeStickerBottle.shortName} (${(stickerBottleIdx ?? 0) + 1}/4)`
                    : 'Ver en bote'}
                </button>
                {activeStickerBottle && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setStickerBottleIdx(null);
                    }}
                    className="bg-white/95 hover:bg-slate-100 text-slate-800 border border-slate-300 text-[8.5px] sm:text-[9.5px] font-extrabold py-1 px-1.5 rounded-lg shadow-md transition-colors cursor-pointer"
                  >
                    Etiqueta
                  </button>
                )}
              </div>
            )}

            {/* Badge Nuevo / Black Week / Agotado / En camino en esquina superior derecha */}
            {(isNewEssenceItem || isHalloweenPromo || isOutOfStock) && (
              <div className="absolute top-2 right-2 z-10 flex flex-col items-end gap-1 pointer-events-none">
                {isHalloweenPromo && !isOutOfStock && (
                  <span className="bg-[#160d29]/95 backdrop-blur-xs text-white border border-white/15 text-[8px] sm:text-[9px] font-extrabold py-0.5 px-2 rounded-md shadow-sm tracking-[0.1em] uppercase flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-purple-400"></span>
                    <span>{getActivePromoCampaignName()}</span>
                  </span>
                )}
                {isNewEssenceItem && (
                  <span className="gold-ticket-wrap">
                    <span className="gold-ticket-badge text-[8px] sm:text-[9px] font-black tracking-wider uppercase">
                      <span className="relative z-10 flex items-center pr-1 border-r border-dashed border-amber-900/35">
                        <Sparkles className="w-2.5 h-2.5 text-amber-950 fill-amber-700/30 shrink-0" />
                      </span>
                      <span className="gold-ticket-text pl-0.5">Nuevo</span>
                    </span>
                  </span>
                )}
                {isOutOfStock && (
                  <span className="bg-slate-900 text-white text-[8px] sm:text-[9px] font-black py-0.5 px-2 rounded-md shadow-md tracking-wider uppercase">
                    {isIncoming ? 'En camino' : 'Agotado'}
                  </span>
                )}
              </div>
            )}

            {/* Etiqueta flotante de descuento en esquina inferior izquierda */}
            {isHalloweenPromo && !isOutOfStock && (
              <div className="absolute bottom-2 left-2 z-10 pointer-events-none">
                <span className="bg-[#160d29]/90 backdrop-blur-xs text-white border border-white/15 text-[8px] sm:text-[9px] font-extrabold py-0.5 px-1.5 rounded-md shadow-sm flex items-center gap-0.5">
                  <span>{selectedPresentation === 'MEDIA_ONZA' ? '½ Oz a $1.85' : '1 Oz a $3.40'}</span>
                </span>
              </div>
            )}

            {/* Indicador en esquina inferior derecha: cuando la presentación seleccionada está en carrito */}
            {currentQuantity > 0 && (
              <div className="absolute bottom-2 right-2 z-10 animate-in zoom-in-75 duration-200 pointer-events-none">
                <span className="bg-emerald-600/95 backdrop-blur-xs text-white text-[8px] sm:text-[9px] font-black py-0.5 px-1.5 rounded-md shadow-md flex items-center gap-1">
                  <Check className="w-2.5 h-2.5 stroke-[3]" />
                  <span>
                    {isEssence
                      ? selectedPresentation === 'MEDIA_ONZA'
                        ? `${currentQuantity} ${currentQuantity === 1 ? '½ onza' : '½ onzas'}`
                        : `${currentQuantity} ${currentQuantity === 1 ? 'onza' : 'onzas'}`
                      : `${currentQuantity}`}
                  </span>
                </span>
              </div>
            )}
          </Link>

          {/* Detalles del producto con alturas normalizadas */}
          <div className="pl-2.5 pr-1.5 sm:pl-3 sm:pr-2 flex-1 flex flex-col justify-start">
            {/* Nombre Oficial de la Fragancia (Contratipo) */}
            <div className="h-6 sm:h-7 flex items-center">
              <Link href={getProductUrl(product)} onClick={handleProductLinkClick} className="block group/title w-full">
                <h3 className="font-bold text-base sm:text-lg text-slate-900 line-clamp-1 leading-snug group-hover/title:text-purple-700 transition-colors" title={displayName}>
                  {displayName}
                </h3>
              </Link>
            </div>

            {/* Precio en BOLD a la par de Disponibilidad */}
            <div className="mt-0.5 min-h-[26px] flex flex-wrap items-baseline gap-1.5">
              {isHalloweenPromo ? (
                <div className="flex items-baseline gap-1.5 bg-purple-50 border border-purple-200 px-1.5 py-0.5 rounded-lg">
                  <span className="text-[9px] sm:text-[10px] font-bold text-slate-500 line-through decoration-rose-500 decoration-2">
                    Antes ${(activeOption.originalPrice || (selectedPresentation === 'MEDIA_ONZA' ? HALLOWEEN_ORIGINAL_PRICE_HALF_OZ : HALLOWEEN_ORIGINAL_PRICE_1OZ)).toFixed(2)}
                  </span>
                  <span className="text-sm sm:text-base font-black text-purple-700 leading-tight tracking-tight">
                    Ahora ${activeOption.price.toFixed(2)}
                  </span>
                </div>
              ) : isChristmasEssencePromo && selectedPresentation !== 'MEDIA_ONZA' && activeOption.price < (activeOption.originalPrice || CHRISTMAS_ESSENCE_ORIGINAL_PRICE_1OZ) ? (
                <div className="flex items-baseline gap-1.5 bg-[#f8fbf9] border border-[#d4af37]/45 px-1.5 py-0.5 rounded-lg">
                  <span className="text-[9px] sm:text-[10px] font-bold text-slate-500 line-through decoration-[#7a1932] decoration-2">
                    ${(activeOption.originalPrice || CHRISTMAS_ESSENCE_ORIGINAL_PRICE_1OZ).toFixed(2)}
                  </span>
                  <span className="text-sm sm:text-base font-black text-[#14532d] leading-tight tracking-tight">
                    ${activeOption.price.toFixed(2)}
                  </span>
                </div>
              ) : (
                <span className="text-base sm:text-xl font-bold text-purple-700 leading-tight tracking-tight">
                  ${activeOption.price.toFixed(2)}
                </span>
              )}
              <span className={`text-[8px] sm:text-[9px] tracking-tight ${
                availableUnits === 0
                  ? 'text-slate-400 font-normal'
                  : isBelowMinAlert
                  ? 'text-amber-700 font-black'
                  : 'text-emerald-700 font-bold'
              }`}>
                {availableUnits === 0
                  ? (isIncoming ? 'En camino' : 'Sin existencias')
                  : isBelowMinAlert
                  ? isEssence
                    ? selectedPresentation === 'MEDIA_ONZA'
                      ? availableUnits === 1 ? '¡Solo queda 1 media onza, hay más en camino!' : `¡Solo quedan ${availableUnits} medias onzas, hay más en camino!`
                      : availableUnits === 1 ? '¡Solo queda 1 onza, hay más en camino!' : `¡Solo quedan ${availableUnits} onzas, hay más en camino!`
                    : availableUnits === 1 ? '¡Solo queda 1 unidad, hay más en camino!' : `¡Solo quedan ${availableUnits} unidades, hay más en camino!`
                  : 'Disponible'}
              </span>
            </div>

            {/* Inspirado en el perfume original */}
            <div className="mt-0.5 h-8 sm:h-9 flex items-center">
              {isEssence ? (
                <p 
                  className={`${inspiredSizeClass} text-slate-700 leading-tight line-clamp-2 break-words`} 
                  title={`Inspirado en ${inspiracionPerfumeName}`}
                >
                  <span className="text-slate-600 font-medium">Inspirado en </span>
                  <span className="text-purple-700 font-bold">
                    {inspiracionPerfumeName}
                  </span>
                </p>
              ) : isBottle ? (
                <span className="text-[10.5px] sm:text-xs text-slate-500 font-normal truncate">Frasco de Vidrio • Cierre de Rosca</span>
              ) : isSticker ? (
                <p className="text-[10px] sm:text-[11px] text-slate-600 font-medium line-clamp-2 leading-tight" title={product.description}>
                  Medida 5.3 × 5.0 cm • Notas, casa ({product.brand || 'Autor'}) e inspirado en {(product.officialName || product.name || '').replace(/^Sticker\s+(?:Inspirado\s+en\s+)?/i, '')}
                </p>
              ) : (
                <span className="text-[10.5px] sm:text-xs text-slate-700 font-semibold line-clamp-2 leading-tight">{product.description || `${product.unit || 'Unidad'} • Disponible`}</span>
              )}
            </div>
          </div>
        </div>

        {/* Sección Inferior: Selector de Presentación y Botón */}
        <div className="mt-auto pt-2 flex flex-col justify-end">
          {/* Selector de Presentación con altura fija uniforme (34px) */}
          <div className="h-[34px] sm:h-[36px] flex items-center mb-1.5">
            {presentations.length > 1 ? (
              <div className="w-full grid grid-cols-2 gap-1 p-0.5 bg-slate-100/90 rounded-xl border border-slate-200/70 shadow-2xs h-full">
                {presentations.map((opt) => {
                  const isSelected = selectedPresentation === opt.id;
                  
                  // Verificar si la opción está disponible según stock discreto
                  const isOptOutOfStock = isEssence
                    ? (opt.id === 'ONZA_COMPLETA' ? (discreteStock?.available1oz ?? 0) <= 0 : (discreteStock?.availableHalfOz ?? 0) <= 0)
                    : availableUnits <= 0;

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSelectedPresentation(opt.id)}
                      className={`h-full rounded-lg text-center transition-all cursor-pointer select-none flex items-center justify-center px-1 relative ${
                        isSelected
                          ? isChristmas
                            ? 'bg-gradient-to-r from-[#113d2e] via-[#17523e] to-[#113d2e] text-white border border-[#d4af37]/45 shadow-xs font-black scale-[1.02]'
                            : 'bg-[#7c3aed] text-white shadow-xs font-black scale-[1.02]'
                          : isOptOutOfStock
                          ? 'bg-white/50 text-slate-400 opacity-60 hover:bg-white/80 font-medium'
                          : isChristmas
                          ? 'bg-white hover:bg-[#f8fbf9] text-slate-600 border border-[#d4af37]/25 shadow-2xs font-bold'
                          : 'bg-white hover:bg-purple-50 text-slate-600 border border-slate-200/80 shadow-2xs font-bold'
                      }`}
                    >
                      <span className="text-[10.5px] sm:text-[11.5px] leading-tight font-extrabold">
                        {opt.id === 'MEDIA_ONZA' ? '½ Onza' : '1 Onza'}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div
                className={`w-full h-full flex items-center justify-center rounded-xl border px-2 text-center text-[10px] sm:text-[11px] font-bold ${
                  isChristmas
                    ? 'bg-[#f8fbf9] border-[#d4af37]/30 text-slate-600'
                    : 'bg-slate-50/70 border-slate-100 text-slate-500'
                }`}
              >
                <span className="truncate">{isSticker ? 'Medida 5.3 × 5.0 cm • Unidad' : (presentations[0]?.description || 'Presentación única')}</span>
              </div>
            )}
          </div>

          {/* Botón de Agregar al Carrito */}
          <div>
            {isOutOfStock ? (
              <button
                disabled
                className="w-full h-[38px] sm:h-[40px] text-[9.5px] sm:text-xs font-black rounded-xl bg-slate-100 text-slate-400 cursor-not-allowed text-center flex items-center justify-center"
              >
                {isIncoming ? 'En camino' : 'Agotado'}
              </button>
            ) : currentQuantity > 0 ? (
              /* YA ESTÁ EN EL CARRITO: Misma altura fija de 38px/40px */
              <div className={`transition-all duration-300 ${isCardPulsing ? 'scale-[1.02]' : ''}`}>
                <div
                  className={`flex items-center justify-between gap-1 w-full p-0.5 rounded-xl border shadow-2xs h-[38px] sm:h-[40px] ${
                    isChristmas
                      ? 'bg-white border-[#d4af37]/45'
                      : 'bg-slate-100/90 border-slate-200/80'
                  }`}
                >
                  <button
                    onClick={handleDecrement}
                    className="w-8 h-full rounded-lg bg-white hover:bg-rose-50 text-slate-700 hover:text-rose-600 font-black text-xs flex items-center justify-center transition-all shadow-xs active:scale-90 cursor-pointer"
                    title="Disminuir una unidad"
                    aria-label="Disminuir unidad"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>

                  <div className="flex-1 text-center font-black text-xs sm:text-sm text-slate-900 leading-tight">
                    <span className={`${isChristmas ? 'text-[#14532d]' : 'text-purple-700'} font-extrabold`}>{currentQuantity}</span>
                    <span className="text-[8px] sm:text-[9px] text-slate-500 font-medium block">
                      {selectedPresentation === 'MEDIA_ONZA' ? '½ oz' : selectedPresentation === 'ONZA_COMPLETA' ? '1 oz' : 'en carrito'}
                    </span>
                  </div>

                  <button
                    onClick={handleIncrement}
                    disabled={!canAddMore}
                    className={`w-8 h-full rounded-lg font-black text-xs flex items-center justify-center transition-all shadow-xs ${
                      canAddMore
                        ? isChristmas
                          ? 'bg-[#17523e] hover:bg-[#113d2e] text-white border border-[#d4af37]/45 active:scale-90 cursor-pointer'
                          : 'bg-[#7c3aed] hover:bg-[#6d28d9] text-white active:scale-90 cursor-pointer'
                        : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                    }`}
                    title={canAddMore ? "Aumentar una unidad" : "Máximo disponible en inventario"}
                    aria-label="Aumentar unidad"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ) : (
              /* AÚN NO EN EL CARRITO */
              <button
                onClick={handleAdd}
                disabled={isOutOfStock || !canAddMore}
                className={`w-full h-[38px] sm:h-[40px] text-[10.5px] sm:text-xs font-black rounded-xl flex items-center justify-center gap-1.5 transition-all duration-300 select-none ${
                  !canAddMore
                    ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200'
                    : justAdded
                    ? isChristmas
                      ? 'bg-[#6b162a] border border-[#d4af37]/55 text-white shadow-md scale-[1.02]'
                      : 'bg-[#6d28d9] text-white shadow-md scale-[1.02]'
                    : isChristmas
                    ? 'bg-gradient-to-r from-[#113d2e] via-[#17523e] to-[#113d2e] hover:from-[#0c2e22] hover:via-[#124232] hover:to-[#0c2e22] border border-[#d4af37]/50 hover:border-[#d4af37]/85 text-white shadow-[0_2px_8px_rgba(17,61,46,0.22)] hover:shadow-[0_4px_12px_rgba(17,61,46,0.32)] active:scale-95 cursor-pointer'
                    : 'bg-[#7c3aed] hover:bg-[#6d28d9] text-white shadow-xs active:scale-95 cursor-pointer'
                }`}
              >
                {justAdded ? (
                  <>
                    <Check className={`w-3.5 h-3.5 stroke-[3] ${isChristmas ? 'text-[#f3dfb0]' : ''}`} />
                    <span>¡Agregado!</span>
                  </>
                ) : !canAddMore ? (
                  <span>{isIncoming ? 'En camino' : 'Sin existencias'}</span>
                ) : (
                  <>
                    <ShoppingBag className={`w-3.5 h-3.5 ${isChristmas ? 'text-[#f3dfb0]' : ''}`} />
                    <span>Agregar al carrito</span>
                  </>
                )}
              </button>
            )}
          </div>

          {/* Disponibilidad de retiro y envío */}
          <div className="mt-1.5">
            <span className="text-[8.5px] sm:text-[9.5px] text-slate-400 font-medium tracking-tight block text-center">
              Retiro en local o envíos a todo El Salvador
            </span>
          </div>
        </div>
      </div>
    </>
  );
}

const ProductCard = React.memo(ProductCardComponent, (prev, next) => {
  return (
    prev.product.id === next.product.id &&
    prev.product.stock === next.product.stock &&
    prev.product.stockHalf === next.product.stockHalf &&
    prev.product.price === next.product.price &&
    prev.product.priceHalfOunce === next.product.priceHalfOunce &&
    prev.priority === next.priority &&
    prev.onBuildPerfume === next.onBuildPerfume
  );
});

export default ProductCard;

