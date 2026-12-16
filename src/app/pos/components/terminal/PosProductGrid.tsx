import React from 'react';
import { Search, Barcode, Sparkles, Edit3, Plus, Check, Wand2, Sticker } from 'lucide-react';
import { ProductItem, CartItem } from '@/lib/store';
import { getProductImage } from '@/lib/perfumeImages';
import { isIncomingEssence } from '@/lib/perfumeNames';
import { isHalloweenPromoProduct, isHalloweenSeasonActive, POS_PROMO_PRICE_1OZ } from '@/lib/halloweenPromo';
import { isChristmasEssencePromoProduct, CHRISTMAS_ESSENCE_PROMO_PRICE_1OZ } from '@/lib/christmasTheme';
import { isFixedPriceEssence } from '@/lib/customerDiscounts';

export interface PosProductGridProps {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  barcodeInput: string;
  setBarcodeInput: (sku: string) => void;
  handleBarcodeSubmit: (e: React.FormEvent) => void;
  categories: readonly string[] | string[];
  selectedCategory: string;
  setSelectedCategory: (category: string) => void;
  selectedGender: string;
  setSelectedGender: (gender: string) => void;
  displayedProducts: ProductItem[];
  allProducts?: ProductItem[];
  filteredProductsCount: number;
  activeEssencePrice: number;
  activeEssenceHalfPrice: number;
  customEssencePrice?: number | null;
  customEssenceHalfPrice?: number | null;
  essenceDiscountPct?: number;
  activeBottlePrice?: number | null;
  cart: CartItem[];
  onAddToCart: (product: ProductItem, presentation?: 'ONZA_COMPLETA' | 'MEDIA_ONZA') => void;
  onOpenEditProduct: (e: React.MouseEvent, product: ProductItem) => void;
  onOpenNewProduct?: () => void;
  onOpenArmaTuPerfume?: () => void;
  onOpenOlfactorySearch?: () => void;
}

