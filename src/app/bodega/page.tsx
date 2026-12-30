'use client';

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import Link from 'next/link';
import { 
  Box, 
  Store,
  CheckCircle2, 
  Clock, 
  Droplets, 
  Search, 
  AlertCircle,
  Sparkles,
  ArrowRight,
  Printer,
  RotateCcw,
  RefreshCw,
  Package,
  Truck,
  MapPin,
  Layers,
  Tag,
  Filter,
  ArrowDownToLine,
  FileCheck,
  ClipboardCheck,
  Check,
  AlertTriangle,
  FileText,
  User,
  Phone,
  PlusCircle,
  ExternalLink,
  Volume2,
  VolumeX,
  Radio,
  ShoppingBag,
  ZoomIn,
  ChevronDown,
  ChevronUp,
  X
} from 'lucide-react';
import EcommerceOrdersPanel from './EcommerceOrdersPanel';
import PosDomicilioPanel from '@/components/pos/PosDomicilioPanel';
import { 
  SaleRecord, 
  ProductItem, 
  PERFUME_CATEGORIES, 
  DATA_VERSION,
  getStoredProducts, 
  saveStoredProducts,
  saveStoredSales,
  getOrderPaymentDisplayInfo
} from '@/lib/store';
import { 
  PurchaseRecord, 
  getStoredPurchases, 
  saveStoredPurchases, 
  applyBodegaReceptionToProducts 
} from '@/lib/purchases';
import { getActiveUser, UserAccount, getStaffToken } from '@/lib/auth';
import { supabase, broadcastOrderSync } from '@/lib/supabaseClient';
import { getOfflineSalesQueue } from '@/lib/offlineSync';
import { getOriginalFragranceInfo, parseKitOrderItem, resolveBottleImageInfo } from '@/lib/perfumeNames';
import { printDispatchTicketPdf, downloadDispatchTicketPdf } from '@/lib/thermalTicketPdf';
import { TransferReceiptButton } from '@/components/common/TransferReceiptModal';
import { extractTransferReceiptUrl } from '@/lib/bankAccounts';
import EnvasarKgModal from '@/components/inventory/EnvasarKgModal';

// Singleton para el AudioContext
let globalAudioCtx: AudioContext | null = null;

function initGlobalAudio() {
  if (typeof window === 'undefined') return;
  try {
    if (!globalAudioCtx) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) globalAudioCtx = new AudioCtx();
    }
    if (globalAudioCtx && globalAudioCtx.state === 'suspended') {
      globalAudioCtx.resume();
    }
    // Despertar TTS silenciosamente para cargar las voces
    if (window.speechSynthesis) {
      const u = new SpeechSynthesisUtterance('');
      u.volume = 0;
      window.speechSynthesis.speak(u);
      window.speechSynthesis.getVoices();
    }
  } catch (err) {
    console.warn('No se pudo inicializar el audio', err);
  }
}

// Sonido sintético y Voz TTS (Text-to-Speech) para notificar comandas detalladas
function playNewOrderChime(orderDetails?: string) {
  try {
    if (globalAudioCtx) {
      if (globalAudioCtx.state === 'suspended') globalAudioCtx.resume();
      const now = globalAudioCtx.currentTime;
      const osc = globalAudioCtx.createOscillator();
      const gainNode = globalAudioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880.00, now);
      gainNode.gain.setValueAtTime(0, now);
      gainNode.gain.linearRampToValueAtTime(0.3, now + 0.02);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      osc.frequency.setValueAtTime(1108.73, now + 0.15);
      gainNode.gain.setValueAtTime(0, now + 0.15);
      gainNode.gain.linearRampToValueAtTime(0.3, now + 0.17);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
      osc.connect(gainNode);
      gainNode.connect(globalAudioCtx.destination);
      osc.start(now);
      osc.stop(now + 1.5);
    }

    if (orderDetails && typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(orderDetails);
      utterance.lang = 'es-US';
      utterance.rate = 0.85;
      utterance.pitch = 0.95;
      
      const voices = window.speechSynthesis.getVoices();
      const spanishVoices = voices.filter(v => v.lang.startsWith('es'));
      const maleVoice = spanishVoices.find(v => v.name.toLowerCase().includes('google') || v.name.toLowerCase().includes('pablo') || v.name.toLowerCase().includes('diego') || v.name.toLowerCase().includes('male'));
      if (maleVoice) utterance.voice = maleVoice;
      else if (spanishVoices.length > 0) utterance.voice = spanishVoices[0];
      
      setTimeout(() => {
        window.speechSynthesis.speak(utterance);
      }, 500);
    }
  } catch (err) {
    console.error('Error reproduciendo sonido/voz de campanilla:', err);
  }
}

type BodegaTab = 'por_preparar' | 'listos' | 'entregados' | 'inventario' | 'ingreso_compras' | 'ecommerce' | 'domicilio';

