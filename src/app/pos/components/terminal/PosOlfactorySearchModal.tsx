'use client';

import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { X, Search, Sparkles, Check, Package } from 'lucide-react';
import { ProductItem, CartItem } from '@/lib/store';
import { getProductImage } from '@/lib/perfumeImages';
import { isIncomingEssence } from '@/lib/perfumeNames';
import { getFragranceProfile, FragranceProfile } from '@/lib/fragranceProfiles';
import { getAccordColor } from '@/lib/fragranceNotesData';

export interface PosOlfactorySearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: ProductItem[];
  cart: CartItem[];
  onAddToCart: (product: ProductItem, presentation?: 'ONZA_COMPLETA' | 'MEDIA_ONZA') => void;
}

type GenderBucket = 'Mujer' | 'Hombre' | 'Unisex';
type GenderFilter = 'Todas' | GenderBucket;

interface QuickNoteChip {
  label: string;
  query: string;
}

const QUICK_NOTE_CHIPS: QuickNoteChip[] = [
  { label: 'Avainillada', query: 'avainillada' },
  { label: 'Amaderada', query: 'amaderada' },
  { label: 'Dulce', query: 'dulce' },
  { label: 'Cítrica', query: 'cítrica' },
  { label: 'Floral', query: 'floral' },
  { label: 'Afrutada', query: 'afrutada' },
  { label: 'Fresca / Acuática', query: 'fresca' },
  { label: 'Especiada', query: 'especiada' },
  { label: 'Ámbar', query: 'ámbar' },
  { label: 'Aromática', query: 'aromática' },
  { label: 'Atalcada', query: 'atalcada' },
  { label: 'Cuero', query: 'cuero' },
];

const STOP_WORDS = new Set(['y', 'con', 'de', 'del', 'la', 'el', 'los', 'las', 'o', 'en', 'un', 'una', 'algo', 'nota', 'notas', 'olor', 'aroma']);

const OLFACTORY_SYNONYMS: Record<string, string[]> = {
  avainillad: ['avainillado', 'avainillada', 'vainilla'],
  vainill: ['vainilla', 'avainillado', 'avainillada'],
  amaderad: ['amaderado', 'amaderada', 'madera', 'maderas', 'cedro', 'sandalo', 'oud', 'vetiver'],
  mader: ['amaderado', 'amaderada', 'madera', 'maderas', 'cedro', 'sandalo', 'oud'],
  citric: ['citrico', 'citrica', 'limon', 'bergamota', 'naranja', 'mandarina', 'pomelo', 'toronja', 'lima', 'yuzu'],
  afrutad: ['afrutado', 'afrutada', 'frutal', 'fruta', 'frutas'],
  frutal: ['frutal', 'afrutado', 'afrutada', 'fruta'],
  fresc: ['fresco', 'fresca', 'acuatico', 'acuatica', 'marino', 'marina', 'ozonico'],
  acuatic: ['acuatico', 'acuatica', 'marino', 'marina', 'notas marinas', 'calone'],
  marin: ['marino', 'marina', 'acuatico', 'acuatica', 'notas marinas'],
  especiad: ['especiado', 'especiada', 'especias', 'pimienta', 'canela', 'cardamomo', 'jengibre', 'nuez moscada'],
  dulc: ['dulce', 'gourmand', 'caramelo', 'praline', 'miel', 'azucar', 'algodon'],
  floral: ['floral', 'flores', 'rosa', 'rosas', 'jazmin', 'lavanda', 'iris', 'orquidea', 'azahar', 'peonia', 'nardo', 'fresia'],
  ambar: ['ambar', 'ambarado', 'ambarada', 'ambroxan'],
  atalcad: ['atalcado', 'atalcada', 'iris', 'violeta', 'talco'],
  almizcl: ['almizclado', 'almizclada', 'almizcle'],
  ahumad: ['ahumado', 'ahumada', 'incienso', 'abedul', 'humo'],
  aromatic: ['aromatico', 'aromatica', 'fougere', 'lavanda', 'romero', 'salvia'],
  verd: ['verde', 'herbal', 'menta', 'musgo', 'te verde', 'hoja'],
  herbal: ['herbal', 'verde', 'romero', 'salvia', 'menta', 'albahaca'],
  cuer: ['cuero', 'gamuza'],
  caca: ['cacao', 'chocolate'],
  chocolat: ['chocolate', 'cacao'],
  caf: ['cafe', 'espresso'],
  coc: ['coco'],
};

