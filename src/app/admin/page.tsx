'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { 
  LayoutDashboard, 
  Package, 
  Layers, 
  CalendarDays, 
  FileSpreadsheet, 
  TrendingUp, 
  Users, 
  ShieldAlert, 
  Settings, 
  DollarSign, 
  Search, 
  Plus, 
  Sliders, 
  CheckCircle2, 
  X, 
  Trash2, 
  Edit3, 
  Building, 
  KeyRound, 
  Printer, 
  Download,
  Droplets, 
  Filter,
  BarChart3,
  Calendar,
  Lock,
  ArrowUpRight,
  ReceiptText,
  FileCheck,
  Box,
  Check,
  ShoppingCart,
  History,
  Sparkles,
  BrainCircuit,
  ChevronDown,
  Store,
  ClipboardList
} from 'lucide-react';
import { 
  getStoredUsers, 
  UserAccount, 
  UserRole, 
  getStoredRoles, 
  saveStoredRoles, 
  CustomRole, 
  SYSTEM_VIEWS,
  getStaffToken 
} from '@/lib/auth';
import { INITIAL_PRODUCTS, ProductItem, PERFUME_CATEGORIES, SaleRecord, getStoredProducts, DATA_VERSION } from '@/lib/store';
import ComprasModule from '@/components/admin/ComprasModule';
import KardexModule from '@/components/admin/KardexModule';
import ConfiguracionKodeModule from '@/components/admin/ConfiguracionKodeModule';
import { AbastecimientoModule } from "@/components/admin/AbastecimientoModule";
import PlanillaModule from '@/components/admin/PlanillaModule';
import EnvasarKgModal from '@/components/inventory/EnvasarKgModal';

import AromaniakDashboardModule from '@/components/admin/AromaniakDashboardModule';
import FragranceTrendsModule from '@/components/admin/FragranceTrendsModule';
import PosTareasModule from '@/components/pos/PosTareasModule';
import {
  getStoredPurchases,
  saveStoredPurchases,
  getStoredSuppliers,
  saveStoredSuppliers,
  PurchaseRecord,
  Supplier
} from '@/lib/purchases';
import {
  getStoredKardex,
  saveStoredKardex,
  KardexMovement
} from '@/lib/kardex';

