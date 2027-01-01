'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { CheckCircle2, X, DollarSign, Truck, AlertTriangle, ReceiptText } from 'lucide-react';
import { Pedido, FormaPagoItem } from '../../types';

const MEDIOS_ENTREGA = [
  'Retiro en tienda',
  'Mensajero propio',
  'Uber / PedidosYa',
  'Entrega directa',
  'Otro',
] as const;

interface EntregaManualModalProps {
  pedido: Pedido | null;
  formasPago: FormaPagoItem[];
  onClose: () => void;
  onSuccess: () => Promise<void> | void;
  onEmitirDte?: (pedido: Pedido) => Promise<void> | void;
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const EntregaManualModal: React.FC<EntregaManualModalProps> = ({
  pedido,
  formasPago,
  onClose,
  onSuccess,
  onEmitirDte,
  showToast,
}) => {
  const [medioEntrega, setMedioEntrega] = useState<string>('Retiro en tienda');
  const [nota, setNota] = useState<string>('');
  const [confirmarPagoSaldo, setConfirmarPagoSaldo] = useState<boolean>(true);
  const [formaPagoId, setFormaPagoId] = useState<string>('1004');
  const [numDocumento, setNumDocumento] = useState<string>('');
  const [emitirDteTambien, setEmitirDteTambien] = useState<boolean>(false);
  const [guardando, setGuardando] = useState<boolean>(false);

  const formasPagoCobro = useMemo(() => {
    const filtered = formasPago.filter(
      (f) =>
        f.activo !== false &&
        String(f.id) !== '1003' &&
        String(f.tipo || '').toUpperCase() !== 'CONTRA_ENTREGA'
    );
    return filtered.length > 0
      ? filtered
      : [{ id: '1004', nombre: 'Efectivo', tipo: 'EFECTIVO', activo: true }];
  }, [formasPago]);

  const totalPedido = Number(pedido?.total || 0);
  const totalPagado = Number(pedido?.total_pagado || 0);
  const saldoPendiente = Math.max(0, Number((totalPedido - totalPagado).toFixed(2)));
  const tieneGuiaC807 = Boolean(
    pedido?.c807_guia_numero &&
      pedido.c807_guia_numero !== 'PENDIENTE' &&
      pedido.c807_guia_numero !== 'GENERANDO'
  );
  const tieneDte = Boolean(pedido?.dte_codigo_generacion);

  useEffect(() => {
    if (!pedido) return;
    setMedioEntrega('Retiro en tienda');
    setNota('');
    setConfirmarPagoSaldo(saldoPendiente > 0);
    const defaultFp =
      formasPagoCobro.find((f) => String(f.id) === '1004') || formasPagoCobro[0];
    setFormaPagoId(defaultFp ? String(defaultFp.id) : '1004');
    setNumDocumento('');
    setEmitirDteTambien(false);
  }, [pedido, saldoPendiente, formasPagoCobro]);

  if (!pedido) return null;

  const handleConfirmar = async (e: React.FormEvent) => {
    e.preventDefault();
    setGuardando(true);
    try {
      const res = await fetch('/api/kode/pedidos/entregar-manual', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pedido_id: pedido.id,
          medio_entrega: medioEntrega,
          nota: nota.trim(),
          confirmar_pago_saldo: saldoPendiente > 0 ? confirmarPagoSaldo : false,
          forma_pago_id: saldoPendiente > 0 && confirmarPagoSaldo ? formaPagoId : undefined,
          num_documento_auto: saldoPendiente > 0 && confirmarPagoSaldo ? numDocumento.trim() : undefined,
        }),
      });
      const data = await res.json();
      if (!data.success) {
        showToast(data.error || 'No se pudo confirmar la entrega manual.', 'error');
        return;
      }