function normalizeText(str: string): string {
  return (str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function expandSearchToken(token: string): string[] {
  const expanded = new Set<string>([token]);

  // Coincidencia con diccionario de sinónimos olfativos
  for (const [root, syns] of Object.entries(OLFACTORY_SYNONYMS)) {
    if (token.startsWith(root) || syns.some((s) => s === token)) {
      syns.forEach((s) => expanded.add(s));
    }
  }

  // Raíz española básica para femenino/masculino/plural (ej. avainillada -> avainillad)
  if (token.length >= 6) {
    if (token.endsWith('adas') || token.endsWith('ados')) {
      expanded.add(token.slice(0, -2));
    } else if (token.endsWith('ada') || token.endsWith('ado')) {
      expanded.add(token.slice(0, -1));
    } else if (token.endsWith('icas') || token.endsWith('icos')) {
      expanded.add(token.slice(0, -2));
    } else if (token.endsWith('ica') || token.endsWith('ico')) {
      expanded.add(token.slice(0, -1));
    } else if (token.endsWith('as') || token.endsWith('os')) {
      expanded.add(token.slice(0, -2));
    } else if (token.endsWith('a') || token.endsWith('o')) {
      expanded.add(token.slice(0, -1));
    }
  }

  return Array.from(expanded);
}

function getGenderBucket(product: ProductItem): GenderBucket {
  const g = normalizeText(product.gender || '');
  if (g.includes('dama') || g.includes('mujer') || g.includes('femenin')) return 'Mujer';
  if (g.includes('caballero') || g.includes('hombre') || g.includes('masculin')) return 'Hombre';
  return 'Unisex';
}

interface IndexedEssence {
  product: ProductItem;
  bucket: GenderBucket;
  profile: FragranceProfile;
  normFamily: string;
  normAccords: string[];
  allNotes: string[];
  normNotes: string[];
}

interface MatchedEssence extends IndexedEssence {
  score: number;
  matchedAccords: string[];
  matchedNotes: string[];
}

export const PosOlfactorySearchModal: React.FC<PosOlfactorySearchModalProps> = ({
  isOpen,
  onClose,
  products,
  cart,
  onAddToCart,
}) => {
  const [query, setQuery] = useState('');
  const [genderFilter, setGenderFilter] = useState<GenderFilter>('Todas');
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [addedFeedback, setAddedFeedback] = useState<Record<string, 'ONZA_COMPLETA' | 'MEDIA_ONZA'>>({});
  const timersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      Object.values(timers).forEach((t) => clearTimeout(t));
    };
  }, []);

  const indexedEssences = useMemo<IndexedEssence[]>(() => {
    return products
      .filter(
        (p) =>
          p.category === 'Esencias para Perfume' ||
          p.category === 'Esencias & Fragancias' ||
          p.unit === 'Onza'
      )
      .map((product) => {
        const profile = getFragranceProfile(product);
        const allNotes = [
          ...(profile.topNotes || []),
          ...(profile.heartNotes || []),
          ...(profile.baseNotes || []),
        ];
        return {
          product,
          bucket: getGenderBucket(product),
          profile,
          normFamily: normalizeText(profile.family),
          normAccords: (profile.accords || []).map(normalizeText),
          allNotes,
          normNotes: allNotes.map(normalizeText),
        };
      });
  }, [products]);

  const getRemainingStock = useCallback(
    (product: ProductItem) => {
      const cartFull = cart
        .filter((i) => i.product.id === product.id && i.presentation !== 'MEDIA_ONZA')
        .reduce((sum, i) => sum + i.quantity, 0);
      const cartHalf = cart
        .filter((i) => i.product.id === product.id && i.presentation === 'MEDIA_ONZA')
        .reduce((sum, i) => sum + i.quantity, 0);
      const fullRemaining = Math.max(0, (product.stock || 0) - cartFull);
      const halfRemaining = Math.max(0, (product.stockHalf || 0) - cartHalf);
      return { fullRemaining, halfRemaining, hasStock: fullRemaining > 0 || halfRemaining > 0 };
    },
    [cart]
  );

  const matchedEssences = useMemo<MatchedEssence[]>(() => {
    const rawNorm = normalizeText(query);
    const tokens = rawNorm
      .split(/\s+/)
      .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));

    const expandedGroups = tokens.map(expandSearchToken);

    const results: MatchedEssence[] = [];

    for (const item of indexedEssences) {
      const stockInfo = getRemainingStock(item.product);
      if (onlyInStock && !stockInfo.hasStock) continue;

      if (expandedGroups.length === 0) {
        results.push({
          ...item,
          score: stockInfo.hasStock ? 10 : 0,
          matchedAccords: [],
          matchedNotes: [],
        });
        continue;
      }

      let allMatch = true;
      let score = stockInfo.hasStock ? 100 : 0;
      const matchedAccordsSet = new Set<string>();
      const matchedNotesSet = new Set<string>();

      for (const variants of expandedGroups) {
        let tokenMatched = false;

        // 1. Coincidencia en acordes principales (mayor peso si está primero)
        item.normAccords.forEach((acc, idx) => {
          if (variants.some((v) => acc.includes(v))) {
            tokenMatched = true;
            matchedAccordsSet.add(item.profile.accords[idx]);
            score += Math.max(20, 50 - idx * 6);
          }
        });

        // 2. Coincidencia en familia olfativa
        if (variants.some((v) => item.normFamily.includes(v))) {
          tokenMatched = true;
          score += 35;
        }

        // 3. Coincidencia en notas (salida, corazón, fondo)
        item.normNotes.forEach((n, idx) => {
          if (variants.some((v) => n.includes(v))) {
            tokenMatched = true;
            matchedNotesSet.add(item.allNotes[idx]);
            score += 22;
          }
        });

        if (!tokenMatched) {
          allMatch = false;
          break;
        }
      }

      if (allMatch) {
        results.push({
          ...item,
          score,
          matchedAccords: Array.from(matchedAccordsSet),
          matchedNotes: Array.from(matchedNotesSet),
        });
      }
    }

    results.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return (a.product.officialName || a.product.name).localeCompare(
        b.product.officialName || b.product.name
      );
    });

    return results;
  }, [indexedEssences, query, onlyInStock, getRemainingStock]);

  const grouped = useMemo(() => {
    const mujer: MatchedEssence[] = [];
    const hombre: MatchedEssence[] = [];
    const unisex: MatchedEssence[] = [];

    for (const item of matchedEssences) {
      if (item.bucket === 'Mujer') mujer.push(item);
      else if (item.bucket === 'Hombre') hombre.push(item);
      else unisex.push(item);
    }

    return { Mujer: mujer, Hombre: hombre, Unisex: unisex };
  }, [matchedEssences]);

  const handleQuickAdd = useCallback(
    (product: ProductItem, presentation: 'ONZA_COMPLETA' | 'MEDIA_ONZA') => {
      onAddToCart(product, presentation);
      if (timersRef.current[product.id]) clearTimeout(timersRef.current[product.id]);
      setAddedFeedback((prev) => ({ ...prev, [product.id]: presentation }));
      timersRef.current[product.id] = setTimeout(() => {
        setAddedFeedback((prev) => {
          const next = { ...prev };
          delete next[product.id];
          return next;
        });
      }, 900);
    },
    [onAddToCart]
  );

  if (!isOpen) return null;

  const renderCard = (item: MatchedEssence) => {
    const { product, profile, matchedAccords, matchedNotes } = item;
    const { fullRemaining, halfRemaining, hasStock } = getRemainingStock(product);
    const feedback = addedFeedback[product.id];
    const matchedAccordSet = new Set(matchedAccords);

    return (
      <div
        key={product.id}
        className={`rounded-2xl border p-2.5 transition-all flex flex-col justify-between gap-2 ${
          hasStock
            ? 'bg-white border-slate-200 hover:border-indigo-300 shadow-2xs'
            : 'bg-slate-50/80 border-slate-200/70 opacity-65'
        }`}
      >
        <div>
          <div className="flex items-center justify-between gap-1.5 mb-1.5">
            <div className="flex items-center gap-1 min-w-0">
              <span className="text-[10px] font-mono font-bold bg-indigo-50 text-indigo-700 border border-indigo-100 px-1.5 py-0.5 rounded-md shrink-0">
                #{product.sku}
              </span>
              {product.puesto && (
                <span className="text-[9.5px] font-semibold text-slate-500 truncate">
                  Est. {product.puesto}
                </span>
              )}
            </div>
            <span
              className={`text-[9.5px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap ${
                !hasStock
                  ? 'bg-rose-50 text-rose-700 border border-rose-200'
                  : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              }`}
            >
              {!hasStock
                ? isIncomingEssence(product)
                  ? 'En camino'
                  : 'Agotado'
                : `${fullRemaining} Oz · ${halfRemaining} ½Oz`}
            </span>
          </div>

          <div className="flex items-start gap-2">
            <div className="w-10 h-12 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-center p-0.5 shrink-0 overflow-hidden">
              <img
                src={product.imageUrl || getProductImage(product)}
                alt={product.officialName || product.name}
                className="w-full h-full object-contain"
                loading="lazy"
              />
            </div>
            <div className="min-w-0 flex-1">
              {product.brand && (
                <span className="text-[9px] font-bold uppercase tracking-wider text-indigo-500 block truncate">
                  {product.brand}
                </span>
              )}
              <h4 className="text-xs font-black text-slate-900 leading-snug line-clamp-1">
                {product.officialName || product.name}
              </h4>
              {product.officialName && (
                <p className="text-[10.5px] text-slate-600 font-semibold leading-tight line-clamp-1">
                  Inspirado en <span className="font-bold text-slate-900">{product.name}</span>
                </p>
              )}
              <p className="text-[10px] text-slate-500 font-semibold mt-0.5 truncate">
                {profile.family}
              </p>
            </div>
          </div>

          {/* Acordes */}
          <div className="flex flex-wrap gap-1 mt-2">
            {(profile.accords || []).slice(0, 5).map((acc) => {
              const isMatched = matchedAccordSet.has(acc);
              const color = getAccordColor(acc);
              return (
                <span
                  key={acc}
                  style={
                    isMatched
                      ? { backgroundColor: color.bg, color: color.text }
                      : undefined
                  }
                  className={`text-[9.5px] px-1.5 py-0.5 rounded-md font-bold capitalize leading-tight ${
                    isMatched
                      ? 'ring-1 ring-offset-1 ring-indigo-400 shadow-2xs'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {acc}
                </span>
              );
            })}
          </div>

          {/* Notas coincidentes o notas clave */}
          {matchedNotes.length > 0 ? (
            <p className="text-[10px] text-indigo-700 font-semibold mt-1.5 line-clamp-2">
              <span className="font-black">Notas:</span> {matchedNotes.join(', ')}
            </p>
          ) : (
            <p className="text-[10px] text-slate-500 mt-1.5 line-clamp-2">
              <span className="font-bold text-slate-600">Notas:</span>{' '}
              {[...(profile.topNotes || []).slice(0, 2), ...(profile.baseNotes || []).slice(0, 2)].join(', ')}
            </p>
          )}
        </div>

        {/* Botones rápidos de agregar al carrito */}
        <div className="grid grid-cols-2 gap-1.5 pt-1.5 border-t border-slate-100">
          <button
            type="button"
            disabled={fullRemaining <= 0}
            onClick={() => handleQuickAdd(product, 'ONZA_COMPLETA')}
            className={`py-1 px-2 text-[11px] font-bold rounded-lg border transition-all disabled:opacity-45 flex items-center justify-center gap-1 cursor-pointer ${
              feedback === 'ONZA_COMPLETA'
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-600 hover:text-white border-indigo-200'
            }`}
          >
            {feedback === 'ONZA_COMPLETA' && <Check className="w-3 h-3 stroke-[3]" />}
            <span>+1 Oz</span>
          </button>
          <button
            type="button"
            disabled={halfRemaining <= 0}
            onClick={() => handleQuickAdd(product, 'MEDIA_ONZA')}
            className={`py-1 px-2 text-[11px] font-bold rounded-lg border transition-all disabled:opacity-45 flex items-center justify-center gap-1 cursor-pointer ${
              feedback === 'MEDIA_ONZA'
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-violet-50 text-violet-700 hover:bg-violet-600 hover:text-white border-violet-200'
            }`}
          >
            {feedback === 'MEDIA_ONZA' && <Check className="w-3 h-3 stroke-[3]" />}
            <span>+½ Oz</span>
          </button>
        </div>
      </div>
    );
  };

  const renderGenderColumn = (
    bucket: GenderBucket,
    title: string,
    headerClasses: string,
    badgeClasses: string
  ) => {
    const items = grouped[bucket];
    return (
      <div className="flex flex-col min-h-0 bg-slate-50/70 rounded-2xl border border-slate-200/80 overflow-hidden">
        <div className={`px-3.5 py-2.5 border-b flex items-center justify-between ${headerClasses}`}>
          <span className="text-xs font-black uppercase tracking-wider">{title}</span>
          <span className={`text-[11px] font-black px-2 py-0.5 rounded-full ${badgeClasses}`}>
            {items.length}
          </span>
        </div>
        <div className="p-2.5 space-y-2 overflow-y-auto max-h-[54vh]">
          {items.length === 0 ? (
            <div className="py-8 px-3 text-center text-xs text-slate-400 font-semibold">
              Sin coincidencias en {title.toLowerCase()}
            </div>
          ) : (
            items.map(renderCard)
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-slate-900/55 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-6xl bg-white rounded-3xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50/80">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-violet-600 text-white flex items-center justify-center shadow-xs shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-black text-slate-950">
                Buscador de Notas Olfativas
              </h2>
              <p className="text-[11px] font-semibold text-slate-600">
                Busca por nota o acorde (avainillada, amaderada, cítrica...) en versión Mujer, Hombre y Unisex.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 transition-colors cursor-pointer"
            aria-label="Cerrar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Barra de búsqueda y filtros rápidos */}
        <div className="px-4 sm:px-6 py-3.5 border-b border-slate-200 bg-white space-y-3">
          <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Ej: avainillada, amaderada, coco, café, bergamota, dulce..."
                className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500 focus:bg-white"
              />
            </div>

            <button
              type="button"
              onClick={() => setOnlyInStock((v) => !v)}
              className={`px-3 py-2.5 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1.5 shrink-0 cursor-pointer ${
                onlyInStock
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <Package className="w-3.5 h-3.5" />
              <span>Solo con stock</span>
            </button>
          </div>

          {/* Chips rápidos de notas/acordes */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none sm:flex-wrap">
            {QUICK_NOTE_CHIPS.map((chip) => {
              const isActive = normalizeText(query) === normalizeText(chip.query);
              return (
                <button
                  key={chip.query}
                  type="button"
                  onClick={() => setQuery(isActive ? '' : chip.query)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer border ${
                    isActive
                      ? 'bg-violet-600 text-white border-violet-600 shadow-xs'
                      : 'bg-violet-50/70 text-violet-800 border-violet-200/80 hover:bg-violet-100'
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>

          {/* Tabs de género con conteos */}
          <div className="flex items-center justify-between gap-2 flex-wrap pt-0.5">
            <div className="flex items-center gap-1.5 flex-wrap">
              {(
                [
                  { id: 'Todas', label: 'Todas', count: matchedEssences.length },
                  { id: 'Mujer', label: 'Mujer', count: grouped.Mujer.length },
                  { id: 'Hombre', label: 'Hombre', count: grouped.Hombre.length },
                  { id: 'Unisex', label: 'Unisex', count: grouped.Unisex.length },
                ] as Array<{ id: GenderFilter; label: string; count: number }>
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setGenderFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    genderFilter === tab.id
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${
                      genderFilter === tab.id
                        ? 'bg-white/20 text-white'
                        : 'bg-white text-slate-600'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              ))}
            </div>

            {query.trim() && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="text-[11px] font-bold text-slate-500 hover:text-slate-900 underline cursor-pointer"
              >
                Limpiar búsqueda
              </button>
            )}
          </div>
        </div>

        {/* Resultados */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 bg-white">
          {matchedEssences.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm font-black text-slate-700">
                No encontramos esencias con &ldquo;{query}&rdquo;
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Prueba con otra nota o selecciona uno de los acordes rápidos arriba.
              </p>
            </div>
          ) : genderFilter === 'Todas' ? (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {renderGenderColumn(
                'Mujer',
                'Mujer (Dama)',
                'bg-rose-50/90 border-rose-200/80 text-rose-900',
                'bg-rose-200/80 text-rose-900'
              )}
              {renderGenderColumn(
                'Hombre',
                'Hombre (Caballero)',
                'bg-indigo-50/90 border-indigo-200/80 text-indigo-900',
                'bg-indigo-200/80 text-indigo-900'
              )}
              {renderGenderColumn(
                'Unisex',
                'Unisex',
                'bg-violet-50/90 border-violet-200/80 text-violet-900',
                'bg-violet-200/80 text-violet-900'
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {grouped[genderFilter].map(renderCard)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
