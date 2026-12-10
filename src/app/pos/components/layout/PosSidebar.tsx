import React from 'react';
import { 
  Store, 
  Pin, 
  PinOff, 
  ReceiptText, 
  Users, 
  Box, 
  Droplets, 
  Truck, 
  ShoppingBag,
  ExternalLink, 
  RotateCw,
  FileText,
  ClipboardList
} from 'lucide-react';
import { PosTab } from '../../types';

export interface PosSidebarProps {
  posTab: PosTab;
  setPosTab: (tab: PosTab) => void;
  prefacturasCount?: number;
  tareasCount?: number;
  isSidebarExpanded: boolean;
  isSidebarPinned: boolean;
  setIsSidebarPinned: (pinned: boolean) => void;
  setIsSidebarHovered: (hovered: boolean) => void;
  totalItemsCount: number;
  readyInWindowCount: number;
  completedDteCount: number;
  customersCount: number;
  pendingPreparationCount: number;
  totalOnzasVendidas: number;
  totalMontoVentas: number;
  salesCount: number;
  offlineQueueCount: number;
  isSyncingOffline?: boolean;
  onFlushOfflineQueue: () => void;
  onNavigateLogistica: () => void;
}

export const PosSidebar: React.FC<PosSidebarProps> = ({
  posTab,
  setPosTab,
  prefacturasCount = 0,
  tareasCount = 0,
  isSidebarExpanded,
  isSidebarPinned,
  setIsSidebarPinned,
  setIsSidebarHovered,
  totalItemsCount,
  readyInWindowCount,
  completedDteCount,
  customersCount,
  pendingPreparationCount,
  totalOnzasVendidas,
  totalMontoVentas,
  salesCount,
  offlineQueueCount,
  isSyncingOffline = false,
  onFlushOfflineQueue,
  onNavigateLogistica,
}) => {
  return (
    <>
      {/* VISTA MÓVIL (< lg): NAVEGACIÓN EN CUADRÍCULA COMPLETA SIN DESPLAZAMIENTO HORIZONTAL */}
      <div className="lg:hidden w-full sticky top-[48px] sm:top-[57px] z-30 bg-[#f1f4f9]/95 backdrop-blur-md py-1.5 px-0.5 border-b border-slate-200/60 mb-2.5">
        <div className="grid grid-cols-3 gap-1.5 w-full">
          {/* 1. Terminal / Venta */}
          <button
            type="button"
            onClick={() => setPosTab('nueva_orden')}
            className={`flex items-center justify-center gap-1 py-2 px-1 rounded-xl text-[11px] font-bold transition-all ${
              posTab === 'nueva_orden' || posTab === 'pos'
                ? 'clay-btn-primary !shadow-[2px_3px_8px_rgba(79,70,229,0.35)]'
                : 'clay-card !p-1.5 text-slate-600 bg-white/80 hover:bg-white'
            }`}
            title="Terminal de Venta / Catálogo"
          >
            <Store className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Venta</span>
            {totalItemsCount > 0 && (
              <span className={`text-[9.5px] font-black px-1.5 py-0.2 rounded-full ${
                posTab === 'nueva_orden' || posTab === 'pos' ? 'bg-white text-indigo-900' : 'bg-indigo-600 text-white'
              }`}>
                {totalItemsCount}
              </span>
            )}
          </button>

          {/* 1b. Prefacturas */}
          <button
            type="button"
            onClick={() => setPosTab('prefacturas')}
            className={`flex items-center justify-center gap-1 py-2 px-1 rounded-xl text-[11px] font-bold transition-all ${
              posTab === 'prefacturas'
                ? 'clay-btn-primary !shadow-[2px_3px_8px_rgba(79,70,229,0.35)]'
                : 'clay-card !p-1.5 text-slate-600 bg-white/80 hover:bg-white'
            }`}
            title="Prefacturas (cotizaciones)"
          >
            <FileText className={`w-3.5 h-3.5 shrink-0 ${posTab === 'prefacturas' ? 'text-white' : 'text-indigo-500'}`} />
            <span className="truncate">Prefact.</span>
            {prefacturasCount > 0 && (
              <span className={`text-[9.5px] font-black px-1.5 py-0.2 rounded-full ${
                posTab === 'prefacturas' ? 'bg-white text-indigo-900' : 'bg-indigo-600 text-white'
              }`}>
                {prefacturasCount}
              </span>
            )}
          </button>

          {/* 2. Caja & Facturación */}
          <button
            type="button"
            onClick={() => setPosTab('caja_facturacion')}
            className={`flex items-center justify-center gap-1 py-2 px-1 rounded-xl text-[11px] font-bold transition-all ${
              posTab === 'caja_facturacion'
                ? 'clay-btn-primary !shadow-[2px_3px_8px_rgba(79,70,229,0.35)]'
                : 'clay-card !p-1.5 text-slate-600 bg-white/80 hover:bg-white'
            }`}
            title="Caja & Facturación"
          >
            <ReceiptText className={`w-3.5 h-3.5 shrink-0 ${posTab === 'caja_facturacion' ? 'text-white' : 'text-emerald-600'}`} />
            <span className="truncate">Caja</span>
            {readyInWindowCount > 0 && (
              <span className="px-1.5 py-0.2 text-[9.5px] font-black rounded-full bg-emerald-500 text-white animate-pulse">
                {readyInWindowCount}
              </span>
            )}
          </button>

          {/* 3. Clientes */}
          <button
            type="button"
            onClick={() => setPosTab('clientes')}
            className={`flex items-center justify-center gap-1 py-2 px-1 rounded-xl text-[11px] font-bold transition-all ${
              posTab === 'clientes'
                ? 'clay-btn-primary !shadow-[2px_3px_8px_rgba(79,70,229,0.35)]'
                : 'clay-card !p-1.5 text-slate-600 bg-white/80 hover:bg-white'
            }`}
            title="Directorio de Clientes"
          >
            <Users className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Clientes</span>
            {customersCount > 0 && (
              <span className={`text-[9.5px] font-bold px-1.5 py-0.2 rounded-full ${
                posTab === 'clientes' ? 'bg-white text-indigo-900' : 'bg-slate-100 text-slate-600'
              }`}>
                {customersCount}
              </span>
            )}
          </button>

          {/* 4. Pedidos en Bodega */}
          <button
            type="button"
            onClick={() => setPosTab('bodega_ordenes')}
            className={`flex items-center justify-center gap-1 py-2 px-1 rounded-xl text-[11px] font-bold transition-all ${
              posTab === 'bodega_ordenes'
                ? 'clay-btn-primary !shadow-[2px_3px_8px_rgba(79,70,229,0.35)]'
                : 'clay-card !p-1.5 text-slate-600 bg-white/80 hover:bg-white'
            }`}
            title="Monitoreo de Bodega"
          >
            <Box className={`w-3.5 h-3.5 shrink-0 ${posTab === 'bodega_ordenes' ? 'text-white' : 'text-amber-500'}`} />
            <span className="truncate">Bodega</span>
            {pendingPreparationCount > 0 && (
              <span className="px-1.5 py-0.2 text-[9.5px] font-black rounded-full bg-amber-500 text-white">
                {pendingPreparationCount}
              </span>
            )}
          </button>

          {/* 5. Ventas & Onzas */}
          <button
            type="button"
            onClick={() => setPosTab('ventas')}
            className={`flex items-center justify-center gap-1 py-2 px-1 rounded-xl text-[11px] font-bold transition-all ${
              posTab === 'ventas'
                ? 'clay-btn-primary !shadow-[2px_3px_8px_rgba(79,70,229,0.35)]'
                : 'clay-card !p-1.5 text-slate-600 bg-white/80 hover:bg-white'
            }`}
            title="Resumen de Ventas"
          >
            <Droplets className={`w-3.5 h-3.5 shrink-0 ${posTab === 'ventas' ? 'text-white' : 'text-cyan-500'}`} />
            <span className="truncate">Ventas</span>
            <span className={`text-[9.5px] font-mono font-bold px-1.5 py-0.2 rounded-full ${
              posTab === 'ventas' ? 'bg-white text-indigo-900' : 'bg-indigo-100 text-indigo-800'
            }`}>
              {totalOnzasVendidas} Oz
            </span>
          </button>

          {/* 6. Ecommerce */}
          <button
            type="button"
            onClick={() => setPosTab('ecommerce')}
            className={`flex items-center justify-center gap-1 py-2 px-1 rounded-xl text-[11px] font-bold transition-all ${
              posTab === 'ecommerce'
                ? 'clay-btn-primary !shadow-[2px_3px_8px_rgba(79,70,229,0.35)]'
                : 'clay-card !p-1.5 text-slate-600 bg-white/80 hover:bg-white'
            }`}
            title="Pedidos Ecommerce"
          >
            <ShoppingBag className={`w-3.5 h-3.5 shrink-0 ${posTab === 'ecommerce' ? 'text-white' : 'text-violet-600'}`} />
            <span className="truncate">Ecommerce</span>
          </button>

          {/* 7. Domicilio */}
          <button
            type="button"
            onClick={() => setPosTab('domicilio')}
            className={`flex items-center justify-center gap-1 py-2 px-1 rounded-xl text-[11px] font-bold transition-all ${
              posTab === 'domicilio'
                ? 'clay-btn-primary !shadow-[2px_3px_8px_rgba(79,70,229,0.35)]'
                : 'clay-card !p-1.5 text-slate-600 bg-white/80 hover:bg-white'
            }`}
            title="Pedidos a Domicilio (POS)"
          >
            <Truck className={`w-3.5 h-3.5 shrink-0 ${posTab === 'domicilio' ? 'text-white' : 'text-blue-500'}`} />
            <span className="truncate">Domicilio</span>
          </button>

          {/* 8. Tareas */}
          <button
            type="button"
            onClick={() => setPosTab('tareas')}
            className={`flex items-center justify-center gap-1 py-2 px-1 rounded-xl text-[11px] font-bold transition-all ${
              posTab === 'tareas'
                ? 'clay-btn-primary !shadow-[2px_3px_8px_rgba(79,70,229,0.35)]'
                : 'clay-card !p-1.5 text-slate-600 bg-white/80 hover:bg-white'
            }`}
            title="Panel de Tareas"
          >
            <ClipboardList className={`w-3.5 h-3.5 shrink-0 ${posTab === 'tareas' ? 'text-white' : 'text-rose-500'}`} />
            <span className="truncate">Tareas</span>
            {tareasCount > 0 && (
              <span className={`text-[9.5px] font-black px-1.5 py-0.2 rounded-full ${
                posTab === 'tareas' ? 'bg-white text-indigo-900' : 'bg-rose-600 text-white'
              }`}>
                {tareasCount}
              </span>
            )}
          </button>
        </div>

        {/* Indicador Offline si hay ventas en cola */}
        {offlineQueueCount > 0 && (
          <button
            type="button"
            disabled={isSyncingOffline}
            onClick={onFlushOfflineQueue}
            className="w-full mt-1.5 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-xl text-xs font-bold bg-amber-50 border border-amber-200 text-amber-800 disabled:opacity-60 active:scale-[0.99] transition-all cursor-pointer"
          >
            <RotateCw className={`w-3.5 h-3.5 text-amber-600 shrink-0 ${isSyncingOffline ? 'animate-spin' : ''}`} />
            <span>
              {isSyncingOffline
                ? 'Sincronizando...'
                : `Sincronizar ${offlineQueueCount} venta${offlineQueueCount > 1 ? 's' : ''} offline`}
            </span>
          </button>
        )}
      </div>

      {/* VISTA ESCRITORIO (>= lg): MENÚ LATERAL IZQUIERDO ORIGINAL */}
      <aside 
        onMouseEnter={() => setIsSidebarHovered(true)}
        onMouseLeave={() => setIsSidebarHovered(false)}
        className={`hidden lg:block w-full ${isSidebarPinned ? 'lg:w-64' : 'lg:w-16'} shrink-0 relative lg:sticky lg:top-24 lg:self-start lg:z-30 transition-all duration-300 ease-in-out`}
      >
      <div className={`${
        isSidebarExpanded && !isSidebarPinned
          ? 'lg:absolute lg:top-0 lg:left-0 lg:w-64 lg:z-40 lg:shadow-2xl rounded-2xl bg-white/95 lg:bg-slate-50/95 lg:backdrop-blur-md p-1 border border-slate-200/80'
          : 'w-full'
      } space-y-3 transition-all duration-300`}>
        
        {/* Header del Menú */}
        <div className="clay-card p-2.5 flex items-center gap-2.5 overflow-hidden">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-700 text-white flex items-center justify-center font-black text-lg shadow-md shrink-0 mx-auto lg:mx-0">
            <Store className="w-5 h-5" />
          </div>
          {isSidebarExpanded && (
            <div className="min-w-0 flex-1 flex items-center justify-between animate-in fade-in duration-200">
              <div className="min-w-0">
                <h2 className="font-black text-xs text-slate-800 leading-tight truncate">Punto de Venta</h2>
                <p className="text-[10px] text-slate-500 font-medium truncate">Caja & Facturación</p>
              </div>
              <button
                type="button"
                onClick={() => setIsSidebarPinned(!isSidebarPinned)}
                className={`p-1.5 rounded-lg transition-colors ${
                  isSidebarPinned ? 'text-indigo-600 bg-indigo-50' : 'text-slate-400 hover:text-indigo-600 hover:bg-slate-100'
                }`}
                title={isSidebarPinned ? 'Desfijar menú (se oculta automáticamente)' : 'Fijar menú abierto'}
              >
                {isSidebarPinned ? <Pin className="w-3.5 h-3.5" /> : <PinOff className="w-3.5 h-3.5" />}
              </button>
            </div>
          )}
        </div>

        {/* Módulos de Navegación */}
        <div className="clay-card p-2 space-y-1 overflow-hidden">
          {isSidebarExpanded && (
            <p className="px-2 py-1 text-[9px] font-bold text-slate-400 uppercase tracking-wider animate-in fade-in duration-150">
              Módulos de Atención
            </p>
          )}

          {/* 1. Cotizador / Orden */}
          <button
            type="button"
            onClick={() => setPosTab('nueva_orden')}
            className={`w-full flex items-center ${isSidebarExpanded ? 'justify-between px-3 py-2.5' : 'justify-center p-2.5'} rounded-xl text-xs font-bold transition-all relative ${
              posTab === 'nueva_orden' || posTab === 'pos'
                ? 'clay-btn-primary !shadow-[3px_4px_10px_rgba(79,70,229,0.35)]'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
            title="Cotizador / Orden"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="relative shrink-0 flex items-center justify-center">
                <Store className="w-4 h-4" />
                {!isSidebarExpanded && totalItemsCount > 0 && (
                  <span className="absolute -top-2 -right-2 min-w-[16px] h-4 px-1 bg-indigo-600 text-white rounded-full text-[9px] font-black flex items-center justify-center shadow-xs">
                    {totalItemsCount}
                  </span>
                )}
              </div>
              {isSidebarExpanded && (
                <span className="truncate animate-in fade-in duration-150">Cotizador / Orden</span>
              )}
            </div>
            {isSidebarExpanded && totalItemsCount > 0 && (
              <span className={`clay-badge text-[10px] font-black px-2 py-0.5 shrink-0 ${
                posTab === 'nueva_orden' || posTab === 'pos' ? 'bg-white text-indigo-900' : 'bg-indigo-100 text-indigo-800'
              }`}>
                {totalItemsCount}
              </span>
            )}
          </button>

          {/* 1b. Prefacturas (cotizaciones pendientes de confirmar) */}
          <button
            type="button"
            onClick={() => setPosTab('prefacturas')}
            className={`w-full flex items-center ${isSidebarExpanded ? 'justify-between px-3 py-2.5' : 'justify-center p-2.5'} rounded-xl text-xs font-bold transition-all relative ${
              posTab === 'prefacturas'
                ? 'clay-btn-primary !shadow-[3px_4px_10px_rgba(79,70,229,0.35)]'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
            title="Prefacturas (cotizaciones)"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="relative shrink-0 flex items-center justify-center">
                <FileText className={`w-4 h-4 ${posTab === 'prefacturas' ? 'text-white' : 'text-indigo-500'}`} />
                {!isSidebarExpanded && prefacturasCount > 0 && (
                  <span className="absolute -top-2 -right-2 min-w-[16px] h-4 px-1 bg-indigo-600 text-white rounded-full text-[9px] font-black flex items-center justify-center shadow-xs">
                    {prefacturasCount}
                  </span>
                )}
              </div>
              {isSidebarExpanded && (
                <span className="truncate animate-in fade-in duration-150">Prefacturas</span>
              )}
            </div>
            {isSidebarExpanded && (
              prefacturasCount > 0 ? (
                <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-full shrink-0 ${
                  posTab === 'prefacturas' ? 'bg-white text-indigo-900' : 'bg-indigo-100 text-indigo-800'
                }`}>
                  {prefacturasCount} pend.
                </span>
              ) : (
                <span className="text-[10px] text-slate-400 font-mono shrink-0">0</span>
              )
            )}
          </button>

          {/* 2. Caja & Facturación */}
          <button
            type="button"
            onClick={() => setPosTab('caja_facturacion')}
            className={`w-full flex items-center ${isSidebarExpanded ? 'justify-between px-3 py-2.5' : 'justify-center p-2.5'} rounded-xl text-xs font-bold transition-all relative ${
              posTab === 'caja_facturacion'
                ? 'clay-btn-primary !shadow-[3px_4px_10px_rgba(79,70,229,0.35)]'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
            title="Caja & Facturación (DTE)"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="relative shrink-0 flex items-center justify-center">
                <ReceiptText className={`w-4 h-4 ${posTab === 'caja_facturacion' ? 'text-white' : 'text-emerald-600'}`} />
                {!isSidebarExpanded && readyInWindowCount > 0 && (
                  <span className="absolute -top-2 -right-2 min-w-[16px] h-4 px-1 bg-emerald-500 text-white rounded-full text-[9px] font-black flex items-center justify-center shadow-xs animate-pulse">
                    {readyInWindowCount}
                  </span>
                )}
              </div>
              {isSidebarExpanded && (
                <span className="truncate animate-in fade-in duration-150">Caja & Facturación</span>
              )}
            </div>
            {isSidebarExpanded && (
              readyInWindowCount > 0 ? (
                <span className="px-2 py-0.5 text-[10px] font-black rounded-full bg-emerald-500 text-white animate-pulse shadow-xs shrink-0">
                  {readyInWindowCount} listo{readyInWindowCount > 1 ? 's' : ''}
                </span>
              ) : (
                <span className="text-[10px] text-slate-400 font-mono font-bold shrink-0">
                  {completedDteCount} DTE
                </span>
              )
            )}
          </button>

          {/* 3. Clientes */}
          <button
            type="button"
            onClick={() => setPosTab('clientes')}
            className={`w-full flex items-center ${isSidebarExpanded ? 'justify-between px-3 py-2.5' : 'justify-center p-2.5'} rounded-xl text-xs font-bold transition-all relative ${
              posTab === 'clientes'
                ? 'clay-btn-primary !shadow-[3px_4px_10px_rgba(79,70,229,0.35)]'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
            title="Clientes (FC y CCF)"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Users className="w-4 h-4 shrink-0" />
              {isSidebarExpanded && (
                <span className="truncate animate-in fade-in duration-150">Clientes</span>
              )}
            </div>
            {isSidebarExpanded && (
              <span className="text-[10px] text-slate-400 font-mono font-bold shrink-0">
                {customersCount}
              </span>
            )}
          </button>

          {/* 4. Pedidos en Bodega */}
          <button
            type="button"
            onClick={() => setPosTab('bodega_ordenes')}
            className={`w-full flex items-center ${isSidebarExpanded ? 'justify-between px-3 py-2.5' : 'justify-center p-2.5'} rounded-xl text-xs font-bold transition-all relative ${
              posTab === 'bodega_ordenes'
                ? 'clay-btn-primary !shadow-[3px_4px_10px_rgba(79,70,229,0.35)]'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
            title="Pedidos en Bodega"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="relative shrink-0 flex items-center justify-center">
                <Box className={`w-4 h-4 ${posTab === 'bodega_ordenes' ? 'text-white' : 'text-amber-500'}`} />
                {!isSidebarExpanded && pendingPreparationCount > 0 && (
                  <span className="absolute -top-2 -right-2 min-w-[16px] h-4 px-1 bg-amber-500 text-white rounded-full text-[9px] font-black flex items-center justify-center shadow-xs">
                    {pendingPreparationCount}
                  </span>
                )}
              </div>
              {isSidebarExpanded && (
                <span className="truncate animate-in fade-in duration-150">Pedidos en Bodega</span>
              )}
            </div>
            {isSidebarExpanded && (
              <div className="flex items-center gap-1 shrink-0">
                {pendingPreparationCount > 0 ? (
                  <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-full ${
                    posTab === 'bodega_ordenes' ? 'bg-white text-indigo-900' : 'bg-amber-100 text-amber-900'
                  }`}>
                    {pendingPreparationCount} prep.
                  </span>
                ) : (
                  <span className="text-[10px] text-slate-400 font-mono">0</span>
                )}
              </div>
            )}
          </button>

          {/* 5. Ventas & Onzas */}
          <button
            type="button"
            onClick={() => setPosTab('ventas')}
            className={`w-full flex items-center ${isSidebarExpanded ? 'justify-between px-3 py-2.5' : 'justify-center p-2.5'} rounded-xl text-xs font-bold transition-all relative ${
              posTab === 'ventas'
                ? 'clay-btn-primary !shadow-[3px_4px_10px_rgba(79,70,229,0.35)]'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
            title="Ventas & Onzas"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Droplets className={`w-4 h-4 shrink-0 ${posTab === 'ventas' ? 'text-white' : 'text-cyan-500'}`} />
              {isSidebarExpanded && (
                <span className="truncate animate-in fade-in duration-150">Ventas & Onzas</span>
              )}
            </div>
            {isSidebarExpanded && (
              <span className={`clay-badge text-[10px] font-mono font-bold px-1.5 py-0.5 shrink-0 ${
                posTab === 'ventas' ? 'bg-white text-indigo-900' : 'bg-indigo-100 text-indigo-800'
              }`}>
                {totalOnzasVendidas} Oz
              </span>
            )}
          </button>

          {/* 6. Ecommerce */}
          <button
            type="button"
            onClick={() => setPosTab('ecommerce')}
            className={`w-full flex items-center ${isSidebarExpanded ? 'justify-between px-3 py-2.5' : 'justify-center p-2.5'} rounded-xl text-xs font-bold transition-all relative ${
              posTab === 'ecommerce'
                ? 'clay-btn-primary !shadow-[3px_4px_10px_rgba(79,70,229,0.35)]'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
            title="Ecommerce"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <ShoppingBag className={`w-4 h-4 shrink-0 ${posTab === 'ecommerce' ? 'text-white' : 'text-violet-600'}`} />
              {isSidebarExpanded && (
                <span className="truncate animate-in fade-in duration-150">Ecommerce</span>
              )}
            </div>
          </button>

          {/* 7. Domicilio */}
          <button
            type="button"
            onClick={() => setPosTab('domicilio')}
            className={`w-full flex items-center ${isSidebarExpanded ? 'justify-between px-3 py-2.5' : 'justify-center p-2.5'} rounded-xl text-xs font-bold transition-all relative ${
              posTab === 'domicilio'
                ? 'clay-btn-primary !shadow-[3px_4px_10px_rgba(79,70,229,0.35)]'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
            title="Domicilio"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Truck className={`w-4 h-4 shrink-0 ${posTab === 'domicilio' ? 'text-white' : 'text-blue-500'}`} />
              {isSidebarExpanded && (
                <span className="truncate animate-in fade-in duration-150">Domicilio</span>
              )}
            </div>
          </button>

          {/* 8. Tareas */}
          <button
            type="button"
            onClick={() => setPosTab('tareas')}
            className={`w-full flex items-center ${isSidebarExpanded ? 'justify-between px-3 py-2.5' : 'justify-center p-2.5'} rounded-xl text-xs font-bold transition-all relative ${
              posTab === 'tareas'
                ? 'clay-btn-primary !shadow-[3px_4px_10px_rgba(79,70,229,0.35)]'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
            title="Panel de Tareas"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="relative shrink-0 flex items-center justify-center">
                <ClipboardList className={`w-4 h-4 ${posTab === 'tareas' ? 'text-white' : 'text-rose-500'}`} />
                {!isSidebarExpanded && tareasCount > 0 && (
                  <span className="absolute -top-2 -right-2 min-w-[16px] h-4 px-1 bg-rose-600 text-white rounded-full text-[9px] font-black flex items-center justify-center shadow-xs">
                    {tareasCount}
                  </span>
                )}
              </div>
              {isSidebarExpanded && (
                <span className="truncate animate-in fade-in duration-150">Tareas</span>
              )}
            </div>
            {isSidebarExpanded && (
              tareasCount > 0 ? (
                <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-full shrink-0 ${
                  posTab === 'tareas' ? 'bg-white text-indigo-900' : 'bg-rose-100 text-rose-800'
                }`}>
                  {tareasCount} pend.
                </span>
              ) : (
                <span className="text-[10px] text-slate-400 font-mono shrink-0">0</span>
              )
            )}
          </button>

          {/* Indicador de Ventas Offline en Cola */}
          {offlineQueueCount > 0 && (
            <button
              type="button"
              disabled={isSyncingOffline}
              onClick={onFlushOfflineQueue}
              className={`w-full flex items-center ${isSidebarExpanded ? 'justify-between px-3 py-2' : 'justify-center p-2'} rounded-xl text-[11px] font-bold bg-amber-50 border border-amber-200 text-amber-800 hover:bg-amber-100 transition-all shadow-xs disabled:opacity-60 cursor-pointer`}
              title="Ventas guardadas localmente. Clic para forzar sincronización con Supabase"
            >
              <div className="flex items-center gap-2 min-w-0">
                <RotateCw className={`w-3.5 h-3.5 text-amber-600 shrink-0 ${isSyncingOffline ? 'animate-spin' : ''}`} />
                {isSidebarExpanded && (
                  <span className="truncate">
                    {isSyncingOffline
                      ? 'Sincronizando...'
                      : `${offlineQueueCount} venta${offlineQueueCount > 1 ? 's' : ''} offline`}
                  </span>
                )}
              </div>
              {isSidebarExpanded && (
                <span className="text-[9px] bg-amber-200 text-amber-900 px-1.5 py-0.5 rounded font-mono font-bold shrink-0">
                  {isSyncingOffline ? 'En proceso' : 'Sincronizar'}
                </span>
              )}
            </button>
          )}
        </div>

        {/* Resumen del Día */}
        {isSidebarExpanded ? (
          <div className="clay-card p-3 bg-gradient-to-br from-indigo-50/60 to-purple-50/40 border border-indigo-100/80 text-xs space-y-2 animate-in fade-in duration-150">
            <div className="flex items-center justify-between">
              <span className="font-black text-indigo-950 text-[11px] flex items-center gap-1">
                <Droplets className="w-3.5 h-3.5 text-indigo-600" />
                <span>Onzas Hoy:</span>
              </span>
              <span className="font-mono font-black text-xs text-indigo-700 bg-white px-2 py-0.5 rounded border border-indigo-200">
                {totalOnzasVendidas} Oz
              </span>
            </div>

            <div className="flex items-center justify-between pt-1 border-t border-indigo-100/60 text-slate-600 text-[11px]">
              <span>Total Cobrado:</span>
              <strong className="font-mono text-slate-800">${totalMontoVentas.toFixed(2)}</strong>
            </div>

            <div className="flex items-center justify-between text-slate-600 text-[11px]">
              <span>Listos Ventanilla:</span>
              <strong className={`font-mono ${readyInWindowCount > 0 ? 'text-emerald-700 font-black' : 'text-slate-800'}`}>
                {readyInWindowCount}
              </strong>
            </div>

            <div className="flex items-center justify-between text-slate-600 text-[11px]">
              <span>Comprobantes:</span>
              <strong className="font-mono text-slate-800">{salesCount}</strong>
            </div>
          </div>
        ) : (
          <div 
            className="clay-card p-2 flex flex-col items-center justify-center text-center gap-1 cursor-pointer hover:bg-indigo-50/70 transition-colors"
            title={`Resumen Hoy:\n• ${totalOnzasVendidas} Oz vendidas\n• $${totalMontoVentas.toFixed(2)} total cobrado\n• ${readyInWindowCount} listos en ventanilla\n• ${salesCount} comprobantes`}
          >
            <Droplets className="w-4 h-4 text-indigo-600" />
            <span className="text-[9px] font-mono font-black text-indigo-700 leading-none">
              {totalOnzasVendidas}
            </span>
            <span className="text-[8px] text-slate-400 font-bold uppercase leading-none">
              Oz
            </span>
          </div>
        )}

      </div>
    </aside>
  </>
);
};