export const PosProductGrid: React.FC<PosProductGridProps> = ({
  searchQuery,
  setSearchQuery,
  barcodeInput,
  setBarcodeInput,
  handleBarcodeSubmit,
  categories,
  selectedCategory,
  setSelectedCategory,
  selectedGender,
  setSelectedGender,
  displayedProducts,
  allProducts,
  filteredProductsCount,
  activeEssencePrice,
  activeEssenceHalfPrice,
  customEssencePrice,
  customEssenceHalfPrice,
  essenceDiscountPct = 0,
  activeBottlePrice,
  cart,
  onAddToCart,
  onOpenEditProduct,
  onOpenNewProduct,
  onOpenArmaTuPerfume,
  onOpenOlfactorySearch,
}) => {
  const [clickedFeedback, setClickedFeedback] = React.useState<
    Record<string, { pres: 'ONZA_COMPLETA' | 'MEDIA_ONZA' | 'UNIDAD'; tick: number; phase: 'press' | 'glow' }>
  >({});
  const feedbackTimersRef = React.useRef<
    Record<string, { pressTimer?: ReturnType<typeof setTimeout>; clearTimer?: ReturnType<typeof setTimeout> }>
  >({});

  const stickerBySku = React.useMemo(() => {
    const map = new Map<string, ProductItem>();
    const source = allProducts && allProducts.length > 0 ? allProducts : displayedProducts;
    for (const p of source) {
      const isSticker =
        p.category === 'Stickers' ||
        String(p.id || '').toLowerCase().startsWith('sticker-') ||
        String(p.sku || '').toUpperCase().startsWith('STK-');
      if (!isSticker) continue;

      const idMatch = String(p.id || '').match(/^sticker-(.+)$/i);
      if (idMatch) {
        const key = idMatch[1].trim().toLowerCase();
        map.set(key, p);
        map.set(key.replace(/^0+/, ''), p);
      }
      const skuMatch = String(p.sku || '').match(/^STK-(.+)$/i);
      if (skuMatch) {
        const key = skuMatch[1].trim().toLowerCase();
        map.set(key, p);
        map.set(key.replace(/^0+/, ''), p);
      }
    }
    return map;
  }, [allProducts, displayedProducts]);

  const handleSelectProduct = React.useCallback(
    (product: ProductItem, presentation?: 'ONZA_COMPLETA' | 'MEDIA_ONZA') => {
      onAddToCart(product, presentation);
      const id = product.id;
      const existingTimers = feedbackTimersRef.current[id];
      if (existingTimers?.pressTimer) clearTimeout(existingTimers.pressTimer);
      if (existingTimers?.clearTimer) clearTimeout(existingTimers.clearTimer);

      const resolvedPres = presentation || 'UNIDAD';
      setClickedFeedback((prev) => ({
        ...prev,
        [id]: {
          pres: resolvedPres,
          tick: (prev[id]?.tick || 0) + 1,
          phase: 'press',
        },
      }));

      const pressTimer = setTimeout(() => {
        setClickedFeedback((prev) => {
          if (!prev[id]) return prev;
          return {
            ...prev,
            [id]: { ...prev[id], phase: 'glow' },
          };
        });
      }, 130);

      const clearTimer = setTimeout(() => {
        setClickedFeedback((prev) => {
          if (!prev[id]) return prev;
          const next = { ...prev };
          delete next[id];
          return next;
        });
      }, 550);

      feedbackTimersRef.current[id] = { pressTimer, clearTimer };
    },
    [onAddToCart]
  );

  React.useEffect(() => {
    const timersMap = feedbackTimersRef.current;
    return () => {
      Object.values(timersMap).forEach((t) => {
        if (t?.pressTimer) clearTimeout(t.pressTimer);
        if (t?.clearTimer) clearTimeout(t.clearTimer);
      });
    };
  }, []);

  return (
    <div className="flex-1 flex flex-col gap-3.5 sm:gap-5 min-w-0">
      {/* Barra superior de Búsqueda y Cotizador Rápido */}
      <div className="clay-card p-3 sm:p-5 flex flex-col sm:flex-row gap-2 sm:gap-3 items-center justify-between">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 sm:w-5 sm:h-5 text-slate-400 pointer-events-none z-10" />
          <input
            type="search"
            name="search-fragrance"
            id="search-fragrance"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="Buscar por código (100), inspiración, marca..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="clay-input has-icon w-full pr-4 py-2 sm:py-2.5 text-xs sm:text-sm font-bold"
          />
        </div>

        <form onSubmit={handleBarcodeSubmit} className="relative w-full sm:w-44" autoComplete="off">
          <Barcode className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 sm:w-5 sm:h-5 text-indigo-500 pointer-events-none z-10" />
          <input
            type="text"
            name="quick-sku"
            id="quick-sku"
            autoComplete="off"
            placeholder="Código o SKU..."
            value={barcodeInput}
            onChange={(e) => setBarcodeInput(e.target.value)}
            className="clay-input has-icon w-full pr-4 py-2 sm:py-2.5 text-xs sm:text-sm font-mono font-bold border-indigo-200"
          />
        </form>

        {onOpenOlfactorySearch && (
          <button
            type="button"
            onClick={onOpenOlfactorySearch}
            className="clay-btn bg-violet-600 hover:bg-violet-700 !text-white w-full sm:w-auto px-3.5 py-2 sm:py-2.5 text-xs sm:text-sm font-black rounded-xl flex items-center justify-center gap-1.5 shrink-0 shadow-xs cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>Notas olfativas</span>
          </button>
        )}

        {onOpenArmaTuPerfume && (
          <button
            type="button"
            onClick={onOpenArmaTuPerfume}
            className="clay-btn bg-indigo-600 hover:bg-indigo-700 !text-white w-full sm:w-auto px-3.5 py-2 sm:py-2.5 text-xs sm:text-sm font-black rounded-xl flex items-center justify-center gap-1.5 shrink-0 shadow-xs cursor-pointer"
          >
            <Wand2 className="w-4 h-4" />
            <span>Arma tu perfume</span>
          </button>
        )}

        {onOpenNewProduct && (
          <button
            type="button"
            onClick={onOpenNewProduct}
            className="clay-btn clay-btn-primary w-full sm:w-auto px-3.5 py-2 sm:py-2.5 text-xs sm:text-sm font-bold rounded-xl flex items-center justify-center gap-1.5 shrink-0 shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Agregar Producto</span>
          </button>
        )}
      </div>

      {/* Filtro de Categorías */}
      <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-1 sm:pb-0 scrollbar-none sm:flex-wrap">
        {['Todos', ...categories].map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`clay-btn px-3 sm:px-4 py-1.5 sm:py-2 text-xs rounded-full whitespace-nowrap transition-all font-bold shrink-0 ${
              selectedCategory === cat ? 'clay-btn-primary' : 'clay-btn-light'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Filtro de Género (para esencias) */}
      {selectedCategory === 'Esencias para Perfume' && (
        <div className="clay-card p-2 px-3 sm:px-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4 text-xs font-semibold text-slate-600">
          <span className="flex items-center gap-1.5 font-bold text-slate-700 whitespace-nowrap">
            Género:
          </span>
          <div className="grid grid-cols-4 gap-1 w-full sm:w-auto">
            {['Todos', 'Caballero', 'Dama', 'Unisex'].map((gender) => (
              <button
                key={gender}
                onClick={() => setSelectedGender(gender)}
                className={`py-1.5 px-1 rounded-lg text-[11px] sm:text-xs transition-all font-bold text-center truncate ${
                  selectedGender === gender
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                }`}
              >
                {gender}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Conteo de Resultados y Precio Base */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 px-1 text-xs text-slate-500">
        <span className="text-[11px] sm:text-xs">Mostrando <strong>{displayedProducts.length}</strong> de {filteredProductsCount} productos</span>
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-100 text-[10px] sm:text-xs">
            1 Oz: ${activeEssencePrice.toFixed(2)}
          </span>
          <span className="font-bold text-violet-600 bg-violet-50 px-2 py-0.5 rounded-md border border-violet-100 text-[10px] sm:text-xs">
            ½ Oz: ${activeEssenceHalfPrice.toFixed(2)}
          </span>
        </div>
      </div>

      {/* Rejilla de Productos */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-3">
        {displayedProducts.map((product) => {
          const isEssence =
            product.category === 'Esencias para Perfume' ||
            product.category === 'Esencias & Fragancias' ||
            product.unit === 'Onza';
          const cartFullForProduct = cart
            .filter((i) => i.product.id === product.id && i.presentation !== 'MEDIA_ONZA')
            .reduce((sum, i) => sum + i.quantity, 0);
          const cartHalfForProduct = cart
            .filter((i) => i.product.id === product.id && i.presentation === 'MEDIA_ONZA')
            .reduce((sum, i) => sum + i.quantity, 0);
          const stockHalfBottles = product.stockHalf || 0;
          const fullRemaining = Math.max(0, product.stock - cartFullForProduct);
          const halfRemaining = Math.max(0, stockHalfBottles - cartHalfForProduct);
          const isOutOfStock = isEssence ? (product.stock <= 0 && stockHalfBottles <= 0) : product.stock <= 0;
          const isLowStock = product.stock > 0 && product.stock <= product.minStock;
          const availableRemaining = isEssence ? fullRemaining + halfRemaining : Math.max(0, product.stock - cartFullForProduct);
          const isHalloweenPromo = isEssence && isHalloweenPromoProduct(product);
          const isChristmasEssencePromo = !isHalloweenSeasonActive() && isEssence && isChristmasEssencePromoProduct(product);
          const isFixedEssence = isEssence && isFixedPriceEssence(product);
          const customerFullPrice = customEssencePrice != null
            ? customEssencePrice
            : essenceDiscountPct > 0
            ? Number((product.price - Number((product.price * (essenceDiscountPct / 100)).toFixed(4))).toFixed(2))
            : product.price;
          const fullPrice = isFixedEssence
            ? product.price
            : isHalloweenPromo
            ? Math.min(POS_PROMO_PRICE_1OZ, customerFullPrice)
            : isChristmasEssencePromo
            ? Math.min(CHRISTMAS_ESSENCE_PROMO_PRICE_1OZ, customerFullPrice)
            : customerFullPrice;
          const baseHalfPrice = product.priceHalfOunce != null
            ? Number(product.priceHalfOunce)
            : Number((product.price / 2).toFixed(2));
          const halfPrice = isFixedEssence
            ? baseHalfPrice
            : customEssenceHalfPrice != null
            ? customEssenceHalfPrice
            : essenceDiscountPct > 0
            ? Number((baseHalfPrice - Number((baseHalfPrice * (essenceDiscountPct / 100)).toFixed(4))).toFixed(2))
            : baseHalfPrice;

          const feedback = clickedFeedback[product.id];
          const isPressing = feedback?.phase === 'press';
          const isGlowing = feedback?.phase === 'glow';

          const skuKey = String(product.sku || '').trim().toLowerCase();
          const matchingSticker = isEssence
            ? stickerBySku.get(skuKey) || stickerBySku.get(skuKey.replace(/^0+/, ''))
            : undefined;
          const stickerInCart = matchingSticker
            ? cart
                .filter((i) => i.product.id === matchingSticker.id)
                .reduce((sum, i) => sum + i.quantity, 0)
            : 0;
          const stickerRemaining = matchingSticker
            ? Math.max(0, (matchingSticker.stock || 0) - stickerInCart)
            : 0;
          const stickerFeedback = matchingSticker ? clickedFeedback[matchingSticker.id] : undefined;

          return (
            <div 
              key={product.id}
              onClick={() => !isOutOfStock && (isEssence ? fullRemaining > 0 : availableRemaining > 0) && handleSelectProduct(product, 'ONZA_COMPLETA')}
              className={`clay-card p-2.5 sm:p-3 flex flex-col justify-between cursor-pointer transition-all duration-150 ${
                isOutOfStock 
                  ? 'opacity-55 cursor-not-allowed bg-slate-50/70' 
                  : isPressing
                  ? 'scale-[0.96] ring-2 ring-emerald-500 !border-emerald-400 !bg-emerald-50/60 shadow-[0_0_20px_rgba(16,185,129,0.35)]'
                  : isGlowing
                  ? 'scale-[1.02] ring-2 ring-emerald-500/80 !border-emerald-400 !bg-emerald-50/25 shadow-[0_4px_18px_rgba(16,185,129,0.25)]'
                  : 'hover:scale-[1.015] hover:shadow-[3px_5px_12px_rgba(99,102,241,0.18)]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-1 mb-1.5 min-w-0 w-full">
                  <div className="flex items-center gap-1 min-w-0 shrink-0">
                    <span className="clay-badge !text-[9.5px] font-mono font-bold bg-indigo-50 text-indigo-700 border border-indigo-100/80 !px-1.5 !py-0.5 rounded-md shrink-0">
                      #{product.sku}
                    </span>
                    {product.puesto && (
                      <span className="text-[8.5px] leading-[1.05] font-semibold text-slate-500 max-w-[34px] break-words" title={`Puesto: ${product.puesto}`}>
                        Estante {product.puesto}
                      </span>
                    )}
                  </div>
                  
                  <div className="flex items-center gap-1 min-w-0 justify-end">
                    <span className={`clay-badge !text-[9px] font-bold !py-0.5 !px-2 !gap-0.5 rounded-full whitespace-nowrap tracking-tight truncate max-w-full ${
                      isOutOfStock 
                        ? 'bg-rose-50 text-rose-700 border border-rose-200' 
                        : isLowStock 
                        ? 'bg-amber-50 text-amber-800 border border-amber-200' 
                        : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    }`}>
                      {isOutOfStock ? ((product.category === 'Botes' || product.category === 'Botes & Envases' || isIncomingEssence(product)) ? 'En camino' : 'Agotado') : (product.category === 'Logística' || product.unit === 'Servicio') ? 'Disponible' : isEssence ? `${fullRemaining} Onzas · ${halfRemaining} Medias` : `${availableRemaining} ${product.unit === 'Onza' ? 'Oz' : 'Un.'}`}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => onOpenEditProduct(e, product)}
                      className="w-4 h-4 shrink-0 rounded-md bg-slate-100 hover:bg-indigo-100 text-slate-500 hover:text-indigo-600 flex items-center justify-center transition-colors shadow-2xs"
                      title="Editar nombre, inspiración y precios del producto"
                    >
                      <Edit3 className="w-2.5 h-2.5" />
                    </button>
                  </div>
                </div>

                <div className="flex items-start gap-2 mt-1">
                  <div className="w-11 h-14 rounded-lg bg-slate-50 border border-slate-100/90 flex items-center justify-center p-0.5 shrink-0 overflow-hidden shadow-2xs">
                    <img
                      src={product.imageUrl || getProductImage(product)}
                      alt={product.officialName || product.name}
                      className="w-full h-full object-contain"
                      loading="lazy"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    {product.brand && (
                      <span className="text-[9px] font-bold uppercase tracking-wider text-indigo-500/90 block truncate">
                        {product.brand}
                      </span>
                    )}

                    {product.officialName ? (
                      <div className="min-h-[30px] mt-0.5">
                        <h3 className="font-black text-[12px] text-slate-900 line-clamp-1 leading-snug">
                          {product.officialName}
                        </h3>
                        <span className="text-[11px] text-slate-600 font-semibold block leading-tight line-clamp-2 mt-0.5">
                          {isEssence ? (
                            <>Inspirado en <span className="font-black text-slate-950">{product.name}</span></>
                          ) : (
                            <span className="font-semibold text-slate-600">{product.name}</span>
                          )}
                        </span>
                      </div>
                    ) : (
                      <h3 className="font-black text-[12px] text-slate-950 line-clamp-2 leading-snug min-h-[28px] mt-0.5">
                        {product.name}
                      </h3>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-2 pt-1.5 border-t border-slate-100 flex flex-col gap-1.5">
                {isEssence ? (
                  <>
                    <div className="flex items-center justify-between font-mono">
                      <span className="text-[11px] font-black text-indigo-600">
                        1 Oz: ${fullPrice.toFixed(2)}
                      </span>
                      <span className="text-[10.5px] font-bold text-violet-600">
                        ½ Oz: ${halfPrice.toFixed(2)}
                      </span>
                    </div>

                    <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        disabled={fullRemaining <= 0}
                        onClick={() => handleSelectProduct(product, 'ONZA_COMPLETA')}
                        className={`flex-1 min-w-0 py-1.5 px-1 text-[11px] font-bold rounded-lg border transition-all duration-150 shadow-2xs disabled:opacity-50 flex items-center justify-center gap-0.5 whitespace-nowrap active:scale-95 ${
                          feedback?.pres === 'ONZA_COMPLETA'
                            ? 'bg-emerald-600 text-white border-emerald-600 scale-95 shadow-sm'
                            : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-600 hover:text-white border-indigo-200'
                        }`}
                        title="Agregar 1 Onza al pedido"
                      >
                        {feedback?.pres === 'ONZA_COMPLETA' && <Check className="w-3 h-3 stroke-[3]" />}
                        <span>+1 Oz</span>
                      </button>
                      <button
                        type="button"
                        disabled={halfRemaining <= 0}
                        onClick={() => handleSelectProduct(product, 'MEDIA_ONZA')}
                        className={`flex-1 min-w-0 py-1.5 px-1 text-[11px] font-bold rounded-lg border transition-all duration-150 shadow-2xs disabled:opacity-50 flex items-center justify-center gap-0.5 whitespace-nowrap active:scale-95 ${
                          feedback?.pres === 'MEDIA_ONZA'
                            ? 'bg-emerald-600 text-white border-emerald-600 scale-95 shadow-sm'
                            : 'bg-violet-50 text-violet-700 hover:bg-violet-600 hover:text-white border-violet-200'
                        }`}
                        title="Agregar ½ Onza al pedido"
                      >
                        {feedback?.pres === 'MEDIA_ONZA' && <Check className="w-3 h-3 stroke-[3]" />}
                        <span>+½ Oz</span>
                      </button>
                      {matchingSticker && (
                        <button
                          type="button"
                          disabled={stickerRemaining <= 0}
                          onClick={() => handleSelectProduct(matchingSticker)}
                          className={`shrink-0 w-7 h-7 rounded-lg border transition-all duration-150 shadow-2xs disabled:opacity-40 flex items-center justify-center active:scale-95 cursor-pointer ${
                            stickerFeedback
                              ? 'bg-emerald-600 text-white border-emerald-600 scale-95 shadow-sm'
                              : 'bg-amber-50 text-amber-700 hover:bg-amber-500 hover:text-white border-amber-200'
                          }`}
                          title={
                            stickerRemaining > 0
                              ? `Agregar Sticker ($${matchingSticker.price.toFixed(2)} · Stock: ${stickerRemaining})`
                              : 'Sticker agotado'
                          }
                          aria-label={`Agregar sticker de ${product.officialName || product.name}`}
                        >
                          {stickerFeedback ? (
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                          ) : (
                            <Sticker className="w-3.5 h-3.5" />
                          )}
                        </button>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[8.5px] text-slate-400 block font-semibold uppercase tracking-wider">
                        Por {product.unit}
                      </span>
                      <span className="text-xs sm:text-[13px] font-black font-mono text-indigo-600">
                        ${((product.category === 'Botes' || product.category === 'Botes & Envases') && activeBottlePrice ? activeBottlePrice : product.price).toFixed(2)}
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={isOutOfStock || availableRemaining <= 0}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelectProduct(product);
                      }}
                      className={`px-2.5 py-1 text-[11px] font-bold rounded-lg border shadow-2xs flex items-center gap-1 disabled:opacity-50 active:scale-95 transition-all duration-150 ${
                        feedback
                          ? 'bg-emerald-600 text-white border-emerald-600 scale-95 shadow-sm'
                          : 'bg-indigo-50 text-indigo-600 hover:bg-indigo-600 hover:text-white border-indigo-200'
                      }`}
                    >
                      {feedback ? <Check className="w-3 h-3 stroke-[3]" /> : <Plus className="w-3 h-3" />}
                      <span>{feedback ? '+1' : 'Agregar'}</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