type AdminTab = 
  | 'dashboard' 
  | 'tendencia-fragancias'
  | 'tareas'
  | 'productos' 
  | 'alerta-inventario'
  | 'inventario-kg'
  | 'categorias' 
  | 'kardex'
  | 'ventas-dia' 
  | 'reportes-periodo' 
  | 'reportes-financieros' 
  | 'compras'
  | 'abastecimiento'
  | 'usuarios' 
  | 'roles' 
  | 'planilla'
  | 'configuracion'
  | 'configuracion-kode';

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [envasarProduct, setEnvasarProduct] = useState<ProductItem | null>(null);
  const [isEnvasarModalOpen, setIsEnvasarModalOpen] = useState(false);
  const [kgSearchQuery, setKgSearchQuery] = useState('');
  const [showAllEssencesInKgView, setShowAllEssencesInKgView] = useState(false);
  const [tareasPendingCount, setTareasPendingCount] = useState(0);

  const refreshAdminTareasCount = async () => {
    try {
      const staffToken = await getStaffToken();
      const res = await fetch('/api/pos-tasks?countOnly=1', {
        cache: 'no-store',
        headers: { ...(staffToken ? { 'x-staff-token': staffToken } : {}) },
      });
      const data = await res.json();
      if (data.success) setTareasPendingCount(Number(data.pendingCount || 0));
    } catch {}
  };

  useEffect(() => {
    refreshAdminTareasCount();
  }, [activeTab]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get('tab') as AdminTab | null;
      if (tabParam) {
        setActiveTab(tabParam);
      }
    }
  }, []);
  
  // Datos
  const [users, setUsers] = useState<UserAccount[]>([]);
  useEffect(() => {
    getStaffToken().then(staffToken => {
      fetch('/api/staff', {
        headers: {
          ...(staffToken ? { 'x-staff-token': staffToken } : {}),
        },
      })
        .then(res => res.json())
        .then(data => {
          if (data.success && Array.isArray(data.staff)) {
            setUsers(data.staff);
          }
        })
        .catch(err => console.error('Error loading staff', err));
    });
  }, []);
  const [products, setProducts] = useState<ProductItem[]>([]);

  const [sales, setSales] = useState<SaleRecord[]>([])

  const [categories, setCategories] = useState<string[]>(PERFUME_CATEGORIES);
  const [newCatName, setNewCatName] = useState('');

  // Filtros de Productos
  const [prodSearch, setProdSearch] = useState('');
  const [prodCatFilter, setProdCatFilter] = useState('Todos');

  // Modales
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };
  const [isBulkPriceModalOpen, setIsBulkPriceModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductItem | null>(null);
  const editingInitialStockRef = React.useRef<{ stock: number; stockHalf: number } | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isMobileAdminMenuOpen, setIsMobileAdminMenuOpen] = useState(false);

  // Estado Usuario
  const [editingUser, setEditingUser] = useState<UserAccount | null>(null);

  // Precios Masivos de Esencias
  const [bulkPrice, setBulkPrice] = useState('3.25');
  const [bulkPriceHalf, setBulkPriceHalf] = useState('1.65');
  const [bulkCost, setBulkCost] = useState('1.95');

  // Configuración de Perfume Terminado (Arma tu propio perfume 100ml)
  // Solo se configuran 2 valores: Valor Base del Perfume y Valor del Extra Shot
  const [kitBasePrice, setKitBasePrice] = useState('15.00');
  const [kitExtraShotPrice, setKitExtraShotPrice] = useState('3.00');
  const [isKitModalOpen, setIsKitModalOpen] = useState(false);
  const [isSavingKit, setIsSavingKit] = useState(false);

  // Precios actuales de referencia para esencias
  const sampleEssence = useMemo(() => {
    return products.find(p => p.category === 'Esencias para Perfume');
  }, [products]);

  const activeEssencePrice = sampleEssence?.price ?? 3.25;
  const activeEssenceHalfPrice = sampleEssence?.priceHalfOunce != null 
    ? Number(sampleEssence.priceHalfOunce) 
    : Number((activeEssencePrice / 2).toFixed(2));
  const activeEssenceCost = sampleEssence?.cost ?? 1.95;

  useEffect(() => {
    if (sampleEssence) {
      if (sampleEssence.price) setBulkPrice(sampleEssence.price.toString());
      if (sampleEssence.priceHalfOunce != null) {
        setBulkPriceHalf(sampleEssence.priceHalfOunce.toString());
      } else if (sampleEssence.price) {
        setBulkPriceHalf((sampleEssence.price / 2).toFixed(2));
      }
      if (sampleEssence.cost) setBulkCost(sampleEssence.cost.toString());
    }
  }, [sampleEssence]);

  // Cargar configuración de Perfume Terminado desde /api/kit-config
  useEffect(() => {
    fetch('/api/kit-config')
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          if (typeof data.basePrice === 'number') {
            setKitBasePrice(data.basePrice.toFixed(2));
          }
          if (typeof data.extraShotPrice === 'number') {
            setKitExtraShotPrice(data.extraShotPrice.toFixed(2));
          }
        }
      })
      .catch(err => console.error('Error cargando kit-config en admin:', err));
  }, []);

  // Reporte Filtro Período
  const [periodFilter, setPeriodFilter] = useState<'HOY' | 'MES' | 'ANIO'>('HOY');

  // Roles y Privilegios
  const [roles, setRoles] = useState<CustomRole[]>(() => getStoredRoles());
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<CustomRole | null>(null);

  // Compras y Proveedores (Inspirado en Mecanic OS)
  const [purchases, setPurchases] = useState<PurchaseRecord[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>(() => getStoredSuppliers());

  

  useEffect(() => {
  }, [products]);

  

  

  

  useEffect(() => {
    getStaffToken().then(staffToken => {
      fetch('/api/products?fresh=true', {
        headers: {
          ...(staffToken ? { 'x-staff-token': staffToken } : {}),
        },
      })
        .then(res => res.json())
        .then(data => {
          if (data.success && Array.isArray(data.products) && data.products.length > 0) {
            setProducts(data.products);
          }
        })
        .catch(err => console.error('Error sincronizando productos con Supabase:', err));
    });

    fetch('/api/categories')
      .then(res => res.json())
      .then(data => {
        if (data.success && Array.isArray(data.categories) && data.categories.length > 0) {
          setCategories(data.categories);
        }
      })
      .catch(err => console.error('Error cargando categorías desde Supabase:', err));

    fetch('/api/roles')
      .then(res => res.json())
      .then(data => {
        if (data.success && Array.isArray(data.roles) && data.roles.length > 0) {
          setRoles(data.roles);
          saveStoredRoles(data.roles);
        }
      })
      .catch(err => console.error('Error cargando roles desde Supabase:', err));

    getStaffToken().then(staffToken => {
      fetch('/api/sales?limit=5000&skipC807Sync=1', {
        headers: {
          ...(staffToken ? { 'x-staff-token': staffToken } : {}),
        },
      })
        .then(res => res.json())
        .then(data => {
          if (data.success && Array.isArray(data.sales)) {
            const normalized: SaleRecord[] = data.sales
              .filter((s: any) => {
                const st = String(s.orderStatus || s.status || '').toUpperCase();
                return !['CANCELLED', 'CANCELADO', 'ANULADA', 'PENDING_PREPARATION', 'READY_AT_WINDOW'].includes(st);
              })
              .map((s: any) => {
                let parsedNotes: any = null;
                if (typeof s.notes === 'string' && s.notes.trim().startsWith('{')) {
                  try {
                    const lastBrace = s.notes.lastIndexOf('}');
                    parsedNotes = JSON.parse(lastBrace !== -1 ? s.notes.slice(0, lastBrace + 1) : s.notes);
                  } catch (_) {}
                }
                const parsedClient = parsedNotes?.cliente || null;
                const dteTipo =
                  s.dteDocument?.tipoDte === 'CREDITO_FISCAL_03'
                    ? '03'
                    : s.dteDocument?.tipoDte === 'FACTURA_01'
                    ? '01'
                    : parsedNotes?.tipoComprobante || s.tipoComprobante || '01';
                const totalNum = Number(s.total || 0);
                const subtotalNum = Number(s.subtotal || totalNum / 1.13);
                const ivaNum = Number(s.taxAmount ?? s.ivaTotal ?? (totalNum - totalNum / 1.13));

                return {
                  id: s.id,
                  saleNumber: s.saleNumber || s.orderNumber || 'S/N',
                  createdAt: s.createdAt,
                  invoicedAt: s.dteDocument?.fhProcesamiento || s.invoicedAt || s.createdAt,
                  total: totalNum,
                  subtotal: subtotalNum,
                  ivaTotal: ivaNum,
                  paymentMethod: s.paymentMethod || s.payments?.[0]?.method || 'CASH',
                  paymentStatus: s.paymentStatus || 'COMPLETED',
                  orderStatus: s.orderStatus || 'COMPLETED',
                  status: 'COMPLETED',
                  tipoComprobante: dteTipo,
                  vendedor: s.cashierName || s.vendedor || 'Caja 1',
                  cliente: {
                    nombre:
                      s.cliente?.nombre ||
                      parsedClient?.nombre ||
                      s.customer?.name ||
                      parsedNotes?.domicilio?.customerName ||
                      'Consumidor Final',
                    numDocumento: s.cliente?.numDocumento || parsedClient?.numDocumento || s.customer?.documentNum || undefined,
                    nrc: s.cliente?.nrc || parsedClient?.nrc || s.customer?.nrc || undefined,
                  },
                  dteInfo: s.dteDocument
                    ? {
                        codigoGeneracion: s.dteDocument.codigoGeneracion,
                        numeroControl: s.dteDocument.numeroControl,
                        selloRecepcion: s.dteDocument.selloRecepcion,
                        estado: s.dteDocument.estado,
                      }
                    : s.dteInfo,
                  items: Array.isArray(s.items)
                    ? s.items.map((it: any) => ({
                        productId: it.productId,
                        name: it.name || it.productName || 'Producto',
                        quantity: Number(it.quantity || 1),
                        price: Number(it.price ?? it.unitPrice ?? 0),
                        total: Number(it.total || 0),
                        unit: it.unit || 'Onza',
                        puesto: it.puesto,
                      }))
                    : [],
                };
              });
            setSales(normalized);
          }
        })
        .catch(err => console.error('Error fetching sales:', err));
    });

    fetch('/api/suppliers')
      .then(res => res.json())
      .then(data => {
        if (data.success && Array.isArray(data.suppliers)) {
          setSuppliers(data.suppliers);
        }
      })
      .catch(err => console.error('Error fetching suppliers:', err));

    fetch('/api/purchases')
      .then(res => res.json())
      .then(data => {
        if (data.success && Array.isArray(data.purchases)) {
          setPurchases(data.purchases);
        }
      })
      .catch(err => console.error('Error sincronizando compras con Supabase:', err));
  }, []);

  // Kárdex de Inventario
  const [kardexMovements, setKardexMovements] = useState<KardexMovement[]>([]);
  const [kardexFilterProduct, setKardexFilterProduct] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/kardex')
      .then(res => res.json())
      .then(data => {
        if (data.success && Array.isArray(data.movements)) {
          setKardexMovements(data.movements);
        }
      })
      .catch(err => console.error('Error fetching kardex from Supabase:', err));
  }, []);

  const handleAddKardexMovement = (movement: KardexMovement) => {
    // Si queremos actualizar locamente para reflejar rápido, lo hacemos,
    // y luego se podría volver a fetchear si fuera necesario.
    setKardexMovements(prev => [movement, ...prev]);
  };

  // Cálculos Financieros (basados únicamente en productos disponibles e inventariados con existencia física)
  const inventoriedProducts = useMemo(
    () =>
      products.filter(
        (p) =>
          p.id !== 'ENVIO-DOM' &&
          (p.unit || '').toLowerCase() !== 'servicio' &&
          p.isAvailableOnline !== false &&
          (Math.max(0, Number(p.stock || 0)) > 0 || Math.max(0, Number(p.stockHalf || 0)) > 0)
      ),
    [products]
  );
  const totalEsencias = useMemo(
    () => inventoriedProducts.filter((p) => p.category === 'Esencias para Perfume').length,
    [inventoriedProducts]
  );
  const monthlySalesByProduct = useMemo(() => {
    const map = new Map<string, { ozPerMonth: number; kgPerMonth: number }>();
    if (!sales.length) return map;

    let minDateMs = Date.now();
    for (const s of sales) {
      const t = new Date(s.createdAt).getTime();
      if (!isNaN(t) && t < minDateMs) minDateMs = t;
    }
    const monthsSpan = Math.max(1, (Date.now() - minDateMs) / (30 * 24 * 60 * 60 * 1000));
    const totalsOz = new Map<string, number>();

    for (const s of sales) {
      for (const it of s.items || []) {
        const pid = it.productId;
        if (!pid) continue;
        const qty = Math.max(0, Number(it.quantity || 0));
        const combined = `${it.unit || ''} ${it.name || ''}`.toLowerCase();
        let oz = qty;
        if (combined.includes('½') || combined.includes('media') || combined.includes('0.5') || combined.includes('1/2')) {
          oz = qty * 0.5;
        } else if (combined.includes('30ml') || combined.includes('30 ml')) {
          oz = qty * 0.34;
        } else if (combined.includes('50ml') || combined.includes('50 ml')) {
          oz = qty * 0.56;
        } else if (combined.includes('100ml') || combined.includes('100 ml')) {
          oz = qty * 1.12;
        }
        totalsOz.set(pid, (totalsOz.get(pid) || 0) + oz);
      }
    }

    totalsOz.forEach((totalOz, pid) => {
      const ozPerMonth = totalOz / monthsSpan;
      const kgPerMonth = ozPerMonth / 35.274;
      map.set(pid, { ozPerMonth, kgPerMonth });
    });

    return map;
  }, [sales]);
  const lowStockEssences = useMemo(
    () =>
      products
        .filter(
          (p) =>
            (p.category === 'Esencias para Perfume' || !p.category) &&
            p.id !== 'ENVIO-DOM' &&
            (p.unit || '').toLowerCase() !== 'servicio' &&
            Number(p.stock || 0) < 15
        )
        .sort((a, b) => {
          const aActive =
            Number(a.stock || 0) > 0 ||
            Number(a.stockHalf || 0) > 0 ||
            (monthlySalesByProduct.get(a.id)?.ozPerMonth || 0) > 0;
          const bActive =
            Number(b.stock || 0) > 0 ||
            Number(b.stockHalf || 0) > 0 ||
            (monthlySalesByProduct.get(b.id)?.ozPerMonth || 0) > 0;
          if (aActive !== bActive) return aActive ? -1 : 1;
          return Number(a.stock || 0) - Number(b.stock || 0);
        }),
    [products, monthlySalesByProduct]
  );
  const totalStockOnzas = useMemo(
    () =>
      inventoriedProducts
        .filter((p) => p.category === 'Esencias para Perfume')
        .reduce((a, b) => a + Math.max(0, Number(b.stock || 0)) + Math.max(0, Number(b.stockHalf || 0)) * 0.5, 0),
    [inventoriedProducts]
  );
  const valorVentaTotal = useMemo(
    () =>
      inventoriedProducts.reduce((acc, p) => {
        const isEss = p.category === 'Esencias para Perfume' || (p.unit || '').toLowerCase() === 'onza';
        const fullVal = Math.max(0, Number(p.stock || 0)) * Number(p.price || 0);
        const halfPrice = Number(p.priceHalfOunce ?? Number(p.price || 0) * 0.5);
        const halfVal = isEss ? Math.max(0, Number(p.stockHalf || 0)) * halfPrice : 0;
        return acc + fullVal + halfVal;
      }, 0),
    [inventoriedProducts]
  );
  const valorCostoTotal = useMemo(
    () =>
      inventoriedProducts.reduce((acc, p) => {
        const isEss = p.category === 'Esencias para Perfume' || (p.unit || '').toLowerCase() === 'onza';
        const effectiveUnits = isEss
          ? Math.max(0, Number(p.stock || 0)) + Math.max(0, Number(p.stockHalf || 0)) * 0.5
          : Math.max(0, Number(p.stock || 0));
        return acc + effectiveUnits * Number(p.cost || 0);
      }, 0),
    [inventoriedProducts]
  );
  const gananciaPotencial = valorVentaTotal - valorCostoTotal;
  const margenPorcentual = valorVentaTotal > 0 ? ((gananciaPotencial / valorVentaTotal) * 100) : 0;


  // Cálculos de Ventas (Tab: Ventas del Día)
  const salesToday = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return sales.filter(s => new Date(s.createdAt) >= today);
  }, [sales]);

  const totalVentasMontoHoy = useMemo(() => salesToday.reduce((acc, s) => acc + Number(s.total || 0), 0), [salesToday]);
  const totalIvaFiscalHoy = useMemo(() => salesToday.reduce((acc, s) => acc + Number(s.ivaTotal || 0), 0), [salesToday]);
  const totalDteCountPeriodHoy = useMemo(() => salesToday.filter(s => s.tipoComprobante === '01' || s.tipoComprobante === '03').length, [salesToday]);

  // Cálculos de Ventas (Tab: Reportes por Período)
  const salesByPeriod = useMemo(() => {
    if (periodFilter === 'HOY') return salesToday;
    
    const now = new Date();
    return sales.filter(s => {
      const d = new Date(s.createdAt);
      if (periodFilter === 'MES') {
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      }
      if (periodFilter === 'ANIO') {
        return d.getFullYear() === now.getFullYear();
      }
      return true;
    });
  }, [sales, salesToday, periodFilter]);

  const totalVentasMontoPeriod = useMemo(() => salesByPeriod.reduce((acc, s) => acc + Number(s.total || 0), 0), [salesByPeriod]);
  const totalIvaFiscalPeriod = useMemo(() => salesByPeriod.reduce((acc, s) => acc + Number(s.ivaTotal || 0), 0), [salesByPeriod]);
  const totalDteCountPeriodPeriod = useMemo(() => salesByPeriod.filter(s => s.tipoComprobante === '01' || s.tipoComprobante === '03').length, [salesByPeriod]);


  // Filtrado de Productos para la tabla
  const filteredProducts = useMemo(() => {
    const q = prodSearch.toLowerCase().trim();
    return products.filter(p => {
      const matchCat = prodCatFilter === 'Todos' || p.category === prodCatFilter;
      const matchQ = !q || 
        p.name.toLowerCase().includes(q) || 
        (p.officialName && p.officialName.toLowerCase().includes(q)) ||
        (p.brand && p.brand.toLowerCase().includes(q)) || 
        p.sku.toLowerCase() === q || 
        (p.puesto && p.puesto.toLowerCase().includes(q));
      return matchCat && matchQ;
    });
  }, [products, prodCatFilter, prodSearch]);

  const handleOpenNewUser = () => {
    setEditingUser({
      id: `usr-${Date.now()}`,
      name: '',
      email: '',
      password: '',
      pin: String(Math.floor(1000 + Math.random() * 9000)),
      role: 'CASHIER',
      cashRegister: 'Caja 1 - Mostrador Principal',
      isActive: true,
      createdAt: new Date().toISOString()
    });
    setIsUserModalOpen(true);
  };

  const handleStartEditUser = (u: UserAccount) => {
    setEditingUser({ ...u });
    setIsUserModalOpen(true);
  };

  
  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    
    try {
      const staffToken = await getStaffToken();
      const res = await fetch('/api/staff', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(staffToken ? { 'x-staff-token': staffToken } : {}),
        },
        body: JSON.stringify(editingUser)
      });
      const data = await res.json();
      if (data.success && data.user) {
        setUsers(prev => {
          const exists = prev.find(u => u.id === data.user.id || u.email.toLowerCase() === data.user.email.toLowerCase());
          if (exists) {
            return prev.map(u => (u.id === exists.id ? { ...data.user, pin: data.user.pin || '0000' } : u));
          }
          return [{ ...data.user, pin: data.user.pin || '0000' }, ...prev];
        });
        setIsUserModalOpen(false);
        setEditingUser(null);
      } else {
        alert(data.error || 'No se pudo guardar el usuario.');
      }
    } catch (err) {
      console.error(err);
      alert('Error de conexión al guardar el usuario.');
    }
  };


  const handleToggleUserStatus = async (userId: string) => {
    const target = users.find(u => u.id === userId);
    if (!target) return;
    if (target.role === 'ADMIN') {
      alert('No se puede desactivar la cuenta del Administrador General.');
      return;
    }
    const newStatus = target.isActive === false ? true : false;
    setUsers(prev => prev.map(u => u.id === userId ? { ...u, isActive: newStatus } : u));
    try {
      const staffToken = await getStaffToken();
      await fetch('/api/staff', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(staffToken ? { 'x-staff-token': staffToken } : {}),
        },
        body: JSON.stringify({ ...target, isActive: newStatus }),
      });
    } catch (err) {
      console.error('Error actualizando estado de usuario:', err);
    }
  };

  const handleGenerateRandomPin = () => {
    if (!editingUser) return;
    const randomPin = String(Math.floor(1000 + Math.random() * 9000));
    setEditingUser({ ...editingUser, pin: randomPin });
  };

  const handleSaveKitConfig = async (baseP?: number, extraP?: number) => {
    const numBase = baseP ?? parseFloat(kitBasePrice);
    const numExtra = extraP ?? parseFloat(kitExtraShotPrice);
    if (isNaN(numBase) || isNaN(numExtra) || numBase <= 0 || numExtra < 0) return false;

    setIsSavingKit(true);
    try {
      const staffToken = await getStaffToken();
      const res = await fetch('/api/kit-config', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(staffToken ? { 'x-staff-token': staffToken } : {}),
        },
        body: JSON.stringify({
          basePrice: numBase,
          extraShotPrice: numExtra,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setKitBasePrice(numBase.toFixed(2));
        setKitExtraShotPrice(numExtra.toFixed(2));
        localStorage.setItem('kodelocal_kit_config', JSON.stringify({
          basePrice: numBase,
          extraShotPrice: numExtra,
        }));
        window.dispatchEvent(new CustomEvent('kodelocal_kit_config_updated'));
        setProducts(prev => prev.map(p => {
          if (p.category === 'Esencias para Perfume' || !p.category) {
            return { ...p, finishedPerfumePrice: numBase };
          }
          return p;
        }));
        setIsSavingKit(false);
        return true;
      }
    } catch (err) {
      console.error('Error guardando configuración de perfume terminado:', err);
    }
    setIsSavingKit(false);
    return false;
  };

  const handleApplyBulkPrices = async (e: React.FormEvent) => {
    e.preventDefault();
    const np = parseFloat(bulkPrice);
    const npHalf = parseFloat(bulkPriceHalf);
    const npFinished = parseFloat(kitBasePrice);
    const npExtra = parseFloat(kitExtraShotPrice);
    const nc = parseFloat(bulkCost);
    if (isNaN(np) || isNaN(nc)) return;

    setProducts(prev => prev.map(p => {
      if (p.category === 'Esencias para Perfume') {
        return { 
          ...p, 
          price: np, 
          cost: nc,
          priceHalfOunce: !isNaN(npHalf) ? npHalf : Number((np / 2).toFixed(2)),
          finishedPerfumePrice: !isNaN(npFinished) ? npFinished : 10.00,
        };
      }
      return p;
    }));

    setIsBulkPriceModalOpen(false);

    try {
      const staffToken = await getStaffToken();
      // 1. Guardar precios de esencias en Supabase
      const res = await fetch('/api/products', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(staffToken ? { 'x-staff-token': staffToken } : {}),
        },
        body: JSON.stringify({
          bulk: true,
          category: 'Esencias para Perfume',
          price: np,
          cost: nc,
          priceHalfOunce: !isNaN(npHalf) ? npHalf : Number((np / 2).toFixed(2)),
          finishedPerfumePrice: !isNaN(npFinished) ? npFinished : 10.00,
        }),
      });

      // 2. Guardar configuración global de kit de perfume terminado y extra shot
      await handleSaveKitConfig(npFinished, npExtra);

      const data = await res.json();
      if (data.success) {
        alert(`¡Precios de esencias y perfume terminado actualizados en la base de datos y tienda online!`);
        return;
      }
    } catch (err) {
      console.error('Error sincronizando precios masivos con Supabase:', err);
    }
    alert(`¡Precios actualizados para las ${totalEsencias} esencias y perfume terminado!`);
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const catName = newCatName.trim();
    if (!catName) return;
    if (categories.includes(catName)) return;
    setCategories(prev => [...prev, catName]);
    setNewCatName('');

    try {
      const staffToken = await getStaffToken();
      await fetch('/api/categories', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(staffToken ? { 'x-staff-token': staffToken } : {}),
        },
        body: JSON.stringify({ name: catName }),
      });
    } catch (err) {
      console.error('Error guardando categoría en Supabase:', err);
    }
  };

  const handleStartEdit = (p: ProductItem) => {
    editingInitialStockRef.current = {
      stock: Number(p.stock || 0),
      stockHalf: Number(p.stockHalf || 0),
    };
    setEditingProduct({ ...p });
    setIsEditModalOpen(true);
  };

  const handleOpenNewProduct = () => {
    editingInitialStockRef.current = null;
    const nextSku = (products.length + 1).toString();
    setEditingProduct({
      id: `prod_${Date.now()}`,
      sku: nextSku,
      barcode: '',
      name: '',
      officialName: '',
      brand: '',
      puesto: '',
      gender: 'Unisex',
      category: 'Esencias para Perfume',
      unit: 'Onza',
      price: 3.25,
      priceHalfOunce: 1.65,
      finishedPerfumePrice: 10.00,
      cost: 1.95,
      stock: 20,
      minStock: 5,
      supplier: 'APAESA',
      imageUrl: '',
      isAvailableOnline: true
    });
    setIsEditModalOpen(true);
  };

  const handleDownloadProductsExcel = () => {
    const headers = [
      'Código SKU',
      'Puesto',
      'Nombre Oficial',
      'Inspirado en',
      'Marca',
      'Proveedor',
      'Categoría',
      'Género',
      'Unidad',
      'Costo ($)',
      'Precio 1 Oz ($)',
      'Precio ½ Oz ($)',
      'Stock 1 Oz / Un.',
      'Stock ½ Oz',
    ];
    const escapeCsv = (val: unknown) => {
      const str = String(val ?? '').replace(/"/g, '""');
      return `"${str}"`;
    };
    const rows = filteredProducts.map((p) => {
      const isEssence = p.category === 'Esencias para Perfume' || !p.category;
      const halfPriceVal = p.priceHalfOunce != null ? p.priceHalfOunce : Number((p.price / 2).toFixed(2));
      return [
        escapeCsv(p.sku),
        escapeCsv(p.puesto || ''),
        escapeCsv(p.officialName || ''),
        escapeCsv(p.name || ''),
        escapeCsv(p.brand || ''),
        escapeCsv(p.supplier || 'APAESA'),
        escapeCsv(p.category || ''),
        escapeCsv(p.gender || ''),
        escapeCsv(p.unit || ''),
        Number(p.cost || 0).toFixed(2),
        Number(p.price || 0).toFixed(2),
        isEssence ? halfPriceVal.toFixed(2) : '',
        Number(p.stock || 0),
        isEssence ? Number(p.stockHalf || 0) : '',
      ].join(';');
    });
    const csvContent = '\uFEFF' + [headers.map(escapeCsv).join(';'), ...rows].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Catalogo_Productos_Proveedores_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct || !editingProduct.name.trim()) return;

    const prodToSave = { ...editingProduct };
    const isNewLocal = prodToSave.id.startsWith('prod_');
    const initialStockSnap = editingInitialStockRef.current;
    const stockChanged = isNewLocal || !initialStockSnap || Number(prodToSave.stock || 0) !== initialStockSnap.stock;
    const stockHalfChanged = isNewLocal || !initialStockSnap || Number(prodToSave.stockHalf || 0) !== initialStockSnap.stockHalf;
    editingInitialStockRef.current = null;

    setIsEditModalOpen(false);
    setEditingProduct(null);

    // Sincronizar en vivo con la base de datos de Supabase
    try {
      const staffToken = await getStaffToken();
      const res = await fetch('/api/products', {
        method: isNewLocal ? 'POST' : 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(staffToken ? { 'x-staff-token': staffToken } : {}),
        },
        body: JSON.stringify({
          ...(isNewLocal ? {} : { id: prodToSave.id }),
          sku: prodToSave.sku,
          brand: prodToSave.brand,
          name: prodToSave.name,
          category: prodToSave.category,
          unit: prodToSave.unit,
          gender: prodToSave.gender,
          officialName: prodToSave.officialName,
          price: Number(prodToSave.price),
          priceHalfOunce: prodToSave.priceHalfOunce != null ? Number(prodToSave.priceHalfOunce) : undefined,
          finishedPerfumePrice: prodToSave.finishedPerfumePrice != null ? Number(prodToSave.finishedPerfumePrice) : undefined,
          cost: Number(prodToSave.cost || 0),
          ...(stockChanged ? { stock: Number(prodToSave.stock || 0) } : {}),
          ...(stockHalfChanged ? { stockHalf: Number(prodToSave.stockHalf || 0) } : {}),
          puesto: prodToSave.puesto || '',
          supplier: prodToSave.supplier || 'APAESA',
          imageUrl: prodToSave.imageUrl || '',
          isAvailableOnline: prodToSave.isAvailableOnline,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.success && data.product) {
          setProducts(prev => {
            let updated;
            if (isNewLocal) {
              updated = [data.product, ...prev];
            } else {
              updated = prev.map(p => p.id === data.product.id ? data.product : p);
            }
            window.dispatchEvent(new Event('kodelocal_products_updated'));
            return updated;
          });
        }
      } else {
        const errData = await res.json().catch(() => ({}));
        console.error('Error al guardar producto:', errData);
        alert(`Aviso: No se pudo sincronizar en el servidor: ${errData.error || 'Error desconocido'}`);
      }
    } catch (err) {
      console.error('Error sincronizando producto con Supabase:', err);
      alert('Error de conexión al sincronizar con la base de datos.');
    }
  };

  const handleStartEditRole = (r: CustomRole) => {
    setEditingRole({ ...r, allowedViews: [...r.allowedViews] });
    setIsRoleModalOpen(true);
  };

  const handleOpenNewRole = () => {
    setEditingRole({
      id: `role_${Date.now()}`,
      code: `ROL_${roles.length + 1}`,
      name: '',
      description: '',
      color: 'indigo',
      allowedViews: ['pos'],
      canSeeCosts: false,
      canEditPrices: false,
      isSystem: false,
    });
    setIsRoleModalOpen(true);
  };

  const handleSaveRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRole || !editingRole.name.trim()) return;

    const roleToSave = { ...editingRole };
    const exists = roles.some(r => r.id === roleToSave.id);
    const updatedRoles = exists
      ? roles.map(r => (r.id === roleToSave.id ? roleToSave : r))
      : [...roles, roleToSave];

    setRoles(updatedRoles);
    saveStoredRoles(updatedRoles);
    setIsRoleModalOpen(false);
    setEditingRole(null);

    try {
      const staffToken = await getStaffToken();
      await fetch('/api/roles', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(staffToken ? { 'x-staff-token': staffToken } : {}),
        },
        body: JSON.stringify({ roles: updatedRoles }),
      });
    } catch (err) {
      console.error('Error guardando roles en Supabase:', err);
    }
  };

  const handleDeleteRole = async (roleId: string) => {
    const roleToDelete = roles.find(r => r.id === roleId);
    if (!roleToDelete || roleToDelete.isSystem) {
      alert('No se pueden eliminar los roles base del sistema.');
      return;
    }
    if (confirm(`¿Estás seguro de eliminar el rol "${roleToDelete.name}"?`)) {
      const updatedRoles = roles.filter(r => r.id !== roleId);
      setRoles(updatedRoles);
      saveStoredRoles(updatedRoles);

      try {
        const staffToken = await getStaffToken();
        await fetch('/api/roles', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(staffToken ? { 'x-staff-token': staffToken } : {}),
          },
          body: JSON.stringify({ roles: updatedRoles }),
        });
      } catch (err) {
        console.error('Error actualizando roles en Supabase:', err);
      }
    }
  };

  const handleToggleViewInRole = (viewId: string) => {
    if (!editingRole) return;
    const currentViews = editingRole.allowedViews;
    const hasView = currentViews.includes(viewId);
    setEditingRole({
      ...editingRole,
      allowedViews: hasView 
        ? currentViews.filter(v => v !== viewId)
        : [...currentViews, viewId]
    });
  };

  return (
    <div className="flex flex-col md:flex-row gap-4 pb-20 items-start w-full">

      {/* ================= NAVEGACIÓN MÓVIL DE ADMINISTRACIÓN (SOLO EN TELÉFONOS) ================= */}
      <div className="w-full md:hidden flex flex-col gap-2">
        <div className="clay-card p-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-black text-sm shadow-xs shrink-0">
              👑
            </div>
            <div className="min-w-0">
              <span className="text-[10px] text-slate-400 font-bold uppercase block leading-tight">Mando Gerencial</span>
              <span className="text-xs font-black text-slate-800 truncate block">
                {activeTab === 'dashboard' && 'Dashboard Ejecutivo'}
                {activeTab === 'tendencia-fragancias' && 'Tendencia por Fragancia'}
                {activeTab === 'tareas' && `Tareas${tareasPendingCount > 0 ? ` (${tareasPendingCount})` : ''}`}
                {activeTab === 'productos' && `Catálogo (${products.length})`}
                {activeTab === 'inventario-kg' && 'Inventario de Kg (Garrafas)'}
                {activeTab === 'alerta-inventario' && `Alerta Inventario (${lowStockEssences.length})`}
                {activeTab === 'categorias' && `Categorías (${categories.length})`}
                {activeTab === 'kardex' && 'Kárdex General'}
                {activeTab === 'compras' && 'Compras & Proveedores'}
                {activeTab === 'ventas-dia' && 'Ventas del Día'}
                {activeTab === 'reportes-periodo' && 'Reportes por Período'}
                {activeTab === 'reportes-financieros' && 'Reportes Financieros'}
                {activeTab === 'usuarios' && 'Personal & Permisos'}
                {activeTab === 'roles' && 'Roles del Sistema'}
                {activeTab === 'planilla' && 'Planilla & SPU (ISSS/AFP)'}
                {activeTab === 'configuracion' && 'Factura Llama & Negocio'}
                {activeTab === 'configuracion-kode' && 'Configuración Kode'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsMobileAdminMenuOpen(!isMobileAdminMenuOpen)}
            className="clay-btn clay-btn-light px-3 py-1.5 text-xs font-bold flex items-center gap-1.5 shrink-0"
          >
            <span>Secciones</span>
            <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isMobileAdminMenuOpen ? 'rotate-180' : ''}`} />
          </button>
        </div>

        {/* Desplegable de Secciones para Móvil */}
        {isMobileAdminMenuOpen && (
          <div className="clay-card p-3.5 space-y-3 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <span className="text-[11px] font-black text-slate-500 uppercase tracking-wider">Seleccionar Sección</span>
              <button
                type="button"
                onClick={() => setIsMobileAdminMenuOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => { setActiveTab('dashboard'); setIsMobileAdminMenuOpen(false); }}
                className={`p-2.5 rounded-xl text-xs font-bold text-left flex items-center gap-2 transition-all ${
                  activeTab === 'dashboard' ? 'clay-btn-primary' : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <LayoutDashboard className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Dashboard</span>
              </button>

              <button
                type="button"
                onClick={() => { setActiveTab('tendencia-fragancias'); setIsMobileAdminMenuOpen(false); }}
                className={`p-2.5 rounded-xl text-xs font-bold text-left flex items-center gap-2 transition-all ${
                  activeTab === 'tendencia-fragancias' ? 'clay-btn-primary' : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Tendencia Fragancias</span>
              </button>

              <button
                type="button"
                onClick={() => { setActiveTab('tareas'); setIsMobileAdminMenuOpen(false); }}
                className={`p-2.5 rounded-xl text-xs font-bold text-left flex items-center justify-between gap-1.5 transition-all ${
                  activeTab === 'tareas' ? 'clay-btn-primary' : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <ClipboardList className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Tareas</span>
                </span>
                {tareasPendingCount > 0 && (
                  <span className={`text-[10px] font-black px-1.5 py-0.2 rounded-full ${
                    activeTab === 'tareas' ? 'bg-white text-indigo-900' : 'bg-rose-100 text-rose-700'
                  }`}>
                    {tareasPendingCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => { setActiveTab('productos'); setIsMobileAdminMenuOpen(false); }}
                className={`p-2.5 rounded-xl text-xs font-bold text-left flex items-center gap-2 transition-all ${
                  activeTab === 'productos' ? 'clay-btn-primary' : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Package className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Productos</span>
              </button>

              <button
                type="button"
                onClick={() => { setActiveTab('inventario-kg'); setIsMobileAdminMenuOpen(false); }}
                className={`p-2.5 rounded-xl text-xs font-bold text-left flex items-center gap-2 transition-all ${
                  activeTab === 'inventario-kg' ? 'clay-btn-primary !bg-amber-600' : 'bg-amber-50 text-amber-900 hover:bg-amber-100'
                }`}
              >
                <Droplets className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Inventario de Kg</span>
              </button>

              <button
                type="button"
                onClick={() => { setActiveTab('categorias'); setIsMobileAdminMenuOpen(false); }}
                className={`p-2.5 rounded-xl text-xs font-bold text-left flex items-center gap-2 transition-all ${
                  activeTab === 'categorias' ? 'clay-btn-primary' : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Layers className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Categorías</span>
              </button>

              <button
                type="button"
                onClick={() => { setKardexFilterProduct(null); setActiveTab('kardex'); setIsMobileAdminMenuOpen(false); }}
                className={`p-2.5 rounded-xl text-xs font-bold text-left flex items-center gap-2 transition-all ${
                  activeTab === 'kardex' ? 'clay-btn-primary' : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <History className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Kárdex</span>
              </button>

              <button
                type="button"
                onClick={() => { setActiveTab('compras'); setIsMobileAdminMenuOpen(false); }}
                className={`p-2.5 rounded-xl text-xs font-bold text-left flex items-center gap-2 transition-all ${
                  activeTab === 'compras' ? 'clay-btn-primary' : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <ShoppingCart className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Compras</span>
              </button>

              <button
                type="button"
                onClick={() => { setActiveTab('ventas-dia'); setIsMobileAdminMenuOpen(false); }}
                className={`p-2.5 rounded-xl text-xs font-bold text-left flex items-center gap-2 transition-all ${
                  activeTab === 'ventas-dia' ? 'clay-btn-primary' : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <CalendarDays className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Ventas Día</span>
              </button>

              <button
                type="button"
                onClick={() => { setActiveTab('reportes-periodo'); setIsMobileAdminMenuOpen(false); }}
                className={`p-2.5 rounded-xl text-xs font-bold text-left flex items-center gap-2 transition-all ${
                  activeTab === 'reportes-periodo' ? 'clay-btn-primary' : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <FileSpreadsheet className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Reportes Período</span>
              </button>

              <button
                type="button"
                onClick={() => { setActiveTab('reportes-financieros'); setIsMobileAdminMenuOpen(false); }}
                className={`p-2.5 rounded-xl text-xs font-bold text-left flex items-center gap-2 transition-all ${
                  activeTab === 'reportes-financieros' ? 'clay-btn-primary' : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Finanzas & Margen</span>
              </button>

              <button
                type="button"
                onClick={() => { setActiveTab('usuarios'); setIsMobileAdminMenuOpen(false); }}
                className={`p-2.5 rounded-xl text-xs font-bold text-left flex items-center gap-2 transition-all ${
                  activeTab === 'usuarios' ? 'clay-btn-primary' : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Users className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Personal</span>
              </button>

              <button
                type="button"
                onClick={() => { setActiveTab('roles'); setIsMobileAdminMenuOpen(false); }}
                className={`p-2.5 rounded-xl text-xs font-bold text-left flex items-center gap-2 transition-all ${
                  activeTab === 'roles' ? 'clay-btn-primary' : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Roles</span>
              </button>

              <button
                type="button"
                onClick={() => { setActiveTab('planilla'); setIsMobileAdminMenuOpen(false); }}
                className={`p-2.5 rounded-xl text-xs font-bold text-left flex items-center gap-2 transition-all ${
                  activeTab === 'planilla' ? 'clay-btn-primary' : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <DollarSign className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span className="truncate">Planilla & SPU</span>
              </button>

              <button
                type="button"
                onClick={() => { setActiveTab('configuracion'); setIsMobileAdminMenuOpen(false); }}
                className={`p-2.5 rounded-xl text-xs font-bold text-left flex items-center gap-2 transition-all ${
                  activeTab === 'configuracion' ? 'clay-btn-primary' : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Settings className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Factura Llama</span>
              </button>

              <button
                type="button"
                onClick={() => { setActiveTab('configuracion-kode'); setIsMobileAdminMenuOpen(false); }}
                className={`p-2.5 rounded-xl text-xs font-bold text-left flex items-center gap-2 transition-all ${
                  activeTab === 'configuracion-kode' ? 'clay-btn-primary' : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span className="truncate">Config Kode</span>
              </button>
            </div>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
              <Link
                href="/pos"
                className="text-xs font-bold text-indigo-700 flex items-center gap-1.5 py-1 px-2 rounded-lg hover:bg-indigo-50"
              >
                <Store className="w-3.5 h-3.5" />
                <span>Ir a Punto de Venta (POS)</span>
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* ================= BARRA LATERAL IZQUIERDA (MENU FORMAL ERP - DESKTOP) ================= */}
      <aside className="hidden md:flex md:w-56 lg:w-60 shrink-0 flex-col gap-4 md:sticky md:top-20">
        
        {/* Encabezado del Menú Lateral */}
        <div className="clay-card p-3.5 flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-black text-lg shadow-[2px_3px_8px_rgba(79,70,229,0.35)] shrink-0">
            👑
          </div>
          <div>
            <h2 className="font-extrabold text-xs text-slate-800 leading-tight">Mando Gerencial</h2>
            <p className="text-[10px] text-slate-500 font-medium">Control de Operaciones</p>
          </div>
        </div>

        {/* Grupos de Navegación Vertical */}
        <div className="clay-card p-3 space-y-4">
          
          {/* SECCIÓN 1: DASHBOARD */}
          <div>
            <p className="px-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
              Principal
            </p>
            <div className="space-y-1">
              <button
                onClick={() => setActiveTab('dashboard')}
                className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all text-left ${
                  activeTab === 'dashboard'
                    ? 'clay-btn-primary !shadow-[3px_4px_10px_rgba(79,70,229,0.35)]'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>Dashboard Ejecutivo</span>
              </button>

              <button
                onClick={() => setActiveTab('tendencia-fragancias')}
                className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all text-left ${
                  activeTab === 'tendencia-fragancias'
                    ? 'clay-btn-primary !shadow-[3px_4px_10px_rgba(79,70,229,0.35)]'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <TrendingUp className="w-4 h-4" />
                <span>Tendencia por Fragancia</span>
              </button>

              <button
                onClick={() => setActiveTab('tareas')}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all text-left ${
                  activeTab === 'tareas'
                    ? 'clay-btn-primary !shadow-[3px_4px_10px_rgba(79,70,229,0.35)]'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <ClipboardList className="w-4 h-4" />
                  <span>Tareas</span>
                </div>
                {tareasPendingCount > 0 && (
                  <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                    activeTab === 'tareas' ? 'bg-white/25 text-white' : 'bg-rose-100 text-rose-700'
                  }`}>
                    {tareasPendingCount}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* SECCIÓN 2: CATÁLOGO Y PRODUCTOS */}
          <div>
            <p className="px-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
              Catálogo & Precios
            </p>
            <div className="space-y-1">
              <button
                onClick={() => setActiveTab('productos')}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all text-left ${
                  activeTab === 'productos'
                    ? 'clay-btn-primary !shadow-[3px_4px_10px_rgba(79,70,229,0.35)]'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Package className="w-4 h-4" />
                  <span>Productos</span>
                </div>
                <span className="text-[10px] px-1.5 py-0.2 rounded bg-indigo-100/50 text-indigo-700">
                  {products.length}
                </span>
              </button>

              <button
                onClick={() => setActiveTab('inventario-kg')}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all text-left ${
                  activeTab === 'inventario-kg'
                    ? 'clay-btn-primary !bg-amber-600 !shadow-[3px_4px_10px_rgba(217,119,6,0.35)]'
                    : 'text-amber-900 bg-amber-50/70 hover:bg-amber-100/80'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Droplets className="w-4 h-4" />
                  <span>🛢️ Inventario de Kg</span>
                </div>
                <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-200/80 text-amber-950 font-mono font-black">
                  {products.filter(p => Number(p.stockKg || 0) > 0).length}
                </span>
              </button>

              <button
                onClick={() => setActiveTab('categorias')}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all text-left ${
                  activeTab === 'categorias'
                    ? 'clay-btn-primary !shadow-[3px_4px_10px_rgba(79,70,229,0.35)]'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Layers className="w-4 h-4" />
                  <span>Categorías</span>
                </div>
                <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-200 text-slate-700">
                  {categories.length}
                </span>
              </button>

              <button
                onClick={() => {
                  setKardexFilterProduct(null);
                  setActiveTab('kardex');
                }}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all text-left ${
                  activeTab === 'kardex'
                    ? 'clay-btn-primary !shadow-[3px_4px_10px_rgba(79,70,229,0.35)]'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <History className="w-4 h-4" />
                  <span>Kárdex de Inventario</span>
                </div>
                <span className="text-[10px] px-1.5 py-0.2 rounded bg-indigo-100/50 text-indigo-700">
                  {kardexMovements.length}
                </span>
              </button>
            </div>
          </div>

          {/* SECCIÓN: COMPRAS & SUMINISTROS */}
          <div>
            <p className="px-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
              Compras & Suministros
            </p>
            <div className="space-y-1">
              <button
                onClick={() => setActiveTab('compras')}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all text-left ${
                  activeTab === 'compras'
                    ? 'clay-btn-primary !shadow-[3px_4px_10px_rgba(79,70,229,0.35)]'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <ShoppingCart className="w-4 h-4" />
                  <span>Compras & Proveedores</span>
                </div>
                {purchases.filter(p => p.paymentStatus === 'PENDIENTE').length > 0 ? (
                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-100 text-amber-800 font-bold">
                    {purchases.filter(p => p.paymentStatus === 'PENDIENTE').length} CxP
                  </span>
                ) : (
                  <span className="text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  </span>
                )}
              </button>
              <button
                onClick={() => setActiveTab('abastecimiento')}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all text-left ${
                  activeTab === 'abastecimiento'
                    ? 'clay-btn-primary !shadow-[3px_4px_10px_rgba(79,70,229,0.35)]'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <BrainCircuit className="w-4 h-4 text-emerald-500" />
                  <span>Abastecimiento Inteligente</span>
                </div>
                <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 font-black uppercase tracking-wider">Nuevo</span>
              </button>
            </div>
          </div>

          {/* SECCIÓN 3: VENTAS Y REPORTES */}
          <div>
            <p className="px-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
              Ventas & Reportes
            </p>
            <div className="space-y-1">
              <button
                onClick={() => setActiveTab('ventas-dia')}
                className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all text-left ${
                  activeTab === 'ventas-dia'
                    ? 'clay-btn-primary !shadow-[3px_4px_10px_rgba(79,70,229,0.35)]'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <CalendarDays className="w-4 h-4" />
                <span>Ventas del Día</span>
              </button>

              <button
                onClick={() => setActiveTab('reportes-periodo')}
                className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all text-left ${
                  activeTab === 'reportes-periodo'
                    ? 'clay-btn-primary !shadow-[3px_4px_10px_rgba(79,70,229,0.35)]'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>Reportes (Día, Mes, Año)</span>
              </button>

              <button
                onClick={() => setActiveTab('reportes-financieros')}
                className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all text-left ${
                  activeTab === 'reportes-financieros'
                    ? 'clay-btn-primary !shadow-[3px_4px_10px_rgba(79,70,229,0.35)]'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <TrendingUp className="w-4 h-4" />
                <span>Reportes Financieros</span>
              </button>
            </div>
          </div>

          {/* SECCIÓN 4: GESTIÓN DE PERSONAL */}
          <div>
            <p className="px-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
              Gestión de Personal
            </p>
            <div className="space-y-1">
              <button
                onClick={() => setActiveTab('usuarios')}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all text-left ${
                  activeTab === 'usuarios'
                    ? 'clay-btn-primary !shadow-[3px_4px_10px_rgba(79,70,229,0.35)]'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Users className="w-4 h-4" />
                  <span>Usuarios de Caja</span>
                </div>
                <span className="text-[10px] px-1.5 py-0.2 rounded bg-indigo-100/50 text-indigo-700">
                  {users.length}
                </span>
              </button>

              <button
                onClick={() => setActiveTab('roles')}
                className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all text-left ${
                  activeTab === 'roles'
                    ? 'clay-btn-primary !shadow-[3px_4px_10px_rgba(79,70,229,0.35)]'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <ShieldAlert className="w-4 h-4" />
                <span>Roles & Permisos</span>
              </button>

              <button
                onClick={() => setActiveTab('planilla')}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all text-left ${
                  activeTab === 'planilla'
                    ? 'clay-btn-primary !shadow-[3px_4px_10px_rgba(79,70,229,0.35)]'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <DollarSign className="w-4 h-4 text-emerald-500" />
                  <span>Planilla & SPU</span>
                </div>
                <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 font-black uppercase tracking-wider">
                  SV
                </span>
              </button>
            </div>
          </div>

          {/* SECCIÓN 5: CONFIGURACIÓN */}
          <div>
            <p className="px-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
              Sistema
            </p>
            <button
              onClick={() => setActiveTab('configuracion')}
              className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all text-left ${
                activeTab === 'configuracion'
                  ? 'clay-btn-primary !shadow-[3px_4px_10px_rgba(79,70,229,0.35)]'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Settings className="w-4 h-4" />
              <span>Factura Llama & Negocio</span>
            </button>
            <button
              onClick={() => setActiveTab('configuracion-kode')}
              className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all text-left mt-1 ${
                activeTab === 'configuracion-kode'
                  ? 'clay-btn-primary !shadow-[3px_4px_10px_rgba(79,70,229,0.35)]'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span>Configuración Kode</span>
            </button>
          </div>

        </div>

      </aside>

      {/* ================= ÁREA DE CONTENIDO PRINCIPAL A LA DERECHA ================= */}
      <main className="flex-1 min-w-0 flex flex-col gap-6">
        
        {/* ================= TAB 1: DASHBOARD EJECUTIVO & BI AROMANIAK ================= */}
        {activeTab === 'dashboard' && (
          <AromaniakDashboardModule
            onOpenBulkPriceModal={() => setIsBulkPriceModalOpen(true)}
            onOpenNewProductModal={handleOpenNewProduct}
            onNavigateTab={(tab) => setActiveTab(tab as AdminTab)}
            activeEssencePrice={activeEssencePrice}
            activeEssenceCost={activeEssenceCost}
          />
        )}

        {/* ================= TAB 1A: TENDENCIA POR FRAGANCIA ================= */}
        {activeTab === 'tendencia-fragancias' && (
          <FragranceTrendsModule />
        )}

        {/* ================= TAB 1B: PANEL DE TAREAS ================= */}
        {activeTab === 'tareas' && (
          <PosTareasModule onChanged={refreshAdminTareasCount} />
        )}

        {/* ================= TAB 2: CATÁLOGO MAESTRO DE PRODUCTOS ================= */}
        {activeTab === 'productos' && (
          <div className="space-y-5 animate-in fade-in duration-150">
            
            <div className="clay-card p-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <h2 className="text-xl font-black text-slate-800">Catálogo Maestro de Productos</h2>
                <p className="text-xs text-slate-500 font-medium">Control de precios de venta, costos de compra y existencias</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => setActiveTab('inventario-kg')}
                  className="clay-btn clay-btn-light px-3.5 py-2.5 text-xs flex items-center gap-1.5 font-black text-amber-900 bg-amber-50 border border-amber-300"
                >
                  <Droplets className="w-3.5 h-3.5 text-amber-600" />
                  <span>🛢️ Inventario de Kg ({products.filter(p => Number(p.stockKg || 0) > 0).length})</span>
                </button>
                <button
                  onClick={() => setActiveTab('alerta-inventario')}
                  className="clay-btn clay-btn-light px-3.5 py-2.5 text-xs flex items-center gap-1.5 font-bold text-amber-700"
                >
                  <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
                  <span>Alerta Inventario</span>
                </button>
                <button
                  onClick={handleDownloadProductsExcel}
                  className="clay-btn clay-btn-light px-3.5 py-2.5 text-xs flex items-center gap-1.5 font-bold text-emerald-700"
                  title="Descargar Catálogo de Productos con Proveedor en Excel (CSV)"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Descargar Excel</span>
                </button>
                <button
                  onClick={() => {
                    setKardexFilterProduct(null);
                    setActiveTab('kardex');
                  }}
                  className="clay-btn clay-btn-light px-3.5 py-2.5 text-xs flex items-center gap-1.5 font-bold text-indigo-700"
                >
                  <History className="w-3.5 h-3.5" />
                  <span>Kárdex General</span>
                </button>
                <button
                  onClick={() => {
                    setEnvasarProduct(null);
                    setIsEnvasarModalOpen(true);
                  }}
                  className="clay-btn clay-btn-primary px-3.5 py-2.5 text-xs flex items-center gap-1.5 font-black !bg-amber-600"
                  title="Envasar Kg de esencia en Onzas (1 Oz) y Medias Onzas (½ Oz)"
                >
                  <Droplets className="w-3.5 h-3.5" />
                  <span>🧪 Envasar Kg</span>
                </button>
                <button
                  onClick={handleOpenNewProduct}
                  className="clay-btn clay-btn-light px-4 py-2.5 text-xs flex items-center gap-1.5 font-bold"
                >
                  <Plus className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Nuevo Producto</span>
                </button>
                <button
                  onClick={() => setIsBulkPriceModalOpen(true)}
                  className="clay-btn clay-btn-primary px-4 py-2.5 text-xs flex items-center gap-1.5"
                >
                  <Sliders className="w-3.5 h-3.5" />
                  <span>Cambio Masivo de Precios</span>
                </button>
              </div>
            </div>

            {/* Tarjeta de Configuración: Perfume Terminado (Arma tu propio perfume 100ml) */}
            <div className="clay-card p-4 sm:p-5 bg-gradient-to-r from-indigo-50/80 via-purple-50/40 to-white border border-indigo-100 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-xs">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-md">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm font-black text-slate-900">
                      Arma tu Propio Perfume (Perfume Terminado 100ml)
                    </h3>
                    <span className="clay-badge bg-indigo-100 text-indigo-700 text-[10px] font-bold px-2 py-0.5">
                      Ecommerce & Tienda
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Configuración única de los 2 valores para la preparación de fragancia terminada de 100ml.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 w-full md:w-auto justify-between md:justify-end">
                <div className="flex items-center gap-3 bg-white/90 backdrop-blur-xs px-3.5 py-2 rounded-xl border border-indigo-100/80 shadow-2xs">
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold block">
                      Perfume Total (100ml)
                    </span>
                    <span className="text-sm font-black text-indigo-700 font-mono">
                      ${parseFloat(kitBasePrice || '15').toFixed(2)}
                    </span>
                  </div>
                  <div className="h-6 w-px bg-slate-200" />
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-amber-600 font-bold block">
                      Extra Shot (+½ Oz)
                    </span>
                    <span className="text-sm font-black text-amber-600 font-mono">
                      +${parseFloat(kitExtraShotPrice || '3').toFixed(2)}
                    </span>
                  </div>
                  <div className="h-6 w-px bg-slate-200" />
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-emerald-600 font-bold block">
                      Total PLUS (1.5 Oz)
                    </span>
                    <span className="text-sm font-black text-emerald-700 font-mono">
                      ${(parseFloat(kitBasePrice || '15') + parseFloat(kitExtraShotPrice || '3')).toFixed(2)}
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => setIsKitModalOpen(true)}
                  className="clay-btn clay-btn-primary px-3.5 py-2 text-xs flex items-center gap-1.5 shrink-0 shadow-sm"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Configurar Perfume Terminado</span>
                </button>
              </div>
            </div>

            {/* Barra de Filtros */}
            <div className="clay-card p-4 flex flex-col sm:flex-row gap-3 items-center justify-between">
              <div className="relative flex-1 w-full">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none z-10" />
                <input
                  type="text"
                  placeholder="Buscar por código (#100), nombre, marca o puesto (A1)..."
                  value={prodSearch}
                  onChange={(e) => setProdSearch(e.target.value)}
                  className="clay-input has-icon w-full text-xs py-2"
                />
              </div>

              <select
                value={prodCatFilter}
                onChange={(e) => setProdCatFilter(e.target.value)}
                className="clay-input text-xs py-2 w-full sm:w-56 font-bold"
              >
                <option value="Todos">Todas las Categorías</option>
                {categories.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            {/* Tabla de Productos con Margen y Costo visible para Gerencia */}
            <div className="clay-card p-4 overflow-hidden">
              <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-[11px] uppercase text-slate-400 font-bold border-b border-slate-200 sticky top-0 bg-white">
                    <tr>
                      <th className="py-3 px-3 text-center">Imagen</th>
                      <th className="py-3 px-3">Código</th>
                      <th className="py-3 px-3">Puesto</th>
                      <th className="py-3 px-3">Nombre Oficial</th>
                      <th className="py-3 px-3">Inspirado en</th>
                      <th className="py-3 px-3">Proveedor</th>
                      <th className="py-3 px-3">Categoría</th>
                      <th className="py-3 px-3">Costo ($)</th>
                      <th className="py-3 px-3">Precio 1 Oz ($)</th>
                      <th className="py-3 px-3">
                        <span>Precio ½ Oz ($)</span>
                        
                      </th>
                      <th className="py-3 px-3">Margen Neto</th>
                      <th className="py-3 px-3">Stock</th>
                      <th className="py-3 px-3 text-right">Acción</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredProducts.map((p) => {
                      const margen = p.price - p.cost;
                      const isEssence = p.category === 'Esencias para Perfume' || !p.category;
                      const halfPriceVal = p.priceHalfOunce != null ? p.priceHalfOunce : Number((p.price / 2).toFixed(2));
                      const supplierName = p.supplier || 'APAESA';
                      const supLower = supplierName.toLowerCase();
                      const supplierBadgeClass = supLower.includes('aromas')
                        ? 'bg-fuchsia-50 text-fuchsia-800 border-fuchsia-200'
                        : supLower.includes('caribe')
                        ? 'bg-cyan-50 text-cyan-800 border-cyan-200'
                        : supLower.includes('artegrama') || supLower.includes('troqueles')
                        ? 'bg-amber-50 text-amber-800 border-amber-200'
                        : 'bg-indigo-50 text-indigo-700 border-indigo-200/80';

                      return (
                        <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                          {/* Columna Imagen */}
                          <td className="py-2.5 px-3 text-center">
                            <div className="w-10 h-10 rounded-xl overflow-hidden bg-slate-100 border border-slate-200/80 mx-auto flex items-center justify-center shrink-0 shadow-2xs">
                              <img
                                src={p.imageUrl || 'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?w=100&q=80'}
                                alt={p.name}
                                className="w-full h-full object-cover"
                              />
                            </div>
                          </td>

                          {/* Código SKU */}
                          <td className="py-2.5 px-3 font-mono font-bold text-indigo-600">
                            #{p.sku}
                          </td>

                          {/* Puesto */}
                          <td className="py-2.5 px-3">
                            {p.puesto ? (
                              <span className="clay-badge bg-amber-50 text-amber-900 border border-amber-200/80 font-mono font-black text-xs py-0.5 px-2 inline-flex items-center gap-1 shadow-sm" title="Ubicación física en estante">
                                📍 {p.puesto}
                              </span>
                            ) : (
                              <span className="text-slate-300 font-mono text-[11px]">
                                -
                              </span>
                            )}
                          </td>

                          {/* Nombre Oficial */}
                          <td className="py-2.5 px-3">
                            {p.officialName ? (
                              <span className="font-black text-slate-900 text-xs block">
                                {p.officialName}
                              </span>
                            ) : (
                              <span className="text-slate-400 text-xs italic">
                                Sin asignar
                              </span>
                            )}
                          </td>

                          {/* Inspirado en (Contratipo y Marca) */}
                          <td className="py-2.5 px-3">
                            <div className="font-bold text-slate-800 text-xs">{p.name}</div>
                            <div className="text-[10px] text-slate-400 font-medium">
                              Inspirado en {p.brand || 'Marca'}
                            </div>
                          </td>

                          {/* Proveedor */}
                          <td className="py-2.5 px-3">
                            <span
                              className={`clay-badge text-[10px] font-black py-0.5 px-2.5 border ${supplierBadgeClass}`}
                            >
                              {supplierName}
                            </span>
                          </td>

                          <td className="py-2.5 px-3">
                            <span className="clay-badge bg-slate-100 text-slate-600 text-[10px] py-0.5 px-2">
                              {p.category}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 font-bold text-slate-600 font-mono">
                            ${p.cost.toFixed(2)}
                          </td>

                          {/* Precio 1 Onza */}
                          <td className="py-2.5 px-3 font-black text-slate-900 font-mono text-xs">
                            ${p.price.toFixed(2)}
                          </td>

                          {/* Precio ½ Onza (Ecommerce) */}
                          <td className="py-2.5 px-3 font-mono">
                            {isEssence ? (
                              <div className="inline-flex items-center gap-1 bg-purple-50 text-purple-700 font-black px-2 py-0.5 rounded-md border border-purple-200/80 text-xs shadow-2xs">
                                ${halfPriceVal.toFixed(2)}
                              </div>
                            ) : (
                              <span className="text-slate-300 font-mono text-xs">-</span>
                            )}
                          </td>

                          <td className="py-2.5 px-3">
                            <div className="flex flex-col gap-0.5">
                              <span className="font-bold text-emerald-600 font-mono text-xs">
                                +${margen.toFixed(2)} ({((margen/p.price)*100).toFixed(0)}%)
                              </span>
                              {isEssence && (
                                <span className="font-bold text-emerald-500/80 font-mono text-[10px]" title="Margen para frasco de media onza">
                                  ½ Oz: +${(halfPriceVal - (p.cost / 2)).toFixed(2)} ({(((halfPriceVal - (p.cost / 2)) / halfPriceVal)*100).toFixed(0)}%)
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 font-mono font-bold text-slate-700">
                            <div className="flex flex-col gap-0.5">
                              <span>
                                {p.stock} {p.unit === 'Onza' ? 'Oz' : 'Un.'}
                                {isEssence && (
                                  <span className="text-purple-700 text-[10.5px] ml-1.5">
                                    • {p.stockHalf || 0} ½ Oz
                                  </span>
                                )}
                              </span>
                              {isEssence && Number(p.stockKg || 0) > 0 && (
                                <span className="text-[10px] font-black text-amber-900 bg-amber-100 border border-amber-300 px-1.5 py-0.5 rounded w-fit">
                                  🛢️ Garrafa: {p.stockKg} Kg
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {isEssence && (
                                <button
                                  onClick={() => {
                                    setEnvasarProduct(p);
                                    setIsEnvasarModalOpen(true);
                                  }}
                                  className="px-2 py-1 rounded-lg bg-amber-100 hover:bg-amber-600 text-amber-900 hover:text-white font-black transition-all inline-flex items-center gap-1 shadow-sm active:scale-95 text-[11px]"
                                  title={`Envasar Kg de ${p.name} a Onzas y ½ Onzas`}
                                >
                                  <span>🧪 Envasar</span>
                                </button>
                              )}
                              <button
                                onClick={() => {
                                  setKardexFilterProduct(p.id);
                                  setActiveTab('kardex');
                                }}
                                className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold transition-all inline-flex items-center gap-1 shadow-sm active:scale-95 text-[11px]"
                                title={`Ver movimientos de ${p.name} en el Kárdex`}
                              >
                                <History className="w-3 h-3 text-indigo-600" />
                                <span>Kárdex</span>
                              </button>
                              <button
                                onClick={() => handleStartEdit(p)}
                                className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-600 hover:text-indigo-800 font-bold transition-all inline-flex items-center gap-1 shadow-sm active:scale-95 text-[11px]"
                                title="Editar producto, precios y stock"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>Editar</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <p className="text-[11px] text-slate-400 p-2 border-t border-slate-100 mt-2 text-right">
                Mostrando {Math.min(filteredProducts.length, 100)} de {filteredProducts.length} productos
              </p>
            </div>

          </div>
        )}

        {/* ================= TAB: INVENTARIO DE KG (GARRAFAS POR ENVASAR) ================= */}
        {activeTab === 'inventario-kg' && (
          <div className="space-y-5 animate-in fade-in duration-150">
            <div className="clay-card p-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-xl font-black text-slate-800">🛢️ Inventario de Kg (Garrafas en Bodega)</h2>
                  <span className="clay-badge bg-amber-100 text-amber-900 text-xs font-black px-2.5 py-0.5 border border-amber-300">
                    {products.filter(p => Number(p.stockKg || 0) > 0).length} con Kg disponibles
                  </span>
                </div>
                <p className="text-xs text-slate-500 font-medium mt-0.5">
                  Control de esencias compradas en Kg pendientes de envasar a presentaciones de 1 Oz y ½ Oz
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => {
                    setEnvasarProduct(null);
                    setIsEnvasarModalOpen(true);
                  }}
                  className="clay-btn clay-btn-primary px-4 py-2.5 text-xs flex items-center gap-1.5 font-black !bg-amber-600"
                >
                  <Droplets className="w-4 h-4" />
                  <span>🧪 Envasar Kg a Onzas</span>
                </button>
                <button
                  onClick={() => setActiveTab('productos')}
                  className="clay-btn clay-btn-light px-4 py-2.5 text-xs flex items-center gap-1.5 font-bold text-slate-700"
                >
                  <Package className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Ver Catálogo Completo</span>
                </button>
              </div>
            </div>

            {/* Tarjetas de Resumen de Kilos */}
            {(() => {
              const essencesWithKg = products.filter(p => Number(p.stockKg || 0) > 0);
              const totalKg = essencesWithKg.reduce((acc, p) => acc + Number(p.stockKg || 0), 0);
              const estTotalOz = essencesWithKg.reduce(
                (acc, p) => acc + Math.round(Number(p.stockKg || 0) * Number(p.yieldOzPerKg ?? 32)),
                0
              );
              const estTotalHalf = essencesWithKg.reduce(
                (acc, p) => acc + Math.round(Number(p.stockKg || 0) * Number(p.yieldHalfPerKg ?? 8)),
                0
              );
              return (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="clay-card p-4 border-l-4 border-amber-500">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                      Total en Garrafas Sin Envasar
                    </span>
                    <span className="text-2xl font-black text-amber-800 font-mono mt-1 block">
                      {totalKg.toFixed(2)} Kg
                    </span>
                    <span className="text-[11px] text-slate-500">
                      En {essencesWithKg.length} fragancias distintas
                    </span>
                  </div>
                  <div className="clay-card p-4 border-l-4 border-indigo-500">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                      Proyección Estimada (1 Oz)
                    </span>
                    <span className="text-2xl font-black text-indigo-700 font-mono mt-1 block">
                      +{estTotalOz} Onzas
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Basado en ~32 onzas por Kg
                    </span>
                  </div>
                  <div className="clay-card p-4 border-l-4 border-purple-500">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                      Proyección Estimada (½ Oz)
                    </span>
                    <span className="text-2xl font-black text-purple-700 font-mono mt-1 block">
                      +{estTotalHalf} Medias Oz
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Basado en ~8 medias onzas por Kg
                    </span>
                  </div>
                </div>
              );
            })()}

            {/* Buscador y Selector de Vista */}
            <div className="clay-card p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={kgSearchQuery}
                  onChange={(e) => setKgSearchQuery(e.target.value)}
                  placeholder="Buscar esencia por nombre, SKU (#73, #77) o puesto (B6, B7)..."
                  className="clay-input has-icon w-full py-2 text-xs font-bold"
                />
              </div>
              <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl shrink-0">
                <button
                  type="button"
                  onClick={() => setShowAllEssencesInKgView(false)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all ${
                    !showAllEssencesInKgView
                      ? 'bg-amber-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  🛢️ Con Kg en Garrafa ({products.filter(p => Number(p.stockKg || 0) > 0).length})
                </button>
                <button
                  type="button"
                  onClick={() => setShowAllEssencesInKgView(true)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    showAllEssencesInKgView
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  📋 Todas las Esencias
                </button>
              </div>
            </div>

            {/* Tabla de Inventario de Kg */}
            <div className="clay-card p-4 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200/80 text-slate-400 font-bold text-[10px] uppercase tracking-wider">
                      <th className="py-3 px-3">SKU</th>
                      <th className="py-3 px-3">Puesto</th>
                      <th className="py-3 px-3">Esencia / Fragancia</th>
                      <th className="py-3 px-3 text-center">En Garrafa (Kg)</th>
                      <th className="py-3 px-3 text-center">Estimación Base / Kg</th>
                      <th className="py-3 px-3 text-center">En Estante (1 Oz / ½ Oz)</th>
                      <th className="py-3 px-3 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(() => {
                      const q = kgSearchQuery.toLowerCase().trim();
                      const list = products.filter(p => {
                        const isEssence = p.category === 'Esencias para Perfume' || p.unit === 'Onza' || p.unit === '20 ML';
                        if (!isEssence) return false;
                        if (!showAllEssencesInKgView && !q && Number(p.stockKg || 0) <= 0) return false;
                        if (!q) return true;
                        return (
                          p.name.toLowerCase().includes(q) ||
                          (p.officialName || '').toLowerCase().includes(q) ||
                          (p.sku || '').toLowerCase().includes(q) ||
                          (p.puesto || '').toLowerCase().includes(q)
                        );
                      });

                      if (list.length === 0) {
                        return (
                          <tr>
                            <td colSpan={7} className="py-10 text-center text-slate-400">
                              <p className="font-bold text-slate-600 mb-1">
                                No hay esencias con Kg en garrafa pendientes de envasar en este momento.
                              </p>
                              <p className="text-[11px] text-slate-400 mb-3">
                                Cuando registres una compra en Kg y Bodega la reciba, aparecerá aquí automáticamente, o puedes ver todas las esencias para envasar un lote directo.
                              </p>
                              <button
                                type="button"
                                onClick={() => setShowAllEssencesInKgView(true)}
                                className="clay-btn clay-btn-light px-3.5 py-1.5 text-xs font-bold text-indigo-700"
                              >
                                Ver todas las esencias del catálogo
                              </button>
                            </td>
                          </tr>
                        );
                      }

                      return list.slice(0, 100).map((item) => {
                        const kgVal = Number(item.stockKg || 0);
                        const baseOz = Number(item.yieldOzPerKg ?? 32);
                        const baseHalf = Number(item.yieldHalfPerKg ?? 8);
                        return (
                          <tr key={item.id} className="hover:bg-amber-50/30 transition-colors">
                            <td className="py-3 px-3 font-mono font-bold text-indigo-600">
                              #{item.sku}
                            </td>
                            <td className="py-3 px-3">
                              {item.puesto ? (
                                <span className="clay-badge bg-amber-50 text-amber-900 border border-amber-200 font-mono font-black text-xs py-0.5 px-2">
                                  📍 {item.puesto}
                                </span>
                              ) : (
                                <span className="text-slate-300">-</span>
                              )}
                            </td>
                            <td className="py-3 px-3">
                              <span className="font-bold text-slate-800 block">{item.name}</span>
                              {item.officialName && (
                                <span className="text-[10.5px] text-slate-400">{item.officialName}</span>
                              )}
                            </td>
                            <td className="py-3 px-3 text-center">
                              <span
                                className={`font-mono font-black text-xs px-2.5 py-1 rounded-lg border ${
                                  kgVal > 0
                                    ? 'bg-amber-100 text-amber-950 border-amber-300'
                                    : 'bg-slate-100 text-slate-500 border-slate-200'
                                }`}
                              >
                                🛢️ {kgVal} Kg
                              </span>
                            </td>
                            <td className="py-3 px-3 text-center font-mono text-[11px] text-slate-600">
                              <strong>{baseOz} Oz</strong> + <strong>{baseHalf} ½ Oz</strong>{' '}
                              <span className="text-slate-400">({baseOz + baseHalf * 0.5} oz/Kg)</span>
                            </td>
                            <td className="py-3 px-3 text-center font-mono">
                              <span className="font-black text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 mr-1.5">
                                {item.stock} Oz
                              </span>
                              <span className="font-black text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                                {item.stockHalf || 0} ½ Oz
                              </span>
                            </td>
                            <td className="py-3 px-3 text-right">
                              <button
                                type="button"
                                onClick={() => {
                                  setEnvasarProduct(item);
                                  setIsEnvasarModalOpen(true);
                                }}
                                className="clay-btn clay-btn-primary px-3 py-1.5 text-xs font-black !bg-amber-600 inline-flex items-center gap-1.5"
                              >
                                <Droplets className="w-3.5 h-3.5" />
                                <span>🧪 Envasar Kg</span>
                              </button>
                            </td>
                          </tr>
                        );
                      });
                    })()}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB: ALERTA INVENTARIO ================= */}
        {activeTab === 'alerta-inventario' && (
          <div className="space-y-5 animate-in fade-in duration-150">
            <div className="clay-card p-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <h2 className="text-xl font-black text-slate-800">Alerta Inventario</h2>
                <p className="text-xs text-slate-500 font-medium">
                  Esencias por debajo del mínimo de 15 onzas ({lowStockEssences.length})
                </p>
              </div>
              <button
                onClick={() => setActiveTab('productos')}
                className="clay-btn clay-btn-light px-4 py-2.5 text-xs flex items-center gap-1.5 font-bold text-slate-700"
              >
                <Package className="w-3.5 h-3.5 text-indigo-600" />
                <span>Volver a Productos</span>
              </button>
            </div>

            <div className="clay-card p-4 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200/80 text-slate-400 font-bold text-[10px] uppercase tracking-wider">
                      <th className="py-3 px-4">Fragancia</th>
                      <th className="py-3 px-4 text-right">Unidades Restantes (1 Oz)</th>
                      <th className="py-3 px-4 text-right">Medias Onzas Restantes (½ Oz)</th>
                      <th className="py-3 px-4 text-center">Inventario en Kg (Garrafa)</th>
                      <th className="py-3 px-4 text-right">Ventas Promedio / Mes (Oz)</th>
                      <th className="py-3 px-4 text-right">Ventas Promedio / Mes (Kg)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {lowStockEssences.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-xs text-slate-400">
                          No hay esencias por debajo de 15 onzas.
                        </td>
                      </tr>
                    ) : (
                      lowStockEssences.map((item) => {
                        const stats = monthlySalesByProduct.get(item.id) || { ozPerMonth: 0, kgPerMonth: 0 };
                        const kgAvailable = Number(item.stockKg || 0);
                        return (
                          <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                            <td className="py-3 px-4 font-bold text-slate-800">
                              {item.name}
                            </td>
                            <td className="py-3 px-4 text-right">
                              <span className="font-mono font-black text-rose-700 bg-rose-50 px-2.5 py-1 rounded-md border border-rose-200/80">
                                {Number(item.stock || 0)} Oz
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right">
                              <span className="font-mono font-black text-purple-700 bg-purple-50 px-2.5 py-1 rounded-md border border-purple-200/80">
                                {Number(item.stockHalf || 0)} ½ Oz
                              </span>
                            </td>
                            <td className="py-3 px-4 text-center">
                              {kgAvailable > 0 ? (
                                <div className="inline-flex items-center gap-1.5">
                                  <span className="font-mono font-black text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200/80">
                                    🛢️ Sí ({kgAvailable} Kg)
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEnvasarProduct(item);
                                      setIsEnvasarModalOpen(true);
                                    }}
                                    className="px-2 py-1 rounded-md bg-amber-100 hover:bg-amber-600 text-amber-900 hover:text-white font-black text-[10.5px] transition-colors"
                                    title="Envasar estos Kg ahora"
                                  >
                                    🧪 Envasar
                                  </button>
                                </div>
                              ) : (
                                <span className="font-mono font-bold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-md border border-slate-200/80">
                                  No (0 Kg)
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-right font-mono font-bold text-slate-700">
                              {stats.ozPerMonth.toFixed(1)} Oz
                            </td>
                            <td className="py-3 px-4 text-right font-mono font-bold text-indigo-600">
                              {stats.kgPerMonth.toFixed(2)} Kg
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

        {/* ================= TAB 3: GESTIÓN DE CATEGORÍAS ================= */}
        {activeTab === 'categorias' && (
          <div className="space-y-6 animate-in fade-in duration-150">
            
            <div className="clay-card p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <h2 className="text-xl font-black text-slate-800">Gestión de Categorías</h2>
                <p className="text-xs text-slate-500 font-medium">Clasificación para Punto de Venta y E-Commerce</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* Lista */}
              <div className="lg:col-span-2 space-y-3">
                {categories.map((cat, idx) => {
                  const count = products.filter(p => p.category === cat).length;
                  return (
                    <div key={idx} className="clay-card p-4 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-sm shadow-[inset_1px_1px_2px_rgba(255,255,255,0.8)]">
                          {cat.charAt(0)}
                        </div>
                        <div>
                          <h4 className="font-bold text-sm text-slate-800">{cat}</h4>
                          <span className="text-xs text-slate-400 font-medium">{count} productos asociados</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="clay-badge bg-emerald-50 text-emerald-700 text-xs py-0.5 px-2.5">
                          Activa en Tienda
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Formulario Nueva Categoría */}
              <div className="clay-card p-5 h-fit">
                <h3 className="font-extrabold text-sm text-slate-800 mb-1">Nueva Categoría</h3>
                <p className="text-xs text-slate-500 mb-4">Crea una categoría para organizar el catálogo.</p>

                <form onSubmit={handleAddCategory} className="space-y-3">
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">Nombre de la Categoría</label>
                    <input
                      type="text"
                      required
                      value={newCatName}
                      onChange={(e) => setNewCatName(e.target.value)}
                      placeholder="Ej. Tapas y Atomizadores"
                      className="clay-input w-full text-xs"
                    />
                  </div>

                  <button
                    type="submit"
                    className="clay-btn clay-btn-primary w-full py-2.5 text-xs rounded-xl flex items-center justify-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Guardar Categoría</span>
                  </button>
                </form>
              </div>

            </div>

          </div>
        )}

        {/* ================= TAB 4: VENTAS DEL DÍA ================= */}
        {activeTab === 'ventas-dia' && (
          <div className="space-y-6 animate-in fade-in duration-150">
            <div className="clay-card p-6 flex justify-between items-center">
              <div>
                <h2 className="text-xl font-black text-slate-800">Ventas y Cortes de Caja de Hoy</h2>
                <p className="text-xs text-slate-500 font-medium">Control de flujo de caja y comprobantes emitidos en el día</p>
              </div>
              <button
                onClick={() => window.print()}
                className="clay-btn clay-btn-light px-3.5 py-2 text-xs flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Imprimir Corte de Caja</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="clay-card p-5">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Cobrado Hoy</p>
                <h3 className="text-2xl font-black text-emerald-600 mt-1">${totalVentasMontoHoy.toFixed(2)}</h3>
              </div>
              <div className="clay-card p-5">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Tickets / DTEs</p>
                <h3 className="text-2xl font-black text-slate-800 mt-1">{salesToday.length}</h3>
              </div>
              <div className="clay-card p-5">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">IVA Recaudado (13%)</p>
                <h3 className="text-2xl font-black text-indigo-600 mt-1">${totalIvaFiscalHoy.toFixed(2)}</h3>
              </div>
            </div>

            <div className="clay-card p-5">
              <h3 className="font-extrabold text-sm text-slate-800 mb-3">Transacciones Realizadas</h3>
              {salesToday.length === 0 ? (
                <div className="p-8 text-center text-slate-400 text-xs">
                  Aún no se registran ventas el día de hoy.
                </div>
              ) : (
                <div className="space-y-2">
                  {salesToday.map(s => (
                    <div key={s.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs">
                      <div>
                        <span className="font-bold text-slate-800 block font-mono">{s.saleNumber}</span>
                        <span className="text-[11px] text-slate-400">{s.cliente?.nombre || 'Consumidor Final'} • {s.paymentMethod || 'CASH'}</span>
                      </div>
                      <div className="text-right">
                        <span className="font-black text-slate-900 text-sm block">${Number(s.total || 0).toFixed(2)}</span>
                        <span className="clay-badge bg-emerald-50 text-emerald-700 text-[9px] py-0.2 px-1.5">
                          {s.tipoComprobante === '01' ? 'Factura 01' : s.tipoComprobante === '03' ? 'Crédito Fiscal 03' : 'Ticket'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================= TAB 5: REPORTES DE VENTAS POR PERÍODO ================= */}
        {activeTab === 'reportes-periodo' && (
          <div className="space-y-6 animate-in fade-in duration-150">
            <div className="clay-card p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <h2 className="text-xl font-black text-slate-800">Reportes de Ventas por Período</h2>
                <p className="text-xs text-slate-500 font-medium">Consolidado para análisis y declaraciones fiscales</p>
              </div>

              {/* Selector Día, Mes, Año */}
              <div className="flex gap-1.5 p-1 rounded-xl bg-slate-100 border border-slate-200">
                {(['HOY', 'MES', 'ANIO'] as const).map(p => (
                  <button
                    key={p}
                    onClick={() => setPeriodFilter(p)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                      periodFilter === p ? 'clay-btn-primary' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {p === 'HOY' ? 'Día Actual' : p === 'MES' ? 'Mes (Septiembre)' : 'Año 2026'}
                  </button>
                ))}
              </div>
            </div>

            <div className="clay-card p-6 space-y-4">
              <h3 className="font-extrabold text-sm text-slate-800">
                Resumen del Período ({periodFilter === 'HOY' ? 'Hoy' : periodFilter === 'MES' ? 'Mes Actual' : 'Año 2026'})
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                  <span className="text-xs text-slate-500 font-bold block">Ventas Gravadas (Neto)</span>
                  <span className="text-xl font-black text-slate-800">${(totalVentasMontoPeriod / 1.13).toFixed(2)}</span>
                </div>

                <div className="p-4 rounded-2xl bg-purple-50 border border-purple-200">
                  <span className="text-xs text-purple-700 font-bold block">Débito Fiscal IVA (13%)</span>
                  <span className="text-xl font-black text-purple-700">${totalIvaFiscalPeriod.toFixed(2)}</span>
                </div>

                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200">
                  <span className="text-xs text-emerald-700 font-bold block">Total Recaudado</span>
                  <span className="text-xl font-black text-emerald-700">${totalVentasMontoPeriod.toFixed(2)}</span>
                </div>
              </div>

              <div className="pt-4 flex justify-end">
                <button
                  onClick={() => window.print()}
                  className="clay-btn clay-btn-light px-4 py-2.5 text-xs flex items-center gap-2"
                >
                  <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                  <span>Descargar / Imprimir Reporte</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 6: REPORTES FINANCIEROS Y RENTABILIDAD ================= */}
        {activeTab === 'reportes-financieros' && (
          <div className="space-y-6 animate-in fade-in duration-150">
            <div className="clay-card p-6">
              <h2 className="text-xl font-black text-slate-800">Reporte Financiero y Utilidad Real</h2>
              <p className="text-xs text-slate-500 font-medium">Margen bruto, costos de compra y proyecciones de ganancia</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="clay-card p-5">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Inversión en Mercadería</p>
                <h3 className="text-2xl font-black text-slate-800 mt-1">${valorCostoTotal.toFixed(2)}</h3>
                <span className="text-[11px] text-slate-400 font-medium">A costo ${activeEssenceCost.toFixed(2)} por onza</span>
              </div>

              <div className="clay-card p-5">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Retorno Proyectado</p>
                <h3 className="text-2xl font-black text-indigo-600 mt-1">${valorVentaTotal.toFixed(2)}</h3>
                <span className="text-[11px] text-slate-400 font-medium">A venta ${activeEssencePrice.toFixed(2)} por onza</span>
              </div>

              <div className="clay-card p-5">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Ganancia Neta Proyectada</p>
                <h3 className="text-2xl font-black text-emerald-600 mt-1">+${gananciaPotencial.toFixed(2)}</h3>
                <span className="text-[11px] text-emerald-700 font-bold bg-emerald-50 px-1.5 py-0.5 rounded">
                  {activeEssencePrice > 0 ? (((activeEssencePrice - activeEssenceCost) / activeEssencePrice) * 100).toFixed(1) : '0'}% Margen de Ganancia
                </span>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 7: GESTIÓN DE USUARIOS DE CAJA ================= */}
        {activeTab === 'usuarios' && (
          <div className="space-y-6 animate-in fade-in duration-150">
            <div className="clay-card p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <h2 className="text-xl font-black text-slate-800">Gestión de Personal y Cajeros</h2>
                <p className="text-xs text-slate-500 font-medium">Crea usuarios, asigna PIN de 4 dígitos y define accesos</p>
              </div>
              <button
                onClick={handleOpenNewUser}
                className="clay-btn clay-btn-primary px-4 py-2.5 text-xs flex items-center gap-1.5 font-bold"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Nuevo Usuario</span>
              </button>
            </div>

            <div className="clay-card p-4 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-[11px] uppercase text-slate-400 font-bold border-b border-slate-200">
                    <tr>
                      <th className="py-3 px-3">Colaborador</th>
                      <th className="py-3 px-3">Correo</th>
                      <th className="py-3 px-3">Rol</th>
                      <th className="py-3 px-3">PIN de Caja</th>
                      <th className="py-3 px-3">Sucursal / Terminal</th>
                      <th className="py-3 px-3">Estado</th>
                      <th className="py-3 px-3 text-right">Acción</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {users.map(u => (
                      <tr key={u.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-3 font-bold text-slate-800 flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center font-bold text-slate-600 text-[11px]">
                            {u.name.charAt(0)}
                          </div>
                          <div className="flex flex-col">
                            <span className="font-bold">{u.name}</span>
                            {u.role === 'ADMIN' && (
                              <span className="text-[9px] text-purple-600 font-bold uppercase">Super Administrador</span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-3 font-mono text-slate-500">{u.email}</td>
                        <td className="py-3 px-3">
                          <span className={`clay-badge text-[10px] py-0.5 px-2 font-bold ${
                            u.role === 'ADMIN' ? 'bg-purple-50 text-purple-700' :
                            u.role === 'BODEGA' ? 'bg-amber-50 text-amber-800 border border-amber-200' :
                            u.role === 'DESPACHO' ? 'bg-blue-50 text-blue-800 border border-blue-200' :
                            'bg-indigo-50 text-indigo-700'
                          }`}>
                            {roles.find(r => r.code === u.role)?.name || u.role}
                          </span>
                        </td>
                        <td className="py-3 px-3 font-mono font-bold text-slate-800">
                          <span className="bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                            {u.pin}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-slate-600">{u.cashRegister || 'Sin asignar'}</td>
                        <td className="py-3 px-3">
                          <button
                            onClick={() => handleToggleUserStatus(u.id)}
                            className={`px-2.5 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1.5 transition-all shadow-sm ${
                              u.isActive !== false
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                                : 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100'
                            }`}
                            title={u.isActive !== false ? 'Cuenta activa (clic para suspender)' : 'Cuenta desactivada (clic para reactivar)'}
                          >
                            <span className={`w-2 h-2 rounded-full ${u.isActive !== false ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
                            <span>{u.isActive !== false ? 'Activo' : 'Inactivo'}</span>
                          </button>
                        </td>
                        <td className="py-3 px-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleStartEditUser(u)}
                              className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold transition-all inline-flex items-center gap-1 text-[11px] shadow-sm active:scale-95"
                              title="Editar datos, rol, PIN y contraseña"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Editar</span>
                            </button>

                            {u.role !== 'ADMIN' && (
                              <button
                                onClick={async () => {
                                  if (confirm(`¿Estás seguro de eliminar el usuario "${u.name}"?`)) {
                                    try {
                                      const staffToken = await getStaffToken();
                                      const res = await fetch(`/api/staff?id=${encodeURIComponent(u.id)}`, {
                                        method: 'DELETE',
                                        headers: {
                                          ...(staffToken ? { 'x-staff-token': staffToken } : {}),
                                        },
                                      });
                                      const data = await res.json();
                                      if (data.success) {
                                        setUsers(prev => prev.filter(x => x.id !== u.id));
                                      } else {
                                        alert(data.error || 'No se pudo eliminar el usuario.');
                                      }
                                    } catch (err) {
                                      console.error('Error eliminando usuario:', err);
                                    }
                                  }
                                }}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                                title="Eliminar usuario"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 8: MATRIZ DE ROLES Y CONTROL DE ACCESOS ================= */}
        {activeTab === 'roles' && (
          <div className="space-y-6 animate-in fade-in duration-150">
            
            <div className="clay-card p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <h2 className="text-xl font-black text-slate-800">Matriz de Roles y Accesos a Vistas</h2>
                <p className="text-xs text-slate-500 font-medium">
                  Crea roles personalizados y define exactamente a qué pantallas (Punto de Venta, Bodega, Inventario, Caja, Gerencia) tiene acceso cada colaborador.
                </p>
              </div>
              <button
                onClick={handleOpenNewRole}
                className="clay-btn clay-btn-primary px-4 py-2.5 text-xs flex items-center gap-1.5 font-bold whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>Crear Nuevo Rol</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {roles.map((r) => {
                const assignedUsersCount = users.filter(u => u.role === r.code).length;

                return (
                  <div key={r.id} className="clay-card p-5 space-y-4 flex flex-col justify-between">
                    <div>
                      {/* Cabecera del Rol */}
                      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xl">
                              {r.code === 'ADMIN' ? '👑' : r.code === 'BODEGA' ? '📦' : r.code === 'DESPACHO' ? '🚚' : '🛒'}
                            </span>
                            <h3 className="font-black text-sm text-slate-800">{r.name}</h3>
                          </div>
                          <p className="text-xs text-slate-500 mt-1">{r.description}</p>
                        </div>
                        <div className="text-right shrink-0">
                          <span className={`clay-badge text-[10px] py-0.5 px-2.5 font-mono font-bold ${
                            r.code === 'ADMIN' ? 'bg-purple-100 text-purple-900 border border-purple-200' :
                            r.code === 'BODEGA' ? 'bg-amber-100 text-amber-900 border border-amber-200' :
                            r.code === 'DESPACHO' ? 'bg-blue-100 text-blue-900 border border-blue-200' :
                            'bg-indigo-100 text-indigo-900 border border-indigo-200'
                          }`}>
                            {r.code}
                          </span>
                          <span className="text-[10px] text-slate-400 block mt-1">
                            {assignedUsersCount} {assignedUsersCount === 1 ? 'usuario' : 'usuarios'}
                          </span>
                        </div>
                      </div>

                      {/* Vistas Permitidas */}
                      <div className="pt-3 space-y-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                          Vistas Habilitadas en el Menú ({r.allowedViews.length} de {SYSTEM_VIEWS.length}):
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {SYSTEM_VIEWS.map((sv) => {
                            const isAllowed = r.allowedViews.includes(sv.id);
                            return (
                              <span
                                key={sv.id}
                                className={`text-[11px] font-bold py-1 px-2.5 rounded-xl border flex items-center gap-1 transition-all ${
                                  isAllowed
                                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200 shadow-sm'
                                    : 'bg-slate-50 text-slate-400 border-slate-200 opacity-40 line-through'
                                }`}
                              >
                                {isAllowed ? <CheckCircle2 className="w-3 h-3 text-emerald-600" /> : <X className="w-3 h-3 text-slate-400" />}
                                <span>{sv.name}</span>
                              </span>
                            );
                          })}
                        </div>
                      </div>

                      {/* Permisos Especiales de Seguridad */}
                      <div className="pt-3 border-t border-slate-100 text-xs space-y-1.5">
                        <div className="flex items-center gap-2">
                          {r.canSeeCosts ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          ) : (
                            <X className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                          )}
                          <span className={r.canSeeCosts ? 'text-slate-700 font-medium' : 'text-rose-600 font-bold'}>
                            {r.canSeeCosts ? 'Acceso a costos de compra ($1.95) y márgenes' : '🔒 Costos ($1.95) y márgenes estrictamente ocultos'}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          {r.canEditPrices ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          ) : (
                            <X className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          )}
                          <span className={r.canEditPrices ? 'text-slate-700 font-medium' : 'text-slate-500'}>
                            {r.canEditPrices ? 'Puede modificar precios oficiales' : 'Bloqueado cambio de precios'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Acciones del Rol */}
                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                      <span className="text-[10px] text-slate-400">
                        {r.isSystem ? 'Rol predeterminado' : 'Rol personalizado'}
                      </span>

                      <div className="flex items-center gap-2">
                        {!r.isSystem && (
                          <button
                            onClick={() => handleDeleteRole(r.id)}
                            className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 transition-colors"
                            title="Eliminar Rol"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          onClick={() => handleStartEditRole(r)}
                          className="clay-btn clay-btn-light px-3 py-1.5 text-xs font-bold flex items-center gap-1.5 text-indigo-700"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Configurar Accesos</span>
                        </button>
                      </div>
                    </div>

                  </div>
                );
              })}
            </div>

          </div>
        )}

        {/* ================= TAB: KÁRDEX DE INVENTARIO ================= */}
        {activeTab === 'kardex' && (
          <KardexModule
            products={products}
            onUpdateProducts={setProducts}
            purchases={purchases}
            sales={sales}
            manualMovements={kardexMovements}
            onAddManualMovement={handleAddKardexMovement}
            initialSelectedProductId={kardexFilterProduct}
            onClearSelectedProduct={() => setKardexFilterProduct(null)}
          />
        )}

        {/* ================= TAB: COMPRAS & PROVEEDORES ================= */}
        {activeTab === 'compras' && (
          <ComprasModule
            products={products}
            onUpdateProducts={setProducts}
            suppliers={suppliers}
            onUpdateSuppliers={setSuppliers}
            purchases={purchases}
            onUpdatePurchases={setPurchases}
            onAddKardexMovement={handleAddKardexMovement}
          />
        )}

        {/* ================= TAB 9: CONFIGURACIÓN FACTURA LLAMA ================= */}
        {activeTab === 'configuracion' && (
          <div className="space-y-6 animate-in fade-in duration-150">
            <div className="clay-card p-6">
              <h2 className="text-xl font-black text-slate-800">Configuración Fiscal de El Salvador</h2>
              <p className="text-xs text-slate-500 font-medium">Parámetros de Factura Llama y Ministerio de Hacienda</p>
            </div>

            <div className="clay-card p-6 space-y-4">
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center justify-between">
                <div>
                  <h4 className="font-extrabold text-sm text-emerald-900">Estado de Conexión: Activo</h4>
                  <p className="text-[11px] text-emerald-700">Conectado con https://api.facturallama.com</p>
                </div>
                <span className="clay-badge bg-emerald-100 text-emerald-800 font-bold text-xs py-1 px-3">
                  Modo Pruebas / Sandbox
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Nombre Comercial</label>
                  <input type="text" readOnly value="KodeLocal Store" className="clay-input w-full" />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">NIT del Emisor</label>
                  <input type="text" readOnly value="0614-010190-101-1" className="clay-input w-full font-mono" />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">NRC</label>
                  <input type="text" readOnly value="123456-7" className="clay-input w-full font-mono" />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Giro Comercial</label>
                  <input type="text" readOnly value="Venta de esencias de perfumería y envases" className="clay-input w-full" />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 12: CONFIGURACIÓN KODE ================= */}
        {activeTab === 'configuracion-kode' && (
          <div className="animate-in fade-in duration-150">
            <ConfiguracionKodeModule />
          </div>
        )}

        {/* ================= TAB 13: ABASTECIMIENTO INTELIGENTE ================= */}
        {activeTab === 'abastecimiento' && (
          <div className="animate-in fade-in duration-150">
            <AbastecimientoModule />
          </div>
        )}

        {/* ================= TAB 14: PLANILLA SALARIAL & PLANILLA ÚNICA SPU ================= */}
        {activeTab === 'planilla' && (
          <div className="animate-in fade-in duration-150">
            <PlanillaModule />
          </div>
        )}

      </main>

      {/* ================= MODAL: CREAR / EDITAR USUARIO ================= */}
      {isUserModalOpen && editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm overflow-y-auto">
          <div className="clay-card w-full max-w-lg p-6 relative my-8 animate-in fade-in zoom-in-95">
            <button
              onClick={() => { setIsUserModalOpen(false); setEditingUser(null); }}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 mb-1">
              <h3 className="text-xl font-black text-slate-800">
                {users.some(u => u.id === editingUser.id) ? 'Editar Usuario y Accesos' : 'Nuevo Usuario de Sistema'}
              </h3>
              <span className={`clay-badge text-[10px] font-bold py-0.5 px-2.5 ${
                editingUser.isActive !== false ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
              }`}>
                {editingUser.isActive !== false ? '● Activo' : '○ Inactivo'}
              </span>
            </div>
            <p className="text-xs text-slate-500 mb-5">
              Gestiona credenciales, sucursal, rol asignado y restablecimiento de contraseña.
            </p>

            <form onSubmit={handleSaveUser} className="space-y-4">
              {/* Nombre y Correo */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Nombre Completo *</label>
                  <input
                    type="text"
                    required
                    value={editingUser.name}
                    onChange={(e) => setEditingUser({ ...editingUser, name: e.target.value })}
                    placeholder="Ej. Sofía Martínez"
                    className="clay-input w-full text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Correo Electrónico *</label>
                  <input
                    type="email"
                    required
                    value={editingUser.email}
                    onChange={(e) => setEditingUser({ ...editingUser, email: e.target.value })}
                    placeholder="sofia@kodelocal.com"
                    className="clay-input w-full text-xs"
                  />
                </div>
              </div>

              {/* Rol y Sucursal / Caja */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Rol de Acceso</label>
                  <select
                    value={editingUser.role}
                    onChange={(e) => setEditingUser({ ...editingUser, role: e.target.value })}
                    className="clay-input w-full text-xs font-bold"
                  >
                    {roles.map(r => (
                      <option key={r.id} value={r.code}>{r.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Sucursal / Terminal Asignada</label>
                  <input
                    type="text"
                    value={editingUser.cashRegister || ''}
                    onChange={(e) => setEditingUser({ ...editingUser, cashRegister: e.target.value })}
                    placeholder="Ej. Caja 1 - Mostrador Principal"
                    className="clay-input w-full text-xs"
                  />
                </div>
              </div>

              {/* Credenciales y Reset de Contraseña / PIN */}
              <div className="p-4 rounded-2xl bg-indigo-50/50 border border-indigo-100 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase tracking-wider text-indigo-900">
                    Credenciales de Seguridad & Acceso
                  </span>
                  <span className="text-[10px] text-slate-500 font-medium">
                    Restablece clave o PIN en cualquier momento
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">
                      Contraseña Web
                    </label>
                    <input
                      type="text"
                      value={editingUser.password || ''}
                      onChange={(e) => setEditingUser({ ...editingUser, password: e.target.value })}
                      placeholder="Nueva contraseña..."
                      className="clay-input w-full text-xs font-mono"
                    />
                    <span className="text-[10px] text-slate-400 mt-1 block">Visible solo para Gerencia</span>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-bold text-slate-700">
                        PIN de Caja (4 dígitos)
                      </label>
                      <button
                        type="button"
                        onClick={handleGenerateRandomPin}
                        className="text-[10px] font-bold text-indigo-600 hover:underline flex items-center gap-0.5"
                      >
                        <KeyRound className="w-3 h-3" />
                        <span>Generar Aleatorio</span>
                      </button>
                    </div>
                    <input
                      type="text"
                      maxLength={4}
                      value={editingUser.pin || ''}
                      onChange={(e) => setEditingUser({ ...editingUser, pin: e.target.value.replace(/\D/g, '') })}
                      placeholder="1234"
                      className="clay-input w-full text-sm font-mono font-black text-indigo-600 text-center tracking-widest"
                    />
                    <span className="text-[10px] text-slate-400 mt-1 block text-center">Para cobro rápido en mostrador</span>
                  </div>
                </div>
              </div>

              {/* Estado de la Cuenta (Activo / Inactivo) */}
              <div className="p-3.5 rounded-2xl bg-white border border-slate-200 flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-xs text-slate-800">Estado de Acceso</h4>
                  <p className="text-[11px] text-slate-500">
                    {editingUser.isActive !== false 
                      ? 'El colaborador puede iniciar sesión y operar en el sistema.' 
                      : 'Acceso suspendido: el usuario no podrá iniciar sesión en ninguna terminal.'}
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingUser.isActive !== false}
                    onChange={(e) => setEditingUser({ ...editingUser, isActive: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500"></div>
                </label>
              </div>

              {/* Botones de acción */}
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => { setIsUserModalOpen(false); setEditingUser(null); }}
                  className="clay-btn clay-btn-light flex-1 py-2.5 text-xs"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="clay-btn clay-btn-primary flex-1 py-2.5 text-xs font-bold"
                >
                  Guardar Usuario
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: ACTUALIZADOR MASIVO DE PRECIOS ================= */}
      {isBulkPriceModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="clay-card w-full max-w-md p-6 relative animate-in fade-in zoom-in-95">
            <button
              onClick={() => setIsBulkPriceModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-xl font-black text-slate-800 mb-1">Cambio Masivo de Precios</h3>
            <p className="text-xs text-slate-500 mb-4">
              Aplica nuevo precio o costo a todas las <strong>{totalEsencias} esencias</strong> en 1 clic.
            </p>

            <form onSubmit={handleApplyBulkPrices} className="space-y-4">
              {/* SECCIÓN 1: ESENCIAS PURAS */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2.5">
                <div className="flex items-center gap-1.5 border-b border-slate-200/80 pb-2">
                  <Droplets className="w-4 h-4 text-indigo-600" />
                  <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                    1. Precios de Esencias Puras
                  </h4>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">Precio 1 Oz ($)</label>
                    <div className="clay-input flex items-center gap-1 focus-within:border-indigo-400 focus-within:ring-2 focus-within:ring-indigo-500/20 px-2 py-1.5">
                      <span className="font-black text-slate-400 select-none text-sm">$</span>
                      <input
                        type="number"
                        step="0.01"
                        required
                        value={bulkPrice}
                        onChange={(e) => setBulkPrice(e.target.value)}
                        className="bg-transparent border-none outline-none w-full text-sm font-black text-slate-800 p-0"
                      />
                    </div>
                    <span className="text-[9.5px] text-slate-400 mt-0.5 block">1 Onza</span>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-purple-700 block mb-1">Precio ½ Oz ($)</label>
                    <div className="clay-input flex items-center gap-1 focus-within:border-purple-400 focus-within:ring-2 focus-within:ring-purple-500/20 px-2 py-1.5">
                      <span className="font-black text-purple-400 select-none text-sm">$</span>
                      <input
                        type="number"
                        step="0.01"
                        required
                        value={bulkPriceHalf}
                        onChange={(e) => setBulkPriceHalf(e.target.value)}
                        className="bg-transparent border-none outline-none w-full text-sm font-black text-purple-700 p-0"
                      />
                    </div>
                    
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">Costo Compra ($)</label>
                    <div className="clay-input flex items-center gap-1 focus-within:border-slate-400 focus-within:ring-2 focus-within:ring-slate-500/20 px-2 py-1.5">
                      <span className="font-black text-slate-400 select-none text-sm">$</span>
                      <input
                        type="number"
                        step="0.01"
                        required
                        value={bulkCost}
                        onChange={(e) => setBulkCost(e.target.value)}
                        className="bg-transparent border-none outline-none w-full text-sm font-black text-slate-700 p-0"
                      />
                    </div>
                    <span className="text-[9.5px] text-slate-400 mt-0.5 block">Costo / Oz</span>
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 space-y-0.5 font-medium">
                  <p><strong>Margen por onza:</strong> ${(parseFloat(bulkPrice || '0') - parseFloat(bulkCost || '0')).toFixed(2)}</p>
                  <p><strong>Margen porcentual:</strong> {parseFloat(bulkPrice || '0') > 0 ? (((parseFloat(bulkPrice || '0') - parseFloat(bulkCost || '0')) / parseFloat(bulkPrice || '0')) * 100).toFixed(1) : 0}%</p>
                </div>
              </div>

              {/* SECCIÓN 2: PERFUME TERMINADO (SOLO 2 VALORES) */}
              <div className="p-3.5 rounded-2xl bg-indigo-50/50 border border-indigo-200/80 space-y-3">
                <div className="flex items-center justify-between border-b border-indigo-200/60 pb-2">
                  <div className="flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-indigo-600" />
                    <h4 className="text-xs font-black text-indigo-900 uppercase tracking-wider">
                      2. Perfume Terminado (100ml)
                    </h4>
                  </div>
                  <span className="clay-badge bg-indigo-100 text-indigo-800 text-[10px] font-black px-2 py-0.5">
                    Arma tu perfume
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-indigo-950 block mb-1">
                      Valor del Perfume Total (Base 100ml)
                    </label>
                    <div className="clay-input flex items-center gap-1.5 focus-within:border-indigo-400 focus-within:ring-2 focus-within:ring-indigo-500/20">
                      <span className="font-black text-indigo-400 select-none text-base">$</span>
                      <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        required
                        value={kitBasePrice}
                        onChange={(e) => setKitBasePrice(e.target.value)}
                        className="bg-transparent border-none outline-none w-full text-base font-black text-indigo-700 p-0"
                      />
                    </div>
                    <span className="text-[10px] text-indigo-600 mt-0.5 block font-medium">100ml con 1 Oz</span>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-amber-950 block mb-1">
                      Valor de Agregar Extra Shot (+½ Oz)
                    </label>
                    <div className="clay-input flex items-center gap-1.5 focus-within:border-amber-400 focus-within:ring-2 focus-within:ring-amber-500/20">
                      <span className="font-black text-amber-500 select-none text-base">+$</span>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        required
                        value={kitExtraShotPrice}
                        onChange={(e) => setKitExtraShotPrice(e.target.value)}
                        className="bg-transparent border-none outline-none w-full text-base font-black text-amber-700 p-0"
                      />
                    </div>
                    <span className="text-[10px] text-amber-700 mt-0.5 block font-medium">Versión PLUS (+½ Oz)</span>
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-white border border-indigo-100 text-xs flex items-center justify-between font-bold">
                  <span className="text-slate-600">Total Versión PLUS (1.5 Oz):</span>
                  <span className="text-indigo-700 text-sm font-black font-mono">
                    ${(parseFloat(kitBasePrice || '0') + parseFloat(kitExtraShotPrice || '0')).toFixed(2)}
                  </span>
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsBulkPriceModalOpen(false)}
                  className="clay-btn clay-btn-light flex-1 py-2.5 text-xs"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="clay-btn clay-btn-primary flex-1 py-2.5 text-xs font-bold"
                >
                  Actualizar Precios
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: CONFIGURACIÓN PERFUME TERMINADO ================= */}
      {isKitModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in">
          <div className="clay-card w-full max-w-md p-6 relative animate-in zoom-in-95">
            <button
              onClick={() => setIsKitModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 mb-1">
              <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center">
                <Sparkles className="w-4 h-4" />
              </div>
              <h3 className="text-xl font-black text-slate-800">
                Arma tu Propio Perfume
              </h3>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              Configura los únicos 2 valores para la preparación de perfume terminado de 100ml.
            </p>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const ok = await handleSaveKitConfig();
                if (ok) {
                  setIsKitModalOpen(false);
                  alert('¡Configuración de perfume terminado guardada exitosamente!');
                } else {
                  alert('Error al guardar la configuración.');
                }
              }}
              className="space-y-4"
            >
              <div className="p-4 rounded-2xl bg-indigo-50/60 border border-indigo-200/80 space-y-3.5">
                <div>
                  <label className="text-xs font-black text-indigo-950 block mb-1">
                    Valor del Perfume Total (Base 100ml)
                  </label>
                  <div className="clay-input flex items-center gap-2 focus-within:border-indigo-400 focus-within:ring-2 focus-within:ring-indigo-500/20">
                    <span className="font-black text-indigo-400 select-none text-base">$</span>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      value={kitBasePrice}
                      onChange={(e) => setKitBasePrice(e.target.value)}
                      className="bg-transparent border-none outline-none w-full text-base font-black text-indigo-700 p-0"
                    />
                  </div>
                  <span className="text-[10px] text-indigo-600 mt-0.5 block font-medium">
                    Precio del frasco de 100ml con 1 Oz de esencia pura
                  </span>
                </div>

                <div>
                  <label className="text-xs font-black text-amber-950 block mb-1">
                    Valor de Agregar Extra Shot (+½ Oz extra)
                  </label>
                  <div className="clay-input flex items-center gap-2 focus-within:border-amber-400 focus-within:ring-2 focus-within:ring-amber-500/20">
                    <span className="font-black text-amber-500 select-none text-base">+$</span>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      value={kitExtraShotPrice}
                      onChange={(e) => setKitExtraShotPrice(e.target.value)}
                      className="bg-transparent border-none outline-none w-full text-base font-black text-amber-700 p-0"
                    />
                  </div>
                  <span className="text-[10px] text-amber-700 mt-0.5 block font-medium">
                    Suplemento cobrado al cliente por aumentar la concentración a versión PLUS
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-white border border-indigo-100 flex items-center justify-between text-xs font-bold">
                  <span className="text-slate-600">Total Versión PLUS (1.5 Oz):</span>
                  <span className="text-indigo-700 text-base font-black font-mono">
                    ${(parseFloat(kitBasePrice || '0') + parseFloat(kitExtraShotPrice || '0')).toFixed(2)}
                  </span>
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsKitModalOpen(false)}
                  className="clay-btn clay-btn-light flex-1 py-2.5 text-xs"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSavingKit}
                  className="clay-btn clay-btn-primary flex-1 py-2.5 text-xs font-bold"
                >
                  {isSavingKit ? 'Guardando...' : 'Guardar Precios'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: EDITAR / CREAR PRODUCTO ================= */}
      {isEditModalOpen && editingProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm overflow-y-auto">
          <div className="clay-card w-full max-w-xl p-6 relative my-8 animate-in fade-in zoom-in-95">
            <button
              onClick={() => { setIsEditModalOpen(false); setEditingProduct(null); }}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 mb-1">
              <span className="clay-badge bg-indigo-50 text-indigo-700 text-xs font-mono font-bold px-2.5 py-0.5">
                #{editingProduct.sku}
              </span>
              <h3 className="text-xl font-black text-slate-800">
                {products.some(p => p.id === editingProduct.id) ? 'Editar Producto' : 'Nuevo Producto'}
              </h3>
            </div>
            <p className="text-xs text-slate-500 mb-5">
              Modifica precios de venta, costo de compra o nivel de existencias en tiempo real.
            </p>

            <form onSubmit={handleSaveProduct} noValidate className="space-y-4">
              {/* Imagen y Vista Previa */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
                <div className="sm:col-span-3 flex flex-col items-center">
                  <div className="w-16 h-16 rounded-xl overflow-hidden bg-white border border-slate-200 shadow-sm flex items-center justify-center">
                    {editingProduct.imageUrl ? (
                      <img src={editingProduct.imageUrl} alt="Vista previa" className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-[10px] text-slate-400 font-bold text-center px-1">Sin Imagen</span>
                    )}
                  </div>
                  <span className="text-[9px] text-slate-400 font-semibold mt-1">Vista previa</span>
                </div>
                <div className="sm:col-span-9">
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    URL de Imagen del Producto
                  </label>
                  <input
                    type="text"
                    value={editingProduct.imageUrl || ''}
                    onChange={(e) => setEditingProduct({ ...editingProduct, imageUrl: e.target.value })}
                    placeholder="/images/esencias/... o https://..."
                    className="clay-input w-full text-xs"
                  />
                  <span className="text-[10px] text-slate-400 mt-1 block">Foto oficial del frasco o ruta local (/images/...)</span>
                </div>
              </div>

              {/* Nombre Oficial, Contratipo, Marca y Puesto */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-6">
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Nombre Oficial de la Fragancia
                  </label>
                  <input
                    type="text"
                    value={editingProduct.officialName || ''}
                    onChange={(e) => setEditingProduct({ ...editingProduct, officialName: e.target.value })}
                    placeholder="Ej. Hombre Salvaje"
                    className="clay-input w-full text-xs font-black text-indigo-950 bg-indigo-50/30"
                  />
                  <span className="text-[10px] text-slate-400 mt-0.5 block">Nombre de tu marca (ej. Hombre Salvaje)</span>
                </div>

                <div className="sm:col-span-6">
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Inspirado en (Perfil Olfativo) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={editingProduct.name}
                    onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                    placeholder="Ej. Sauvage H"
                    className="clay-input w-full text-xs font-bold"
                  />
                  <span className="text-[10px] text-slate-400 mt-0.5 block">Nombre del perfil olfativo / esencia</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-5">
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Marca / Casa Diseñadora
                  </label>
                  <input
                    type="text"
                    value={editingProduct.brand || ''}
                    onChange={(e) => setEditingProduct({ ...editingProduct, brand: e.target.value })}
                    placeholder="Ej. Dior"
                    className="clay-input w-full text-xs"
                  />
                </div>
                <div className="sm:col-span-4">
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Proveedor
                  </label>
                  <input
                    type="text"
                    value={editingProduct.supplier || 'APAESA'}
                    onChange={(e) => setEditingProduct({ ...editingProduct, supplier: e.target.value })}
                    placeholder="Ej. APAESA / Aromas Creativos"
                    className="clay-input w-full text-xs font-bold text-indigo-900"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Puesto / Estante
                  </label>
                  <input
                    type="text"
                    value={editingProduct.puesto || ''}
                    onChange={(e) => setEditingProduct({ ...editingProduct, puesto: e.target.value.toUpperCase() })}
                    placeholder="Ej. A1"
                    className="clay-input w-full text-xs font-mono font-black text-amber-900 bg-amber-50/40 uppercase"
                  />
                  <span className="text-[10px] text-slate-400 mt-0.5 block">Ubicación (A1)</span>
                </div>
              </div>

              {/* Categoría, Género y Unidad */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Categoría</label>
                  <select
                    value={editingProduct.category}
                    onChange={(e) => setEditingProduct({ ...editingProduct, category: e.target.value })}
                    className="clay-input w-full text-xs font-bold"
                  >
                    {categories.map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Género</label>
                  <select
                    value={editingProduct.gender || 'Unisex'}
                    onChange={(e) => setEditingProduct({ ...editingProduct, gender: e.target.value })}
                    className="clay-input w-full text-xs font-bold"
                  >
                    <option value="Caballero">Caballero</option>
                    <option value="Dama">Dama</option>
                    <option value="Unisex">Unisex</option>
                    <option value="General">General</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Unidad de Medida</label>
                  <select
                    value={editingProduct.unit}
                    onChange={(e) => setEditingProduct({ ...editingProduct, unit: e.target.value })}
                    className="clay-input w-full text-xs font-bold"
                  >
                    <option value="Onza">Onza (Oz)</option>
                    <option value="Unidad">Unidad (Un.)</option>
                    <option value="Paquete">Paquete</option>
                    <option value="Galón">Galón</option>
                  </select>
                </div>
              </div>

              {/* Precios y Costo */}
              <div className="p-4 rounded-2xl bg-indigo-50/50 border border-indigo-100 space-y-3">
                <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-900 block">
                  Estructura de Precios y Margen
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">
                      {editingProduct.category === 'Esencias para Perfume' || !editingProduct.category ? 'Precio 1 Onza' : 'Precio Unitario'} ($ PVP) <span className="text-rose-500">*</span>
                    </label>
                    <div className="clay-input flex items-center gap-2 focus-within:border-indigo-400 focus-within:ring-2 focus-within:ring-indigo-500/20">
                      <span className="font-bold text-slate-400 select-none text-base">$</span>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        required
                        value={editingProduct.price === 0 ? '' : editingProduct.price}
                        onChange={(e) => setEditingProduct({ ...editingProduct, price: parseFloat(e.target.value) || 0 })}
                        placeholder="0.00"
                        className="bg-transparent border-none outline-none w-full text-base font-black text-slate-800 p-0"
                      />
                    </div>
                    <span className="text-[10px] text-slate-400 mt-1 block">{(editingProduct.category === 'Esencias para Perfume' || !editingProduct.category) ? 'Precio por onza completa en mostrador' : 'Precio de venta al público'}</span>
                  </div>

                  {(editingProduct.category === 'Esencias para Perfume' || !editingProduct.category) && (
                  <div>
                    <label className="text-xs font-bold text-purple-700 block mb-1">
                      Precio ½ Onza ($)
                    </label>
                    <div className="clay-input flex items-center gap-2 focus-within:border-purple-400 focus-within:ring-2 focus-within:ring-purple-500/20">
                      <span className="font-bold text-purple-400 select-none text-base">$</span>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={editingProduct.priceHalfOunce != null ? editingProduct.priceHalfOunce : (editingProduct.price ? Number((editingProduct.price / 2).toFixed(2)) : '')}
                        onChange={(e) => setEditingProduct({ ...editingProduct, priceHalfOunce: parseFloat(e.target.value) || 0 })}
                        placeholder="0.00"
                        className="bg-transparent border-none outline-none w-full text-base font-black text-purple-700 p-0"
                      />
                    </div>
                  </div>
                )}

                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">
                      Costo de Compra ($ Costo) <span className="text-rose-500">*</span>
                    </label>
                    <div className="clay-input flex items-center gap-2 focus-within:border-slate-400 focus-within:ring-2 focus-within:ring-slate-500/20">
                      <span className="font-bold text-slate-400 select-none text-base">$</span>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        required
                        value={editingProduct.cost === 0 ? '' : editingProduct.cost}
                        onChange={(e) => setEditingProduct({ ...editingProduct, cost: parseFloat(e.target.value) || 0 })}
                        placeholder="0.00"
                        className="bg-transparent border-none outline-none w-full text-base font-black text-slate-700 p-0"
                      />
                    </div>
                    <span className="text-[10px] text-slate-400 mt-1 block">Costo mayorista de adquisición</span>
                  </div>
                </div>

                {/* Margen Calculado en Tiempo Real */}
                {(() => {
                  const marginNet = (editingProduct.price || 0) - (editingProduct.cost || 0);
                  const marginPct = (editingProduct.price || 0) > 0 ? ((marginNet / editingProduct.price) * 100) : 0;
                  return (
                    <div className="pt-2 border-t border-indigo-100/60 flex items-center justify-between text-xs">
                      <span className="text-slate-600 font-medium">Margen neto proyectado:</span>
                      <div className="flex items-center gap-2">
                        <span className={`font-black font-mono text-sm ${marginNet >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                          {marginNet >= 0 ? '+' : ''}${marginNet.toFixed(2)}
                        </span>
                        <span className={`clay-badge text-[10px] py-0.5 px-2 ${marginNet >= 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                          {marginPct.toFixed(1)}% margen
                        </span>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Control de Inventario y Stock */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    {editingProduct.unit === 'Onza' ? 'Frascos de 1 Oz envasados' : 'Stock Disponible (Unidades)'}
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={editingProduct.stock === 0 ? '0' : editingProduct.stock}
                    onChange={(e) => setEditingProduct({ ...editingProduct, stock: parseInt(e.target.value) || 0 })}
                    className="clay-input w-full text-sm font-bold text-slate-800 font-mono"
                  />
                </div>
                {editingProduct.unit === 'Onza' && (
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">
                      Frascos de ½ Oz envasados
                    </label>
                    <input
                      type="number"
                      min="0"
                      required
                      value={editingProduct.stockHalf ? editingProduct.stockHalf : '0'}
                      onChange={(e) => setEditingProduct({ ...editingProduct, stockHalf: parseInt(e.target.value) || 0 })}
                      className="clay-input w-full text-sm font-bold text-violet-700 font-mono"
                    />
                  </div>
                )}
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Stock Mínimo de Alerta
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={editingProduct.minStock === 0 ? '0' : editingProduct.minStock}
                    onChange={(e) => setEditingProduct({ ...editingProduct, minStock: parseInt(e.target.value) || 0 })}
                    className="clay-input w-full text-sm font-bold text-slate-600 font-mono"
                  />
                </div>
              </div>

              {/* Botones de acción */}
              <div className="flex gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => { setIsEditModalOpen(false); setEditingProduct(null); }}
                  className="clay-btn clay-btn-light flex-1 py-2.5 text-xs"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="clay-btn clay-btn-primary flex-1 py-2.5 text-xs font-bold"
                >
                  Guardar Cambios
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: CREAR / EDITAR ROL ================= */}
      {isRoleModalOpen && editingRole && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm overflow-y-auto">
          <div className="clay-card w-full max-w-xl p-6 relative my-8 animate-in fade-in zoom-in-95">
            <button
              onClick={() => { setIsRoleModalOpen(false); setEditingRole(null); }}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-xl font-black text-slate-800 mb-1">
              {roles.some(r => r.id === editingRole.id) ? 'Configurar Rol y Accesos' : 'Crear Nuevo Rol'}
            </h3>
            <p className="text-xs text-slate-500 mb-5">
              Define el nombre del puesto y selecciona exactamente a qué vistas y datos podrá acceder este colaborador.
            </p>

            <form onSubmit={handleSaveRole} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Nombre del Rol <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={editingRole.name}
                    onChange={(e) => setEditingRole({ ...editingRole, name: e.target.value })}
                    placeholder="Ej. Bodega / Preparador"
                    className="clay-input w-full text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Código <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    disabled={editingRole.isSystem}
                    value={editingRole.code}
                    onChange={(e) => setEditingRole({ ...editingRole, code: e.target.value.toUpperCase().replace(/\s+/g, '_') })}
                    placeholder="BODEGA"
                    className="clay-input w-full text-xs font-mono font-black uppercase text-indigo-600 disabled:opacity-50"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Descripción del Puesto
                </label>
                <input
                  type="text"
                  value={editingRole.description}
                  onChange={(e) => setEditingRole({ ...editingRole, description: e.target.value })}
                  placeholder="Ej. Responsable de preparar pedidos en estante y entrega en ventanilla"
                  className="clay-input w-full text-xs"
                />
              </div>

              {/* Selección de Vistas con Acceso Permitido */}
              <div className="p-4 rounded-2xl bg-indigo-50/50 border border-indigo-100 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase tracking-wider text-indigo-900">
                    Vistas y Módulos Permitidos
                  </span>
                  <span className="text-[11px] font-bold text-indigo-600">
                    {editingRole.allowedViews.length} de {SYSTEM_VIEWS.length} seleccionadas
                  </span>
                </div>
                <p className="text-[11px] text-slate-500">
                  Las pantallas no seleccionadas estarán completamente ocultas y bloqueadas para este usuario.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  {SYSTEM_VIEWS.map((sv) => {
                    const isChecked = editingRole.allowedViews.includes(sv.id);
                    return (
                      <div
                        key={sv.id}
                        onClick={() => handleToggleViewInRole(sv.id)}
                        className={`p-3 rounded-xl border transition-all cursor-pointer flex items-start gap-2.5 ${
                          isChecked
                            ? 'bg-white border-indigo-300 shadow-sm'
                            : 'bg-white/40 border-slate-200 opacity-60'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => {}}
                          className="mt-0.5 w-4 h-4 rounded text-indigo-600 cursor-pointer pointer-events-none"
                        />
                        <div>
                          <p className="font-bold text-xs text-slate-800">{sv.name}</p>
                          <span className="text-[10px] text-slate-500 leading-tight block mt-0.5">
                            {sv.description}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Permisos Especiales de Seguridad */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                <span className="text-xs font-black uppercase tracking-wider text-slate-700 block">
                  Permisos Financieros Especiales
                </span>

                <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingRole.canSeeCosts}
                    onChange={(e) => setEditingRole({ ...editingRole, canSeeCosts: e.target.checked })}
                    className="w-4 h-4 rounded text-indigo-600 cursor-pointer"
                  />
                  <span>
                    Permitir ver <strong>costos de compra ($1.95)</strong> y márgenes de ganancia
                  </span>
                </label>

                <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingRole.canEditPrices}
                    onChange={(e) => setEditingRole({ ...editingRole, canEditPrices: e.target.checked })}
                    className="w-4 h-4 rounded text-indigo-600 cursor-pointer"
                  />
                  <span>
                    Permitir modificar precios oficiales de venta y catálogo
                  </span>
                </label>
              </div>

              {/* Botones de acción */}
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => { setIsRoleModalOpen(false); setEditingRole(null); }}
                  className="clay-btn clay-btn-light flex-1 py-2.5 text-xs"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="clay-btn clay-btn-primary flex-1 py-2.5 text-xs font-bold"
                >
                  Guardar Rol y Privilegios
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-[70] bg-slate-900 text-white px-4 py-3 rounded-2xl shadow-2xl border border-slate-700 text-xs sm:text-sm font-bold flex items-center gap-2 animate-in fade-in slide-in-from-bottom-3">
          <span>{toastMessage}</span>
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
        defaultUserName="Administrador"
        onSuccess={(updatedProd, summary) => {
          setProducts(prev => prev.map(p => (p.id === updatedProd.id ? { ...p, ...updatedProd } : p)));
          fetch('/api/kardex')
            .then(r => r.json())
            .then(kData => {
              if (kData.success && Array.isArray(kData.movements)) {
                setKardexMovements(kData.movements);
              }
            })
            .catch(() => {});
          showToast(
            `🧪 Envasado aplicado: +${summary.addedOz} Oz y +${summary.addedHalf} ½ Oz (${summary.equivOz} oz equiv.) en ${updatedProd.name}`
          );
        }}
      />

    </div>
  );
}
