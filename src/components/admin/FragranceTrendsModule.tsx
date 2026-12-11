'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  TrendingUp,
  TrendingDown,
  Minus,
  Search,
  RefreshCw,
  Droplets,
  DollarSign,
  Package,
  AlertCircle,
} from 'lucide-react';
import { getProductImage } from '@/lib/perfumeImages';
import { getStaffToken } from '@/lib/auth';

type TrendRange = '14d' | '30d' | '60d' | 'todo';
type MetricMode = 'ounces' | 'revenue';
type SortFilter = 'least' | 'most' | 'growing' | 'declining' | 'zero';
type GenderFilter = 'Todos' | 'Mujer' | 'Hombre' | 'Unisex';

interface BucketPoint {
  key: string;
  label: string;
}

interface SeriesPoint {
  ounces: number;
  revenue: number;
  orders: number;
}

interface FragranceTrendItem {
  id: string;
  sku: string;
  name: string;
  officialName: string | null;
  brand: string | null;
  gender: string;
  stock: number;
  stockHalf: number;
  imageUrl: string | null;
  totalOunces: number;
  totalRevenue: number;
  totalOrders: number;
  firstHalfOunces: number;
  secondHalfOunces: number;
  firstHalfRevenue: number;
  secondHalfRevenue: number;
  trendPct: number | null;
  trendDirection: 'up' | 'down' | 'flat' | 'zero';
  series: SeriesPoint[];
}

interface FragranceTrendsResponse {
  success: boolean;
  range: TrendRange;
  granularity: 'day' | 'week';
  buckets: BucketPoint[];
  summary: {
    totalFragrances: number;
    withSales: number;
    withoutSales: number;
    growing: number;
    declining: number;
  };
  fragrances: FragranceTrendItem[];
  error?: string;
}

function normalizeGenderBucket(gender: string): 'Mujer' | 'Hombre' | 'Unisex' {
  const g = (gender || '').toLowerCase();
  if (g.includes('dama') || g.includes('mujer')) return 'Mujer';
  if (g.includes('caballero') || g.includes('hombre')) return 'Hombre';
  return 'Unisex';
}