export default function BodegaPage() {
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [bodegaTab, setBodegaTab] = useState<BodegaTab>('por_preparar');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Estados de Sincronización en Tiempo Real
  const [isSyncing, setIsSyncing] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [lastSyncTime, setLastSyncTime] = useState<Date>(new Date());
  const knownOrderIdsRef = useRef<Set<string>>(new Set());
  const isFirstLoadRef = useRef(true);
  const isFetchingOrdersRef = useRef(false);
  const pendingRefetchRef = useRef(false);

  // 1. Ventas / Comandas
  const [sales, setSales] = useState<SaleRecord[]>(() => {
    if (typeof window !== 'undefined') {
      const currentVersion = localStorage.getItem('kodelocal_data_version');
      if (currentVersion && currentVersion !== DATA_VERSION && currentVersion !== '2026_zero_stock_v3') return [];
      const saved = localStorage.getItem('kodelocal_sales');
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) return parsed;
        } catch (e) {}
      }
    }
    return [];
  });

  // 2. Inventario Físico (Catálogo de productos con puestos en estantería)
  const [products, setProducts] = useState<ProductItem[]>(() => getStoredProducts());
  const [stockSearch, setStockSearch] = useState('');
  const [selectedStockCategory, setSelectedStockCategory] = useState('Todos');
  const [stockFilterType, setStockFilterType] = useState<'ALL' | 'IN_STOCK' | 'OUT_OF_STOCK' | 'IN_GARRAFA'>('ALL');

  // 3. Compras registradas en el sistema (para recepción y confrontación en Bodega)
  const [purchases, setPurchases] = useState<PurchaseRecord[]>(() => getStoredPurchases());
  const [comprasSubTab, setComprasSubTab] = useState<'pendientes' | 'historial'>('pendientes');
  
  // Estado para la confrontación activa de una compra
  const [activeConfrontationPurchase, setActiveConfrontationPurchase] = useState<PurchaseRecord | null>(null);
  const [receivedQuantities, setReceivedQuantities] = useState<Record<string, number>>({});
  const [inspectedItems, setInspectedItems] = useState<Record<string, boolean>>({});
  const [receptionNotes, setReceptionNotes] = useState<string>('');
  const [receivedByPerson, setReceivedByPerson] = useState<string>('');

  // Estados de control de comandas
  const [searchQuery, setSearchQuery] = useState('');
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});
  const [expandedOrderIds, setExpandedOrderIds] = useState<Record<string, boolean>>({});
  const [ticketPrintedAt, setTicketPrintedAt] = useState<Record<string, number>>(() => {
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem('kodelocal_bodega_ticket_printed_at');
        if (raw) return JSON.parse(raw);
      } catch (_) {}
    }
    return {};
  });
  const [orderFirstSeenAt, setOrderFirstSeenAt] = useState<Record<string, number>>(() => {
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem('kodelocal_bodega_first_seen_at');
        if (raw) return JSON.parse(raw);
      } catch (_) {}
    }
    return {};
  });
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [zoomedBottle, setZoomedBottle] = useState<{ imageUrl: string; name: string; puesto?: string } | null>(null);
  const [envasarProduct, setEnvasarProduct] = useState<ProductItem | null>(null);
  const [isEnvasarModalOpen, setIsEnvasarModalOpen] = useState<boolean>(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const pendingOrders = sales.filter(s => s.status === 'PENDING_PREPARATION' || !s.status);
    if (pendingOrders.length === 0) return;
    setOrderFirstSeenAt(prev => {
      let changed = false;
      const next = { ...prev };
      const now = Date.now();
      for (const ord of pendingOrders) {
        if (ord.id && !next[ord.id]) {
          next[ord.id] = now;
          changed = true;
        }
        if (ord.saleNumber && !next[ord.saleNumber]) {
          next[ord.saleNumber] = now;
          changed = true;
        }
      }
      if (changed && typeof window !== 'undefined') {
        try {
          localStorage.setItem('kodelocal_bodega_first_seen_at', JSON.stringify(next));
        } catch (_) {}
      }
      return changed ? next : prev;
    });
  }, [sales]);

  const handlePrintOrderTicket = useCallback((order: SaleRecord) => {
    const ts = Date.now();
    setTicketPrintedAt(prev => {
      const next = {
        ...prev,
        ...(order.id ? { [order.id]: ts } : {}),
        ...(order.saleNumber ? { [order.saleNumber]: ts } : {}),
      };
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem('kodelocal_bodega_ticket_printed_at', JSON.stringify(next));
        } catch (_) {}
      }
      return next;
    });
    setNowMs(ts);
    printDispatchTicketPdf(order, products);
  }, [products]);

  const toggleOrderExpanded = useCallback((orderId: string) => {
    setExpandedOrderIds(prev => ({ ...prev, [orderId]: !prev[orderId] }));
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  }, []);

  // Cargar usuario activo y registrar listeners de sincronización local
  useEffect(() => {
    const user = getActiveUser();
    setCurrentUser(user);
    setReceivedByPerson(user?.name || 'Bodeguero en Turno');

    const handleProductsUpdate = () => {
      setProducts(getStoredProducts());
    };
    const handlePurchasesUpdate = () => {
      setPurchases(getStoredPurchases());
    };
    const handleSalesUpdate = () => {
      const saved = localStorage.getItem('kodelocal_sales');
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) setSales(parsed);
        } catch (err) {}
      }
    };
    const handleStorageUpdate = (e: StorageEvent) => {
      if (e.key === 'kodelocal_products') setProducts(getStoredProducts());
      if (e.key === 'kodelocal_purchases') setPurchases(getStoredPurchases());
      if (e.key === 'kodelocal_sales') {
        try {
          if (e.newValue) {
            const parsed = JSON.parse(e.newValue);
            if (Array.isArray(parsed)) setSales(parsed);
          }
        } catch (err) {}
      }
    };

    const handleFirstPointerDown = () => {
      initGlobalAudio();
    };

    window.addEventListener('pointerdown', handleFirstPointerDown, { once: true, passive: true });
    window.addEventListener('kodelocal_products_updated', handleProductsUpdate);
    window.addEventListener('kodelocal_purchases_updated', handlePurchasesUpdate);
    window.addEventListener('kodelocal_sales_updated', handleSalesUpdate);
    window.addEventListener('storage', handleStorageUpdate);

    return () => {
      window.removeEventListener('pointerdown', handleFirstPointerDown);
      window.removeEventListener('kodelocal_products_updated', handleProductsUpdate);
      window.removeEventListener('kodelocal_purchases_updated', handlePurchasesUpdate);
      window.removeEventListener('kodelocal_sales_updated', handleSalesUpdate);
      window.removeEventListener('storage', handleStorageUpdate);
    };
  }, []);

  // Guardar ventas al cambiar (compacto y protegido contra QuotaExceededError)
  useEffect(() => {
    saveStoredSales(sales);
  }, [sales]);

  // Sincronizar catálogo y compras de Supabase
  useEffect(() => {
    fetch('/api/products')
      .then(res => res.json())
      .then(data => {
        if (data.success && Array.isArray(data.products) && data.products.length > 0) {
          setProducts(data.products);
          saveStoredProducts(data.products);
        }
      })
      .catch(err => console.error('Error sincronizando productos con Supabase en Bodega:', err));

    fetch('/api/purchases')
      .then(res => res.json())
      .then(data => {
        if (data.success && Array.isArray(data.purchases)) {
          setPurchases(data.purchases);
        }
      })
      .catch(err => console.error('Error sincronizando compras con Supabase en Bodega:', err));
  }, []);

  // Función de consulta y sincronización de pedidos web (Ecommerce) y comandas POS
  const fetchEcommerceOrders = useCallback(async (options?: { silent?: boolean }) => {
    if (isFetchingOrdersRef.current) {
      pendingRefetchRef.current = true;
      return;
    }
    isFetchingOrdersRef.current = true;
    const isSilent = Boolean(options?.silent && !isFirstLoadRef.current);

    try {
      if (!isSilent) {
        setIsSyncing(true);
      }
      let staffToken = await getStaffToken();
      const skipParam = isSilent ? 'skipC807Sync=1' : '';
      const ecoUrl = skipParam ? `/api/ecommerce/orders?${skipParam}` : '/api/ecommerce/orders';
      const salesUrl = skipParam ? `/api/sales?limit=100&${skipParam}` : '/api/sales?limit=100';

      // Peticiones en paralelo para reducir la latencia a la mitad
      const [ecoOutcome, salesOutcome] = await Promise.allSettled([
        fetch(ecoUrl, {
          headers: {
            ...(staffToken ? { 'x-staff-token': staffToken } : {}),
          },
        }),
        fetch(salesUrl, {
          headers: {
            ...(staffToken ? { 'x-staff-token': staffToken } : {}),
          },
        }),
      ]);

      let res = ecoOutcome.status === 'fulfilled' ? ecoOutcome.value : null;
      let salesRes = salesOutcome.status === 'fulfilled' ? salesOutcome.value : null;

      if (res && res.status === 401 && typeof window !== 'undefined') {
        sessionStorage.removeItem('kodelocal_staff_token');
        staffToken = await getStaffToken();
        const [retryEco, retrySales] = await Promise.allSettled([
          fetch(ecoUrl, {
            headers: {
              ...(staffToken ? { 'x-staff-token': staffToken } : {}),
            },
          }),
          fetch(salesUrl, {
            headers: {
              ...(staffToken ? { 'x-staff-token': staffToken } : {}),
            },
          }),
        ]);
        res = retryEco.status === 'fulfilled' ? retryEco.value : null;
        salesRes = retrySales.status === 'fulfilled' ? retrySales.value : null;
      }

      const data = res ? await res.json().catch(() => ({ success: false })) : { success: false };
      if (data.success && Array.isArray(data.orders)) {
        // Solo enviar a preparación en bodega pedidos con pago confirmado (autorización de Wompi)
        // o transferencias válidas. Descartar órdenes canceladas e intentos de tarjeta no pagados.
        const validOrders = data.orders.filter((o: any) => {
          if (o.orderStatus === 'CANCELADO') return false;
          if (o.paymentMethod === 'CARD' && o.paymentStatus !== 'COMPLETED') return false;
          return true;
        });

        const webSales: SaleRecord[] = validOrders.map((o: any) => ({
          id: o.id,
          saleNumber: o.orderNumber,
          orderNumber: o.orderNumber,
          createdAt: o.createdAt,
          readyAt: o.readyAt || (o.orderStatus === 'EN_RUTA' ? o.updatedAt : undefined),
          channel: 'ONLINE',
          total: Number(o.total || 0),
          subtotal: Number(o.subtotal || 0),
          ivaTotal: 0,
          shippingCost: Number(o.shippingCost || 0),
          paymentMethod: o.paymentMethod || 'CARD',
          paymentStatus: o.paymentStatus || 'PENDING',
          tipoComprobante: o.sale?.tipoComprobante || (o.notes?.includes('Doc: 03') || o.customer?.nrc ? '03' : o.notes?.includes('Doc: TICKET') ? 'TICKET' : '01'),
          notes: o.notes || undefined,
          transferReceiptUrl: o.transferReceiptUrl || extractTransferReceiptUrl(o) || undefined,
          deliveryNotes: o.deliveryReference ? `Entrega: ${o.shippingAddress} (Ref: ${o.deliveryReference})` : `Entrega: ${o.shippingAddress}`,
          status:
            o.orderStatus === 'ENTREGADO' ||
            Boolean(o.sale?.dteDocuments?.length) ||
            /\[Cobrado en Caja POS|\[Despachado a Logística/i.test(o.notes || '')
              ? 'COMPLETED'
              : o.orderStatus === 'EN_RUTA' || Boolean(o.readyAt) || Boolean(o.trackingNumber)
              ? 'READY_AT_WINDOW'
              : 'PENDING_PREPARATION',
          vendedor: 'Tienda Online (aromaniaksv.com)',
          cliente: {
            nombre: o.customerName,
            telefono: o.customerPhone || o.customer?.phone || undefined,
            correo: o.customerEmail || o.customer?.email || undefined,
            direccion: `${o.shippingAddress}, ${o.municipality}, ${o.department}`,
          },
          items: [
            ...(Array.isArray(o.items) ? o.items : []).map((it: any) => {
              const prod = it.product || products.find((p: any) => p.id === it.productId || p.sku === it.productId);
              const origInfo = getOriginalFragranceInfo({ ...it, product: prod }, products);
              const kitParsed = parseKitOrderItem({ ...it, product: prod }, products);
              const rawProdName = String(it.productName || '').trim();
              const rawPres = String(it.presentation || '').trim();
              const alreadyHasPres = rawPres && rawProdName.toLowerCase().includes(`(${rawPres.toLowerCase()})`);
              return {
                productId: it.productId,
                name: kitParsed
                  ? `Arma tu propio perfume: ${kitParsed.fragranceName}`
                  : rawPres && !alreadyHasPres
                  ? `${rawProdName} (${rawPres})`
                  : rawProdName,
                presentation: it.presentation,
                quantity: it.quantity,
                price: Number(it.unitPrice || 0),
                total: Number(it.total || 0),
                unit: it.presentation,
                puesto: kitParsed?.essencePuesto || it.product?.puesto || prod?.puesto || 'A1',
                originalName: kitParsed?.originalName || origInfo?.originalName || it.inspiredBy || undefined,
                inspiredBy: kitParsed?.originalName || origInfo?.originalName || it.inspiredBy || undefined,
                brand: kitParsed?.brand || origInfo?.brand || prod?.brand || undefined,
                product: prod || it.product || undefined,
              };
            }),
            ...(Number(o.shippingCost || 0) > 0 &&
            !(o.items || []).some(
              (it: any) =>
                it.productId === 'ENVIO-DOM' ||
                String(it.productName || it.name || '').toLowerCase().includes('envío a domicilio')
            )
              ? [
                  {
                    productId: 'ENVIO-DOM',
                    name: 'Envío a Domicilio',
                    presentation: 'Servicio',
                    quantity: 1,
                    price: Number(o.shippingCost),
                    total: Number(o.shippingCost),
                    unit: 'Servicio',
                    puesto: 'LOG',
                    product: products.find((p: any) => p.id === 'ENVIO-DOM' || p.sku === 'ENVIO-DOM'),
                  },
                ]
              : []),
          ]
        }));

        // Procesar también ventas y comandas de mostrador descargadas en paralelo
        let posSales: SaleRecord[] = [];
        let posLoaded = false;
        try {
          const salesData = salesRes ? await salesRes.json() : { success: false };
          if (salesData.success && Array.isArray(salesData.sales)) {
            posLoaded = true;
            posSales = salesData.sales
              .filter((s: any) => s.channel === 'POS' || s.orderStatus === 'PENDING_PREPARATION' || s.orderStatus === 'READY_AT_WINDOW')
              .map((s: any) => {
                let pNotes: any = null;
                if (s.notes && s.notes.trim().startsWith('{')) {
                  try {
                    const lastBrace = s.notes.lastIndexOf('}');
                    const jsonPart = lastBrace !== -1 ? s.notes.slice(0, lastBrace + 1) : s.notes;
                    pNotes = JSON.parse(jsonPart);
                  } catch (_) {}
                }
                const resolvedTipo = s.tipoComprobante && s.tipoComprobante !== 'TICKET'
                  ? s.tipoComprobante
                  : (pNotes?.tipoComprobante || (s.customer?.nrc || pNotes?.cliente?.nrc ? '03' : '01'));

                const isCancelledSale = ['CANCELLED', 'CANCELADO', 'ANULADA'].includes(String(s.orderStatus || '').toUpperCase());
                const hasProcessedDte = s.dteDocument?.estado === 'PROCESADO' && !isCancelledSale;
                const envioItemInSale = (s.items || []).find(
                  (it: any) =>
                    it.productId === 'ENVIO-DOM' ||
                    String(it.productName || it.name || '').toLowerCase().includes('envío a domicilio')
                );
                const hasEnvioItem = Boolean(envioItemInSale);
                const resolvedPosShippingCost = envioItemInSale
                  ? Number(envioItemInSale.total || envioItemInSale.unitPrice || 2.9)
                  : Number(s.shippingCost || 0);
                const isDomicilioOrder = Boolean(
                  pNotes?.isDomicilio ||
                    pNotes?.domicilio?.isDomicilio ||
                    hasEnvioItem ||
                    resolvedPosShippingCost > 0 ||
                    (Array.isArray(s.shipments) && s.shipments.length > 0)
                );

                return {
                  id: s.id,
                  saleNumber: s.saleNumber,
                  orderNumber: s.saleNumber,
                  createdAt: s.createdAt,
                  readyAt: s.readyAt || (s.orderStatus === 'READY_AT_WINDOW' ? s.updatedAt : undefined),
                  channel: 'POS',
                  total: Number(s.total || 0),
                  subtotal: Number(s.subtotal || 0),
                  ivaTotal: Number(s.ivaTotal || 0),
                  shippingCost: resolvedPosShippingCost,
                  tipoComprobante: resolvedTipo,
                  paymentMethod: s.paymentMethod || 'CASH',
                  paymentStatus: hasProcessedDte
                    ? 'COMPLETED'
                    : (s.paymentStatus || (s.orderStatus === 'PENDING_PREPARATION' || s.orderStatus === 'READY_AT_WINDOW' ? 'PENDING' : 'COMPLETED')),
                  notes: s.notes || undefined,
                  transferReceiptUrl: pNotes?.transferReceiptUrl || extractTransferReceiptUrl(s) || undefined,
                  deliveryNotes: isDomicilioOrder && pNotes?.domicilio?.shippingAddress
                    ? `Entrega: ${pNotes.domicilio.shippingAddress}, ${pNotes.domicilio.municipality || ''}, ${pNotes.domicilio.department || ''}${pNotes.domicilio.deliveryReference ? ` (Ref: ${pNotes.domicilio.deliveryReference})` : ''}`
                    : undefined,
                  isDomicilio: isDomicilioOrder,
                  domicilio: pNotes?.domicilio || undefined,
                  status: hasProcessedDte ? 'COMPLETED' : (s.orderStatus || 'COMPLETED'),
                  vendedor: s.sellerName || s.cashierName || 'Vendedora Mostrador',
                  cliente: {
                    id: s.customerId || s.customer?.id || pNotes?.cliente?.id,
                    nombre: s.customer?.name || pNotes?.cliente?.nombre || pNotes?.domicilio?.customerName || 'Consumidor Final',
                    numDocumento: s.customer?.documentNum || pNotes?.cliente?.numDocumento || undefined,
                    nrc: s.customer?.nrc || pNotes?.cliente?.nrc || undefined,
                    telefono: s.customer?.phone || pNotes?.cliente?.telefono || pNotes?.domicilio?.customerPhone || undefined,
                    correo: s.customer?.email || pNotes?.cliente?.correo || pNotes?.domicilio?.customerEmail || undefined,
                    direccion: s.customer?.address || pNotes?.cliente?.direccion || pNotes?.domicilio?.shippingAddress || undefined,
                  },
                  items: [
                    ...(s.items || []).map((it: any) => {
                      const prod = it.product || products.find((p: any) => p.id === it.productId || p.sku === it.productId);
                      const origInfo = getOriginalFragranceInfo({ ...it, product: prod }, products);
                      return {
                        productId: it.productId,
                        name: it.productName || it.name,
                        quantity: it.quantity,
                        price: Number(it.unitPrice || 0),
                        total: Number(it.total || 0),
                        unit:
                          it.unit && !(String(it.productName || it.name || '').toLowerCase().includes('litro') && it.unit === '½ Onza')
                            ? it.unit
                            : (String(it.productName || it.name || '').toLowerCase().includes('½ oz') || String(it.productName || it.name || '').toLowerCase().includes('media onza')
                                ? '½ Onza'
                                : (prod?.unit || 'Unidad')),
                        puesto: it.puesto || prod?.puesto || 'A1',
                        originalName: origInfo?.originalName || undefined,
                        inspiredBy: origInfo?.originalName || undefined,
                        brand: origInfo?.brand || prod?.brand || undefined,
                        product: prod,
                      };
                    }),
                    ...(!hasEnvioItem && resolvedPosShippingCost > 0
                      ? [
                          {
                            productId: 'ENVIO-DOM',
                            name: 'Envío a Domicilio',
                            quantity: 1,
                            price: resolvedPosShippingCost,
                            total: resolvedPosShippingCost,
                            unit: 'Servicio',
                            puesto: 'LOG',
                            product: products.find((p: any) => p.id === 'ENVIO-DOM' || p.sku === 'ENVIO-DOM'),
                          },
                        ]
                      : []),
                  ]
                };
              });
          }
        } catch (_) {}

        // Detección de nuevos pedidos (tanto Web como Comandas POS Mostrador) para alerta sonora y visual inmediata
        const allPendingOrders = [
          ...webSales.filter(s => s.status === 'PENDING_PREPARATION'),
          ...posSales.filter(s => s.status === 'PENDING_PREPARATION'),
        ];
        if (!isFirstLoadRef.current) {
          const newOrders = allPendingOrders.filter(
            s => !knownOrderIdsRef.current.has(s.saleNumber || s.id) && !knownOrderIdsRef.current.has(s.id)
          );
          if (newOrders.length > 0) {
            const first = newOrders[0];
            const clientName = first.cliente?.nombre || (first as any).customerName || 'Cliente';

            let speechText = `Nuevo pedido, cliente ${clientName}. Lléva: `;
            if (first.items && first.items.length > 0) {
              const itemTexts = first.items.map((it: any) => {
                const orig = getOriginalFragranceInfo(it, products);
                const origDesc = orig?.originalName ? `, original ${orig.originalName}` : '';
                return `${it.quantity} ${it.unit === 'Onza' ? (it.quantity === 1 ? 'onza' : 'onzas') : 'unidades'} de ${it.name}${origDesc}, en el estante ${it.puesto || 'A1'}`;
              });
              speechText += itemTexts.join(', y ');
            } else {
              speechText += 'varios productos, revisar pantalla.';
            }

            if (soundEnabled) playNewOrderChime(speechText);

            const notificationTitle = `Nueva comanda #${first.saleNumber}`;
            const notificationBody = `Cliente: ${clientName} - ${first.items?.length || 0} productos`;

            showToast(`🔔 ${notificationTitle}`);

            if ('Notification' in window && Notification.permission === 'granted') {
              new Notification(notificationTitle, { body: notificationBody, icon: '/icon.png' });
            }
          }
        }
        isFirstLoadRef.current = false;
        const nextKnown = new Set<string>();
        webSales.forEach(s => {
          if (s.id) nextKnown.add(s.id);
          if (s.saleNumber) nextKnown.add(s.saleNumber);
        });
        posSales.forEach(s => {
          if (s.id) nextKnown.add(s.id);
          if (s.saleNumber) nextKnown.add(s.saleNumber);
        });
        knownOrderIdsRef.current = nextKnown;
        setLastSyncTime(new Date());

        setSales(prev => {
          const queuedNumbers = new Set(getOfflineSalesQueue().map(q => q.saleNumber));
          const localNonWeb = prev.filter(s => {
            if (s.channel === 'ONLINE' || webSales.some(w => w.saleNumber === s.saleNumber)) return false;
            if (!posLoaded) return true;
            if (posSales.some(p => p.saleNumber === s.saleNumber)) return true;
            // Comanda local ausente en BD: solo se conserva si es reciente o sigue en la cola offline
            const isComanda = s.status === 'PENDING_PREPARATION' || s.status === 'READY_AT_WINDOW';
            const isFresh = Date.now() - new Date(s.createdAt).getTime() < 30 * 60 * 1000;
            return !isComanda || isFresh || queuedNumbers.has(s.saleNumber);
          });
          const mergedMap = new Map<string, SaleRecord>();
          localNonWeb.forEach(s => mergedMap.set(s.saleNumber || s.id, s));
          posSales.forEach(s => {
            const key = s.saleNumber || s.id;
            const prevLocal = mergedMap.get(key);
            const mergedSale: SaleRecord = {
              ...s,
              readyAt: s.readyAt || prevLocal?.readyAt,
            };
            if (prevLocal?.cliente?.nombre && prevLocal.cliente.nombre !== 'Consumidor Final' && (!s.cliente?.nombre || s.cliente.nombre === 'Consumidor Final')) {
              mergedMap.set(key, { ...mergedSale, cliente: prevLocal.cliente });
            } else if (prevLocal?.cliente?.telefono && !s.cliente?.telefono) {
              mergedMap.set(key, {
                ...mergedSale,
                cliente: { ...(s.cliente || { nombre: 'Consumidor Final' }), telefono: prevLocal.cliente.telefono },
              });
            } else {
              mergedMap.set(key, mergedSale);
            }
          });
          webSales.forEach(s => {
            const key = s.saleNumber || s.id;
            const prevLocal = prev.find(p => (p.saleNumber || p.id) === key);
            mergedMap.set(key, {
              ...s,
              readyAt: s.readyAt || prevLocal?.readyAt,
            });
          });
          const merged = Array.from(mergedMap.values());
          return merged;
        });
      }
    } catch (err) {
      console.error('Error sincronizando pedidos ecommerce en Bodega:', err);
    } finally {
      isFetchingOrdersRef.current = false;
      if (!isSilent) {
        setIsSyncing(false);
      }
      if (pendingRefetchRef.current) {
        pendingRefetchRef.current = false;
        fetchEcommerceOrders({ silent: true });
      }
    }
  }, [soundEnabled, showToast]);

  // SUSCRIPCIÓN EN TIEMPO REAL (Supabase WebSocket + Heartbeat inteligente en segundo plano)
  useEffect(() => {
    // 1. Carga inicial
    let lastBodegaSync = Date.now();
    let isRealtimeSub = false;
    fetchEcommerceOrders({ silent: false });

    // 2. Canal Supabase Realtime vía WebSocket instantáneo (pedidos web EcommerceOrder)
    const channelWeb = supabase
      .channel('bodega-ecommerce-realtime-channel')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'EcommerceOrder' },
        (payload) => {
          console.log('⚡ [Bodega Realtime] Evento de pedido web recibido:', payload.eventType);
          lastBodegaSync = Date.now();
          fetchEcommerceOrders({ silent: true });
        }
      )
      .subscribe((status) => {
        isRealtimeSub = status === 'SUBSCRIBED';
        if (status === 'SUBSCRIBED') {
          console.log('🟢 [Bodega Realtime] Conectado en vivo al canal de pedidos web');
        }
      });

    // 2.1 Canal Supabase Realtime para comandas y despachos desde mostrador/recepción (Sale)
    const channelSales = supabase
      .channel('bodega-pos-sales-channel')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'Sale' },
        (payload) => {
          console.log('⚡ [Bodega Realtime] Evento de comanda/despacho mostrador recibido:', payload.eventType);
          lastBodegaSync = Date.now();
          fetchEcommerceOrders({ silent: true });
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          isRealtimeSub = true;
          console.log('🟢 [Bodega Realtime] Conectado en vivo a despachos y comandas de recepción');
        }
      });

    // 2.2 Canal Broadcast directo entre POS y Bodega (0 latencia, no bloqueado por RLS)
    const channelBroadcast = supabase
      .channel('kodelocal-live-broadcast')
      .on('broadcast', { event: 'order_sync' }, () => {
        lastBodegaSync = Date.now();
        fetchEcommerceOrders({ silent: true });
      })
      .subscribe();

    // 3. Respaldo ligero cuando la pestaña de Bodega está activa y visible en pantalla (0 llamadas en pestañas ocultas)
    const intervalId = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      const elapsed = Date.now() - lastBodegaSync;
      if (elapsed >= 15000) {
        lastBodegaSync = Date.now();
        fetchEcommerceOrders({ silent: true });
      }
    }, 15000);

    // 4. Refresco inmediato al volver a la pestaña de Bodega si estuvo oculta más de 10 segundos
    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastBodegaSync > 10000) {
        lastBodegaSync = Date.now();
        fetchEcommerceOrders({ silent: true });
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      supabase.removeChannel(channelWeb);
      supabase.removeChannel(channelSales);
      supabase.removeChannel(channelBroadcast);
      clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [fetchEcommerceOrders]);


  // Checklist de preparación en comanda
  const handleToggleItemCheck = (orderId: string, itemIdx: number) => {
    const key = `${orderId}-${itemIdx}`;
    setCheckedItems(prev => ({ ...prev, [key]: !prev[key] }));
  };

  // Calcula el total real a cancelar por el cliente
  const resolveOrderTotal = (order: SaleRecord): number => {
    const explicit = Number(order.total || 0);
    if (explicit > 0) return explicit;
    const itemsSum = (order.items || []).reduce(
      (acc, it) => acc + (Number(it.total) || Number(it.price || 0) * Number(it.quantity || 1)),
      0
    );
    const hasEnvioInItems = (order.items || []).some(
      it => it.productId === 'ENVIO-DOM' || String(it.name || '').toLowerCase().includes('envío a domicilio')
    );
    return itemsSum + (hasEnvioInItems ? 0 : Number(order.shippingCost || 0));
  };

  // Cancelar pedido desde bodega
  const handleCancelOrder = async (orderId: string, channel?: 'POS' | 'ONLINE') => {
    if (!confirm('¿Estás seguro de cancelar esta comanda?')) return;
    
    const isWeb = channel === 'ONLINE';
    const staffToken = await getStaffToken();
    
    if (isWeb) {
      fetch('/api/ecommerce/orders', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(staffToken ? { 'x-staff-token': staffToken } : {}),
        },
        body: JSON.stringify({ orderId, orderStatus: 'CANCELADO', restock: true })
      }).catch(() => {});
    } else {
      try {
        const res = await fetch('/api/sales', {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            ...(staffToken ? { 'x-staff-token': staffToken } : {}),
          },
          body: JSON.stringify({
            id: orderId,
            saleNumber: sales.find(s => s.id === orderId)?.saleNumber,
            orderStatus: 'CANCELADO',
            expectedStatus: ['PENDING_PREPARATION', 'READY_AT_WINDOW'],
            restock: false,
          })
        });
        if (res.status === 409) {
          showToast('⚠️ Esta comanda ya cambió de estado en otro dispositivo (¿ya fue cobrada?). Actualizando...');
          fetchEcommerceOrders();
          return;
        }
      } catch (_) {}
    }

    setSales(prev => {
      const updated = prev.map(s => {
        if (s.id === orderId) {
          return { ...s, status: 'CANCELLED' as const };
        }
        return s;
      });
      saveStoredSales(updated, { emitEvent: true });
      return updated;
    });
    
    showToast('❌ Comanda cancelada.');
    broadcastOrderSync({ saleNumber: sales.find(s => s.id === orderId)?.saleNumber, source: 'bodega', action: 'cancelled' });
  };

  // Marcar pedido como listo para ventanilla
  const handleMarkAsReady = async (orderId: string) => {
    const readyAtIso = new Date().toISOString();
    // Si es pedido web, actualizar en Supabase
    const staffToken = await getStaffToken();
    fetch('/api/ecommerce/orders', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...(staffToken ? { 'x-staff-token': staffToken } : {}),
      },
      body: JSON.stringify({ orderId, orderStatus: 'EN_RUTA', readyAt: readyAtIso })
    }).catch(() => {});

    const targetSale = sales.find(s => s.id === orderId);
    if (!targetSale || targetSale.channel !== 'ONLINE') {
      try {
        const res = await fetch('/api/sales', {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            ...(staffToken ? { 'x-staff-token': staffToken } : {}),
          },
          body: JSON.stringify({
            id: orderId,
            saleNumber: targetSale?.saleNumber,
            orderStatus: 'READY_AT_WINDOW',
            readyAt: readyAtIso,
            expectedStatus: ['PENDING_PREPARATION'],
          })
        });
        if (res.status === 409) {
          showToast('⚠️ Esta comanda ya cambió de estado en otro dispositivo. Actualizando...');
          fetchEcommerceOrders();
          return;
        }
      } catch (_) {}
    }

    setSales(prev => {
      const updated = prev.map(s => {
        if (s.id === orderId) {
          return { ...s, status: 'READY_AT_WINDOW' as const, readyAt: readyAtIso };
        }
        return s;
      });
      saveStoredSales(updated, { emitEvent: true });
      return updated;
    });
    showToast('✅ Pedido preparado y enviado a Ventanilla / Despacho.');
    broadcastOrderSync({ saleNumber: targetSale?.saleNumber, source: 'bodega', action: 'ready_at_window' });
  };

  // Marcar pedido como entregado
  const handleMarkAsCompleted = async (orderId: string) => {
    // Si es pedido web, actualizar en Supabase
    const staffToken = await getStaffToken();
    fetch('/api/ecommerce/orders', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...(staffToken ? { 'x-staff-token': staffToken } : {}),
      },
      body: JSON.stringify({ orderId, orderStatus: 'ENTREGADO' })
    }).catch(() => {});

    setSales(prev => {
      const updated = prev.map(s => {
        if (s.id === orderId) {
          return { ...s, status: 'COMPLETED' as const };
        }
        return s;
      });
      saveStoredSales(updated, { emitEvent: true });
      return updated;
    });
    showToast('📦 Pedido entregado al cliente / repartidor.');
    broadcastOrderSync({ saleNumber: sales.find(s => s.id === orderId)?.saleNumber, source: 'bodega', action: 'completed' });
  };

  // Confirmar pago por transferencia bancaria para empezar a preparar o despachar
  const handleVerifyTransferPayment = async (order: SaleRecord) => {
    const totalVal = resolveOrderTotal(order);
    if (
      !confirm(
        `¿Confirmar que el cliente ${order.cliente?.nombre || 'Consumidor Final'} ya realizó la transferencia bancaria por $${totalVal.toFixed(2)} para el pedido #${order.saleNumber}?`
      )
    ) {
      return;
    }

    const staffToken = await getStaffToken();
    const isOnline = order.channel === 'ONLINE' || String(order.saleNumber || '').toUpperCase().startsWith('WEB-');

    try {
      if (isOnline) {
        await fetch('/api/ecommerce/orders', {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            ...(staffToken ? { 'x-staff-token': staffToken } : {}),
          },
          body: JSON.stringify({
            orderId: order.id,
            orderNumber: order.orderNumber || order.saleNumber,
            paymentStatus: 'COMPLETED',
          }),
        });
      } else {
        await fetch('/api/sales', {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            ...(staffToken ? { 'x-staff-token': staffToken } : {}),
          },
          body: JSON.stringify({
            id: order.id,
            saleNumber: order.saleNumber,
            paymentStatus: 'COMPLETED',
          }),
        });
      }
    } catch (err) {
      console.error('Error confirmando transferencia:', err);
    }

    setSales(prev => {
      const updated = prev.map(s => {
        if (s.id === order.id || (order.saleNumber && s.saleNumber === order.saleNumber)) {
          return { ...s, paymentStatus: 'COMPLETED' as const };
        }
        return s;
      });
      saveStoredSales(updated, { emitEvent: true });
      return updated;
    });

    showToast(`✅ Transferencia verificada para #${order.saleNumber}.`);
  };

  // Contadores para insignias y menú
  const pendingCount = sales.filter(s => s.status === 'PENDING_PREPARATION' || !s.status).length;
  const readyCount = sales.filter(s => s.status === 'READY_AT_WINDOW').length;
  const completedCount = sales.filter(s => s.status === 'COMPLETED').length;

  const pendingPurchases = useMemo(() => {
    return purchases.filter(p => p.receptionStatus !== 'RECIBIDO');
  }, [purchases]);

  const receivedPurchases = useMemo(() => {
    return purchases.filter(p => p.receptionStatus === 'RECIBIDO');
  }, [purchases]);

  const pendingPurchasesCount = pendingPurchases.length;

  // Filtrado de comandas por tab (ordenados por orden de llegada)
  const filteredOrders = useMemo(() => {
    return sales
      .filter(s => {
        const isPending = s.status === 'PENDING_PREPARATION' || !s.status;
        const isReady = s.status === 'READY_AT_WINDOW';
        const isCompleted = s.status === 'COMPLETED';

        if (bodegaTab === 'por_preparar' && !isPending) return false;
        if (bodegaTab === 'listos' && !isReady) return false;
        if (bodegaTab === 'entregados' && !isCompleted) return false;

        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase().trim();
        return (
          String(s.saleNumber || '').toLowerCase().includes(q) ||
          (s.vendedor && String(s.vendedor).toLowerCase().includes(q)) ||
          (s.cliente?.nombre && String(s.cliente.nombre).toLowerCase().includes(q)) ||
          (s.items || []).some(it => String(it?.name || '').toLowerCase().includes(q) || (it?.puesto && String(it.puesto).toLowerCase().includes(q)))
        );
      })
      .sort((a, b) => {
        const refA = bodegaTab === 'listos' ? (a.readyAt || a.createdAt || 0) : (a.createdAt || 0);
        const refB = bodegaTab === 'listos' ? (b.readyAt || b.createdAt || 0) : (b.createdAt || 0);
        const timeA = new Date(refA).getTime() || 0;
        const timeB = new Date(refB).getTime() || 0;
        if (timeA !== timeB) return timeA - timeB;
        return String(a.saleNumber || a.id || '').localeCompare(String(b.saleNumber || b.id || ''));
      });
  }, [sales, bodegaTab, searchQuery]);

  // Filtrado de inventario físico para bodega (sin precios)
  const filteredStock = useMemo(() => {
    const q = stockSearch.toLowerCase().trim();
    return products.filter(p => {
      const matchCat = selectedStockCategory === 'Todos' || p.category === selectedStockCategory;
      if (!matchCat) return false;

      if (stockFilterType === 'IN_STOCK' && (p.stock || 0) <= 0) return false;
      if (stockFilterType === 'OUT_OF_STOCK' && (p.stock || 0) > 0) return false;
      if (stockFilterType === 'IN_GARRAFA' && Number(p.stockKg || 0) <= 0) return false;

      if (!q) return true;
      return (
        String(p.name || '').toLowerCase().includes(q) ||
        String(p.sku || '').toLowerCase().includes(q) ||
        (p.puesto && String(p.puesto).toLowerCase().includes(q)) ||
        (p.brand && String(p.brand).toLowerCase().includes(q))
      );
    });
  }, [products, stockSearch, selectedStockCategory, stockFilterType]);

  // Abrir panel de confrontación de una compra
  const handleOpenConfrontation = (pur: PurchaseRecord) => {
    setActiveConfrontationPurchase(pur);
    // Inicializar cantidades recibidas con las cantidades esperadas del sistema
    const initialQtys: Record<string, number> = {};
    const initialInspected: Record<string, boolean> = {};
    pur.items.forEach(it => {
      initialQtys[it.productId] = it.quantity;
      initialInspected[it.productId] = false;
    });
    setReceivedQuantities(initialQtys);
    setInspectedItems(initialInspected);
    setReceptionNotes(pur.notes ? `Nota inicial: ${pur.notes}` : '');
  };

  // Botón rápido: Verificar todo coincide al 100%
  const handleVerifyAllMatch = () => {
    if (!activeConfrontationPurchase) return;
    const qtys: Record<string, number> = {};
    const insp: Record<string, boolean> = {};
    activeConfrontationPurchase.items.forEach(it => {
      qtys[it.productId] = it.quantity;
      insp[it.productId] = true;
    });
    setReceivedQuantities(qtys);
    setInspectedItems(insp);
    setReceptionNotes('Mercadería recibida al 100% en perfecto estado físico.');
    showToast('✨ Todas las cantidades confrontadas coinciden con el documento.');
  };

  // Confirmar y aplicar ingreso a bodega
  const handleApplyReception = () => {
    if (!activeConfrontationPurchase) return;

    // 1. Aplicar las cantidades físicas recibidas al inventario de productos
    const updatedProducts = applyBodegaReceptionToProducts(
      activeConfrontationPurchase,
      receivedQuantities,
      products
    );
    setProducts(updatedProducts);
    saveStoredProducts(updatedProducts);

    // 2. Actualizar el registro de la compra con su estado RECIBIDO
    const receptionTimestamp = new Date().toISOString();
    const updatedPurchases = purchases.map(p => {
      if (p.id === activeConfrontationPurchase.id) {
        return {
          ...p,
          receptionStatus: 'RECIBIDO' as const,
          receivedAt: receptionTimestamp,
          receivedBy: receivedByPerson.trim() || currentUser?.name || 'Bodeguero en Turno',
          receivedNotes: receptionNotes.trim() || 'Ingreso verificado y aplicado en bodega',
          receivedItems: p.items.map(it => ({
            productId: it.productId,
            expectedQty: it.quantity,
            receivedQty: receivedQuantities[it.productId] ?? it.quantity,
            matched: (receivedQuantities[it.productId] ?? it.quantity) === it.quantity,
            notes: (receivedQuantities[it.productId] ?? it.quantity) !== it.quantity ? 'Discrepancia en recepción' : undefined
          }))
        };
      }
      return p;
    });

    setPurchases(updatedPurchases);
    saveStoredPurchases(updatedPurchases);

    // 2.1 Sincronizar recepción física con Supabase (ingreso a inventario y Kardex oficial)
    const purchaseToSync = activeConfrontationPurchase;
    const receivedQtysSnapshot = { ...receivedQuantities };
    const receivedBySnapshot = receivedByPerson.trim() || currentUser?.name || 'Bodeguero en Turno';
    const receivedNotesSnapshot = receptionNotes.trim() || 'Ingreso verificado y aplicado en bodega';

    void (async () => {
      try {
        const token = await getStaffToken();
        const res = await fetch('/api/purchases', {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}`, 'x-staff-token': token } : {}),
          },
          body: JSON.stringify({
            purchaseId: purchaseToSync.id,
            action: 'receive',
            receivedBy: receivedBySnapshot,
            receivedNotes: receivedNotesSnapshot,
            items: purchaseToSync.items.map(it => ({
              productId: it.productId,
              unit: it.unit,
              quantity: it.quantity,
              receivedQty: receivedQtysSnapshot[it.productId] ?? it.quantity,
              costPrice: it.costPrice,
            })),
          }),
        });
        const data = await res.json();
        if (data.success) {
          fetch('/api/products')
            .then(r => r.json())
            .then(pData => {
              if (pData.success && Array.isArray(pData.products)) {
                setProducts(pData.products);
                saveStoredProducts(pData.products);
              }
            })
            .catch(() => {});
          fetch('/api/purchases')
            .then(r => r.json())
            .then(purData => {
              if (purData.success && Array.isArray(purData.purchases)) {
                setPurchases(purData.purchases);
                saveStoredPurchases(purData.purchases);
              }
            })
            .catch(() => {});
        }
      } catch (err) {
        console.error('Error aplicando ingreso a bodega en Supabase:', err);
      }
    })();

    // 3. Cerrar panel y notificar
    setActiveConfrontationPurchase(null);
    setComprasSubTab('historial');
    showToast(`✅ Ingreso de ${activeConfrontationPurchase.purchaseNumber} aplicado exitosamente al stock físico y Kárdex.`);
  };

  // Simular una compra de prueba pendiente para probar de inmediato la confrontación
  const handleSimulatePendingPurchase = () => {
    const sampleItems = products.slice(0, 3).map((p, idx) => {
      const isEssence = p.category === 'Esencias para Perfume' || p.unit === 'Onza';
      const simQty = isEssence ? (idx === 0 ? 1 : 2) : 10;
      const simCost = isEssence ? (p.costPerKg || 45.00) : (p.cost || 1.95);
      return {
        productId: p.id,
        productName: p.name,
        productSku: p.sku,
        unit: isEssence ? 'Kg' : (p.unit || 'Unidad'),
        quantity: simQty,
        costPrice: simCost,
        subtotal: simQty * simCost
      };
    });

    const newSamplePurchase: PurchaseRecord = {
      id: `pur-sim-${Date.now()}`,
      purchaseNumber: `CMP-${String(purchases.length + 50).padStart(4, '0')}`,
      tipoDte: 'CCF',
      supplierId: 'prov-1',
      supplierName: 'Fragrance Oils & Essences de Centroamérica S.A.',
      purchaseDate: new Date().toISOString().split('T')[0],
      docNumber: `DTE-03-M001P001-${Date.now().toString().slice(-6)}`,
      controlNumber: `DTE-03-M001P001-000000000000123`,
      condicion: 'CONTADO',
      paymentMethod: 'TRANSFERENCIA',
      paymentStatus: 'PAGADO',
      subtotalNeto: 120.00,
      iva: 15.60,
      total: 135.60,
      saldoPendiente: 0,
      creditDays: 0,
      items: sampleItems,
      receptionStatus: 'PENDIENTE',
      notes: 'Envío de concentrados de perfume e insumos para perfumería.',
      createdAt: new Date().toISOString()
    };

    const updated = [newSamplePurchase, ...purchases];
    setPurchases(updated);
    saveStoredPurchases(updated);
    setComprasSubTab('pendientes');
    showToast(`📦 Compra simulada ${newSamplePurchase.purchaseNumber} creada. Lista para confrontar.`);
  };

  return (
    <div className="max-w-7xl mx-auto pb-20 space-y-6 animate-in fade-in duration-200">
      
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed top-20 right-8 z-50 clay-card bg-emerald-50 border-emerald-300 text-emerald-900 px-4 py-3 text-xs font-bold shadow-xl flex items-center gap-2 animate-in slide-in-from-top-4">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Cabecera Principal */}
      <div className="clay-card p-5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-500 to-amber-700 text-white flex items-center justify-center font-black text-xl shadow-md">
            <Box className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-black text-slate-800">Bodega & Preparación de Pedidos</h1>
              <span className="clay-badge bg-amber-100 text-amber-900 text-[10px] font-bold px-2 py-0.5">
                Módulo Operativo
              </span>
            </div>
          </div>
        </div>

        {/* Resumen Rápido Superior y Controles en Tiempo Real */}
        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          {/* Badge Realtime Activo */}
          <div className="px-2.5 py-1.5 rounded-xl bg-emerald-50 border border-emerald-300 text-[11px] font-black text-emerald-800 flex items-center gap-1.5 shadow-sm">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span>En Vivo</span>
          </div>

          {/* Permiso de Notificaciones */}
          {typeof window !== 'undefined' && 'Notification' in window && typeof Notification.permission === 'string' && Notification.permission !== 'granted' && (
            <button
              type="button"
              onClick={() => {
                Notification.requestPermission();
                if (window.speechSynthesis) {
                  const u = new SpeechSynthesisUtterance('');
                  u.volume = 0;
                  window.speechSynthesis.speak(u);
                }
              }}
              className="px-2.5 py-1.5 rounded-xl text-xs font-bold border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100 transition-all flex items-center gap-1.5"
              title="Activar notificaciones de escritorio"
            >
              <Radio className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Permitir Alertas</span>
            </button>
          )}
          {/* Toggle de Alerta Sonora */}
          <button
            type="button"
            onClick={() => {
              initGlobalAudio();
              const next = !soundEnabled;
              setSoundEnabled(next);
              if (next) playNewOrderChime();
              showToast(next ? '🔊 Sonido de nueva comanda activado' : '🔇 Sonido de comanda silenciado');
            }}
            title={soundEnabled ? 'Silenciar campanilla de nuevas comandas' : 'Activar campanilla sonora'}
            className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 ${
              soundEnabled 
                ? 'bg-indigo-50 border-indigo-200 text-indigo-700 hover:bg-indigo-100' 
                : 'bg-slate-100 border-slate-200 text-slate-400 hover:text-slate-600'
            }`}
          >
            {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{soundEnabled ? 'Alerta ON' : 'Mudo'}</span>
          </button>

          {/* Botón de Sincronización Forzada */}
          <button
            type="button"
            onClick={() => fetchEcommerceOrders()}
            disabled={isSyncing}
            title="Sincronizar pedidos web con Supabase ahora"
            className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:border-slate-300 text-slate-700 text-xs font-bold shadow-sm hover:shadow transition-all flex items-center gap-1.5 active:scale-95 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-slate-600 ${isSyncing ? 'animate-spin text-amber-600' : ''}`} />
            <span className="hidden sm:inline">{isSyncing ? 'Sincronizando...' : 'Actualizar'}</span>
          </button>

          <div className="px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-900 flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${pendingCount > 0 ? 'bg-rose-500 animate-ping' : 'bg-slate-300'}`}></span>
            <span>Por Preparar: <strong className="font-mono text-sm">{pendingCount}</strong></span>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-900 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span>Listos: <strong className="font-mono text-sm">{readyCount}</strong></span>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-xs font-bold text-amber-900 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-amber-500"></span>
            <span>Compras Pend.: <strong className="font-mono text-sm">{pendingPurchasesCount}</strong></span>
          </div>
        </div>
      </div>

      {/* Selector de Pestañas Móvil de Bodega (Solo en Teléfonos y Tablets) */}
      <div className="lg:hidden w-full flex flex-col gap-2">
        <Link
          href="/pos"
          className="clay-card p-2.5 flex items-center justify-between text-xs font-bold text-indigo-700 bg-indigo-50/80 hover:bg-indigo-100 transition-colors"
        >
          <div className="flex items-center gap-2">
            <Store className="w-4 h-4" />
            <span>← Ir a Punto de Venta (POS)</span>
          </div>
          <span className="text-[10px] text-indigo-500 font-semibold">Catálogo</span>
        </Link>

        <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5 clay-card p-2">
          <button
            type="button"
            onClick={() => { setBodegaTab('por_preparar'); setActiveConfrontationPurchase(null); }}
            className={`py-2 px-1 rounded-xl text-[11px] font-black text-center flex flex-col items-center justify-center gap-1 transition-all ${
              bodegaTab === 'por_preparar'
                ? 'clay-btn-primary !shadow-md'
                : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <div className="flex items-center gap-1">
              <span>Preparar</span>
              {pendingCount > 0 && (
                <span className={`text-[9px] px-1 py-0.2 rounded-full font-mono font-black ${
                  bodegaTab === 'por_preparar' ? 'bg-white text-rose-700' : 'bg-rose-500 text-white animate-pulse'
                }`}>
                  {pendingCount}
                </span>
              )}
            </div>
          </button>

          <button
            type="button"
            onClick={() => { setBodegaTab('listos'); setActiveConfrontationPurchase(null); }}
            className={`py-2 px-1 rounded-xl text-[11px] font-black text-center flex flex-col items-center justify-center gap-1 transition-all ${
              bodegaTab === 'listos'
                ? 'clay-btn-primary !shadow-md'
                : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <div className="flex items-center gap-1">
              <span>Listos</span>
              {readyCount > 0 && (
                <span className={`text-[9px] px-1 py-0.2 rounded-full font-mono font-black ${
                  bodegaTab === 'listos' ? 'bg-white text-emerald-800' : 'bg-emerald-100 text-emerald-800'
                }`}>
                  {readyCount}
                </span>
              )}
            </div>
          </button>

          <button
            type="button"
            onClick={() => { setBodegaTab('entregados'); setActiveConfrontationPurchase(null); }}
            className={`py-2 px-1 rounded-xl text-[11px] font-black text-center flex flex-col items-center justify-center gap-1 transition-all ${
              bodegaTab === 'entregados'
                ? 'clay-btn-primary !shadow-md'
                : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <span>Entregados</span>
          </button>

          <button
            type="button"
            onClick={() => { setBodegaTab('inventario'); setActiveConfrontationPurchase(null); }}
            className={`py-2 px-1 rounded-xl text-[11px] font-black text-center flex flex-col items-center justify-center gap-1 transition-all ${
              bodegaTab === 'inventario'
                ? 'clay-btn-primary !shadow-md'
                : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <span>Puestos A1</span>
          </button>

          <button
            type="button"
            onClick={() => { setBodegaTab('ingreso_compras'); setActiveConfrontationPurchase(null); }}
            className={`py-2 px-1 rounded-xl text-[11px] font-black text-center flex flex-col items-center justify-center gap-1 transition-all ${
              bodegaTab === 'ingreso_compras'
                ? 'clay-btn-primary !shadow-md'
                : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <div className="flex items-center gap-1">
              <span>Compras</span>
              {pendingPurchasesCount > 0 && (
                <span className={`text-[9px] px-1 py-0.2 rounded-full font-mono font-black ${
                  bodegaTab === 'ingreso_compras' ? 'bg-white text-amber-900' : 'bg-amber-500 text-white animate-pulse'
                }`}>
                  {pendingPurchasesCount}
                </span>
              )}
            </div>
          </button>

          <button
            type="button"
            onClick={() => { setBodegaTab('domicilio'); setActiveConfrontationPurchase(null); }}
            className={`py-2 px-1 rounded-xl text-[11px] font-black text-center flex flex-col items-center justify-center gap-1 transition-all ${
              bodegaTab === 'domicilio'
                ? 'clay-btn-primary !shadow-md'
                : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <span>Domicilio</span>
          </button>
        </div>
      </div>

      {/* Grid Principal: Menú Lateral a la Izquierda + Área de Trabajo a la Derecha */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* ========================================================================= */}
        {/* MENÚ LATERAL IZQUIERDO DE BODEGA (DESKTOP)                                */}
        {/* ========================================================================= */}
        <aside className="hidden lg:block lg:col-span-3 space-y-4">
          <div className="clay-card p-3 space-y-1.5">
            <p className="px-3 py-1 text-[10.5px] font-black text-slate-400 uppercase tracking-wider">
              Menú de Bodega
            </p>

            {/* 1. Por preparar */}
            <button
              onClick={() => {
                setBodegaTab('por_preparar');
                setActiveConfrontationPurchase(null);
              }}
              className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-xs font-bold transition-all text-left ${
                bodegaTab === 'por_preparar'
                  ? 'clay-btn-primary !shadow-[3px_4px_10px_rgba(225,29,72,0.35)]'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Clock className={`w-4 h-4 ${bodegaTab === 'por_preparar' ? 'text-white' : 'text-rose-600'}`} />
                <span>Por preparar</span>
              </div>
              <span className={`px-2 py-0.5 text-xs font-black rounded-full font-mono shadow-sm ${
                bodegaTab === 'por_preparar' 
                  ? 'bg-white text-rose-700' 
                  : pendingCount > 0 
                  ? 'bg-rose-500 text-white animate-pulse' 
                  : 'bg-slate-100 text-slate-500'
              }`}>
                {pendingCount}
              </span>
            </button>

            {/* 2. Listos */}
            <button
              onClick={() => {
                setBodegaTab('listos');
                setActiveConfrontationPurchase(null);
              }}
              className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-xs font-bold transition-all text-left ${
                bodegaTab === 'listos'
                  ? 'clay-btn-primary !shadow-[3px_4px_10px_rgba(16,185,129,0.35)]'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className={`w-4 h-4 ${bodegaTab === 'listos' ? 'text-white' : 'text-emerald-600'}`} />
                <span>Listos</span>
              </div>
              <span className={`px-2 py-0.5 text-xs font-black rounded-full font-mono ${
                bodegaTab === 'listos' 
                  ? 'bg-white text-emerald-800' 
                  : readyCount > 0 
                  ? 'bg-emerald-100 text-emerald-800' 
                  : 'bg-slate-100 text-slate-500'
              }`}>
                {readyCount}
              </span>
            </button>

            {/* 3. Entregados */}
            <button
              onClick={() => {
                setBodegaTab('entregados');
                setActiveConfrontationPurchase(null);
              }}
              className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-xs font-bold transition-all text-left ${
                bodegaTab === 'entregados'
                  ? 'clay-btn-primary !shadow-[3px_4px_10px_rgba(79,70,229,0.35)]'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Truck className={`w-4 h-4 ${bodegaTab === 'entregados' ? 'text-white' : 'text-blue-600'}`} />
                <span>Entregados</span>
              </div>
              <span className={`px-2 py-0.5 text-xs font-bold rounded-full font-mono ${
                bodegaTab === 'entregados' 
                  ? 'bg-white text-indigo-800' 
                  : 'bg-slate-100 text-slate-600'
              }`}>
                {completedCount}
              </span>
            </button>

            {/* 4. Inventario */}
            <button
              onClick={() => {
                setBodegaTab('inventario');
                setActiveConfrontationPurchase(null);
              }}
              className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-xs font-bold transition-all text-left ${
                bodegaTab === 'inventario'
                  ? 'clay-btn-primary !shadow-[3px_4px_10px_rgba(79,70,229,0.35)]'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Layers className={`w-4 h-4 ${bodegaTab === 'inventario' ? 'text-white' : 'text-indigo-600'}`} />
                <span>Inventario</span>
              </div>
              <span className="text-[10px] text-slate-400 font-mono">
                {products.length}
              </span>
            </button>

            {/* 5. Ingreso de compras */}
            <button
              onClick={() => {
                setBodegaTab('ingreso_compras');
                setActiveConfrontationPurchase(null);
              }}
              className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-xs font-bold transition-all text-left ${
                bodegaTab === 'ingreso_compras'
                  ? 'clay-btn-primary !shadow-[3px_4px_10px_rgba(217,119,6,0.35)]'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <ArrowDownToLine className={`w-4 h-4 ${bodegaTab === 'ingreso_compras' ? 'text-white' : 'text-amber-600'}`} />
                <span>Ingreso de compras</span>
              </div>
              <span className={`px-2 py-0.5 text-xs font-black rounded-full font-mono ${
                bodegaTab === 'ingreso_compras'
                  ? 'bg-white text-amber-900'
                  : pendingPurchasesCount > 0
                  ? 'bg-amber-500 text-white animate-pulse'
                  : 'bg-slate-100 text-slate-500'
              }`}>
                {pendingPurchasesCount}
              </span>
            </button>

            {/* 6. Ecommerce */}
            <button
              onClick={() => {
                setBodegaTab('ecommerce');
                setActiveConfrontationPurchase(null);
              }}
              className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-xs font-bold transition-all text-left ${
                bodegaTab === 'ecommerce'
                  ? 'clay-btn-primary !shadow-[3px_4px_10px_rgba(124,58,237,0.35)]'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <ShoppingBag className={`w-4 h-4 ${bodegaTab === 'ecommerce' ? 'text-white' : 'text-violet-600'}`} />
                <span>Ecommerce</span>
              </div>
            </button>

            {/* 7. Domicilio (POS) */}
            <button
              onClick={() => {
                setBodegaTab('domicilio');
                setActiveConfrontationPurchase(null);
              }}
              className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-xs font-bold transition-all text-left ${
                bodegaTab === 'domicilio'
                  ? 'clay-btn-primary !shadow-[3px_4px_10px_rgba(37,99,235,0.35)]'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Truck className={`w-4 h-4 ${bodegaTab === 'domicilio' ? 'text-white' : 'text-blue-600'}`} />
                <span>Domicilio</span>
              </div>
            </button>
          </div>

          {/* Tarjeta Informativa de Puestos Físicos */}
          <div className="clay-card p-4 bg-amber-50/60 border border-amber-200/80 text-xs text-amber-950 space-y-1.5">
            <span className="font-black flex items-center gap-1.5 text-amber-900">
              <MapPin className="w-3.5 h-3.5" />
              <span>Puestos Físicos (A1, B2)</span>
            </span>
            <p className="text-[11px] text-amber-900/90 leading-relaxed font-medium">
              Cada insumo tiene asignado un puesto en estantería para que el preparador surta los pedidos sin demoras ni dudas de ubicación.
            </p>
          </div>
        </aside>

        {/* ========================================================================= */}
        {/* ÁREA DE CONTENIDO PRINCIPAL A LA DERECHA                                  */}
        {/* ========================================================================= */}
        <main className="lg:col-span-9 space-y-4">

          {/* ======================================================================= */}
          {/* TAB 1: POR PREPARAR                                                     */}
          {/* ======================================================================= */}
          {bodegaTab === 'por_preparar' && (
            <div className="space-y-4">
              <div className="clay-card p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <div>
                  <h2 className="text-base font-black text-slate-800 flex items-center gap-2">
                    <span>Pedidos por Preparar</span>
                    <span className="clay-badge bg-rose-100 text-rose-800 text-xs font-bold px-2.5 py-0.5">
                      {filteredOrders.length} {filteredOrders.length === 1 ? 'pendiente' : 'pendientes'}
                    </span>
                  </h2>
                  <p className="text-xs text-slate-500 font-medium">
                    Revisa las fragancias y puestos asignados, marca el checklist y pásalo a ventanilla.
                  </p>
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none z-10" />
                  <input
                    type="text"
                    placeholder="Buscar comanda o fragancia..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="clay-input has-icon w-full pr-3 py-1.5 text-xs font-bold"
                  />
                </div>
              </div>

              {filteredOrders.length === 0 ? (
                <div className="clay-card p-12 text-center text-slate-400">
                  <CheckCircle2 className="w-12 h-12 mx-auto mb-2 text-emerald-500/50" />
                  <h3 className="text-sm font-bold text-slate-700">¡Todo al día! No hay pedidos pendientes de preparar</h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Las comandas enviadas desde la terminal de Punto de Venta se reflejarán aquí automáticamente.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-start">
                  {filteredOrders.map((order) => {
                    const orderItems = Array.isArray(order.items) ? order.items : [];
                    const allItemsChecked = orderItems.every((_, idx) => checkedItems[`${order.id}-${idx}`]);
                    const paymentInfo = getOrderPaymentDisplayInfo(order);
                    const isOnlineOrder =
                      order.channel === 'ONLINE' ||
                      String(order.saleNumber || order.orderNumber || '').toUpperCase().startsWith('WEB-');
                    const isPickupInStore =
                      /retiro/i.test(order.deliveryNotes || '') ||
                      /retiro/i.test(order.notes || '') ||
                      /retiro/i.test(order.cliente?.direccion || '') ||
                      (isOnlineOrder && Number(order.shippingCost ?? 1) === 0 && !order.isDomicilio);
                    const customerPhone =
                      order.cliente?.telefono ||
                      (order as any).customerPhone ||
                      order.domicilio?.customerPhone ||
                      '';
                    const isExpanded = !!expandedOrderIds[order.id];
                    const arrivalTs =
                      orderFirstSeenAt[order.id] ||
                      (order.saleNumber ? orderFirstSeenAt[order.saleNumber] : 0) ||
                      nowMs;
                    const printedTs =
                      ticketPrintedAt[order.id] ||
                      (order.saleNumber ? ticketPrintedAt[order.saleNumber] : 0) ||
                      0;
                    const isUnprintedAlert = !printedTs && nowMs - arrivalTs >= 30000;
                    const isPreparingAfterPrint = printedTs > 0 && nowMs - printedTs < 90000;
                    const isDelayedAfterPrint = printedTs > 0 && nowMs - printedTs >= 90000;
                    const cardAuraClass = isDelayedAfterPrint
                      ? 'border-rose-500 bodega-red-aura-blink'
                      : isPreparingAfterPrint
                      ? 'border-sky-500 bodega-blue-aura-steady'
                      : isUnprintedAlert
                      ? 'border-orange-500 bodega-orange-aura-blink'
                      : 'border-yellow-400 bodega-yellow-aura-steady';

                    if (!isExpanded) {
                      return (
                        <div
                          key={order.id}
                          onClick={() => toggleOrderExpanded(order.id)}
                          className={`clay-card px-3.5 py-2.5 border-l-4 hover:shadow-md transition-all cursor-pointer space-y-1.5 ${cardAuraClass}`}
                        >
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                              <span className="font-mono font-black text-xs text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-lg">
                                #{order.saleNumber}
                              </span>
                              {isOnlineOrder && (
                                <span className={`clay-badge text-[10px] font-black py-0.5 px-2 ${
                                  paymentInfo.isPaid
                                    ? 'bg-green-100 text-green-800 border border-green-200'
                                    : 'bg-purple-100 text-purple-900 border border-purple-200'
                                }`}>
                                  Tienda Online
                                </span>
                              )}
                              {isPickupInStore && (
                                <span className="clay-badge text-[10px] font-black py-0.5 px-2 bg-amber-100 text-amber-950 border border-amber-300 inline-flex items-center gap-1">
                                  <Store className="w-2.5 h-2.5 text-amber-700 shrink-0" />
                                  <span>Retiro en Local</span>
                                </span>
                              )}
                              <span className={`clay-badge text-[10px] font-black py-0.5 px-2 ${
                                (order.tipoComprobante || (order.cliente?.nrc ? '03' : '01')) === '03'
                                  ? 'bg-purple-100 text-purple-900 border border-purple-200'
                                  : order.tipoComprobante === 'TICKET'
                                  ? 'bg-slate-100 text-slate-700 border border-slate-200'
                                  : 'bg-blue-100 text-blue-900 border border-blue-200'
                              }`}>
                                {(order.tipoComprobante || (order.cliente?.nrc ? '03' : '01')) === '03' ? 'CCF' : order.tipoComprobante === 'TICKET' ? 'Ticket' : 'Factura (FC)'}
                              </span>
                              <span className="text-[10.5px] text-slate-400 font-semibold">
                                {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0 ml-auto">
                              <span className={`text-xs font-black px-2 py-0.5 rounded-lg font-mono shadow-2xs ${
                                paymentInfo.isPaid
                                  ? 'text-green-800 bg-green-100/80 border border-green-200'
                                  : 'text-amber-950 bg-amber-50 border border-amber-300'
                              }`}>
                                ${resolveOrderTotal(order).toFixed(2)}
                              </span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handlePrintOrderTicket(order);
                                }}
                                title="Imprimir Orden de Despacho en ticketera térmica 80mm"
                                className="clay-btn clay-btn-light px-2.5 py-1 text-[11px] font-bold flex items-center gap-1 text-indigo-700 hover:text-indigo-800 hover:bg-indigo-50 border border-indigo-200 cursor-pointer"
                              >
                                <Printer className="w-3.5 h-3.5" />
                                <span>Imprimir Tk</span>
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleOrderExpanded(order.id);
                                }}
                                title="Maximizar comanda"
                                className="p-1 rounded-lg bg-slate-100 hover:bg-indigo-50 text-slate-600 hover:text-indigo-700 border border-slate-200 transition-colors cursor-pointer"
                              >
                                <ChevronDown className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-2 flex-wrap text-xs pt-1 border-t border-slate-100">
                            <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                              <User className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                              <strong className="font-black text-slate-900 truncate max-w-[180px] sm:max-w-[230px]">
                                {order.cliente?.nombre || 'Consumidor Final'}
                              </strong>
                              {customerPhone && (
                                <span className="inline-flex items-center gap-1 text-[10.5px] font-mono font-bold text-slate-700 bg-slate-50 px-1.5 py-0.5 rounded border border-slate-200">
                                  <Phone className="w-2.5 h-2.5 text-indigo-600 shrink-0" />
                                  <span>{customerPhone}</span>
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0 ml-auto">
                              <span className={`px-1.5 py-0.5 rounded text-[10px] font-black ${
                                paymentInfo.isPaid
                                  ? 'bg-green-100 text-green-800'
                                  : 'bg-amber-100 text-amber-900'
                              }`}>
                                {paymentInfo.isPaid ? 'Ya Pagó' : 'Por Cobrar'}
                              </span>
                              <span className="text-[10.5px] font-bold text-slate-500 font-mono">
                                Vol: {(order.items || []).reduce((a, b) => a + Number(b.quantity || 0), 0)} {(order.items || []).some(i => i.unit === 'Onza') ? 'Oz' : 'Un.'}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div 
                        key={order.id} 
                        className={`clay-card p-4 flex flex-col justify-between border-l-4 hover:shadow-md transition-all ${cardAuraClass}`}
                      >
                        <div>
                          {/* Encabezado del Pedido */}
                          <div className="pb-3 border-b border-slate-100 mb-3 space-y-2.5">
                            {/* Fila 1: Número de orden, Canal, Comprobante, Estado y Total */}
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-mono font-black text-sm text-indigo-700 bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 rounded-lg">
                                  #{order.saleNumber}
                                </span>
                                {isOnlineOrder && (
                                  <span className={`clay-badge text-[10px] font-black py-0.5 px-2.5 ${
                                    paymentInfo.isPaid
                                      ? 'bg-green-100 text-green-800 border border-green-200'
                                      : 'bg-purple-100 text-purple-900 border border-purple-200'
                                  }`}>
                                    Tienda Online
                                  </span>
                                )}
                                <span className={`clay-badge text-[10px] font-black py-0.5 px-2 ${
                                  (order.tipoComprobante || (order.cliente?.nrc ? '03' : '01')) === '03'
                                    ? 'bg-purple-100 text-purple-900 border border-purple-200'
                                    : order.tipoComprobante === 'TICKET'
                                    ? 'bg-slate-100 text-slate-700 border border-slate-200'
                                    : 'bg-blue-100 text-blue-900 border border-blue-200'
                                }`}>
                                  {(order.tipoComprobante || (order.cliente?.nrc ? '03' : '01')) === '03' ? 'Crédito Fiscal (CCF)' : order.tipoComprobante === 'TICKET' ? 'Ticket' : 'Factura (FC)'}
                                </span>
                                <span className="clay-badge text-[10px] font-black py-0.5 px-2 bg-rose-100 text-rose-900 border border-rose-200">
                                  Por Preparar
                                </span>
                                <span className="text-[10.5px] text-slate-400 font-semibold ml-0.5">
                                  {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                              </div>

                              <div className="flex items-start gap-2 shrink-0">
                                <div className="text-right">
                                  <span className={`text-[9.5px] font-black uppercase tracking-wider block ${
                                    paymentInfo.isPaid ? 'text-green-700' : 'text-amber-700'
                                  }`}>
                                    {paymentInfo.isPaid ? 'Ya Pagó' : 'Total a Cancelar'}
                                  </span>
                                  <span className={`text-base font-black px-2.5 py-0.5 rounded-lg inline-block font-mono shadow-2xs mt-0.5 ${
                                    paymentInfo.isPaid
                                      ? 'text-green-800 bg-green-100/80 border border-green-200'
                                      : 'text-amber-950 bg-amber-50 border border-amber-300'
                                  }`}>
                                    ${resolveOrderTotal(order).toFixed(2)}
                                  </span>
                                  <span className="text-[10px] font-bold text-slate-400 block font-mono mt-0.5">
                                    Vol: {(order.items || []).reduce((a, b) => a + Number(b.quantity || 0), 0)} {(order.items || []).some(i => i.unit === 'Onza') ? 'Oz' : 'Un.'}
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => toggleOrderExpanded(order.id)}
                                  title="Minimizar comanda"
                                  className="p-1.5 rounded-lg bg-slate-100 hover:bg-indigo-50 text-slate-600 hover:text-indigo-700 border border-slate-200 transition-colors cursor-pointer"
                                >
                                  <ChevronUp className="w-4 h-4" />
                                </button>
                              </div>
                            </div>

                            {/* Fila 2: Datos del Cliente (Nombre + Teléfono + Entrega) */}
                            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                              <div className="flex items-center justify-between gap-2 flex-wrap">
                                <div className="flex items-center gap-1.5 text-xs text-slate-800">
                                  <User className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                                  <span className="text-slate-500 font-semibold">Cliente:</span>
                                  <strong className="font-black text-slate-900">{order.cliente?.nombre || 'Consumidor Final'}</strong>
                                </div>
                                {customerPhone && (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-slate-800 bg-white px-2 py-0.5 rounded-md border border-slate-200 shadow-2xs">
                                    <Phone className="w-3 h-3 text-indigo-600 shrink-0" />
                                    <span>Tel: {customerPhone}</span>
                                  </span>
                                )}
                              </div>
                              {order.deliveryNotes && (
                                <p className="text-[10.5px] text-indigo-800 font-semibold bg-indigo-50/70 px-2 py-1 rounded-lg border border-indigo-100 leading-snug">
                                  {order.deliveryNotes}
                                </p>
                              )}
                            </div>

                            {/* Fila 3: Burbuja y Detalle de Pago */}
                            <div
                              className={`px-2.5 py-2 rounded-xl border text-[10.5px] font-bold flex flex-wrap items-center justify-between gap-2 ${
                                paymentInfo.isPaid
                                  ? 'bg-green-50/90 text-green-900 border-green-200'
                                  : paymentInfo.tone === 'orange'
                                  ? 'bg-orange-50/90 text-orange-950 border-orange-200'
                                  : 'bg-amber-50/90 text-amber-950 border-amber-200'
                              }`}
                            >
                              <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                                  paymentInfo.isPaid
                                    ? 'bg-green-100 text-green-800 border border-green-200'
                                    : paymentInfo.tone === 'orange'
                                    ? 'bg-orange-100 text-orange-900 border border-orange-300'
                                    : 'bg-amber-100 text-amber-900 border border-amber-300'
                                }`}>
                                  {paymentInfo.badgeText}
                                </span>
                                <span className="text-slate-700 font-semibold">{paymentInfo.detailText}</span>
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                                <span className="font-mono font-black px-2 py-0.5 rounded bg-white border border-slate-200/80 text-slate-900 shadow-2xs">
                                  {paymentInfo.isPaid
                                    ? `Pagado: $${resolveOrderTotal(order).toFixed(2)}`
                                    : `Por cobrar: $${resolveOrderTotal(order).toFixed(2)}`}
                                </span>
                                <TransferReceiptButton order={order} />
                                {!paymentInfo.isPaid &&
                                  String(order.paymentMethod || '').toUpperCase().startsWith('TRANSFER') && (
                                    <button
                                      type="button"
                                      onClick={() => handleVerifyTransferPayment(order)}
                                      className="px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-[10.5px] font-black inline-flex items-center gap-1 shadow-xs transition-colors cursor-pointer"
                                    >
                                      <CheckCircle2 className="w-3.5 h-3.5" />
                                      <span>Confirmar Transferencia</span>
                                    </button>
                                  )}
                              </div>
                            </div>
                          </div>

                          {/* Ítems para preparar con su PUESTO */}
                          <div className="space-y-2 mb-3">
                            {(order.items || []).map((item, idx) => {
                              const isChecked = checkedItems[`${order.id}-${idx}`];
                              const kitInfo = parseKitOrderItem(item, products);
                              const shelfLocation = kitInfo?.essencePuesto || item.puesto || products.find(p => p.id === item.productId)?.puesto || 'A1';
                              const origInfo = getOriginalFragranceInfo(item, products);

                              if (kitInfo) {
                                return (
                                  <div
                                    key={idx}
                                    onClick={() => handleToggleItemCheck(order.id, idx)}
                                    className={`p-3 rounded-xl border transition-all cursor-pointer space-y-2 ${
                                      isChecked
                                        ? 'bg-emerald-50/70 border-emerald-300 text-emerald-900 line-through opacity-80'
                                        : 'bg-purple-50/35 border-purple-200 hover:border-purple-400 shadow-sm'
                                    }`}
                                  >
                                    <div className="flex items-start justify-between gap-2">
                                      <div className="flex items-start gap-2.5 min-w-0 flex-1">
                                        <input
                                          type="checkbox"
                                          checked={!!isChecked}
                                          onChange={() => {}}
                                          className="w-4 h-4 mt-0.5 rounded text-purple-600 cursor-pointer pointer-events-none shrink-0"
                                        />
                                        <div className="min-w-0 flex-1">
                                          <div className="flex items-center gap-1.5 flex-wrap">
                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-purple-600 text-white shadow-2xs">
                                              <span>Arma tu propio perfume (100 ml)</span>
                                            </span>
                                            <span className="text-[10.5px] font-black text-indigo-800 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-md">
                                              Cant: {item.quantity} {item.quantity === 1 ? 'perfume' : 'perfumes'}
                                            </span>
                                          </div>

                                          <h4 className="font-black text-sm text-slate-900 mt-1">
                                            Fragancia: <span className="text-purple-900">{kitInfo.fragranceName}</span>
                                          </h4>

                                          {(kitInfo.originalName || origInfo?.originalName) && (
                                            <div className="flex items-center gap-1.5 text-[11px] flex-wrap mt-0.5">
                                              <span className="text-slate-500 font-medium">Original:</span>
                                              <span className="font-black text-amber-950 bg-amber-100/90 px-1.5 py-0.5 rounded border border-amber-300 font-sans">
                                                {kitInfo.originalName || origInfo?.originalName}
                                              </span>
                                              {(kitInfo.brand || origInfo?.brand) && (
                                                <span className="text-[10px] text-slate-500 font-bold">
                                                  • {kitInfo.brand || origInfo?.brand}
                                                </span>
                                              )}
                                            </div>
                                          )}
                                        </div>
                                      </div>

                                      <span className="clay-badge text-[10px] font-black px-2 py-0.5 bg-amber-100 text-amber-950 border border-amber-300 shrink-0 font-mono shadow-sm">
                                        Esencia: {shelfLocation}
                                      </span>
                                    </div>

                                    {/* Especificaciones completas de la sección Arma tu propio perfume */}
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 pt-1.5 border-t border-purple-200/70 text-[11px]">
                                      <div className="p-2 rounded-lg bg-white border border-purple-200/80">
                                        <span className="text-[9.5px] font-bold text-slate-400 uppercase block">
                                          Concentración / Esencia
                                        </span>
                                        <strong className={`font-black block ${kitInfo.isPlus ? 'text-purple-700' : 'text-slate-800'}`}>
                                          {kitInfo.isPlus ? '1.5 Oz PLUS (1 Oz + ½ Oz)' : '1 Oz Estándar'}
                                        </strong>
                                      </div>

                                      <div className="p-2 rounded-lg bg-white border border-purple-200/80 flex items-center gap-2">
                                        {kitInfo.bottleImageUrl && (
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              setZoomedBottle({
                                                imageUrl: kitInfo.bottleImageUrl!,
                                              name: kitInfo.bottleName,
                                                puesto: kitInfo.bottlePuesto,
                                              });
                                            }}
                                            title="Click para ver el bote en tamaño grande"
                                            className="relative w-10 h-10 rounded-lg border border-purple-200 bg-white p-0.5 shrink-0 hover:ring-2 hover:ring-purple-500 transition-all cursor-zoom-in group"
                                          >
                                            <img
                                              src={kitInfo.bottleImageUrl}
                                              alt={kitInfo.bottleName}
                                              className="w-full h-full object-contain rounded-md"
                                            />
                                            <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-purple-600 text-white flex items-center justify-center shadow-xs opacity-90 group-hover:scale-110 transition-transform">
                                              <ZoomIn className="w-2.5 h-2.5" />
                                            </span>
                                          </button>
                                        )}
                                        <div className="min-w-0 flex-1">
                                          <div className="flex items-center justify-between gap-1">
                                            <span className="text-[9.5px] font-bold text-slate-400 uppercase">
                                              Bote 100ml elegido
                                            </span>
                                            <span className="text-[9.5px] font-mono font-black text-amber-900 bg-amber-100 px-1.5 py-0.2 rounded border border-amber-300 shrink-0">
                                              Estante: {kitInfo.bottlePuesto}
                                            </span>
                                          </div>
                                          <strong className="font-black text-slate-900 block truncate" title={kitInfo.bottleName}>
                                            {kitInfo.bottleName}
                                          </strong>
                                        </div>
                                      </div>

                                      <div className="p-2 rounded-lg bg-white border border-purple-200/80">
                                        <span className="text-[9.5px] font-bold text-slate-400 uppercase block">
                                          Etiqueta de Fragancia
                                        </span>
                                        <strong className={`font-black block ${kitInfo.hasLabel ? 'text-emerald-700' : 'text-slate-600'}`}>
                                          {kitInfo.hasLabel ? 'Con Etiqueta' : 'Sin Etiqueta'}
                                        </strong>
                                      </div>
                                    </div>
                                  </div>
                                );
                              }

                              const bottleInfo = resolveBottleImageInfo(item, products);

                              return (
                                <div 
                                  key={idx}
                                  onClick={() => handleToggleItemCheck(order.id, idx)}
                                  className={`p-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-2.5 ${
                                    isChecked 
                                      ? 'bg-emerald-50/70 border-emerald-300 text-emerald-900 line-through opacity-80' 
                                      : 'bg-white border-slate-200 hover:border-indigo-200 shadow-sm'
                                  }`}
                                >
                                  <div className="flex items-center gap-2.5 overflow-hidden min-w-0 flex-1">
                                    <input
                                      type="checkbox"
                                      checked={!!isChecked}
                                      onChange={() => {}}
                                      className="w-4 h-4 rounded text-indigo-600 cursor-pointer pointer-events-none shrink-0"
                                    />
                                    {bottleInfo && (
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setZoomedBottle({
                                            imageUrl: bottleInfo.imageUrl,
                                            name: bottleInfo.bottleName,
                                            puesto: shelfLocation,
                                          });
                                        }}
                                        title="Click para ver imagen del bote en mayor tamaño"
                                        className="relative w-12 h-12 rounded-xl border border-indigo-200 bg-white p-0.5 shrink-0 shadow-xs hover:ring-2 hover:ring-indigo-500 transition-all cursor-zoom-in group"
                                      >
                                        <img
                                          src={bottleInfo.imageUrl}
                                          alt={bottleInfo.bottleName}
                                          className="w-full h-full object-contain rounded-lg"
                                        />
                                        <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-indigo-600 text-white flex items-center justify-center shadow-xs opacity-90 group-hover:scale-110 transition-transform">
                                          <ZoomIn className="w-2.5 h-2.5" />
                                        </span>
                                      </button>
                                    )}
                                    <div className="truncate min-w-0 flex-1">
                                      <h4 className="font-black text-xs text-slate-800 truncate">
                                        {item.name}
                                      </h4>
                                      {origInfo?.originalName && (
                                        <div className="flex items-center gap-1.5 text-[11px] truncate mt-0.5">
                                          <span className="text-slate-500 font-medium shrink-0">Original:</span>
                                          <span className="font-black text-slate-900 bg-amber-50/90 text-amber-950 px-1.5 py-0.5 rounded border border-amber-200/90 truncate shadow-[0_1px_2px_rgba(0,0,0,0.03)] font-sans">
                                            {origInfo.originalName}
                                          </span>
                                          {origInfo.brand && (
                                            <span className="text-[10px] text-slate-400 font-semibold truncate shrink-0">
                                              • {origInfo.brand}
                                            </span>
                                          )}
                                        </div>
                                      )}
                                      <span className="text-[10.5px] font-bold text-slate-500 block mt-0.5">
                                        Cantidad: <strong className="text-indigo-700">{item.quantity} {/^\d/.test(String(item.unit || '').trim()) ? `× ${item.unit}` : (item.unit || 'Oz')}</strong>
                                        {(item.productId === 'ENVIO-DOM' || String(item.name || '').toLowerCase().includes('envío a domicilio')) && (
                                          <span className="ml-2 inline-flex items-center px-1.5 py-0.2 rounded bg-blue-100 text-blue-900 border border-blue-200 font-mono font-black text-[10px]">
                                            Cobro envío: ${Number(item.total || item.price || order.shippingCost || 2.9).toFixed(2)}
                                          </span>
                                        )}
                                      </span>
                                    </div>
                                  </div>

                                  {/* Badge de Puesto de Estante */}
                                  <span className="clay-badge text-[10px] font-black px-2 py-0.5 bg-amber-100 text-amber-950 border border-amber-300 shrink-0 font-mono shadow-sm">
                                    Puesto: {shelfLocation}
                                  </span>
                                </div>
                              );
                            })}
                          </div>

                          {/* Barra de Resumen de Total a Cancelar y Cliente */}
                          <div
                            className={`mb-3 px-3 py-2 rounded-xl border flex items-center justify-between gap-2 text-xs ${
                              paymentInfo.isPaid
                                ? 'bg-green-50/80 border-green-200'
                                : 'bg-amber-50/80 border-amber-200'
                            }`}
                          >
                            <div className="truncate min-w-0">
                              <span className="text-slate-500 font-semibold">Cliente: </span>
                              <strong className="font-black text-slate-900">{order.cliente?.nombre || 'Consumidor Final'}</strong>
                              {customerPhone && (
                                <>
                                  <span className="mx-1.5 text-slate-300">•</span>
                                  <span className="font-mono font-bold text-slate-700">Tel: {customerPhone}</span>
                                </>
                              )}
                              <span className="mx-1.5 text-slate-300">•</span>
                              <span className={`font-black text-[10.5px] ${paymentInfo.isPaid ? 'text-green-800' : 'text-amber-900'}`}>
                                {paymentInfo.badgeText}
                              </span>
                            </div>
                            <div className="text-right shrink-0 font-mono">
                              <span className={`text-[10.5px] font-bold uppercase mr-1.5 ${paymentInfo.isPaid ? 'text-green-800' : 'text-amber-900'}`}>
                                {paymentInfo.isPaid ? 'Total pagado:' : 'Total a cancelar:'}
                              </span>
                              <strong className={`text-sm font-black ${paymentInfo.isPaid ? 'text-green-900' : 'text-amber-950'}`}>
                                ${resolveOrderTotal(order).toFixed(2)}
                              </strong>
                            </div>
                          </div>
                        </div>

                        {/* Botones de Acción */}
                        <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[10px] text-slate-400 font-medium">
                            {order.vendedor ? `Caja: ${order.vendedor}` : 'Caja 1'}
                          </span>

                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handlePrintOrderTicket(order)}
                              title="Imprimir Orden de Despacho en ticketera térmica 80mm"
                              className="clay-btn clay-btn-light px-2.5 py-1.5 text-xs font-bold flex items-center gap-1.5 text-indigo-700 hover:text-indigo-800 hover:bg-indigo-50 border border-indigo-200"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              <span>Imprimir Tk</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => downloadDispatchTicketPdf(order, products)}
                              title="Descargar PDF de Orden de Despacho (80mm)"
                              className="clay-btn clay-btn-light px-2.5 py-1.5 text-xs font-bold flex items-center gap-1.5 text-slate-700 hover:text-slate-900 hover:bg-slate-100 border border-slate-200"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              <span>PDF</span>
                            </button>
                            <button
                              onClick={() => handleCancelOrder(order.id, order.channel)}
                              title="Cancelar y devolver inventario"
                              className="clay-btn clay-btn-light px-2.5 py-1.5 text-xs font-bold flex items-center gap-1.5 text-rose-600 hover:text-rose-700 hover:bg-rose-50"
                            >
                              <X className="w-3.5 h-3.5" />
                              <span className="hidden sm:inline">Anular</span>
                            </button>
                            <button
                              onClick={() => handleMarkAsReady(order.id)}
                              className={`clay-btn px-3.5 py-1.5 text-xs font-black flex items-center gap-1.5 transition-all ${
                                allItemsChecked 
                                  ? 'clay-btn-primary !bg-emerald-600 !shadow-[3px_4px_10px_rgba(16,185,129,0.35)]' 
                                  : 'clay-btn-light text-amber-800'
                              }`}
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>{allItemsChecked ? '¡Listo! Pasar a Ventanilla' : 'Marcar Listo'}</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ======================================================================= */}
          {/* TAB 2: LISTOS                                                           */}
          {/* ======================================================================= */}
          {bodegaTab === 'listos' && (
            <div className="space-y-4">
              <div className="clay-card p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <div>
                  <h2 className="text-base font-black text-slate-800 flex items-center gap-2">
                    <span>Pedidos Listos en Ventanilla</span>
                    <span className="clay-badge bg-emerald-100 text-emerald-800 text-xs font-bold px-2.5 py-0.5">
                      {filteredOrders.length} {filteredOrders.length === 1 ? 'pedido listo' : 'pedidos listos'}
                    </span>
                  </h2>
                  <p className="text-xs text-slate-500 font-medium">
                    Pedidos preparados esperando que la vendedora o el cliente los recoja en ventanilla.
                  </p>
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none z-10" />
                  <input
                    type="text"
                    placeholder="Buscar pedido listo..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="clay-input has-icon w-full pr-3 py-1.5 text-xs font-bold"
                  />
                </div>
              </div>

              {filteredOrders.length === 0 ? (
                <div className="clay-card p-12 text-center text-slate-400">
                  <CheckCircle2 className="w-12 h-12 mx-auto mb-2 text-slate-300" />
                  <h3 className="text-sm font-bold text-slate-700">No hay pedidos en ventanilla</h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Cuando marques un pedido como &quot;Listo&quot; en preparación, aparecerá aquí para ser entregado.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-start">
                  {filteredOrders.map((order) => {
                    const paymentInfo = getOrderPaymentDisplayInfo(order);
                    const isOnlineOrder =
                      order.channel === 'ONLINE' ||
                      String(order.saleNumber || order.orderNumber || '').toUpperCase().startsWith('WEB-');
                    const isPickupInStore =
                      /retiro/i.test(order.deliveryNotes || '') ||
                      /retiro/i.test(order.notes || '') ||
                      /retiro/i.test(order.cliente?.direccion || '') ||
                      (isOnlineOrder && Number(order.shippingCost ?? 1) === 0 && !order.isDomicilio);
                    const customerPhone =
                      order.cliente?.telefono ||
                      (order as any).customerPhone ||
                      order.domicilio?.customerPhone ||
                      '';
                    const isExpanded = !!expandedOrderIds[order.id];

                    if (!isExpanded) {
                      return (
                        <div
                          key={order.id}
                          onClick={() => toggleOrderExpanded(order.id)}
                          className="clay-card px-3.5 py-2.5 border-l-4 border-emerald-500 hover:shadow-md transition-all cursor-pointer space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                              <span className="font-mono font-black text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-lg">
                                #{order.saleNumber}
                              </span>
                              {isOnlineOrder && (
                                <span className={`clay-badge text-[10px] font-black py-0.5 px-2 ${
                                  paymentInfo.isPaid
                                    ? 'bg-green-100 text-green-800 border border-green-200'
                                    : 'bg-purple-100 text-purple-900 border border-purple-200'
                                }`}>
                                  Tienda Online
                                </span>
                              )}
                              {isPickupInStore && (
                                <span className="clay-badge text-[10px] font-black py-0.5 px-2 bg-amber-100 text-amber-950 border border-amber-300 inline-flex items-center gap-1">
                                  <Store className="w-2.5 h-2.5 text-amber-700 shrink-0" />
                                  <span>Retiro en Local</span>
                                </span>
                              )}
                              <span className={`clay-badge text-[10px] font-black py-0.5 px-2 ${
                                (order.tipoComprobante || (order.cliente?.nrc ? '03' : '01')) === '03'
                                  ? 'bg-purple-100 text-purple-900 border border-purple-200'
                                  : order.tipoComprobante === 'TICKET'
                                  ? 'bg-slate-100 text-slate-700 border border-slate-200'
                                  : 'bg-blue-100 text-blue-900 border border-blue-200'
                              }`}>
                                {(order.tipoComprobante || (order.cliente?.nrc ? '03' : '01')) === '03' ? 'CCF' : order.tipoComprobante === 'TICKET' ? 'Ticket' : 'Factura (FC)'}
                              </span>
                              <span className="text-[10.5px] text-slate-400 font-semibold">
                                {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0 ml-auto">
                              <span className={`text-xs font-black px-2 py-0.5 rounded-lg font-mono shadow-2xs ${
                                paymentInfo.isPaid
                                  ? 'text-green-800 bg-green-100/80 border border-green-200'
                                  : 'text-amber-950 bg-amber-50 border border-amber-300'
                              }`}>
                                ${resolveOrderTotal(order).toFixed(2)}
                              </span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handlePrintOrderTicket(order);
                                }}
                                title="Imprimir Orden de Despacho en ticketera térmica 80mm"
                                className="clay-btn clay-btn-light px-2.5 py-1 text-[11px] font-bold flex items-center gap-1 text-indigo-700 hover:text-indigo-800 hover:bg-indigo-50 border border-indigo-200 cursor-pointer"
                              >
                                <Printer className="w-3.5 h-3.5" />
                                <span>Imprimir Tk</span>
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleOrderExpanded(order.id);
                                }}
                                title="Maximizar comanda"
                                className="p-1 rounded-lg bg-slate-100 hover:bg-emerald-50 text-slate-600 hover:text-emerald-700 border border-slate-200 transition-colors cursor-pointer"
                              >
                                <ChevronDown className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-2 flex-wrap text-xs pt-1 border-t border-slate-100">
                            <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                              <User className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                              <strong className="font-black text-slate-900 truncate max-w-[180px] sm:max-w-[230px]">
                                {order.cliente?.nombre || 'Consumidor Final'}
                              </strong>
                              {customerPhone && (
                                <span className="inline-flex items-center gap-1 text-[10.5px] font-mono font-bold text-slate-700 bg-slate-50 px-1.5 py-0.5 rounded border border-slate-200">
                                  <Phone className="w-2.5 h-2.5 text-indigo-600 shrink-0" />
                                  <span>{customerPhone}</span>
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0 ml-auto">
                              <span className={`px-1.5 py-0.5 rounded text-[10px] font-black ${
                                paymentInfo.isPaid
                                  ? 'bg-green-100 text-green-800'
                                  : 'bg-amber-100 text-amber-900'
                              }`}>
                                {paymentInfo.isPaid ? 'Ya Pagó' : 'Por Cobrar'}
                              </span>
                              <span className="text-[10.5px] font-bold text-slate-500 font-mono">
                                Ítems: {(order.items || []).reduce((a, b) => a + Number(b.quantity || 0), 0)} {(order.items || []).some(i => i.unit === 'Onza') ? 'Oz' : 'Un.'}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    }

                    return (
                    <div 
                      key={order.id} 
                      className="clay-card p-4 flex flex-col justify-between border-l-4 border-emerald-500 hover:shadow-md transition-all"
                    >
                      <div>
                        <div className="pb-3 border-b border-slate-100 mb-3 space-y-2.5">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-mono font-black text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-lg">
                                #{order.saleNumber}
                              </span>
                              {isOnlineOrder && (
                                <span className={`clay-badge text-[10px] font-black py-0.5 px-2.5 ${
                                  paymentInfo.isPaid
                                    ? 'bg-green-100 text-green-800 border border-green-200'
                                    : 'bg-purple-100 text-purple-900 border border-purple-200'
                                }`}>
                                  Tienda Online
                                </span>
                              )}
                              <span className={`clay-badge text-[10px] font-black py-0.5 px-2 ${
                                (order.tipoComprobante || (order.cliente?.nrc ? '03' : '01')) === '03'
                                  ? 'bg-purple-100 text-purple-900 border border-purple-200'
                                  : order.tipoComprobante === 'TICKET'
                                  ? 'bg-slate-100 text-slate-700 border border-slate-200'
                                  : 'bg-blue-100 text-blue-900 border border-blue-200'
                              }`}>
                                {(order.tipoComprobante || (order.cliente?.nrc ? '03' : '01')) === '03' ? 'Crédito Fiscal (CCF)' : order.tipoComprobante === 'TICKET' ? 'Ticket' : 'Factura (FC)'}
                              </span>
                              <span className="clay-badge text-[10px] font-black py-0.5 px-2 bg-emerald-100 text-emerald-900 border border-emerald-200">
                                Listo en Ventanilla
                              </span>
                            </div>

                            <div className="flex items-start gap-2 shrink-0">
                              <div className="text-right">
                                <span className={`text-[9.5px] font-black uppercase tracking-wider block ${
                                  paymentInfo.isPaid ? 'text-green-700' : 'text-amber-700'
                                }`}>
                                  {paymentInfo.isPaid ? 'Ya Pagó' : 'Total a Cancelar'}
                                </span>
                                <span className={`text-base font-black px-2.5 py-0.5 rounded-lg inline-block font-mono shadow-2xs mt-0.5 ${
                                  paymentInfo.isPaid
                                    ? 'text-green-800 bg-green-100/80 border border-green-200'
                                    : 'text-amber-950 bg-amber-50 border border-amber-300'
                                }`}>
                                  ${resolveOrderTotal(order).toFixed(2)}
                                </span>
                                <span className="text-[10px] font-bold text-slate-400 block font-mono mt-0.5">
                                  Ítems: {(order.items || []).reduce((a, b) => a + Number(b.quantity || 0), 0)} {(order.items || []).some(i => i.unit === 'Onza') ? 'Oz' : 'Un.'}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => toggleOrderExpanded(order.id)}
                                title="Minimizar comanda"
                                className="p-1.5 rounded-lg bg-slate-100 hover:bg-emerald-50 text-slate-600 hover:text-emerald-700 border border-slate-200 transition-colors cursor-pointer"
                              >
                                <ChevronUp className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              <div className="flex items-center gap-1.5 text-xs text-slate-800">
                                <User className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                                <span className="text-slate-500 font-semibold">Cliente:</span>
                                <strong className="font-black text-slate-900">{order.cliente?.nombre || 'Consumidor Final'}</strong>
                              </div>
                              {customerPhone && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-slate-800 bg-white px-2 py-0.5 rounded-md border border-slate-200 shadow-2xs">
                                  <Phone className="w-3 h-3 text-indigo-600 shrink-0" />
                                  <span>Tel: {customerPhone}</span>
                                </span>
                              )}
                            </div>
                            {order.deliveryNotes && (
                              <p className="text-[10.5px] text-emerald-800 font-semibold bg-emerald-50/70 px-2 py-1 rounded-lg border border-emerald-100 leading-snug">
                                {order.deliveryNotes}
                              </p>
                            )}
                          </div>

                          <div
                            className={`px-2.5 py-2 rounded-xl border text-[10.5px] font-bold flex flex-wrap items-center justify-between gap-2 ${
                              paymentInfo.isPaid
                                ? 'bg-green-50/90 text-green-900 border-green-200'
                                : paymentInfo.tone === 'orange'
                                ? 'bg-orange-50/90 text-orange-950 border-orange-200'
                                : 'bg-amber-50/90 text-amber-950 border-amber-200'
                            }`}
                          >
                            <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                                paymentInfo.isPaid
                                  ? 'bg-green-100 text-green-800 border border-green-200'
                                  : paymentInfo.tone === 'orange'
                                  ? 'bg-orange-100 text-orange-900 border border-orange-300'
                                  : 'bg-amber-100 text-amber-900 border border-amber-300'
                              }`}>
                                {paymentInfo.badgeText}
                              </span>
                              <span className="text-slate-700 font-semibold">{paymentInfo.detailText}</span>
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                              <span className="font-mono font-black px-2 py-0.5 rounded bg-white border border-slate-200/80 text-slate-900 shadow-2xs">
                                {paymentInfo.isPaid
                                  ? `Pagado: $${resolveOrderTotal(order).toFixed(2)}`
                                  : `Por cobrar: $${resolveOrderTotal(order).toFixed(2)}`}
                              </span>
                              <TransferReceiptButton order={order} />
                              {!paymentInfo.isPaid &&
                                String(order.paymentMethod || '').toUpperCase().startsWith('TRANSFER') && (
                                  <button
                                    type="button"
                                    onClick={() => handleVerifyTransferPayment(order)}
                                    className="px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-[10.5px] font-black inline-flex items-center gap-1 shadow-xs transition-colors cursor-pointer"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    <span>Confirmar Transferencia</span>
                                  </button>
                                )}
                            </div>
                          </div>
                        </div>

                        <div className="space-y-1.5 mb-3">
                          {(order.items || []).map((item, idx) => {
                            const origInfo = getOriginalFragranceInfo(item, products);
                            const kitInfo = parseKitOrderItem(item, products);
                            if (kitInfo) {
                              return (
                                <div key={idx} className="p-2.5 rounded-xl bg-purple-50/40 border border-purple-200 text-xs space-y-1.5">
                                  <div className="flex justify-between items-start gap-2">
                                    <div className="min-w-0 flex-1">
                                      <span className="font-black text-purple-900 block">
                                        Arma tu propio perfume: {kitInfo.fragranceName}
                                      </span>
                                      {(kitInfo.originalName || origInfo?.originalName) && (
                                        <span className="text-[10px] text-slate-600 font-medium block mt-0.5">
                                          Original: <strong className="text-slate-900 font-black">{kitInfo.originalName || origInfo?.originalName}</strong>
                                          {(kitInfo.brand || origInfo?.brand) && <span className="text-slate-400"> ({kitInfo.brand || origInfo?.brand})</span>}
                                        </span>
                                      )}
                                    </div>
                                    <span className="font-mono font-black text-indigo-700 shrink-0">
                                      Cant: {item.quantity}
                                    </span>
                                  </div>
                                  <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
                                    <span className="px-2 py-0.5 rounded bg-white border border-purple-200 text-purple-800">
                                      {kitInfo.isPlus ? '1.5 Oz PLUS (1 Oz + ½ Oz)' : '1 Oz Estándar'}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        kitInfo.bottleImageUrl &&
                                        setZoomedBottle({
                                          imageUrl: kitInfo.bottleImageUrl,
                                          name: kitInfo.bottleName,
                                          puesto: kitInfo.bottlePuesto,
                                        })
                                      }
                                      title="Click para ver el bote en mayor tamaño"
                                      className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-white border border-purple-200 text-slate-800 hover:border-purple-400 cursor-zoom-in transition-all"
                                    >
                                      {kitInfo.bottleImageUrl && (
                                        <img
                                          src={kitInfo.bottleImageUrl}
                                          alt={kitInfo.bottleName}
                                          className="w-5 h-5 object-contain rounded"
                                        />
                                      )}
                                      <span>{kitInfo.bottleName} (Estante: {kitInfo.bottlePuesto})</span>
                                    </button>
                                    <span className="px-2 py-0.5 rounded bg-white border border-purple-200 text-emerald-800">
                                      {kitInfo.hasLabel ? 'Con Etiqueta' : 'Sin Etiqueta'}
                                    </span>
                                  </div>
                                </div>
                              );
                            }
                            const bottleInfo = resolveBottleImageInfo(item, products);
                            return (
                              <div key={idx} className="p-2 rounded-xl bg-slate-50 border border-slate-200 text-xs flex justify-between items-center gap-2">
                                <div className="flex items-center gap-2.5 truncate min-w-0 flex-1">
                                  {bottleInfo && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setZoomedBottle({
                                          imageUrl: bottleInfo.imageUrl,
                                          name: bottleInfo.bottleName,
                                          puesto: bottleInfo.puesto,
                                        })
                                      }
                                      title="Click para ver imagen del bote en mayor tamaño"
                                      className="relative w-10 h-10 rounded-lg border border-indigo-200 bg-white p-0.5 shrink-0 shadow-2xs hover:ring-2 hover:ring-indigo-500 transition-all cursor-zoom-in group"
                                    >
                                      <img
                                        src={bottleInfo.imageUrl}
                                        alt={bottleInfo.bottleName}
                                        className="w-full h-full object-contain rounded"
                                      />
                                      <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full bg-indigo-600 text-white flex items-center justify-center shadow-2xs">
                                        <ZoomIn className="w-2 h-2" />
                                      </span>
                                    </button>
                                  )}
                                  <div className="truncate min-w-0 flex-1">
                                    <span className="font-bold text-slate-800 block truncate">
                                      {item.name}
                                      {(item.productId === 'ENVIO-DOM' || String(item.name || '').toLowerCase().includes('envío a domicilio')) && (
                                        <span className="ml-2 inline-flex items-center px-1.5 py-0.2 rounded bg-blue-100 text-blue-900 border border-blue-200 font-mono font-black text-[10px]">
                                          Cobro envío: ${Number(item.total || item.price || order.shippingCost || 2.9).toFixed(2)}
                                        </span>
                                      )}
                                    </span>
                                    {origInfo?.originalName && (
                                      <span className="text-[10px] text-slate-500 font-medium block truncate mt-0.5">
                                        Original: <strong className="text-slate-900 font-black">{origInfo.originalName}</strong>
                                        {origInfo.brand && <span className="text-slate-400"> ({origInfo.brand})</span>}
                                      </span>
                                    )}
                                  </div>
                                </div>
                                <span className="font-mono font-black text-indigo-700 shrink-0">{item.quantity} {/^\d/.test(String(item.unit || '').trim()) ? `× ${item.unit}` : (item.unit || 'Oz')}</span>
                              </div>
                            );
                          })}
                        </div>

                        <div
                          className={`mb-3 px-3 py-2 rounded-xl border flex items-center justify-between gap-2 text-xs ${
                            paymentInfo.isPaid
                              ? 'bg-green-50/80 border-green-200'
                              : 'bg-amber-50/80 border-amber-200'
                          }`}
                        >
                          <div className="truncate min-w-0">
                            <span className="text-slate-500 font-semibold">Cliente: </span>
                            <strong className="font-black text-slate-900">{order.cliente?.nombre || 'Consumidor Final'}</strong>
                            {customerPhone && (
                              <>
                                <span className="mx-1.5 text-slate-300">•</span>
                                <span className="font-mono font-bold text-slate-700">Tel: {customerPhone}</span>
                              </>
                            )}
                            <span className="mx-1.5 text-slate-300">•</span>
                            <span className={`font-black text-[10.5px] ${paymentInfo.isPaid ? 'text-green-800' : 'text-amber-900'}`}>
                              {paymentInfo.badgeText}
                            </span>
                          </div>
                          <div className="text-right shrink-0 font-mono">
                            <span className={`text-[10.5px] font-bold uppercase mr-1.5 ${paymentInfo.isPaid ? 'text-green-800' : 'text-amber-900'}`}>
                              {paymentInfo.isPaid ? 'Total pagado:' : 'Total a cancelar:'}
                            </span>
                            <strong className={`text-sm font-black ${paymentInfo.isPaid ? 'text-green-900' : 'text-amber-950'}`}>
                              ${resolveOrderTotal(order).toFixed(2)}
                            </strong>
                          </div>
                        </div>
                      </div>

                      <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handlePrintOrderTicket(order)}
                          title="Imprimir Orden de Despacho en ticketera térmica 80mm"
                          className="clay-btn clay-btn-light px-2.5 py-1.5 text-xs font-bold flex items-center gap-1.5 text-indigo-700 hover:text-indigo-800 hover:bg-indigo-50 border border-indigo-200"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>Imprimir Tk</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadDispatchTicketPdf(order, products)}
                          title="Descargar PDF de Orden de Despacho (80mm)"
                          className="clay-btn clay-btn-light px-2.5 py-1.5 text-xs font-bold flex items-center gap-1.5 text-slate-700 hover:text-slate-900 hover:bg-slate-100 border border-slate-200"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>PDF</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCancelOrder(order.id, order.channel)}
                          title="Anular comanda y devolver inventario"
                          className="clay-btn clay-btn-light px-2.5 py-1.5 text-xs font-bold flex items-center gap-1.5 text-rose-600 hover:text-rose-700 hover:bg-rose-50 border border-rose-200"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Anular</span>
                        </button>
                        {order.channel === 'ONLINE' && (
                        <button
                          onClick={() => handleMarkAsCompleted(order.id)}
                          className="clay-btn clay-btn-primary px-3.5 py-1.5 text-xs font-black flex items-center gap-1.5 !bg-indigo-600 !shadow-[3px_4px_10px_rgba(79,70,229,0.35)]"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Marcar como Entregado</span>
                        </button>
                        )}
                      </div>
                    </div>
                  );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ======================================================================= */}
          {/* TAB 3: ENTREGADOS                                                       */}
          {/* ======================================================================= */}
          {bodegaTab === 'entregados' && (
            <div className="space-y-4">
              <div className="clay-card p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <div>
                  <h2 className="text-base font-black text-slate-800 flex items-center gap-2">
                    <span>Historial de Pedidos Entregados</span>
                    <span className="clay-badge bg-blue-100 text-blue-800 text-xs font-bold px-2.5 py-0.5">
                      {filteredOrders.length} entregados
                    </span>
                  </h2>
                  <p className="text-xs text-slate-500 font-medium">
                    Registro de comandas despachadas y entregadas a clientes o vendedoras.
                  </p>
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none z-10" />
                  <input
                    type="text"
                    placeholder="Buscar entregado..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="clay-input has-icon w-full pr-3 py-1.5 text-xs font-bold"
                  />
                </div>
              </div>

              <div className="clay-card overflow-hidden p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50/70 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">
                        <th className="py-3 px-4">Hora</th>
                        <th className="py-3 px-4">Comanda</th>
                        <th className="py-3 px-4">Cliente</th>
                        <th className="py-3 px-4">Vendedor</th>
                        <th className="py-3 px-4 text-center">Volumen Despachado</th>
                        <th className="py-3 px-4 text-right">Total Cancelado</th>
                        <th className="py-3 px-4 text-center">Estado</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredOrders.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-10 text-center text-slate-400 font-medium">
                            No se han registrado entregas todavía.
                          </td>
                        </tr>
                      ) : (
                        filteredOrders.map(order => {
                          const paymentInfo = getOrderPaymentDisplayInfo(order);
                          const customerPhone =
                            order.cliente?.telefono ||
                            (order as any).customerPhone ||
                            order.domicilio?.customerPhone ||
                            '';
                          return (
                          <tr key={order.id} className="hover:bg-slate-50/60 transition-colors">
                            <td className="py-2.5 px-4 font-mono text-slate-500 font-bold">
                              {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </td>
                            <td className="py-2.5 px-4 font-mono font-black text-indigo-700">
                              #{order.saleNumber}
                            </td>
                            <td className="py-2.5 px-4 font-bold text-slate-800">
                              <div>{order.cliente?.nombre || 'Consumidor Final'}</div>
                              {customerPhone && (
                                <div className="text-[11px] font-mono font-semibold text-slate-500">
                                  Tel: {customerPhone}
                                </div>
                              )}
                            </td>
                            <td className="py-2.5 px-4 text-slate-600">
                              {order.vendedor || 'Caja 1'}
                            </td>
                            <td className="py-2.5 px-4 text-center font-mono font-black text-slate-700">
                              {(order.items || []).reduce((a, b) => a + Number(b.quantity || 0), 0)} {(order.items || []).some(i => i.unit === 'Onza') ? 'Oz' : 'Un.'}
                            </td>
                            <td className="py-2.5 px-4 text-right">
                              <span className="font-mono font-black text-emerald-700 block">
                                ${resolveOrderTotal(order).toFixed(2)}
                              </span>
                              <span className="text-[10px] font-bold text-slate-500 block">
                                {paymentInfo.badgeText}
                              </span>
                            </td>
                            <td className="py-2.5 px-4 text-center">
                              <span className="clay-badge text-[10px] font-black px-2.5 py-0.5 bg-green-100 text-green-800 border border-green-200">
                                Entregado
                              </span>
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
          )}

          {/* ======================================================================= */}
          {/* TAB 4: INVENTARIO (CONSULTA SIN DINERO NI PRECIOS)                       */}
          {/* ======================================================================= */}
          {bodegaTab === 'inventario' && (
            <div className="space-y-4">
              
              <div className="clay-card p-4 space-y-3">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                  <div>
                    <h2 className="text-base font-black text-slate-800 flex items-center gap-2">
                      <span>Consulta de Stock Físico & Puestos en Estantería</span>
                      <span className="clay-badge text-xs bg-indigo-100 text-indigo-800 font-bold px-2.5 py-0.5">
                        {filteredStock.length} productos
                      </span>
                    </h2>
                    <p className="text-xs text-slate-500 font-medium">
                      Ubicación de frascos, esencias e insumos • <strong className="text-amber-800 font-bold">Vista libre de precios comerciales</strong>
                    </p>
                  </div>

                  {/* Filtro rápido de existencia y botón de Envasado de Kg */}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEnvasarProduct(null);
                        setIsEnvasarModalOpen(true);
                      }}
                      className="clay-btn clay-btn-primary px-3 py-1.5 text-xs font-black flex items-center gap-1.5 !bg-indigo-600 shadow-sm"
                    >
                      <Droplets className="w-3.5 h-3.5" />
                      <span>🧪 Envasar Kg</span>
                    </button>
                    <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
                    <button
                      onClick={() => setStockFilterType('ALL')}
                      className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all ${
                        stockFilterType === 'ALL' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500'
                      }`}
                    >
                      Todos
                    </button>
                    <button
                      onClick={() => setStockFilterType('IN_STOCK')}
                      className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all ${
                        stockFilterType === 'IN_STOCK' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-500'
                      }`}
                    >
                      Con Stock (&gt;0)
                    </button>
                    <button
                      onClick={() => setStockFilterType('OUT_OF_STOCK')}
                      className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all ${
                        stockFilterType === 'OUT_OF_STOCK' ? 'bg-rose-600 text-white shadow-sm' : 'text-slate-500'
                      }`}
                    >
                      Stock Cero (0)
                    </button>
                    <button
                      onClick={() => setStockFilterType('IN_GARRAFA')}
                      className={`px-2.5 py-1 text-[11px] font-black rounded-lg transition-all flex items-center gap-1 ${
                        stockFilterType === 'IN_GARRAFA'
                          ? 'bg-amber-600 text-white shadow-sm'
                          : 'text-amber-900 bg-amber-100/80 hover:bg-amber-200'
                      }`}
                    >
                      <span>🛢️ Inventario de Kg ({products.filter(p => Number(p.stockKg || 0) > 0).length})</span>
                    </button>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2.5">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none z-10" />
                    <input
                      type="text"
                      placeholder="Buscar por fragancia, inspiración, SKU (#100) o Puesto (A1)..."
                      value={stockSearch}
                      onChange={(e) => setStockSearch(e.target.value)}
                      className="clay-input has-icon w-full pr-3 py-2 text-xs font-bold"
                    />
                  </div>

                  <div className="flex gap-1 overflow-x-auto pb-1 scrollbar-none">
                    {['Todos', ...PERFUME_CATEGORIES].map(cat => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setSelectedStockCategory(cat)}
                        className={`px-2.5 py-1.5 rounded-xl text-[10.5px] font-bold transition-all whitespace-nowrap ${
                          selectedStockCategory === cat
                            ? 'bg-amber-600 text-white shadow-sm'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Tabla de Existencias Físicas */}
              <div className="clay-card overflow-hidden p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50/70 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">
                        <th className="py-2.5 px-3" style={{ width: '10%' }}>SKU</th>
                        <th className="py-2.5 px-3" style={{ width: '18%' }}>Ubicación Física</th>
                        <th className="py-2.5 px-3" style={{ width: '42%' }}>Descripción del Producto</th>
                        <th className="py-2.5 px-3" style={{ width: '15%' }}>Categoría</th>
                        <th className="py-2.5 px-3 text-right" style={{ width: '15%' }}>Existencia Física</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredStock.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-10 text-center text-slate-400">
                            No se encontraron productos coincidentes con los filtros.
                          </td>
                        </tr>
                      ) : (
                        filteredStock.slice(0, 100).map(prod => (
                          <tr key={prod.id} className="hover:bg-amber-50/40 transition-colors">
                            <td className="py-2 px-3 font-mono font-bold text-indigo-700">
                              #{prod.sku}
                            </td>
                            <td className="py-2 px-3">
                              {prod.puesto ? (
                                <span className="clay-badge text-[10px] font-mono font-black text-amber-950 bg-amber-100 px-2 py-0.5 border border-amber-300">
                                  📍 Puesto: {prod.puesto}
                                </span>
                              ) : (
                                <span className="text-[10px] text-slate-400 italic">General</span>
                              )}
                            </td>
                            <td className="py-2 px-3">
                              {(() => {
                                const bottleInfo = resolveBottleImageInfo(prod, products);
                                return (
                                  <div className="flex items-center gap-2.5">
                                    {bottleInfo && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setZoomedBottle({
                                            imageUrl: bottleInfo.imageUrl,
                                            name: bottleInfo.bottleName,
                                            puesto: prod.puesto || bottleInfo.puesto,
                                          })
                                        }
                                        title="Click para ver imagen del bote en mayor tamaño"
                                        className="relative w-10 h-10 rounded-lg border border-indigo-200 bg-white p-0.5 shrink-0 shadow-2xs hover:ring-2 hover:ring-indigo-500 transition-all cursor-zoom-in group"
                                      >
                                        <img
                                          src={bottleInfo.imageUrl}
                                          alt={bottleInfo.bottleName}
                                          className="w-full h-full object-contain rounded"
                                        />
                                        <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full bg-indigo-600 text-white flex items-center justify-center shadow-2xs">
                                          <ZoomIn className="w-2 h-2" />
                                        </span>
                                      </button>
                                    )}
                                    <div className="min-w-0">
                                      <span className="font-extrabold text-slate-800 block text-xs">
                                        {prod.officialName || prod.name}
                                      </span>
                                      {prod.officialName && prod.officialName !== prod.name ? (
                                        <span className="text-[10.5px] text-amber-900 font-semibold block">
                                          Original: <strong className="text-slate-800">{prod.name}</strong>
                                          {prod.brand && <span className="text-slate-400"> ({prod.brand})</span>}
                                        </span>
                                      ) : prod.brand ? (
                                        <span className="text-[10px] text-slate-400 font-medium">
                                          Inspiración / Marca: {prod.brand}
                                        </span>
                                      ) : null}
                                    </div>
                                  </div>
                                );
                              })()}
                            </td>
                            <td className="py-2 px-3">
                              <span className="text-[10.5px] text-slate-600 font-medium">
                                {prod.category}
                              </span>
                            </td>
                            <td className="py-2 px-3 text-right">
                              <div className="flex flex-col items-end gap-1">
                                <div className="flex items-center gap-1.5 flex-wrap justify-end">
                                  <span className={`font-mono font-black text-xs px-2 py-0.5 rounded-lg ${
                                    prod.stock <= 0 
                                      ? 'bg-rose-100 text-rose-800' 
                                      : prod.stock <= prod.minStock
                                      ? 'bg-amber-100 text-amber-800'
                                      : 'bg-emerald-100 text-emerald-800'
                                  }`}>
                                    {prod.stock} {prod.unit === 'Onza' ? 'Oz' : prod.unit}
                                  </span>
                                  {(prod.category === 'Esencias para Perfume' || prod.unit === 'Onza') && (
                                    <span className="font-mono font-black text-[11px] px-2 py-0.5 rounded-lg bg-indigo-100 text-indigo-800">
                                      {prod.stockHalf || 0} ½ Oz
                                    </span>
                                  )}
                                </div>
                                {(prod.category === 'Esencias para Perfume' || prod.unit === 'Onza' || prod.unit === '20 ML') && (
                                  <div className="flex items-center gap-1.5">
                                    {Number(prod.stockKg || 0) > 0 && (
                                      <span className="text-[10px] font-mono font-black px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300">
                                        🛢️ Garrafa: {prod.stockKg} Kg
                                      </span>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEnvasarProduct(prod);
                                        setIsEnvasarModalOpen(true);
                                      }}
                                      className="px-2 py-0.5 rounded-lg text-[10px] font-black bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white border border-indigo-200 transition-colors cursor-pointer"
                                      title="Envasar Kg a Onzas (1 Oz y ½ Oz)"
                                    >
                                      🧪 Envasar Kg
                                    </button>
                                  </div>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {filteredStock.length > 100 && (
                  <div className="p-3 bg-slate-50 border-t border-slate-200 text-center text-xs text-slate-500 font-bold">
                    Mostrando los primeros 100 productos de {filteredStock.length}. Utiliza el buscador para encontrar puestos específicos.
                  </div>
                )}
              </div>

            </div>
          )}

          {/* ======================================================================= */}
          {/* TAB 5: INGRESO DE COMPRAS (CONFRONTACIÓN FÍSICA Y APLICACIÓN)            */}
          {/* ======================================================================= */}
          {bodegaTab === 'ingreso_compras' && (
            <div className="space-y-4">
              
              {/* Encabezado con Sub-pestañas */}
              <div className="clay-card p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
                <div>
                  <h2 className="text-base font-black text-slate-800 flex items-center gap-2">
                    <span>Recepción e Ingreso de Compras a Bodega</span>
                    {pendingPurchasesCount > 0 && (
                      <span className="clay-badge bg-amber-100 text-amber-900 text-xs font-black px-2 py-0.5 animate-pulse">
                        {pendingPurchasesCount} {pendingPurchasesCount === 1 ? 'pendiente' : 'pendientes'}
                      </span>
                    )}
                  </h2>
                  <p className="text-xs text-slate-500 font-medium">
                    Confronta la mercancía física contra el DTE del sistema. Al confirmar que las cantidades coinciden, aplícalas al stock oficial.
                  </p>
                </div>

                {/* Subpestañas */}
                <div className="flex items-center gap-2 bg-slate-100 p-1.5 rounded-2xl border border-slate-200">
                  <button
                    onClick={() => {
                      setComprasSubTab('pendientes');
                      setActiveConfrontationPurchase(null);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                      comprasSubTab === 'pendientes'
                        ? 'clay-btn-primary !bg-amber-600 !shadow-[3px_4px_10px_rgba(217,119,6,0.35)]'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <ArrowDownToLine className="w-3.5 h-3.5" />
                    <span>Pendientes de Ingreso</span>
                    <span className="text-[10px] ml-1 px-1.5 py-0.2 rounded-full bg-white/30 text-white font-mono">
                      {pendingPurchasesCount}
                    </span>
                  </button>

                  <button
                    onClick={() => {
                      setComprasSubTab('historial');
                      setActiveConfrontationPurchase(null);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                      comprasSubTab === 'historial'
                        ? 'clay-btn-primary !bg-indigo-600 !shadow-[3px_4px_10px_rgba(79,70,229,0.35)]'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <ClipboardCheck className="w-3.5 h-3.5" />
                    <span>Historial de Ingresos</span>
                    <span className="text-[10px] ml-1 px-1.5 py-0.2 rounded-full bg-white/30 text-white font-mono">
                      {receivedPurchases.length}
                    </span>
                  </button>
                </div>
              </div>

              {/* Botón de Ayuda para Pruebas: Simular Compra */}
              {pendingPurchasesCount === 0 && comprasSubTab === 'pendientes' && (
                <div className="clay-card p-4 bg-indigo-50/50 border border-indigo-200/80 flex flex-col sm:flex-row justify-between items-center gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-bold text-xs text-indigo-900">¿Deseas probar la confrontación de compras ahora?</h4>
                      <p className="text-[11px] text-indigo-700">
                        Genera una compra de prueba con DTE de Hacienda para verificar cómo el bodeguero confronta y aplica el stock.
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={handleSimulatePendingPurchase}
                    className="clay-btn clay-btn-primary px-3.5 py-2 text-xs font-bold flex items-center gap-1.5 shrink-0 !bg-indigo-600"
                  >
                    <PlusCircle className="w-3.5 h-3.5" />
                    <span>Simular Compra de Prueba</span>
                  </button>
                </div>
              )}

              {/* MODAL / PANEL DE CONFRONTACIÓN ACTIVA */}
              {activeConfrontationPurchase ? (
                <div className="clay-card p-5 space-y-4 border-2 border-amber-400 animate-in zoom-in-95 duration-150">
                  
                  {/* Encabezado de la Confrontación */}
                  <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3 pb-3 border-b border-slate-200">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-black text-base text-amber-800">
                          {activeConfrontationPurchase.purchaseNumber}
                        </span>
                        <span className="clay-badge bg-blue-100 text-blue-800 text-[10.5px] font-black px-2 py-0.5">
                          {activeConfrontationPurchase.tipoDte}
                        </span>
                        <span className="clay-badge bg-amber-100 text-amber-900 text-[10px] font-black px-2 py-0.5 animate-pulse">
                          🟡 En Proceso de Confrontación
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 font-bold mt-1">
                        Proveedor: <span className="text-slate-800">{activeConfrontationPurchase.supplierName}</span> • Factura/DTE: <span className="font-mono text-indigo-700">{activeConfrontationPurchase.controlNumber || activeConfrontationPurchase.docNumber}</span>
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={handleVerifyAllMatch}
                        className="clay-btn clay-btn-primary px-3.5 py-1.5 text-xs font-black flex items-center gap-1.5 !bg-emerald-600 shadow-sm"
                        title="Marca todas las cantidades recibidas iguales a las facturadas"
                      >
                        <Check className="w-4 h-4" />
                        <span>Verificar Todo (100% Coincide)</span>
                      </button>
                      <button
                        onClick={() => setActiveConfrontationPurchase(null)}
                        className="clay-btn clay-btn-light px-3 py-1.5 text-xs font-bold text-slate-600"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>

                  {/* Tabla de Confrontación Producto por Producto */}
                  <div className="overflow-x-auto rounded-xl border border-slate-200">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-100/90 text-[10.5px] font-bold text-slate-600 uppercase tracking-wider border-b border-slate-200">
                          <th className="py-2.5 px-3">Puesto Físico</th>
                          <th className="py-2.5 px-3">SKU</th>
                          <th className="py-2.5 px-3">Descripción del Producto</th>
                          <th className="py-2.5 px-3 text-center">Cant. Facturada (Sistema)</th>
                          <th className="py-2.5 px-3 text-center">Cant. Física Recibida</th>
                          <th className="py-2.5 px-3 text-center">Estado Confrontación</th>
                          <th className="py-2.5 px-3 text-center">Inspección Física</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 bg-white">
                        {activeConfrontationPurchase.items.map((item, idx) => {
                          const prod = products.find(p => p.id === item.productId);
                          const shelf = prod?.puesto || 'A1';
                          const expected = item.quantity;
                          const received = receivedQuantities[item.productId] ?? expected;
                          const isInspected = inspectedItems[item.productId] || false;
                          const diff = received - expected;

                          return (
                            <tr key={idx} className="hover:bg-amber-50/20 transition-colors">
                              <td className="py-3 px-3">
                                <span className="clay-badge text-[10px] font-mono font-black text-amber-950 bg-amber-100 px-2 py-0.5 border border-amber-300">
                                  📍 Puesto: {shelf}
                                </span>
                              </td>
                              <td className="py-3 px-3 font-mono font-bold text-indigo-700">
                                #{item.productSku || prod?.sku || 'S/N'}
                              </td>
                              <td className="py-3 px-3">
                                <span className="font-black text-slate-800 block">{item.productName}</span>
                                <span className="text-[10px] text-slate-400 font-medium">Unidad: {item.unit}</span>
                              </td>
                              <td className="py-3 px-3 text-center">
                                <span className="font-mono font-black text-xs text-slate-800 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200">
                                  {expected} {item.unit}
                                </span>
                              </td>
                              <td className="py-3 px-3 text-center">
                                <div className="inline-flex items-center gap-1.5">
                                  <input
                                    type="number"
                                    min="0"
                                    step="any"
                                    value={received}
                                    onChange={(e) => {
                                      const val = parseFloat(e.target.value) || 0;
                                      setReceivedQuantities(prev => ({ ...prev, [item.productId]: val }));
                                    }}
                                    className="clay-input w-20 py-1 px-2 text-xs font-mono font-black text-center text-indigo-800"
                                  />
                                  <span className="text-[10px] font-bold text-slate-400">{item.unit}</span>
                                </div>
                              </td>
                              <td className="py-3 px-3 text-center">
                                {diff === 0 ? (
                                  <span className="clay-badge text-[10px] font-black px-2 py-0.5 bg-emerald-100 text-emerald-800 border border-emerald-300">
                                    ✅ Coincide Exacto
                                  </span>
                                ) : diff < 0 ? (
                                  <span className="clay-badge text-[10px] font-black px-2 py-0.5 bg-rose-100 text-rose-800 border border-rose-300">
                                    ⚠️ Faltante ({diff} {item.unit})
                                  </span>
                                ) : (
                                  <span className="clay-badge text-[10px] font-black px-2 py-0.5 bg-blue-100 text-blue-800 border border-blue-300">
                                    ℹ️ Sobrante (+{diff} {item.unit})
                                  </span>
                                )}
                              </td>
                              <td className="py-3 px-3 text-center">
                                <label className="inline-flex items-center gap-1.5 cursor-pointer text-[11px] font-bold text-slate-700">
                                  <input
                                    type="checkbox"
                                    checked={isInspected}
                                    onChange={(e) => {
                                      const checked = e.target.checked;
                                      setInspectedItems(prev => ({ ...prev, [item.productId]: checked }));
                                    }}
                                    className="w-4 h-4 rounded text-emerald-600 cursor-pointer"
                                  />
                                  <span>{isInspected ? 'Revisado' : 'Pendiente'}</span>
                                </label>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Notas de Recepción y Persona Responsable */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Responsable de Recepción en Bodega:
                      </label>
                      <input
                        type="text"
                        value={receivedByPerson}
                        onChange={(e) => setReceivedByPerson(e.target.value)}
                        placeholder="Nombre de quien recibe la mercadería..."
                        className="clay-input w-full py-1.5 px-3 text-xs font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Observaciones / Estado del Envío:
                      </label>
                      <input
                        type="text"
                        value={receptionNotes}
                        onChange={(e) => setReceptionNotes(e.target.value)}
                        placeholder="Ej. Cajas selladas sin roturas, lote verificado..."
                        className="clay-input w-full py-1.5 px-3 text-xs font-bold"
                      />
                    </div>
                  </div>

                  {/* Botón de Aplicación Final */}
                  <div className="pt-3 border-t border-slate-200 flex flex-col sm:flex-row justify-between items-center gap-3">
                    <p className="text-[11px] text-slate-500 font-medium">
                      ⚠️ Al confirmar, las cantidades físicas recibidas se sumarán directamente al stock y quedará registrado el movimiento en el Kárdex oficial.
                    </p>
                    <button
                      onClick={handleApplyReception}
                      className="clay-btn clay-btn-primary px-5 py-2.5 text-xs font-black flex items-center gap-2 !bg-emerald-600 !shadow-[3px_4px_12px_rgba(16,185,129,0.4)] shrink-0"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Confirmar y Aplicar Ingreso a Bodega</span>
                    </button>
                  </div>

                </div>
              ) : null}

              {/* LISTADO DE COMPRAS PENDIENTES */}
              {comprasSubTab === 'pendientes' && !activeConfrontationPurchase && (
                <div className="space-y-3">
                  {pendingPurchases.length === 0 ? (
                    <div className="clay-card p-12 text-center text-slate-400">
                      <ClipboardCheck className="w-12 h-12 mx-auto mb-2 text-emerald-500/50" />
                      <h3 className="text-sm font-bold text-slate-700">No hay compras pendientes de ingreso</h3>
                      <p className="text-xs text-slate-500 mt-1">
                        Cuando en Administración se registre una factura de compra (CCF o Factura), aparecerá aquí para que confrontes la mercancía antes de ingresarla al inventario.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {pendingPurchases.map(pur => (
                        <div 
                          key={pur.id} 
                          className="clay-card p-4 flex flex-col justify-between border-l-4 border-amber-500 hover:shadow-md transition-all space-y-3"
                        >
                          <div>
                            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                              <div className="flex items-center gap-2">
                                <span className="font-mono font-black text-sm text-amber-800">
                                  {pur.purchaseNumber}
                                </span>
                                <span className="clay-badge text-[10px] font-black px-2 py-0.5 bg-blue-100 text-blue-800">
                                  {pur.tipoDte}
                                </span>
                                <span className="clay-badge text-[9.5px] font-black px-2 py-0.5 bg-amber-100 text-amber-900 animate-pulse">
                                  🟡 Pendiente de Recibir
                                </span>
                              </div>
                              <span className="text-[10px] font-mono font-bold text-slate-400">
                                {pur.purchaseDate}
                              </span>
                            </div>

                            <div className="mt-2 space-y-1">
                              <h4 className="font-black text-xs text-slate-800 line-clamp-1" title={pur.supplierName}>
                                {pur.supplierName}
                              </h4>
                              <p className="text-[10.5px] text-slate-500 font-mono">
                                Factura / Control: <strong className="text-slate-700">{pur.controlNumber || pur.docNumber}</strong>
                              </p>
                            </div>

                            {/* Detalle de ítems esperados */}
                            <div className="mt-2.5 p-2 bg-slate-50 rounded-xl space-y-1">
                              <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">
                                Insumos Facturados ({pur.items.length}):
                              </span>
                              {pur.items.map((it, idx) => (
                                <div key={idx} className="flex justify-between items-center text-[11px]">
                                  <span className="font-bold text-slate-700 truncate max-w-[200px]">{it.productName}</span>
                                  <span className="font-mono font-black text-indigo-700 shrink-0">{it.quantity} {it.unit}</span>
                                </div>
                              ))}
                            </div>
                          </div>

                          <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                            <span className="text-[10.5px] text-slate-400 font-medium">
                              Condición: <strong>{pur.condicion}</strong>
                            </span>
                            <button
                              onClick={() => handleOpenConfrontation(pur)}
                              className="clay-btn clay-btn-primary px-3.5 py-1.5 text-xs font-black flex items-center gap-1.5 !bg-amber-600 !shadow-[3px_4px_10px_rgba(217,119,6,0.35)]"
                            >
                              <ArrowDownToLine className="w-3.5 h-3.5" />
                              <span>Confrontar y Recibir</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* HISTORIAL DE COMPRAS YA INGRESADAS */}
              {comprasSubTab === 'historial' && !activeConfrontationPurchase && (
                <div className="clay-card overflow-hidden p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50/70 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">
                          <th className="py-2.5 px-3">Fecha Ingreso</th>
                          <th className="py-2.5 px-3">Compra</th>
                          <th className="py-2.5 px-3">Proveedor</th>
                          <th className="py-2.5 px-3">DTE / Factura</th>
                          <th className="py-2.5 px-3">Recibido por</th>
                          <th className="py-2.5 px-3">Observaciones de Bodega</th>
                          <th className="py-2.5 px-3 text-center">Estado</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {receivedPurchases.length === 0 ? (
                          <tr>
                            <td colSpan={7} className="py-10 text-center text-slate-400 font-medium">
                              No hay compras ingresadas en el historial todavía.
                            </td>
                          </tr>
                        ) : (
                          receivedPurchases.map(pur => (
                            <tr key={pur.id} className="hover:bg-slate-50/60 transition-colors">
                              <td className="py-2.5 px-3 font-mono font-bold text-slate-500">
                                {pur.receivedAt ? new Date(pur.receivedAt).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }) : pur.purchaseDate}
                              </td>
                              <td className="py-2.5 px-3 font-mono font-black text-indigo-700">
                                {pur.purchaseNumber}
                              </td>
                              <td className="py-2.5 px-3 font-bold text-slate-800">
                                {pur.supplierName}
                              </td>
                              <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600">
                                {pur.controlNumber || pur.docNumber}
                              </td>
                              <td className="py-2.5 px-3 font-medium text-slate-700">
                                {pur.receivedBy || 'Bodega'}
                              </td>
                              <td className="py-2.5 px-3 text-slate-600 text-[11px] italic max-w-xs truncate" title={pur.receivedNotes}>
                                {pur.receivedNotes || 'Ingreso completo sin incidencias'}
                              </td>
                              <td className="py-2.5 px-3 text-center">
                                <span className="clay-badge text-[10px] font-black px-2.5 py-0.5 bg-emerald-100 text-emerald-800 border border-emerald-200">
                                  🟢 Ingresado
                                </span>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

            </div>
          )}

          {/* ======================================================================= */}
          {/* TAB 6: PEDIDOS ECOMMERCE                                                */}
          {/* ======================================================================= */}
          {bodegaTab === 'ecommerce' && <EcommerceOrdersPanel />}

          {/* ======================================================================= */}
          {/* TAB 7: PEDIDOS A DOMICILIO (POS)                                        */}
          {/* ======================================================================= */}
          {bodegaTab === 'domicilio' && <PosDomicilioPanel onOrderChanged={fetchEcommerceOrders} />}

        </main>
      </div>

      {/* ========================================================================= */}
      {/* MODAL DE VISTA AMPLIADA DEL BOTE (CLICK TO ZOOM)                          */}
      {/* ========================================================================= */}
      {zoomedBottle && (
        <div
          onClick={() => setZoomedBottle(null)}
          className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="clay-card bg-white max-w-md w-full rounded-2xl overflow-hidden shadow-2xl border border-slate-200"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-slate-50">
              <div className="min-w-0 pr-2">
                <span className="text-[10px] font-black uppercase tracking-wider text-indigo-600 block">
                  Vista Ampliada de Frasco / Bote
                </span>
                <h3 className="font-black text-sm text-slate-900 truncate">
                  {zoomedBottle.name}
                </h3>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {zoomedBottle.puesto && (
                  <span className="clay-badge text-xs font-mono font-black px-2.5 py-1 bg-amber-100 text-amber-950 border border-amber-300">
                    📍 Puesto: {zoomedBottle.puesto}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setZoomedBottle(null)}
                  className="p-1.5 rounded-xl bg-slate-200/80 hover:bg-rose-100 text-slate-700 hover:text-rose-700 transition-colors cursor-pointer"
                  title="Cerrar vista ampliada"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-6 bg-white flex flex-col items-center justify-center">
              <img
                src={zoomedBottle.imageUrl}
                alt={zoomedBottle.name}
                className="w-full max-h-[65vh] object-contain rounded-xl"
              />
            </div>

            <div className="px-4 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">
                Verifica el diseño y tapa del bote antes de empacar
              </span>
              <button
                type="button"
                onClick={() => setZoomedBottle(null)}
                className="clay-btn clay-btn-primary px-4 py-1.5 text-xs font-black rounded-xl cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      <EnvasarKgModal
        isOpen={isEnvasarModalOpen}
        onClose={() => {
          setIsEnvasarModalOpen(false);
          setEnvasarProduct(null);
        }}
        product={envasarProduct}
        allProducts={products}
        defaultUserName={currentUser?.name || receivedByPerson || 'Bodega'}
        onSuccess={(updatedProd, summary) => {
          const next = products.map(p => (p.id === updatedProd.id ? { ...p, ...updatedProd } : p));
          setProducts(next);
          saveStoredProducts(next);
          showToast(
            `🧪 Envasado aplicado: +${summary.addedOz} Oz y +${summary.addedHalf} ½ Oz (${summary.equivOz} oz equiv.) en ${updatedProd.name}`
          );
        }}
      />

    </div>
  );
}