      showToast(data.message || `Pedido ${pedido.numero_pedido} marcado como Entregado.`, 'success');
      const targetPedido = pedido;
      const shouldEmitDte = emitirDteTambien && !tieneDte && Boolean(onEmitirDte);
      onClose();
      await onSuccess();
      if (shouldEmitDte && onEmitirDte) {
        await onEmitirDte(targetPedido);
      }
    } catch (err: any) {
      showToast(err?.message || 'Error de conexión al confirmar entrega.', 'error');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-lg w-full overflow-hidden">
        <div className="px-5 py-4 bg-gradient-to-r from-emerald-600 to-teal-600 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5" />
            <div>
              <h3 className="font-black text-sm tracking-tight">Confirmar Entrega Manual</h3>
              <p className="text-[11px] text-emerald-100 font-medium">
                {pedido.numero_pedido} · {pedido.cliente_nombre}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={guardando}
            className="p-1 rounded-lg hover:bg-white/15 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleConfirmar} className="p-5 space-y-4">
          {/* Resumen financiero rápido */}
          <div className="grid grid-cols-3 gap-2 bg-slate-50 border border-slate-200 rounded-xl p-3 text-center">
            <div>
              <span className="text-[10px] font-bold uppercase text-slate-400 block">Total</span>
              <span className="text-sm font-black font-mono text-slate-900">${totalPedido.toFixed(2)}</span>
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase text-slate-400 block">Pagado</span>
              <span className="text-sm font-black font-mono text-emerald-700">${totalPagado.toFixed(2)}</span>
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase text-slate-400 block">Pendiente</span>
              <span className={`text-sm font-black font-mono ${saldoPendiente > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
                ${saldoPendiente.toFixed(2)}
              </span>
            </div>
          </div>

          {tieneGuiaC807 && (
            <div className="flex items-start gap-2 bg-indigo-50 border border-indigo-200 rounded-xl p-2.5 text-[11px] text-indigo-900">
              <Truck className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
              <span>
                Este pedido tiene guía C807 <strong>{pedido.c807_guia_numero}</strong>. Al confirmar entrega manual quedará protegido para que C807 no revierta el estado.
              </span>
            </div>
          )}

          {/* Medio de entrega */}
          <div>
            <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
              ¿Cómo se entregó el pedido? *
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {MEDIOS_ENTREGA.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMedioEntrega(m)}
                  className={`px-2.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    medioEntrega === m
                      ? 'bg-emerald-600 text-white border-emerald-700 shadow-xs'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          {/* Nota opcional */}
          <div>
            <label className="block text-xs font-extrabold text-slate-700 mb-1">
              Nota / respaldo de entrega (opcional)
            </label>
            <input
              type="text"
              value={nota}
              onChange={(e) => setNota(e.target.value)}
              placeholder="Ej. Retiró cliente en sucursal / entregado por mensajero"
              maxLength={300}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {/* Saldo pendiente */}
          {saldoPendiente > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 space-y-2.5">
              <label className="flex items-start gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={confirmarPagoSaldo}
                  onChange={(e) => setConfirmarPagoSaldo(e.target.checked)}
                  className="mt-0.5 rounded border-amber-400 text-emerald-600 focus:ring-emerald-500"
                />
                <div className="text-xs text-amber-950">
                  <span className="font-black flex items-center gap-1">
                    <DollarSign className="w-3.5 h-3.5 text-amber-700" />
                    Confirmar cobro del saldo pendiente (${saldoPendiente.toFixed(2)})
                  </span>
                  <span className="text-[11px] text-amber-800 block mt-0.5">
                    Registra el pago como Confirmado y cierra el cobro contra entrega en $0.00.
                  </span>
                </div>
              </label>

              {confirmarPagoSaldo ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-amber-900 mb-1">
                      Forma de pago recibida
                    </label>
                    <select
                      value={formaPagoId}
                      onChange={(e) => setFormaPagoId(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-amber-300 rounded-lg font-semibold text-slate-800"
                    >
                      {formasPagoCobro.map((fp) => (
                        <option key={fp.id} value={fp.id}>
                          {fp.nombre}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-amber-900 mb-1">
                      Referencia (opcional)
                    </label>
                    <input
                      type="text"
                      value={numDocumento}
                      onChange={(e) => setNumDocumento(e.target.value)}
                      placeholder="# transferencia o recibo"
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-amber-300 rounded-lg text-slate-800"
                    />
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-900">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>El pedido pasará a Entregado pero el saldo de ${saldoPendiente.toFixed(2)} quedará pendiente.</span>
                </div>
              )}
            </div>
          )}

          {/* Opción DTE si no tiene factura emitida */}
          {!tieneDte && onEmitirDte && (
            <label className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl p-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={emitirDteTambien}
                onChange={(e) => setEmitirDteTambien(e.target.checked)}
                className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              <ReceiptText className="w-4 h-4 text-indigo-600 shrink-0" />
              <span className="text-xs font-bold text-slate-700">
                Emitir Factura DTE automáticamente al confirmar
              </span>
            </label>
          )}

          <p className="text-[11px] text-slate-500 bg-emerald-50/70 border border-emerald-200/80 rounded-xl px-3 py-2">
            Al confirmar, el pedido pasará a <strong className="text-emerald-800">Entregado</strong> y se contabilizará automáticamente en las comisiones de la colaboradora.
          </p>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={guardando}
              className="px-3.5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={guardando}
              className="px-4 py-2 text-xs font-black text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-sm inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{guardando ? 'Confirmando...' : 'Confirmar Entrega'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
