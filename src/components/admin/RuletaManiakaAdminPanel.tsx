'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Gift,
  Search,
  CheckCircle2,
  Clock,
  MessageCircle,
  RotateCcw,
} from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';

export interface RuletaManiakaWinnerDto {
  id: string;
  claimCode: string;
  outcome: string;
  prizeLabel: string;
  claimStatus: string;
  claimedAt: string | null;
  claimedBy: string | null;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  orderNumber: string;
  createdAt: string;
}

export interface RuletaManiakaDashboardStats {
  totalGirosOtorgados: number;
  creditosCompras?: number;
  creditosBono?: number;
  totalGirosUsados: number;
  totalGirosDisponibles: number;
  ordenesAcreditadas: number;
  totalPremios: number;
  stickersCount: number;
  botesCount: number;
  esenciasCount: number;
  premiosPendientes: number;
  premiosEntregados: number;
  ganadores: RuletaManiakaWinnerDto[];
}

interface RuletaManiakaAdminPanelProps {
  data?: RuletaManiakaDashboardStats;
  onChanged?: () => void;
}

export default function RuletaManiakaAdminPanel({ data, onChanged }: RuletaManiakaAdminPanelProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [remoteResults, setRemoteResults] = useState<RuletaManiakaWinnerDto[] | null>(null);
  const [isSearchingRemote, setIsSearchingRemote] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [localStatusOverrides, setLocalStatusOverrides] = useState<
    Record<string, { claimStatus: string; claimedAt: string | null; claimedBy: string | null }>
  >({});

  const stats: RuletaManiakaDashboardStats = data || {
    totalGirosOtorgados: 0,
    totalGirosUsados: 0,
    totalGirosDisponibles: 0,
    ordenesAcreditadas: 0,
    totalPremios: 0,
    stickersCount: 0,
    botesCount: 0,
    esenciasCount: 0,
    premiosPendientes: 0,
    premiosEntregados: 0,
    ganadores: [],
  };

  // Escuchar nuevos premios en vivo desde Supabase Realtime
  useEffect(() => {
    const channel = supabase
      .channel('admin-ruleta-maniaka-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'roulette_spins' }, () => {
        onChanged?.();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [onChanged]);

  // Búsqueda directa en servidor cuando se escribe un código o nombre
  useEffect(() => {
    const clean = searchQuery.trim();
    if (!clean) {
      setRemoteResults(null);
      setIsSearchingRemote(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearchingRemote(true);
      try {
        const res = await fetch(`/api/admin/ruleta?q=${encodeURIComponent(clean)}`, { cache: 'no-store' });
        const json = await res.json();
        if (json?.success && Array.isArray(json.winners)) {
          setRemoteResults(json.winners);
        }
      } catch {
        // Fallback al filtro local
      } finally {
        setIsSearchingRemote(false);
      }
    }, 260);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const displayedWinners = useMemo(() => {
    const source = remoteResults !== null ? remoteResults : stats.ganadores;
    const q = searchQuery.trim().toLowerCase();

    const filtered = !q
      ? source
      : source.filter(
          (w) =>
            w.claimCode.toLowerCase().includes(q) ||
            w.customerName.toLowerCase().includes(q) ||
            w.customerPhone.toLowerCase().includes(q) ||
            (w.customerEmail || '').toLowerCase().includes(q) ||
            w.orderNumber.toLowerCase().includes(q) ||
            w.prizeLabel.toLowerCase().includes(q)
        );

    return filtered.map((w) => {
      const ov = localStatusOverrides[w.id];
      return ov ? { ...w, ...ov } : w;
    });
  }, [remoteResults, stats.ganadores, searchQuery, localStatusOverrides]);

  const exactCodeMatch = useMemo(() => {
    const q = searchQuery.trim().toUpperCase();
    if (!q) return null;
    const normalized = q.startsWith('RM-') ? q : `RM-${q}`;
    return (
      displayedWinners.find(
        (w) => w.claimCode.toUpperCase() === q || w.claimCode.toUpperCase() === normalized
      ) || null
    );
  }, [displayedWinners, searchQuery]);

  const handleToggleClaimStatus = useCallback(
    async (winner: RuletaManiakaWinnerDto) => {
      if (updatingId) return;
      const nextStatus = winner.claimStatus === 'ENTREGADO' ? 'PENDIENTE' : 'ENTREGADO';
      setUpdatingId(winner.id);
      try {
        const res = await fetch('/api/admin/ruleta', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            spinId: winner.id,
            claimStatus: nextStatus,
          }),
        });
        const json = await res.json();
        if (json?.success && json.winner) {
          setLocalStatusOverrides((prev) => ({
            ...prev,
            [winner.id]: {
              claimStatus: json.winner.claimStatus,
              claimedAt: json.winner.claimedAt,
              claimedBy: json.winner.claimedBy,
            },
          }));
          onChanged?.();
        }
      } catch (err) {
        console.error('Error actualizando estado de premio de Ruleta Maniaka:', err);
      } finally {
        setUpdatingId(null);
      }
    },
    [updatingId, onChanged]
  );

  const formatSvDateTime = (iso: string) => {
    try {
      return new Date(iso).toLocaleString('es-SV', {
        timeZone: 'America/El_Salvador',
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return iso;
    }
  };

  const getPrizeBadgeStyle = (outcome: string) => {
    if (outcome === 'BOTTLE') return 'bg-emerald-100 text-emerald-900 border-emerald-200';
    if (outcome === 'ESSENCE') return 'bg-amber-100 text-amber-900 border-amber-200';
    return 'bg-indigo-100 text-indigo-800 border-indigo-200';
  };

  return (
    <div className="clay-card p-5 sm:p-6 space-y-5 border border-slate-200/90 bg-white">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-extrabold text-base text-slate-900 flex items-center gap-2">
              <Gift className="w-4 h-4 text-indigo-600" />
              <span>Promoción: Ruleta Maniaka · Slots (Ecommerce)</span>
            </h3>
            <span className="text-[10px] font-black uppercase bg-indigo-50 text-indigo-800 border border-indigo-200 px-2 py-0.5 rounded">
              $1 = 1 Crédito
            </span>
          </div>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Control de créditos otorgados, bonos, ganadores y códigos para canje manual (bote y esencia a elegir por el cliente)
          </p>
        </div>

        <span className="text-xs font-bold text-slate-700 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-lg">
          {stats.ordenesAcreditadas} {stats.ordenesAcreditadas === 1 ? 'orden acreditada' : 'órdenes acreditadas'}
        </span>
      </div>

      {/* KPIs de la Ruleta Maniaka */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
          <span className="text-[11px] font-bold text-slate-500 block uppercase">Créditos Otorgados</span>
          <span className="text-2xl font-black text-slate-900 font-mono mt-0.5 block tabular-nums">
            {stats.totalGirosOtorgados.toLocaleString('en-US', { maximumFractionDigits: 1 })}
          </span>
          <span className="text-[10.5px] text-slate-500 font-medium">
            {(stats.creditosCompras ?? stats.totalGirosOtorgados).toLocaleString('en-US', { maximumFractionDigits: 1 })} compras · +{(stats.creditosBono || 0).toLocaleString('en-US', { maximumFractionDigits: 1 })} bonos
          </span>
        </div>

        <div className="p-3.5 rounded-2xl bg-violet-50/70 border border-violet-200">
          <span className="text-[11px] font-bold text-violet-800 block uppercase">Créditos Usados (Tiradas)</span>
          <span className="text-2xl font-black text-violet-950 font-mono mt-0.5 block tabular-nums">
            {stats.totalGirosUsados.toLocaleString('en-US')}
          </span>
          <span className="text-[10.5px] text-violet-700 font-medium">
            {stats.totalGirosDisponibles.toLocaleString('en-US', { maximumFractionDigits: 1 })} disponibles sin tirar
          </span>
        </div>

        <div className="p-3.5 rounded-2xl bg-indigo-50/70 border border-indigo-200">
          <span className="text-[11px] font-bold text-indigo-800 block uppercase">Premios Ganados</span>
          <span className="text-2xl font-black text-indigo-950 font-mono mt-0.5 block tabular-nums">
            {stats.totalPremios}
          </span>
          <span className="text-[10.5px] text-indigo-700 font-medium">
            {stats.premiosPendientes} pendientes · {stats.premiosEntregados} entregados
          </span>
        </div>

        <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200">
          <span className="text-[11px] font-bold text-emerald-800 block uppercase">Botes & Esencias (A elegir)</span>
          <span className="text-2xl font-black text-emerald-900 font-mono mt-0.5 block tabular-nums">
            {stats.botesCount} / {stats.esenciasCount}
          </span>
          <span className="text-[10.5px] text-emerald-700 font-medium">
            {stats.botesCount} botes 100ml · {stats.esenciasCount} esencias 1 oz
          </span>
        </div>

        <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200">
          <span className="text-[11px] font-bold text-amber-900 block uppercase">Stickers Ganados</span>
          <span className="text-2xl font-black text-amber-950 font-mono mt-0.5 block tabular-nums">
            {stats.stickersCount}
          </span>
          <span className="text-[10.5px] text-amber-800 font-medium">
            Premios frecuentes otorgados
          </span>
        </div>
      </div>

      {/* Buscador de Códigos de Captura y Ganadores */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <span className="text-xs font-black text-slate-800 uppercase tracking-wider">
            Verificador de Códigos y Lista de Ganadores
          </span>

          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar código (ej. RM-7K4X9P) o cliente..."
              aria-label="Buscar código de premio o nombre del ganador"
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-indigo-500 focus:outline-none text-xs font-semibold text-slate-800 placeholder:text-slate-400"
            />
          </div>
        </div>

        {/* Tarjeta destacada cuando coincide un código exacto */}
        {exactCodeMatch && (
          <div
            className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
              exactCodeMatch.claimStatus === 'ENTREGADO'
                ? 'bg-slate-100 border-slate-300'
                : 'bg-emerald-50/80 border-emerald-300'
            }`}
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-sm font-black px-2.5 py-0.5 rounded-lg bg-slate-900 text-amber-200">
                  {exactCodeMatch.claimCode}
                </span>
                <span className="text-xs font-black text-slate-900">{exactCodeMatch.prizeLabel}</span>
                <span
                  className={`text-[10px] font-black uppercase px-2 py-0.5 rounded ${
                    exactCodeMatch.claimStatus === 'ENTREGADO'
                      ? 'bg-slate-200 text-slate-700'
                      : 'bg-emerald-600 text-white'
                  }`}
                >
                  {exactCodeMatch.claimStatus === 'ENTREGADO' ? 'Ya fue canjeado' : 'Código válido para entregar'}
                </span>
              </div>
              <p className="text-xs text-slate-700 font-medium">
                Ganador: <strong>{exactCodeMatch.customerName}</strong> · Orden{' '}
                <span className="font-mono">{exactCodeMatch.orderNumber}</span> · Ganado el{' '}
                {formatSvDateTime(exactCodeMatch.createdAt)}
                {exactCodeMatch.claimedAt && (
                  <>
                    {' '}
                    · Entregado el {formatSvDateTime(exactCodeMatch.claimedAt)}
                    {exactCodeMatch.claimedBy ? ` (${exactCodeMatch.claimedBy})` : ''}
                  </>
                )}
              </p>
            </div>

            <button
              type="button"
              disabled={updatingId === exactCodeMatch.id}
              onClick={() => handleToggleClaimStatus(exactCodeMatch)}
              className={`px-3.5 py-2 rounded-xl text-xs font-black shrink-0 cursor-pointer transition-colors ${
                exactCodeMatch.claimStatus === 'ENTREGADO'
                  ? 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-50'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white'
              }`}
            >
              {exactCodeMatch.claimStatus === 'ENTREGADO' ? 'Revertir a Pendiente' : 'Marcar como Entregado'}
            </button>
          </div>
        )}

        {/* Tabla de Ganadores */}
        <div className="rounded-2xl bg-slate-50 border border-slate-200/80 overflow-hidden">
          <div className="overflow-x-auto max-h-[300px] overflow-y-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="sticky top-0 bg-slate-100 border-b border-slate-200 z-10">
                <tr className="text-slate-500 font-bold uppercase text-[10px]">
                  <th className="py-2.5 px-3">Código</th>
                  <th className="py-2.5 px-3">Ganador</th>
                  <th className="py-2.5 px-3">Premio</th>
                  <th className="py-2.5 px-3">Orden & Fecha</th>
                  <th className="py-2.5 px-3 text-center">Estado</th>
                  <th className="py-2.5 px-3 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 bg-white">
                {isSearchingRemote ? (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-slate-400 font-medium">
                      Buscando código...
                    </td>
                  </tr>
                ) : displayedWinners.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-slate-400 font-medium">
                      {searchQuery.trim()
                        ? `No se encontró ningún ganador o código que coincida con "${searchQuery.trim()}".`
                        : 'Aún no se han otorgado premios en la Ruleta Maniaka.'}
                    </td>
                  </tr>
                ) : (
                  displayedWinners.map((w) => {
                    const isClaimed = w.claimStatus === 'ENTREGADO';
                    const cleanPhone = (w.customerPhone || '').replace(/\D/g, '');
                    return (
                      <tr key={w.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-2.5 px-3">
                          <span className="font-mono font-black text-xs px-2 py-1 rounded-md bg-slate-900 text-amber-200 inline-block">
                            {w.claimCode}
                          </span>
                        </td>
                        <td className="py-2.5 px-3">
                          <span className="font-bold text-slate-900 block">{w.customerName}</span>
                          <div className="flex items-center gap-2 mt-0.5">
                            {cleanPhone.length >= 8 ? (
                              <a
                                href={`https://wa.me/${cleanPhone.startsWith('503') ? cleanPhone : `503${cleanPhone}`}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[10.5px] font-mono font-bold text-emerald-700 hover:underline"
                              >
                                <MessageCircle className="w-3 h-3" />
                                <span>{w.customerPhone}</span>
                              </a>
                            ) : (
                              <span className="text-[10.5px] text-slate-400 font-mono">
                                {w.customerEmail || 'Sin teléfono'}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-2.5 px-3">
                          <span
                            className={`inline-block text-[11px] font-extrabold px-2 py-0.5 rounded-md border ${getPrizeBadgeStyle(
                              w.outcome
                            )}`}
                          >
                            {w.prizeLabel}
                          </span>
                        </td>
                        <td className="py-2.5 px-3">
                          <span className="font-mono font-bold text-slate-800 block">{w.orderNumber}</span>
                          <span className="text-[10.5px] text-slate-400 block">
                            {formatSvDateTime(w.createdAt)}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          {isClaimed ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10.5px] font-bold">
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Entregado</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[10.5px] font-bold">
                              <Clock className="w-3 h-3" />
                              <span>Pendiente</span>
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <button
                            type="button"
                            disabled={updatingId === w.id}
                            onClick={() => handleToggleClaimStatus(w)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold cursor-pointer transition-colors ${
                              isClaimed
                                ? 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                                : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                            }`}
                          >
                            {isClaimed ? (
                              <>
                                <RotateCcw className="w-3 h-3" />
                                <span>Revertir</span>
                              </>
                            ) : (
                              <>
                                <CheckCircle2 className="w-3 h-3" />
                                <span>Entregar</span>
                              </>
                            )}
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
