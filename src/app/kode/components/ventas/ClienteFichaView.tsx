'use client';

import React, { useState } from 'react';
import {
  ShoppingBag,
  DollarSign,
  CheckCircle2,
  User,
  Phone,
  MessageCircle,
  Plus,
  ExternalLink,
  Truck,
  FileText,
  X,
  ChevronDown,
  ChevronUp,
  Package,
  CreditCard,
  MapPin,
  Printer,
  Download,
  Edit2,
  Lock,
} from 'lucide-react';
import { ClienteDirectorioItem, Pedido } from '../../types';
import {
  getClienteColorPorEstado,
  getC807TrackingUrl,
  renderBadgeEstadoC807,
  puedeEditarPedidoKode,
} from '../../utils/c807Helpers';

interface ClienteFichaViewProps {
  cliente: ClienteDirectorioItem | null;
  pedidos: Pedido[];
  onClose: () => void;
  onNuevoPedido: (cliente: ClienteDirectorioItem) => void;
  onGenerarGuia: (pedido: Pedido) => void;
  generandoGuiaPedidoId: string | null;
  onEditarPedido?: (pedido: Pedido) => void;
}

export const ClienteFichaView: React.FC<ClienteFichaViewProps> = ({
  cliente,
  pedidos,
  onClose,
  onNuevoPedido,
  onGenerarGuia,
  generandoGuiaPedidoId,
  onEditarPedido,
}) => {
  const [expandedPedidoId, setExpandedPedidoId] = useState<string | null>(null);

  if (!cliente) return null;

  const totalFacturado = pedidos.reduce(
    (sum, p) => sum + parseFloat(p.total?.toString() || '0'),
    0
  );
  const entregadosCount = pedidos.filter(
    (p) => p.estado === 'Entregado' || p.estado === 'ENTREGADO'
  ).length;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-4xl w-full border border-slate-200 shadow-2xl overflow-hidden my-6 max-h-[92vh] flex flex-col animate-in fade-in zoom-in-95">
        {/* Header del Modal */}
        <div className="p-5 sm:p-6 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-indigo-600/50 border border-indigo-400/40 flex items-center justify-center text-lg font-black text-white shadow-inner">
              {cliente.nombre
                ? cliente.nombre
                    .split(' ')
                    .filter(Boolean)
                    .map((p) => p[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase()
                : 'CL'}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg sm:text-xl font-black text-white tracking-tight">
                  {cliente.nombre}
                </h2>
                <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-500/30 text-indigo-200 border border-indigo-400/30">
                  Ficha de Cliente
                </span>
              </div>
              <p className="text-xs text-slate-300 font-medium flex items-center gap-2 mt-0.5">
                <span>{cliente.municipio || 'SV'}, {cliente.departamento || 'El Salvador'}</span>
                <span>•</span>
                <span className="font-mono text-indigo-300 font-bold">{cliente.telefono}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white transition-colors cursor-pointer"
            title="Cerrar ficha"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Contenido scrolleable */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6">
          {/* Métricas rápidas del cliente */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-2xl flex items-center gap-3">
              <div className="p-2.5 bg-indigo-100 text-indigo-700 rounded-xl">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400">Total Pedidos</span>
                <p className="text-lg font-black text-slate-900 leading-none mt-0.5">
                  {pedidos.length}
                </p>
              </div>
            </div>

            <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-2xl flex items-center gap-3">
              <div className="p-2.5 bg-emerald-100 text-emerald-700 rounded-xl">
                <DollarSign className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400">Total Facturado</span>
                <p className="text-lg font-black text-emerald-600 leading-none mt-0.5 font-mono">
                  ${totalFacturado.toFixed(2)}
                </p>
              </div>
            </div>

            <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-2xl flex items-center gap-3">
              <div className="p-2.5 bg-sky-100 text-sky-700 rounded-xl">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400">Entregados con éxito</span>
                <p className="text-lg font-black text-sky-700 leading-none mt-0.5">
                  {entregadosCount}
                </p>
              </div>
            </div>
          </div>

          {/* Datos Generales y Contacto */}
          <div className="bg-slate-50/70 border border-slate-200/80 rounded-2xl p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h3 className="text-xs font-black uppercase text-slate-700 tracking-wider flex items-center gap-2">
                <User className="w-4 h-4 text-indigo-600" />
                <span>Información Detallada del Cliente</span>
              </h3>

              <div className="flex items-center gap-2">
                <a
                  href={`tel:503${cliente.telefono}`}
                  className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Llamar</span>
                </a>
                <a
                  href={`https://wa.me/503${cliente.telefono}`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>WhatsApp</span>
                </a>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNuevoPedido(cliente);
                  }}
                  className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black inline-flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Nuevo Pedido</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs">
              <div className="bg-white p-3 rounded-xl border border-slate-200/70 shadow-2xs">
                <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Teléfono Móvil</span>
                <span className="font-mono font-bold text-slate-800 text-sm">{cliente.telefono}</span>
              </div>

              <div className="bg-white p-3 rounded-xl border border-slate-200/70 shadow-2xs">
                <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Documento Identidad</span>
                <span className="font-mono font-bold text-slate-800">
                  {cliente.numero_documento
                    ? `${cliente.tipo_documento || 'DUI'}: ${cliente.numero_documento}`
                    : 'No registrado'}
                </span>
              </div>

              <div className="bg-white p-3 rounded-xl border border-slate-200/70 shadow-2xs">
                <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Correo Electrónico</span>
                <span className="text-slate-800 truncate block font-medium" title={cliente.email || ''}>
                  {cliente.email || 'No registrado'}
                </span>
              </div>

              <div className="bg-white p-3 rounded-xl border border-slate-200/70 shadow-2xs sm:col-span-2">
                <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Dirección de Entrega</span>
                <span className="text-slate-800 font-medium block">
                  {cliente.direccion || 'Sin dirección registrada'}
                </span>
                <span className="text-[11px] text-slate-500 font-semibold block mt-0.5">
                  {cliente.municipio}, {cliente.departamento}
                </span>
              </div>

              <div className="bg-white p-3 rounded-xl border border-slate-200/70 shadow-2xs">
                <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Punto de Referencia</span>
                <span className="text-slate-700 italic block">
                  {cliente.referencia || 'Sin punto de referencia'}
                </span>
              </div>
            </div>
          </div>

          {/* Tabla: Historial de Pedidos */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-black uppercase text-slate-700 tracking-wider flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-indigo-600" />
                <span>Historial de Pedidos ({pedidos.length})</span>
              </h3>
              <span className="text-[11px] text-slate-400 font-medium">
                Ordenados de más reciente a más antiguo
              </span>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
              {pedidos.length === 0 ? (
                <div className="py-12 text-center text-slate-400">
                  <ShoppingBag className="w-8 h-8 mx-auto text-slate-300 mb-2 opacity-60" />
                  <p className="font-bold text-xs">No hay pedidos registrados para este cliente</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Puedes crear su primer pedido con el botón "+ Nuevo Pedido"
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse min-w-[1250px]">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px] tracking-wider whitespace-nowrap">
                      <tr>
                        <th className="py-2.5 px-4 whitespace-nowrap">Numero de Pedido</th>
                        <th className="py-2.5 px-4 whitespace-nowrap">Cliente</th>
                        <th className="py-2.5 px-4 whitespace-nowrap">Teléfono</th>
                        <th className="py-2.5 px-4 whitespace-nowrap">Fecha Pedido</th>
                        <th className="py-2.5 px-4 whitespace-nowrap">Total</th>
                        <th className="py-2.5 px-4 whitespace-nowrap">Estado C807</th>
                        <th className="py-2.5 px-4 whitespace-nowrap">Numero de DTE</th>
                        <th className="py-2.5 px-4 whitespace-nowrap">Estado Envío</th>
                        <th className="py-2.5 px-4 whitespace-nowrap">Fragancias / Productos</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {pedidos.map((p) => {
                        const isExpanded = expandedPedidoId === p.id;
                        const tieneGuia = !!p.c807_guia_numero && p.c807_guia_numero !== 'PENDIENTE';
                        const linkRastreo = getC807TrackingUrl(p.c807_guia_numero, p.c807_link_rastreo);
                        const totalNum = parseFloat(p.total?.toString() || '0');
                        const subtotalNum = parseFloat(p.subtotal?.toString() || '0');
                        const descuentoNum = parseFloat(p.descuento?.toString() || '0');
                        const costoEnvioNum = parseFloat(p.costo_envio?.toString() || '0');
                        const totalPagadoNum = parseFloat(p.total_pagado?.toString() || '0');
                        const cobroCceNum = parseFloat(p.monto_cobrar_cce?.toString() || '0');
                        const isCancelado = p.estado === 'Cancelado' || p.estado === 'CANCELADO';

                        return (
                          <React.Fragment key={p.id}>
                            <tr
                              className={`transition-colors ${
                                isExpanded
                                  ? 'bg-indigo-50/90 border-l-4 border-l-indigo-600'
                                  : isCancelado
                                  ? 'bg-slate-50/70 opacity-65'
                                  : 'hover:bg-slate-50/70'
                              }`}
                            >
                              {/* 1. Numero de Pedido (Click para ver detalle) */}
                              <td className="py-2.5 px-4 whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => setExpandedPedidoId(isExpanded ? null : p.id)}
                                  className={`font-mono font-black text-[1.15em] whitespace-nowrap tracking-tight cursor-pointer inline-flex items-center gap-1 text-left transition-all ${
                                    isExpanded
                                      ? 'bg-indigo-600 text-white px-2.5 py-0.5 rounded-lg shadow-xs'
                                      : `hover:underline ${getClienteColorPorEstado(p.estado)}`
                                  }`}
                                  title="Haz clic para ver qué lleva el pedido y cómo va a pagar"
                                >
                                  <span>{p.numero_pedido}</span>
                                  {isExpanded ? (
                                    <ChevronUp className="w-3.5 h-3.5 shrink-0" />
                                  ) : (
                                    <ChevronDown className="w-3.5 h-3.5 opacity-75 shrink-0" />
                                  )}
                                </button>
                              </td>

                              {/* 2. Cliente */}
                              <td className={`py-2.5 px-4 whitespace-nowrap ${getClienteColorPorEstado(p.estado)}`}>
                                {p.cliente_nombre}
                              </td>

                              {/* 3. Teléfono */}
                              <td className="py-2.5 px-4 font-mono whitespace-nowrap">
                                <a
                                  href={`https://wa.me/503${p.cliente_telefono}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className={isCancelado ? 'text-slate-400 line-through font-bold' : 'text-emerald-700 hover:underline font-bold'}
                                >
                                  {p.cliente_telefono}
                                </a>
                              </td>

                              {/* 4. Fecha Pedido */}
                              <td className={`py-2.5 px-4 font-mono whitespace-nowrap ${isCancelado ? 'text-slate-400 line-through' : 'text-slate-500'}`}>
                                {new Date(p.created_at).toLocaleDateString('es-SV')}
                              </td>

                              {/* 5. Total */}
                              <td className="py-2.5 px-4 whitespace-nowrap">
                                <div className={`font-mono font-black text-sm ${isCancelado ? 'text-slate-400 line-through' : 'text-slate-900'}`}>
                                  ${totalNum.toFixed(2)}
                                </div>
                              </td>

                              {/* 6. Estado C807 */}
                              <td className="py-2.5 px-4 whitespace-nowrap">
                                {tieneGuia ? (
                                  <div className={`flex flex-col gap-1 items-start whitespace-nowrap ${isCancelado ? 'line-through opacity-75' : ''}`}>
                                    {renderBadgeEstadoC807(p.c807_estado, true)}
                                    <div className="inline-flex items-center gap-1.5 whitespace-nowrap">
                                      <span className="font-mono text-[10px] font-bold text-slate-800 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200 whitespace-nowrap">
                                        {p.c807_guia_numero}
                                      </span>
                                      <a
                                        href={`/api/kode/guia/pdf?guia=${encodeURIComponent(p.c807_guia_numero!)}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        onClick={() => {
                                          if (!p.c807_guia_impresa_at) {
                                            fetch('/api/kode/guia/impresa', {
                                              method: 'POST',
                                              headers: { 'Content-Type': 'application/json' },
                                              body: JSON.stringify({ pedido_ids: [p.id] }),
                                            }).catch(() => {});
                                          }
                                        }}
                                        className="px-1.5 py-0.5 text-[10px] font-bold rounded bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                                        title={`Imprimir guía ${p.c807_guia_numero}`}
                                      >
                                        <Printer className="w-3 h-3" />
                                        <span>Imprimir</span>
                                      </a>
                                      <a
                                        href={`/api/kode/guia/pdf?guia=${encodeURIComponent(p.c807_guia_numero!)}&download=1`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="px-1.5 py-0.5 text-[10px] font-bold rounded bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                                        title={`Descargar PDF guía ${p.c807_guia_numero}`}
                                      >
                                        <Download className="w-3 h-3" />
                                        <span>PDF</span>
                                      </a>
                                      {linkRastreo && (
                                        <a
                                          href={linkRastreo}
                                          target="_blank"
                                          rel="noreferrer"
                                          className="text-indigo-600 hover:text-indigo-800 p-0.5 rounded hover:bg-indigo-50 transition-colors inline-flex"
                                          title="Rastrear Guía C807"
                                        >
                                          <ExternalLink className="w-3.5 h-3.5" />
                                        </a>
                                      )}
                                    </div>
                                  </div>
                                ) : isCancelado ? (
                                  <span className="text-slate-400 text-[11px] italic line-through">-</span>
                                ) : (
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => onGenerarGuia(p)}
                                      disabled={generandoGuiaPedidoId === p.id}
                                      className="px-2.5 py-1 rounded-lg text-xs font-black bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-600 hover:to-blue-700 text-white shadow-xs flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
                                      title="Generar Guía con C807 Express y emitir DTE automáticamente"
                                    >
                                      <Truck className={`w-3.5 h-3.5 ${generandoGuiaPedidoId === p.id ? 'animate-spin' : ''}`} />
                                      <span>{generandoGuiaPedidoId === p.id ? 'Generando...' : 'Generar Guía'}</span>
                                    </button>
                                  </div>
                                )}
                              </td>

                              {/* 7. Numero de DTE */}
                              <td className={`py-2.5 px-4 font-mono text-xs whitespace-nowrap ${isCancelado ? 'line-through text-slate-400' : ''}`}>
                                {p.dte_numero_control || p.dte_codigo_generacion ? (
                                  <div className="inline-flex items-center gap-1.5 whitespace-nowrap">
                                    <span className="font-bold text-slate-800 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200 whitespace-nowrap text-[11px]">
                                      {p.dte_numero_control || p.dte_codigo_generacion?.slice(0, 15)}
                                    </span>
                                    {(p.dte_codigo_generacion || p.dte_pdf_url) && (
                                      <a
                                        href={
                                          p.dte_codigo_generacion
                                            ? `/api/kode/dte/${p.dte_codigo_generacion}/pdf`
                                            : p.dte_pdf_url
                                        }
                                        target="_blank"
                                        rel="noreferrer"
                                        className="text-emerald-700 hover:text-emerald-900 p-0.5 rounded hover:bg-emerald-50 transition-colors inline-flex"
                                        title="Ver DTE Factura Llama (PDF)"
                                      >
                                        <FileText className="w-3.5 h-3.5" />
                                      </a>
                                    )}
                                  </div>
                                ) : (
                                  <span className="text-slate-400 text-[11px] italic">-</span>
                                )}
                              </td>

                              {/* 8. Estado Envío */}
                              <td className="py-2.5 px-4 whitespace-nowrap">
                                {(p.estado === 'Registrado' || p.estado === 'PENDIENTE_COMPRA') && (
                                  <span className="text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200 px-2.5 py-0.5 rounded-full inline-block whitespace-nowrap">
                                    🔴 Registrado
                                  </span>
                                )}
                                {(p.estado === 'Insumos comprados' || p.estado === 'PENDIENTE_PREPARAR') && (
                                  <span className="text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200 px-2.5 py-0.5 rounded-full inline-block whitespace-nowrap">
                                    🟡 Insumos comprados
                                  </span>
                                )}
                                {(p.estado === 'Preparado' || p.estado === 'Enviado' || p.estado === 'GUIA_CREADA') && (
                                  <span className="text-[10px] font-bold bg-sky-50 text-sky-700 border border-sky-200 px-2.5 py-0.5 rounded-full inline-block whitespace-nowrap">
                                    🔵 Enviado
                                  </span>
                                )}
                                {(p.estado === 'Entregado' || p.estado === 'ENTREGADO') && (
                                  <span className="text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 rounded-full inline-block whitespace-nowrap">
                                    🟢 Entregado
                                  </span>
                                )}
                                {(p.estado === 'Cancelado' || p.estado === 'CANCELADO') && (
                                  <span className="text-[10px] font-bold bg-slate-100 text-slate-500 border border-slate-300 px-2.5 py-0.5 rounded-full inline-block whitespace-nowrap line-through">
                                    ⚪ Cancelado
                                  </span>
                                )}
                              </td>

                              {/* 9. Fragancias / Productos */}
                              <td className={`py-2.5 px-4 ${isCancelado ? 'line-through opacity-75' : ''}`}>
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex flex-wrap gap-1 max-w-sm">
                                    {p.items && p.items.length > 0 ? (
                                      p.items.map((it, idx) => (
                                        <span
                                          key={idx}
                                          className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700 border border-slate-200/80 font-medium"
                                        >
                                          <span className="font-bold text-indigo-600">{it.cantidad}x</span>
                                          <span>{it.contratipo || it.codigo}</span>
                                          <span className="text-[9px] text-slate-400 font-mono">({it.version})</span>
                                        </span>
                                      ))
                                    ) : (
                                      <span className="text-slate-400 italic text-[11px]">Sin detalle de items</span>
                                    )}
                                  </div>
                                  {onEditarPedido &&
                                    (puedeEditarPedidoKode(p) ? (
                                      <button
                                        type="button"
                                        onClick={() => onEditarPedido(p)}
                                        className="px-2 py-1 rounded-lg text-[10px] font-bold inline-flex items-center gap-1 transition-all cursor-pointer border shadow-2xs bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100 shrink-0"
                                        title="Modificar pedido (la guía aún no tiene movimiento C807)"
                                      >
                                        <Edit2 className="w-3 h-3" />
                                        <span>Editar</span>
                                      </button>
                                    ) : (
                                      <span
                                        className="px-2 py-1 rounded-lg text-[10px] font-bold inline-flex items-center gap-1 border bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed select-none shrink-0"
                                        title={`Edición bloqueada: C807 ya reportó movimiento (${p.c807_estado || p.estado})`}
                                      >
                                        <Lock className="w-3 h-3" />
                                      </span>
                                    ))}
                                </div>
                              </td>
                            </tr>
                            {isExpanded && (
                              <tr className="bg-indigo-50/40 border-l-4 border-l-indigo-600 border-b-2 border-b-indigo-200">
                                <td colSpan={9} className="py-2 px-4">
                                  <div className="max-w-4xl grid grid-cols-1 md:grid-cols-3 gap-2.5 text-[11px] leading-tight">
                                    {/* 1. LO QUE LLEVA (COMPACTO) */}
                                    <div className="bg-white py-2 px-3 rounded-lg border border-indigo-200/80 shadow-2xs">
                                      <div className="flex items-center justify-between border-b border-slate-100 pb-1 mb-1">
                                        <span className="font-extrabold text-indigo-900 flex items-center gap-1">
                                          <Package className="w-3.5 h-3.5 text-indigo-600" />
                                          Lo que lleva ({p.items?.reduce((acc, it) => acc + (Number(it.cantidad) || 1), 0) || p.items?.length || 0})
                                        </span>
                                        {descuentoNum > 0 && (
                                          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded">
                                            Promo -${descuentoNum.toFixed(0)}
                                          </span>
                                        )}
                                      </div>
                                      <div className="divide-y divide-slate-100">
                                        {p.items.map((it, i) => {
                                          const isPlus = it.version === 'Plus' || (it.version as any) === 'EXTRA_SHOT';
                                          const cant = Number(it.cantidad) || 1;
                                          return (
                                            <div key={i} className="py-1 flex items-center justify-between gap-1.5">
                                              <div className="flex items-center gap-1.5 min-w-0">
                                                {isPlus ? (
                                                  <span className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-full bg-blue-600 text-white font-black text-[10px] leading-none shrink-0 shadow-2xs">
                                                    +
                                                  </span>
                                                ) : (
                                                  <span className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-full bg-amber-400 text-amber-950 font-black text-[10px] leading-none shrink-0 shadow-2xs">
                                                    ↓
                                                  </span>
                                                )}
                                                {cant > 1 && (
                                                  <span className="font-mono font-black text-indigo-700">
                                                    {cant}x
                                                  </span>
                                                )}
                                                <span
                                                  className={`font-mono font-bold shrink-0 ${
                                                    isPlus ? 'text-blue-600' : 'text-amber-600'
                                                  }`}
                                                >
                                                  #{it.codigo}
                                                </span>
                                                <span
                                                  className={`font-bold truncate ${
                                                    isPlus ? 'text-blue-600' : 'text-amber-600'
                                                  }`}
                                                >
                                                  {it.contratipo}
                                                </span>
                                              </div>
                                              <span
                                                className={`text-[10px] font-extrabold px-2 py-0.2 rounded-full border shrink-0 ${
                                                  isPlus
                                                    ? 'bg-blue-50 text-blue-700 border-blue-200'
                                                    : 'bg-amber-50 text-amber-800 border-amber-200'
                                                }`}
                                              >
                                                {isPlus ? 'Plus' : 'Normal'}
                                              </span>
                                            </div>
                                          );
                                        })}
                                      </div>
                                    </div>

                                    {/* 2. CÓMO VA A PAGAR (COMPACTO) */}
                                    <div className="bg-white py-2 px-3 rounded-lg border border-indigo-200/80 shadow-2xs flex flex-col justify-between">
                                      <div>
                                        <div className="flex items-center justify-between gap-1 border-b border-slate-100 pb-1 mb-1.5">
                                          <span className="font-extrabold text-indigo-900 flex items-center gap-1">
                                            <CreditCard className="w-3.5 h-3.5 text-indigo-600" />
                                            Cómo va a pagar
                                          </span>
                                          <span
                                            className={`text-[9px] font-black px-1.5 py-0.2 rounded border uppercase ${
                                              p.tipo_pago === 'CONTRAENTREGA'
                                                ? 'bg-amber-50 text-amber-800 border-amber-200'
                                                : p.tipo_pago === 'MIXTO'
                                                ? 'bg-violet-50 text-violet-800 border-violet-200'
                                                : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                            }`}
                                          >
                                            {p.tipo_pago || 'CONTRAENTREGA'}
                                          </span>
                                        </div>

                                        <div className="flex items-center justify-between bg-slate-50 px-2 py-1 rounded border border-slate-200/70 mb-1">
                                          <span className="text-[10px] font-bold text-slate-500">
                                            Cobrar C807: <strong className="font-mono text-indigo-700">${cobroCceNum.toFixed(2)}</strong>
                                          </span>
                                          <span className="text-[10px] font-bold text-slate-500">
                                            Anticipo: <strong className="font-mono text-emerald-600">${totalPagadoNum.toFixed(2)}</strong>
                                          </span>
                                        </div>

                                        {p.pagos && p.pagos.length > 0 && (
                                          <div className="space-y-0.5">
                                            {p.pagos.map((pg, idx) => {
                                              const esContraEntrega = String(pg.forma_pago_id) === '1003';
                                              return (
                                                <div key={pg.id || idx} className="flex items-center justify-between text-[11px] py-0.5">
                                                  <span className="font-semibold text-slate-700">
                                                    {pg.forma_pago_nombre || (esContraEntrega ? 'Contra Entrega' : 'Pago')}{' '}
                                                    <span className="text-[10px] text-slate-400">
                                                      ({esContraEntrega ? 'Al recibir' : pg.estado_pago || 'Pagado'})
                                                    </span>
                                                  </span>
                                                  <span className="font-mono font-black text-slate-900">
                                                    ${parseFloat(pg.monto?.toString() || '0').toFixed(2)}
                                                  </span>
                                                </div>
                                              );
                                            })}
                                          </div>
                                        )}
                                      </div>
                                    </div>

                                    {/* 3. DIRECCIÓN DE ENTREGA (COMPACTO) */}
                                    <div className="bg-white py-2 px-3 rounded-lg border border-indigo-200/80 shadow-2xs flex flex-col justify-between">
                                      <div className="space-y-1">
                                        <div className="flex items-center justify-between border-b border-slate-100 pb-1">
                                          <span className="font-extrabold text-indigo-900 flex items-center gap-1">
                                            <MapPin className="w-3.5 h-3.5 text-indigo-600" />
                                            Destino
                                          </span>
                                          {p.vendedora_nombre && (
                                            <span className="text-[10px] text-slate-400 truncate max-w-[130px]" title={p.vendedora_nombre}>
                                              Por: <strong className="text-slate-600">{p.vendedora_nombre.split(' ')[0]}</strong>
                                            </span>
                                          )}
                                        </div>
                                        <p className="text-slate-900 font-semibold leading-snug">
                                          {p.cliente_direccion}
                                        </p>
                                        <p className="text-slate-500 text-[10px] font-medium">
                                          {p.cliente_municipio}, {p.cliente_departamento}
                                          {p.cliente_referencia ? ` · Ref: ${p.cliente_referencia}` : ''}
                                        </p>
                                      </div>
                                    </div>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer del Modal */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200/80 transition-colors border border-slate-200 cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};