function MiniSparkline({
  values,
  direction,
}: {
  values: number[];
  direction: 'up' | 'down' | 'flat' | 'zero';
}) {
  const w = 64;
  const h = 22;
  const max = Math.max(...values, 0.001);
  const stroke =
    direction === 'up'
      ? '#10b981'
      : direction === 'down'
      ? '#f43f5e'
      : direction === 'flat'
      ? '#6366f1'
      : '#cbd5e1';

  if (values.length <= 1) {
    return (
      <svg width={w} height={h} className="shrink-0">
        <line x1={2} y1={h - 4} x2={w - 2} y2={h - 4} stroke={stroke} strokeWidth={1.5} />
      </svg>
    );
  }

  const pts = values
    .map((v, i) => {
      const x = 2 + (i / (values.length - 1)) * (w - 4);
      const y = h - 3 - (v / max) * (h - 6);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg width={w} height={h} className="shrink-0 overflow-visible">
      <polyline
        fill="none"
        stroke={stroke}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        points={pts}
      />
    </svg>
  );
}

export default function FragranceTrendsModule() {
  const [range, setRange] = useState<TrendRange>('30d');
  const [metric, setMetric] = useState<MetricMode>('ounces');
  const [sortFilter, setSortFilter] = useState<SortFilter>('least');
  const [genderFilter, setGenderFilter] = useState<GenderFilter>('Todos');
  const [search, setSearch] = useState('');
  const [data, setData] = useState<FragranceTrendsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const loadData = useCallback(async (targetRange: TrendRange) => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const token = await getStaffToken();
      const res = await fetch(`/api/admin/fragrance-trends?range=${targetRange}`, {
        cache: 'no-store',
        headers: { ...(token ? { 'x-staff-token': token } : {}) },
      });
      const json: FragranceTrendsResponse = await res.json();
      if (!json.success) {
        setErrorMsg(json.error || 'No se pudieron cargar las tendencias.');
      } else {
        setData(json);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Error de conexión al cargar tendencias.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData(range);
  }, [range, loadData]);

  const filteredFragrances = useMemo(() => {
    if (!data?.fragrances) return [];
    const q = search.toLowerCase().trim();

    let list = data.fragrances.filter((f) => {
      if (genderFilter !== 'Todos' && normalizeGenderBucket(f.gender) !== genderFilter) {
        return false;
      }
      if (sortFilter === 'growing' && f.trendDirection !== 'up') return false;
      if (sortFilter === 'declining' && f.trendDirection !== 'down') return false;
      if (sortFilter === 'zero' && f.totalOunces > 0) return false;

      if (q) {
        const match =
          f.sku.toLowerCase().includes(q) ||
          f.name.toLowerCase().includes(q) ||
          (f.officialName && f.officialName.toLowerCase().includes(q)) ||
          (f.brand && f.brand.toLowerCase().includes(q));
        if (!match) return false;
      }
      return true;
    });

    list = [...list].sort((a, b) => {
      if (sortFilter === 'least') {
        // Primero las que menos se venden (pero con alguna actividad o 0) ordenadas ascendente por oz
        if (a.totalOunces !== b.totalOunces) return a.totalOunces - b.totalOunces;
        return a.name.localeCompare(b.name);
      }
      if (sortFilter === 'most') {
        if (b.totalOunces !== a.totalOunces) return b.totalOunces - a.totalOunces;
        return b.totalRevenue - a.totalRevenue;
      }
      if (sortFilter === 'growing') {
        return (b.trendPct ?? -999) - (a.trendPct ?? -999);
      }
      if (sortFilter === 'declining') {
        return (a.trendPct ?? 999) - (b.trendPct ?? 999);
      }
      return a.name.localeCompare(b.name);
    });

    return list;
  }, [data, search, genderFilter, sortFilter]);

  const selectedFragrance = useMemo(() => {
    if (!data?.fragrances?.length) return null;
    if (selectedId) {
      const found = data.fragrances.find((f) => f.id === selectedId);
      if (found) return found;
    }
    return filteredFragrances[0] || data.fragrances[0] || null;
  }, [data, selectedId, filteredFragrances]);

  // Valores para el gráfico SVG principal
  const chartData = useMemo(() => {
    if (!selectedFragrance || !data?.buckets) return null;
    const values = selectedFragrance.series.map((s) =>
      metric === 'ounces' ? s.ounces : s.revenue
    );
    const maxVal = Math.max(...values, metric === 'ounces' ? 1 : 5);
    const avgVal =
      values.length > 0 ? values.reduce((a, b) => a + b, 0) / values.length : 0;

    return { values, maxVal, avgVal, buckets: data.buckets };
  }, [selectedFragrance, data, metric]);

  const renderTrendBadge = (f: FragranceTrendItem) => {
    if (f.trendDirection === 'zero') {
      return (
        <span className="inline-flex items-center gap-0.5 text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 border border-slate-200">
          Sin ventas
        </span>
      );
    }
    if (f.trendDirection === 'up') {
      return (
        <span className="inline-flex items-center gap-0.5 text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
          <TrendingUp className="w-3 h-3" />
          +{f.trendPct ?? 0}%
        </span>
      );
    }
    if (f.trendDirection === 'down') {
      return (
        <span className="inline-flex items-center gap-0.5 text-[10px] font-black px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
          <TrendingDown className="w-3 h-3" />
          {f.trendPct ?? 0}%
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-0.5 text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
        <Minus className="w-3 h-3" />
        Estable
      </span>
    );
  };

  // Dimensiones SVG del gráfico
  const svgW = 720;
  const svgH = 260;
  const padL = 48;
  const padR = 18;
  const padT = 20;
  const padB = 36;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  return (
    <div className="space-y-5 animate-in fade-in duration-150">
      {/* Header */}
      <div className="clay-card p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-sm shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-black text-slate-900">
              Tendencia de Ventas por Fragancia
            </h2>
            <p className="text-xs text-slate-500 font-medium">
              Analiza la evolución de cada esencia (POS + Web) para evaluar si las estrategias están impulsando las de menor rotación.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Selector de rango */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200/70">
            {(
              [
                { id: '14d', label: '14 días' },
                { id: '30d', label: '30 días' },
                { id: '60d', label: '60 días' },
                { id: 'todo', label: 'Todo' },
              ] as Array<{ id: TrendRange; label: string }>
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRange(opt.id)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  range === opt.id
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Selector de métrica */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200/70">
            <button
              type="button"
              onClick={() => setMetric('ounces')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition-all cursor-pointer ${
                metric === 'ounces'
                  ? 'bg-violet-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Droplets className="w-3.5 h-3.5" />
              <span>Onzas</span>
            </button>
            <button
              type="button"
              onClick={() => setMetric('revenue')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition-all cursor-pointer ${
                metric === 'revenue'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <DollarSign className="w-3.5 h-3.5" />
              <span>Ingresos</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => loadData(range)}
            disabled={isLoading}
            className="clay-btn clay-btn-light px-3 py-2 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Actualizar</span>
          </button>
        </div>
      </div>

      {/* KPIs resumen */}
      {data?.summary && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="clay-card p-4">
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Fragancias Activas
            </p>
            <p className="text-2xl font-black text-slate-900 mt-1">
              {data.summary.totalFragrances}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {data.summary.withSales} con ventas en el período
            </p>
          </div>

          <div
            onClick={() => setSortFilter('growing')}
            className="clay-card p-4 cursor-pointer hover:border-emerald-300 transition-colors"
          >
            <p className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5" /> En Crecimiento
            </p>
            <p className="text-2xl font-black text-emerald-700 mt-1">
              {data.summary.growing}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              2ª mitad superior a la 1ª mitad
            </p>
          </div>

          <div
            onClick={() => setSortFilter('declining')}
            className="clay-card p-4 cursor-pointer hover:border-rose-300 transition-colors"
          >
            <p className="text-[11px] font-bold text-rose-700 uppercase tracking-wider flex items-center gap-1">
              <TrendingDown className="w-3.5 h-3.5" /> En Descenso
            </p>
            <p className="text-2xl font-black text-rose-700 mt-1">
              {data.summary.declining}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              2ª mitad inferior a la 1ª mitad
            </p>
          </div>

          <div
            onClick={() => setSortFilter('zero')}
            className="clay-card p-4 cursor-pointer hover:border-amber-300 transition-colors"
          >
            <p className="text-[11px] font-bold text-amber-700 uppercase tracking-wider flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5" /> Sin Ventas
            </p>
            <p className="text-2xl font-black text-amber-700 mt-1">
              {data.summary.withoutSales}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              0 oz vendidas en este rango
            </p>
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="clay-card p-4 border-rose-200 bg-rose-50 text-rose-700 text-xs font-bold">
          {errorMsg}
        </div>
      )}

      {/* Contenido Principal: Lista a la izquierda + Gráfico Detallado a la derecha */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Columna izquierda: Selector de fragancias */}
        <div className="xl:col-span-5 clay-card p-4 space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por código, nombre, inspiración o marca..."
              className="clay-input has-icon w-full pr-3 py-2 text-xs font-bold"
            />
          </div>

          {/* Filtros de orden / enfoque */}
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'least', label: 'Menos vendidas' },
                { id: 'most', label: 'Más vendidas' },
                { id: 'growing', label: 'En crecimiento' },
                { id: 'declining', label: 'En descenso' },
                { id: 'zero', label: 'Sin ventas' },
              ] as Array<{ id: SortFilter; label: string }>
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setSortFilter(f.id)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-all cursor-pointer border ${
                  sortFilter === f.id
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Filtro por género */}
          <div className="grid grid-cols-4 gap-1">
            {(['Todos', 'Mujer', 'Hombre', 'Unisex'] as GenderFilter[]).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGenderFilter(g)}
                className={`py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                  genderFilter === g
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {g}
              </button>
            ))}
          </div>

          <div className="text-[11px] font-semibold text-slate-500 flex items-center justify-between px-0.5">
            <span>
              Mostrando <strong>{filteredFragrances.length}</strong> fragancias
            </span>
            <span>Click para ver tendencia</span>
          </div>

          {/* Lista scrollable */}
          <div className="space-y-1.5 max-h-[520px] overflow-y-auto pr-1">
            {isLoading && !data ? (
              <div className="py-12 text-center text-xs font-bold text-slate-400">
                Cargando tendencias de fragancias...
              </div>
            ) : filteredFragrances.length === 0 ? (
              <div className="py-10 text-center text-xs font-semibold text-slate-400">
                No hay fragancias con este filtro.
              </div>
            ) : (
              filteredFragrances.map((f) => {
                const isSelected = selectedFragrance?.id === f.id;
                const sparkVals = f.series.map((s) =>
                  metric === 'ounces' ? s.ounces : s.revenue
                );
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(f.id);
                      setHoveredIdx(null);
                    }}
                    className={`w-full text-left p-2.5 rounded-2xl border transition-all flex items-center justify-between gap-2 cursor-pointer ${
                      isSelected
                        ? 'bg-indigo-50/90 border-indigo-400 ring-1 ring-indigo-300 shadow-2xs'
                        : 'bg-white border-slate-200/80 hover:border-indigo-200 hover:bg-slate-50/60'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-100 shrink-0">
                          #{f.sku}
                        </span>
                        <span className="text-xs font-black text-slate-900 truncate">
                          {f.officialName || f.name}
                        </span>
                      </div>
                      {f.officialName && (
                        <p className="text-[10.5px] text-slate-500 font-semibold truncate mt-0.5">
                          {f.name} · {normalizeGenderBucket(f.gender)}
                        </p>
                      )}
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[11px] font-mono font-black text-indigo-700">
                          {f.totalOunces.toFixed(1)} Oz
                        </span>
                        <span className="text-[10.5px] font-mono font-semibold text-slate-500">
                          ${f.totalRevenue.toFixed(2)}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <MiniSparkline values={sparkVals} direction={f.trendDirection} />
                      {renderTrendBadge(f)}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Columna derecha: Gráfico detallado de la fragancia seleccionada */}
        <div className="xl:col-span-7 clay-card p-5 space-y-5">
          {!selectedFragrance || !chartData ? (
            <div className="py-20 text-center text-sm font-bold text-slate-400">
              {isLoading ? 'Cargando gráfico...' : 'Selecciona una fragancia para ver su tendencia.'}
            </div>
          ) : (
            <>
              {/* Cabecera de la fragancia seleccionada */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-14 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-center p-1 shrink-0 overflow-hidden">
                    <img
                      src={
                        selectedFragrance.imageUrl ||
                        getProductImage({
                          id: selectedFragrance.id,
                          sku: selectedFragrance.sku,
                          name: selectedFragrance.name,
                          officialName: selectedFragrance.officialName || undefined,
                          category: 'Esencias para Perfume',
                        } as any)
                      }
                      alt={selectedFragrance.officialName || selectedFragrance.name}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-100">
                        #{selectedFragrance.sku}
                      </span>
                      <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                        {normalizeGenderBucket(selectedFragrance.gender)}
                      </span>
                      {renderTrendBadge(selectedFragrance)}
                    </div>
                    <h3 className="text-base sm:text-lg font-black text-slate-950 truncate mt-1">
                      {selectedFragrance.officialName || selectedFragrance.name}
                    </h3>
                    <p className="text-xs text-slate-500 font-semibold truncate">
                      {selectedFragrance.officialName
                        ? `Inspirado en ${selectedFragrance.name}`
                        : selectedFragrance.brand || 'Esencia Aromaniak'}
                      {selectedFragrance.brand && selectedFragrance.officialName
                        ? ` · ${selectedFragrance.brand}`
                        : ''}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600 bg-slate-50 border border-slate-200/80 px-3 py-2 rounded-xl shrink-0">
                  <Package className="w-4 h-4 text-indigo-500" />
                  <span>
                    Stock: {selectedFragrance.stock} Oz · {selectedFragrance.stockHalf} ½Oz
                  </span>
                </div>
              </div>

              {/* Comparativa 1ª mitad vs 2ª mitad */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="rounded-2xl bg-slate-50 border border-slate-200/70 p-3">
                  <span className="text-[10px] font-bold uppercase text-slate-500 block">
                    Total Período
                  </span>
                  <span className="text-base font-black text-slate-900 font-mono">
                    {metric === 'ounces'
                      ? `${selectedFragrance.totalOunces.toFixed(1)} Oz`
                      : `$${selectedFragrance.totalRevenue.toFixed(2)}`}
                  </span>
                  <span className="text-[10px] text-slate-500 block">
                    {selectedFragrance.totalOrders} pedidos
                  </span>
                </div>

                <div className="rounded-2xl bg-slate-50 border border-slate-200/70 p-3">
                  <span className="text-[10px] font-bold uppercase text-slate-500 block">
                    1ª Mitad
                  </span>
                  <span className="text-base font-black text-slate-700 font-mono">
                    {metric === 'ounces'
                      ? `${selectedFragrance.firstHalfOunces.toFixed(1)} Oz`
                      : `$${selectedFragrance.firstHalfRevenue.toFixed(2)}`}
                  </span>
                  <span className="text-[10px] text-slate-500 block">Inicio del rango</span>
                </div>

                <div className="rounded-2xl bg-indigo-50/70 border border-indigo-200/70 p-3">
                  <span className="text-[10px] font-bold uppercase text-indigo-700 block">
                    2ª Mitad
                  </span>
                  <span className="text-base font-black text-indigo-900 font-mono">
                    {metric === 'ounces'
                      ? `${selectedFragrance.secondHalfOunces.toFixed(1)} Oz`
                      : `$${selectedFragrance.secondHalfRevenue.toFixed(2)}`}
                  </span>
                  <span className="text-[10px] text-indigo-600 block">Tramo reciente</span>
                </div>

                <div className="rounded-2xl bg-slate-50 border border-slate-200/70 p-3">
                  <span className="text-[10px] font-bold uppercase text-slate-500 block">
                    Promedio / {data?.granularity === 'week' ? 'Sem' : 'Día'}
                  </span>
                  <span className="text-base font-black text-slate-900 font-mono">
                    {metric === 'ounces'
                      ? `${chartData.avgVal.toFixed(2)} Oz`
                      : `$${chartData.avgVal.toFixed(2)}`}
                  </span>
                  <span className="text-[10px] text-slate-500 block">
                    Línea punteada
                  </span>
                </div>
              </div>

              {/* Gráfico SVG de Tendencia */}
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-3 sm:p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-black text-slate-800">
                    Evolución {data?.granularity === 'week' ? 'semanal' : 'diaria'} ({metric === 'ounces' ? 'Onzas vendidas' : 'Ingresos en USD'})
                  </span>
                  {hoveredIdx !== null && selectedFragrance.series[hoveredIdx] && chartData.buckets[hoveredIdx] && (
                    <span className="text-[11px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 rounded-full">
                      {chartData.buckets[hoveredIdx].label}:{' '}
                      {selectedFragrance.series[hoveredIdx].ounces.toFixed(1)} Oz · $
                      {selectedFragrance.series[hoveredIdx].revenue.toFixed(2)} (
                      {selectedFragrance.series[hoveredIdx].orders} ped.)
                    </span>
                  )}
                </div>

                <div className="w-full overflow-x-auto">
                  <svg
                    viewBox={`0 0 ${svgW} ${svgH}`}
                    className="w-full h-auto min-w-[460px] select-none"
                    onMouseLeave={() => setHoveredIdx(null)}
                  >
                    <defs>
                      <linearGradient id="fragranceTrendFill" x1="0" y1="0" x2="0" y2="1">
                        <stop
                          offset="0%"
                          stopColor={metric === 'ounces' ? '#6366f1' : '#10b981'}
                          stopOpacity="0.28"
                        />
                        <stop
                          offset="100%"
                          stopColor={metric === 'ounces' ? '#6366f1' : '#10b981'}
                          stopOpacity="0.02"
                        />
                      </linearGradient>
                    </defs>

                    {/* Líneas horizontales de referencia Y */}
                    {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                      const y = padT + plotH - ratio * plotH;
                      const val = chartData.maxVal * ratio;
                      return (
                        <g key={ratio}>
                          <line
                            x1={padL}
                            y1={y}
                            x2={svgW - padR}
                            y2={y}
                            stroke="#e2e8f0"
                            strokeWidth={1}
                          />
                          <text
                            x={padL - 8}
                            y={y + 3.5}
                            textAnchor="end"
                            fontSize={10}
                            fill="#64748b"
                            fontWeight={600}
                          >
                            {metric === 'ounces' ? val.toFixed(1) : `$${val.toFixed(0)}`}
                          </text>
                        </g>
                      );
                    })}

                    {/* Línea promedio punteada */}
                    {chartData.avgVal > 0 && (
                      <line
                        x1={padL}
                        y1={padT + plotH - (chartData.avgVal / chartData.maxVal) * plotH}
                        x2={svgW - padR}
                        y2={padT + plotH - (chartData.avgVal / chartData.maxVal) * plotH}
                        stroke="#94a3b8"
                        strokeWidth={1.2}
                        strokeDasharray="4 4"
                      />
                    )}

                    {/* Área y línea principal */}
                    {(() => {
                      const n = chartData.values.length;
                      if (n === 0) return null;
                      const coords = chartData.values.map((v, i) => {
                        const x =
                          n === 1 ? padL + plotW / 2 : padL + (i / (n - 1)) * plotW;
                        const y = padT + plotH - (v / chartData.maxVal) * plotH;
                        return { x, y, v };
                      });

                      const linePoints = coords
                        .map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`)
                        .join(' ');

                      const areaPath =
                        n > 1
                          ? `M ${coords[0].x.toFixed(1)},${(padT + plotH).toFixed(1)} ` +
                            coords.map((c) => `L ${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ') +
                            ` L ${coords[n - 1].x.toFixed(1)},${(padT + plotH).toFixed(1)} Z`
                          : '';

                      const strokeColor = metric === 'ounces' ? '#4f46e5' : '#059669';
                      const labelStep = Math.max(1, Math.ceil(n / 8));

                      return (
                        <>
                          {areaPath && (
                            <path d={areaPath} fill="url(#fragranceTrendFill)" />
                          )}
                          {n > 1 && (
                            <polyline
                              fill="none"
                              stroke={strokeColor}
                              strokeWidth={2.5}
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              points={linePoints}
                            />
                          )}

                          {/* Puntos interactivos y etiquetas X */}
                          {coords.map((c, i) => {
                            const isHovered = hoveredIdx === i;
                            const showXLabel = i === 0 || i === n - 1 || i % labelStep === 0;
                            return (
                              <g key={chartData.buckets[i]?.key || i}>
                                {isHovered && (
                                  <line
                                    x1={c.x}
                                    y1={padT}
                                    x2={c.x}
                                    y2={padT + plotH}
                                    stroke={strokeColor}
                                    strokeOpacity={0.3}
                                    strokeDasharray="3 3"
                                  />
                                )}
                                <circle
                                  cx={c.x}
                                  cy={c.y}
                                  r={isHovered ? 5.5 : c.v > 0 ? 3.5 : 2}
                                  fill={isHovered ? strokeColor : c.v > 0 ? '#ffffff' : '#cbd5e1'}
                                  stroke={strokeColor}
                                  strokeWidth={isHovered ? 2.5 : 2}
                                />
                                {/* Área de hover amplia */}
                                <rect
                                  x={c.x - Math.max(8, plotW / Math.max(n, 1) / 2)}
                                  y={padT}
                                  width={Math.max(16, plotW / Math.max(n, 1))}
                                  height={plotH}
                                  fill="transparent"
                                  className="cursor-pointer"
                                  onMouseEnter={() => setHoveredIdx(i)}
                                />
                                {showXLabel && (
                                  <text
                                    x={c.x}
                                    y={svgH - 12}
                                    textAnchor="middle"
                                    fontSize={9.5}
                                    fill="#64748b"
                                    fontWeight={600}
                                  >
                                    {chartData.buckets[i]?.label || ''}
                                  </text>
                                )}
                              </g>
                            );
                          })}
                        </>
                      );
                    })()}
                  </svg>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
