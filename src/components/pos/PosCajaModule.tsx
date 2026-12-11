'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calculator,
  ReceiptText,
  CheckCheck,
  FileCheck,
  CheckCircle2,
  Clock,
  Box,
  Store,
  FileText,
  Banknote,
  Search,
  Eye,
  FileDown,
  Printer,
  Send,
  AlertTriangle,
  XCircle,
  User,
  RotateCcw,
  Truck,
  Link2,
  Folder,
  FolderOpen,
  CreditCard,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Filter,
  PlusCircle,
  X,
  ChevronDown,
} from 'lucide-react';
import { CustomerRecord } from '@/lib/customers';
import { SaleRecord, getOrderPaymentDisplayInfo } from '@/lib/store';
import { getActiveSessionUI, getStaffToken } from '@/lib/auth';
import {
  printDailyCashSalesTicketPdf,
  printDailyCardSalesTicketPdf,
  printDailySummaryByPaymentTicketPdf,
} from '@/lib/thermalTicketPdf';
import { PosCorteZ } from './PosCorteZ';
import { PosWompiLinksDashboard } from './PosWompiLinksDashboard';
import PosDomicilioPanel from './PosDomicilioPanel';
import { TransferReceiptButton } from '@/components/common/TransferReceiptModal';

export interface PosCajaModuleProps {
  cajaSubTab: 'listas_facturar' | 'ventas_dia' | 'dtes_emitidos' | 'corte_z' | 'enlaces_pago' | 'domicilio';
  setCajaSubTab: (tab: 'listas_facturar' | 'ventas_dia' | 'dtes_emitidos' | 'corte_z' | 'enlaces_pago' | 'domicilio') => void;
  readyInWindowOrders: SaleRecord[];
  completedDteSales: SaleRecord[];
  pendingPreparationCount: number;
  setPosTab: (tab: any) => void;
  setActiveQuoteSale: (sale: SaleRecord) => void;
  setIsQuoteModalOpen: (open: boolean) => void;
  handleStartInvoiceOrder: (order: SaleRecord) => void;
  handleCancelReadyOrder?: (order: SaleRecord) => void;
  handleEditOrderInPos?: (order: SaleRecord) => void;
  handleChangeOrderDteType?: (order: SaleRecord, newTipo: '01' | '03' | 'TICKET') => void;
  dteSearchQuery: string;
  setDteSearchQuery: (query: string) => void;
  dteFilterType: 'ALL' | '01' | '03' | 'TICKET';
  setDteFilterType: (filter: 'ALL' | '01' | '03' | 'TICKET') => void;
  dteSortBy?: 'FACTURACION' | 'CREACION';
  setDteSortBy?: (sort: 'FACTURACION' | 'CREACION') => void;
  filteredDteSales: SaleRecord[];
  setSelectedSaleDetail: (sale: SaleRecord) => void;
  setCompletedSale: (sale: SaleRecord) => void;
  handleTransmitDte?: (sale: SaleRecord) => Promise<void>;
  isTransmittingDteId?: string | null;
  customers?: CustomerRecord[];
  onOrderChanged?: () => void;
}

export const PosCajaModule: React.FC<PosCajaModuleProps> = React.memo(({
  cajaSubTab,
  setCajaSubTab,
  readyInWindowOrders,
  completedDteSales,
  pendingPreparationCount,
  setPosTab,
  setActiveQuoteSale,
  setIsQuoteModalOpen,
  handleStartInvoiceOrder,
  handleCancelReadyOrder,
  handleEditOrderInPos,
  handleChangeOrderDteType,
  dteSearchQuery,
  setDteSearchQuery,
  dteFilterType,
  setDteFilterType,
  dteSortBy = 'FACTURACION',
  setDteSortBy,
  filteredDteSales,
  setSelectedSaleDetail,
  setCompletedSale,
  handleTransmitDte,
  isTransmittingDteId,
  customers,
  onOrderChanged,
}) => {
  const resolveCustomerName = (order: SaleRecord) => {
    if (order.cliente?.nombre && order.cliente.nombre.trim() !== '' && order.cliente.nombre.toLowerCase().trim() !== 'consumidor final') {
      return order.cliente.nombre;
    }
    const custId = (order.cliente as any)?.id || (order as any).customerId;
    if (custId && customers) {
      const found = customers.find(c => c.id === custId);
      if (found?.name) return found.name;
    }
    return order.cliente?.nombre || 'Consumidor Final';
  };

  const resolveCustomerPhone = (order: SaleRecord) => {
    const directPhone =
      order.cliente?.telefono ||
      (order as any).customerPhone ||
      order.domicilio?.customerPhone ||
      '';
    if (directPhone && String(directPhone).trim() !== '') {
      return String(directPhone).trim();
    }
    const custId = (order.cliente as any)?.id || (order as any).customerId;
    if (custId && customers) {
      const found = customers.find(c => c.id === custId);
      if (found?.phone) return found.phone;
    }
    return '';
  };

  const handleToggleTransferPayment = async (order: SaleRecord, nextStatus: 'COMPLETED' | 'PENDING') => {
    const orderLabel = order.orderNumber || order.saleNumber;
    const msg =
      nextStatus === 'COMPLETED'
        ? `¿Confirmar que el cliente ${resolveCustomerName(order)} ya realizó la transferencia bancaria por $${Number(order.total || 0).toFixed(2)} para el pedido #${orderLabel}?`
        : `¿Marcar el pedido #${orderLabel} de ${resolveCustomerName(order)} como pendiente de transferencia?`;
    if (!confirm(msg)) return;

    try {
      const { getStaffToken } = await import('@/lib/auth');
      const staffToken = await getStaffToken();
      const isOnline =
        order.channel === 'ONLINE' ||
        String(order.saleNumber || order.orderNumber || '').toUpperCase().startsWith('WEB-');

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
            paymentStatus: nextStatus,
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
            paymentStatus: nextStatus,
          }),
        });
      }

      if (typeof window !== 'undefined') {
        const raw = localStorage.getItem('kodelocal_sales');
        if (raw) {
          const saved = JSON.parse(raw);
          if (Array.isArray(saved)) {
            const updated = saved.map((s: any) =>
              s.id === order.id || (order.saleNumber && s.saleNumber === order.saleNumber)
                ? { ...s, paymentStatus: nextStatus }
                : s
            );
            localStorage.setItem('kodelocal_sales', JSON.stringify(updated));
            window.dispatchEvent(new Event('kodelocal_sales_updated'));
          }
        }
      }
      onOrderChanged?.();
    } catch (err) {
      console.error('Error actualizando estado de transferencia en Caja:', err);
    }
  };

  const [onlyCashToday, setOnlyCashToday] = useState(false);
  const [todaySearch, setTodaySearch] = useState('');
  const [todaySortField, setTodaySortField] = useState<'HORA' | 'CLIENTE' | 'ORDEN' | 'ITEMS' | 'FORMA_PAGO' | 'MONTO'>('HORA');
  const [todaySortDir, setTodaySortDir] = useState<'asc' | 'desc'>('desc');
  const [todayPaymentFilter, setTodayPaymentFilter] = useState<'ALL' | 'CASH' | 'CARD_POS' | 'TRANSFER' | 'WOMPI' | 'CONTRA_ENTREGA'>('ALL');
  const [todayDocFilter, setTodayDocFilter] = useState<'ALL' | '01' | '03' | 'TICKET'>('ALL');

  // Estado para Modal de Retiro o Abono de Caja
  const [isCashMovementModalOpen, setIsCashMovementModalOpen] = useState(false);
  const [movementType, setMovementType] = useState<'INGRESO' | 'RETIRO'>('RETIRO');
  const [movementPerformedBy, setMovementPerformedBy] = useState('');
  const [movementAuthorizedBy, setMovementAuthorizedBy] = useState('');
  const [movementAmount, setMovementAmount] = useState('');
  const [movementObservation, setMovementObservation] = useState('');
  const [isSavingMovement, setIsSavingMovement] = useState(false);
  const [todayMovements, setTodayMovements] = useState<any[]>([]);
  const [adminStaffList, setAdminStaffList] = useState<Array<{ id: string; name: string }>>([]);
  const [isPerformedByDropdownOpen, setIsPerformedByDropdownOpen] = useState(false);
  const [isAuthDropdownOpen, setIsAuthDropdownOpen] = useState(false);

  // Estado para Modal de Conteo Efectivo
  const [isCashCountModalOpen, setIsCashCountModalOpen] = useState(false);
  const [cashCounts, setCashCounts] = useState<Record<string, string>>({});
  const [isSavingCashCount, setIsSavingCashCount] = useState(false);
  const [initialCashFondo, setInitialCashFondo] = useState(0);
  const [lastCountUpdatedAt, setLastCountUpdatedAt] = useState<number>(0);
  const [isRemesaWithdrawal, setIsRemesaWithdrawal] = useState(false);
  const cashReconciliationRef = useRef({
    expectedCash: 0,
    initialFondo: 0,
    cashSalesToday: 0,
    ingresosToday: 0,
    retirosToday: 0,
  });

  const CASH_DENOMINATIONS = [
    { key: 'b100', label: 'Billetes de 100', value: 100 },
    { key: 'b50', label: 'Billetes de 50', value: 50 },
    { key: 'b20', label: 'Billetes de 20', value: 20 },
    { key: 'b10', label: 'Billetes de 10', value: 10 },
    { key: 'b5', label: 'Billetes de 5', value: 5 },
    { key: 'b1', label: 'Billetes de 1', value: 1 },
    { key: 'm1', label: 'Monedas de 1', value: 1 },
    { key: 'm025', label: 'Moneda de 0.25', value: 0.25 },
    { key: 'm010', label: 'Moneda de 0.10', value: 0.1 },
    { key: 'm005', label: 'Moneda de 0.05', value: 0.05 },
    { key: 'm001', label: 'Moneda de 0.01', value: 0.01 },
  ] as const;

  const cashCountBreakdown = useMemo(() => {
    let total = 0;
    let remesaTotal = 0;
    let fondoCajaTotal = 0;
    const remesaParts: string[] = [];

    for (const d of CASH_DENOMINATIONS) {
      const qty = parseInt(cashCounts[d.key] || '0', 10);
      const validQty = isNaN(qty) || qty < 0 ? 0 : qty;
      const sub = validQty * d.value;
      total += sub;
      if (d.value >= 10) {
        remesaTotal += sub;
        if (validQty > 0) {
          remesaParts.push(`${validQty}x$${d.value}`);
        }
      } else {
        fondoCajaTotal += sub;
      }
    }

    return {
      total,
      remesaTotal,
      fondoCajaTotal,
      remesaDetail: remesaParts.join(', '),
    };
  }, [cashCounts]);

  const cashCountTotal = cashCountBreakdown.total;

  const todayMovementTotals = useMemo(() => {
    let ingresos = 0;
    let retiros = 0;
    for (const m of todayMovements) {
      const amt = Number(m.amount || 0);
      if (String(m.type || '').toUpperCase() === 'INGRESO') {
        ingresos += amt;
      } else {
        retiros += amt;
      }
    }
    return { ingresos, retiros, netAdjustment: ingresos - retiros };
  }, [todayMovements]);

  const fetchTodayMovements = async () => {
    try {
      const staffToken = await getStaffToken();
      const res = await fetch('/api/shifts', {
        headers: {
          ...(staffToken ? { 'x-staff-token': staffToken } : {}),
        },
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.todayMovements)) {
        setTodayMovements(data.todayMovements);
      }
      if (data.success) {
        setInitialCashFondo(Number(data.previousCashCount?.total || 0));
        if (data.todayCashCount?.counts) {
          setCashCounts(data.todayCashCount.counts);
          const ts = data.todayCashCount.updatedAt ? new Date(data.todayCashCount.updatedAt).getTime() : 0;
          setLastCountUpdatedAt(!isNaN(ts) ? ts : 0);
        } else if (data.previousCashCount?.counts) {
          setCashCounts(data.previousCashCount.counts);
          const ts = data.previousCashCount.updatedAt ? new Date(data.previousCashCount.updatedAt).getTime() : 0;
          setLastCountUpdatedAt(!isNaN(ts) ? ts : 0);
        }
      }
    } catch (e) {
      console.error('Error cargando movimientos de caja:', e);
    }
  };

  const handleSaveCashCount = async () => {
    setIsSavingCashCount(true);
    try {
      const staffToken = await getStaffToken();
      const res = await fetch('/api/shifts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(staffToken ? { 'x-staff-token': staffToken } : {}),
        },
        body: JSON.stringify({
          action: 'cash_count',
          counts: cashCounts,
          total: cashCountTotal,
          performedBy: getActiveSessionUI().name || 'Caja Principal',
          reconciliation: {
            ...cashReconciliationRef.current,
            difference: Number((cashCountTotal - cashReconciliationRef.current.expectedCash).toFixed(2)),
          },
        }),
      });
      const data = await res.json();
      if (data.success) {
        if (data.todayCashCount?.counts) {
          setCashCounts(data.todayCashCount.counts);
        }
        if (data.todayCashCount?.updatedAt) {
          const ts = new Date(data.todayCashCount.updatedAt).getTime();
          if (!isNaN(ts)) setLastCountUpdatedAt(ts);
        } else {
          setLastCountUpdatedAt(Date.now());
        }
        setIsCashCountModalOpen(false);
      } else {
        alert(data.error || 'No se pudo guardar el conteo de efectivo');
      }
    } catch (err) {
      alert('Error de conexión al guardar el conteo de efectivo');
    } finally {
      setIsSavingCashCount(false);
    }
  };

  useEffect(() => {
    if (cajaSubTab === 'ventas_dia') {
      fetchTodayMovements();
      getStaffToken().then((staffToken) => {
        fetch('/api/staff', {
          headers: {
            ...(staffToken ? { 'x-staff-token': staffToken } : {}),
          },
        })
          .then((r) => r.json())
          .then((data) => {
            if (data.success && Array.isArray(data.staff)) {
              const admins = data.staff.filter(
                (s: any) =>
                  s.isActive !== false &&
                  String(s.role || '').toUpperCase().includes('ADMIN')
              );
              setAdminStaffList(admins);
            }
          })
          .catch((e) => console.error('Error cargando colaboradores admin:', e));
      });
    }
  }, [cajaSubTab]);

  const handleSaveCashMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(movementAmount);
    if (isNaN(amt) || amt <= 0) {
      alert('Ingresa un monto válido mayor a $0.00');
      return;
    }
    if (!movementPerformedBy.trim() || !movementAuthorizedBy.trim()) {
      alert('Completa quién realiza y quién autoriza el movimiento.');
      return;
    }

    setIsSavingMovement(true);
    try {
      const staffToken = await getStaffToken();
      const res = await fetch('/api/shifts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(staffToken ? { 'x-staff-token': staffToken } : {}),
        },
        body: JSON.stringify({
          action: 'movement',
          type: movementType,
          amount: amt,
          performedBy: movementPerformedBy.trim(),
          authorizedBy: movementAuthorizedBy.trim(),
          reason: movementObservation.trim(),
        }),
      });
      const data = await res.json();
      if (data.success) {
        if (isRemesaWithdrawal && movementType === 'RETIRO') {
          const remainingCounts: Record<string, string> = {
            ...cashCounts,
            b100: '0',
            b50: '0',
            b20: '0',
            b10: '0',
          };
          const remainingTotal = CASH_DENOMINATIONS.reduce((sum, d) => {
            const qty = parseInt(remainingCounts[d.key] || '0', 10);
            return sum + (isNaN(qty) || qty < 0 ? 0 : qty * d.value);
          }, 0);
          setCashCounts(remainingCounts);
          const expectedAfterRemesa = Number((cashReconciliationRef.current.expectedCash - amt).toFixed(2));
          const countRes = await fetch('/api/shifts', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(staffToken ? { 'x-staff-token': staffToken } : {}),
            },
            body: JSON.stringify({
              action: 'cash_count',
              counts: remainingCounts,
              total: remainingTotal,
              performedBy: movementPerformedBy.trim(),
              reconciliation: {
                initialFondo: cashReconciliationRef.current.initialFondo,
                cashSalesToday: cashReconciliationRef.current.cashSalesToday,
                ingresosToday: cashReconciliationRef.current.ingresosToday,
                retirosToday: Number((cashReconciliationRef.current.retirosToday + amt).toFixed(2)),
                expectedCash: expectedAfterRemesa,
                difference: Number((remainingTotal - expectedAfterRemesa).toFixed(2)),
              },
            }),
          });
          const countData = await countRes.json().catch(() => null);
          if (countData?.todayCashCount?.updatedAt) {
            const ts = new Date(countData.todayCashCount.updatedAt).getTime();
            if (!isNaN(ts)) setLastCountUpdatedAt(ts);
          } else {
            setLastCountUpdatedAt(Date.now());
          }
        }
        setIsCashMovementModalOpen(false);
        setIsRemesaWithdrawal(false);
        setMovementAmount('');
        setMovementPerformedBy('');
        setMovementAuthorizedBy('');
        setMovementObservation('');
        setIsPerformedByDropdownOpen(false);
        setIsAuthDropdownOpen(false);
        fetchTodayMovements();
      } else {
        alert(data.error || 'No se pudo registrar el movimiento');
      }
    } catch (err) {
      alert('Error de conexión al guardar el movimiento');
    } finally {
      setIsSavingMovement(false);
    }
  };

  const toggleTodaySort = (field: 'HORA' | 'CLIENTE' | 'ORDEN' | 'ITEMS' | 'FORMA_PAGO' | 'MONTO') => {
    if (todaySortField === field) {
      setTodaySortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setTodaySortField(field);
      setTodaySortDir(field === 'CLIENTE' ? 'asc' : 'desc');
    }
  };

  const parseSaleDateObj = (sale: SaleRecord): Date => {
    const raw = sale.invoicedAt || sale.dteInfo?.fhProcesamiento || sale.createdAt;
    if (!raw) return new Date(0);
    const svMatch = String(raw).trim().match(/^(\d{2})\/(\d{2})\/(\d{4})(?:\s+(\d{2}:\d{2}:\d{2}))?/);
    if (svMatch) {
      const [, dd, mm, yyyy, t] = svMatch;
      const d = new Date(`${yyyy}-${mm}-${dd}T${t || '00:00:00'}-06:00`);
      if (!isNaN(d.getTime())) return d;
    }
    const d = new Date(raw);
    return !isNaN(d.getTime()) ? d : new Date(0);
  };

  const todaySvKey = useMemo(() => {
    return new Date().toLocaleDateString('en-CA', { timeZone: 'America/El_Salvador' });
  }, []);

  const todayInvoicedSales = useMemo(() => {
    return completedDteSales
      .filter((s) => {
        const d = parseSaleDateObj(s);
        if (isNaN(d.getTime()) || d.getTime() === 0) return false;
        const saleDateKey = d.toLocaleDateString('en-CA', { timeZone: 'America/El_Salvador' });
        return saleDateKey === todaySvKey;
      })
      .sort((a, b) => parseSaleDateObj(b).getTime() - parseSaleDateObj(a).getTime());
  }, [completedDteSales, todaySvKey]);

  const todayCashSales = useMemo(() => {
    const result: SaleRecord[] = [];
    for (const s of todayInvoicedSales) {
      if (Array.isArray(s.payments) && s.payments.length > 1) {
        const cashParts = s.payments.filter(
          (p) => String(p.paymentMethod || '').toUpperCase() === 'CASH' && Number(p.amount || 0) > 0
        );
        for (const cashPart of cashParts) {
          const cashAmt = Number(cashPart.amount);
          const cashSub = Number((cashAmt / 1.13).toFixed(2));
          result.push({
            ...s,
            total: cashAmt,
            subtotal: cashSub,
            ivaTotal: Number((cashAmt - cashSub).toFixed(2)),
            paymentMethod: 'CASH',
            cliente: { ...s.cliente, nombre: resolveCustomerName(s) },
          });
        }
      } else if ((s.paymentMethod || 'CASH') === 'CASH') {
        result.push({
          ...s,
          cliente: { ...s.cliente, nombre: resolveCustomerName(s) },
        });
      }
    }
    return result;
  }, [todayInvoicedSales, customers]);

  // Saldo en Caja dinámico: parte del último Conteo Efectivo guardado y suma/resta
  // las ventas en efectivo y movimientos ocurridos después de ese conteo.
  const saldoEnCaja = useMemo(() => {
    let cashSalesSinceCount = 0;
    for (const s of todayCashSales) {
      const saleTs = parseSaleDateObj(s).getTime();
      if (lastCountUpdatedAt === 0 || saleTs > lastCountUpdatedAt) {
        cashSalesSinceCount += Number(s.total || 0);
      }
    }

    let movementsSinceCount = 0;
    for (const m of todayMovements) {
      const movTs = new Date(m.createdAt).getTime();
      if (lastCountUpdatedAt === 0 || (!isNaN(movTs) && movTs > lastCountUpdatedAt)) {
        const amt = Number(m.amount || 0);
        if (String(m.type || '').toUpperCase() === 'INGRESO') {
          movementsSinceCount += amt;
        } else {
          movementsSinceCount -= amt;
        }
      }
    }

    return cashCountTotal + cashSalesSinceCount + movementsSinceCount;
  }, [cashCountTotal, todayCashSales, todayMovements, lastCountUpdatedAt]);

  const isEcommerceWompiSale = (s: SaleRecord) => {
    if (s.paymentMethod === 'WOMPI') return true;
    const isPosFisico =
      String(s.notes || '').includes('[POS_FISICO]') ||
      (Array.isArray(s.payments) && s.payments.some((p) => String(p.reference || '').toUpperCase() === 'POS_FISICO'));
    if (isPosFisico) return false;
    const isOnlineOrder =
      s.channel === 'ONLINE' || String(s.saleNumber || '').toUpperCase().startsWith('WEB-');
    return isOnlineOrder && s.paymentMethod === 'CARD';
  };

  const todayCardSales = useMemo(() => {
    const result: SaleRecord[] = [];
    for (const s of todayInvoicedSales) {
      if (isEcommerceWompiSale(s)) continue;
      if (Array.isArray(s.payments) && s.payments.length > 1) {
        const cardParts = s.payments.filter(
          (p) => String(p.paymentMethod || '').toUpperCase() === 'CARD' && Number(p.amount || 0) > 0
        );
        for (const cardPart of cardParts) {
          result.push({
            ...s,
            total: Number(cardPart.amount),
            paymentMethod: 'CARD',
            cliente: { ...s.cliente, nombre: resolveCustomerName(s) },
          });
        }
      } else if (s.paymentMethod === 'CARD') {
        result.push({
          ...s,
          cliente: { ...s.cliente, nombre: resolveCustomerName(s) },
        });
      }
    }
    return result;
  }, [todayInvoicedSales, customers]);

  const todayMetrics = useMemo(() => {
    let total = 0;
    let cashTotal = 0;
    let cardTotal = 0;
    let transferTotal = 0;
    let wompiTotal = 0;
    let contraEntregaTotal = 0;
    let bitcoinTotal = 0;
    let cashCount = 0;
    let cardCount = 0;
    let transferCount = 0;
    let wompiCount = 0;
    let contraEntregaCount = 0;
    let bitcoinCount = 0;

    for (const s of todayInvoicedSales) {
      const amt = Number(s.total || 0);
      total += amt;

      if (Array.isArray(s.payments) && s.payments.length > 1) {
        for (const p of s.payments) {
          const pAmt = Number(p.amount || 0);
          if (pAmt <= 0) continue;
          const pm = String(p.paymentMethod || 'CASH').toUpperCase();
          if (pm === 'CASH') {
            cashTotal += pAmt;
            cashCount += 1;
          } else if (pm === 'CARD') {
            cardTotal += pAmt;
            cardCount += 1;
          } else if (pm === 'TRANSFER') {
            transferTotal += pAmt;
            transferCount += 1;
          } else if (pm === 'WOMPI') {
            wompiTotal += pAmt;
            wompiCount += 1;
          } else if (pm === 'CONTRA_ENTREGA') {
            contraEntregaTotal += pAmt;
            contraEntregaCount += 1;
          }
        }
        continue;
      }

      const pm = s.paymentMethod || 'CASH';
      if (pm === 'CASH') {
        cashTotal += amt;
        cashCount += 1;
      } else if (isEcommerceWompiSale(s)) {
        wompiTotal += amt;
        wompiCount += 1;
      } else if (pm === 'CARD') {
        cardTotal += amt;
        cardCount += 1;
      } else if (pm === 'TRANSFER') {
        transferTotal += amt;
        transferCount += 1;
      } else if (pm === 'CONTRA_ENTREGA') {
        contraEntregaTotal += amt;
        contraEntregaCount += 1;
      } else {
        bitcoinTotal += amt;
        bitcoinCount += 1;
      }
    }

    return {
      total,
      cashTotal,
      cardTotal,
      transferTotal,
      wompiTotal,
      contraEntregaTotal,
      bitcoinTotal,
      cashCount,
      cardCount,
      transferCount,
      wompiCount,
      contraEntregaCount,
      bitcoinCount,
    };
  }, [todayInvoicedSales]);

  // Efectivo teórico esperado en caja: Fondo del cierre anterior + Ventas efectivo hoy + Abonos - Retiros
  const expectedCashToday = useMemo(() => {
    const raw =
      initialCashFondo +
      todayMetrics.cashTotal +
      todayMovementTotals.ingresos -
      todayMovementTotals.retiros;
    return Math.round(raw * 100) / 100;
  }, [initialCashFondo, todayMetrics.cashTotal, todayMovementTotals.ingresos, todayMovementTotals.retiros]);

  const cashCountDifference = useMemo(() => {
    return Math.round((cashCountTotal - expectedCashToday) * 100) / 100;
  }, [cashCountTotal, expectedCashToday]);

  cashReconciliationRef.current = {
    expectedCash: expectedCashToday,
    initialFondo: initialCashFondo,
    cashSalesToday: todayMetrics.cashTotal,
    ingresosToday: todayMovementTotals.ingresos,
    retirosToday: todayMovementTotals.retiros,
  };

  const resolvePaymentCategory = (s: SaleRecord): 'CASH' | 'CARD_POS' | 'TRANSFER' | 'WOMPI' | 'CONTRA_ENTREGA' => {
    const pm = s.paymentMethod || 'CASH';
    if (pm === 'CASH') return 'CASH';
    if (isEcommerceWompiSale(s)) return 'WOMPI';
    if (pm === 'CARD') return 'CARD_POS';
    if (pm === 'TRANSFER') return 'TRANSFER';
    return 'CONTRA_ENTREGA';
  };

  const saleMatchesPaymentFilter = (
    s: SaleRecord,
    filter: 'ALL' | 'CASH' | 'CARD_POS' | 'TRANSFER' | 'WOMPI' | 'CONTRA_ENTREGA'
  ): boolean => {
    if (filter === 'ALL') return true;
    if (Array.isArray(s.payments) && s.payments.length > 1) {
      return s.payments.some((p) => {
        const pm = String(p.paymentMethod || '').toUpperCase();
        if (filter === 'CASH') return pm === 'CASH';
        if (filter === 'CARD_POS') return pm === 'CARD';
        if (filter === 'TRANSFER') return pm === 'TRANSFER';
        if (filter === 'WOMPI') return pm === 'WOMPI';
        if (filter === 'CONTRA_ENTREGA') return pm === 'CONTRA_ENTREGA';
        return false;
      });
    }
    return resolvePaymentCategory(s) === filter;
  };

  const displayedTodaySales = useMemo(() => {
    const activePaymentFilter = onlyCashToday ? 'CASH' : todayPaymentFilter;
    const q = todaySearch.trim().toLowerCase();

    const filtered = todayInvoicedSales.filter((s) => {
      if (!saleMatchesPaymentFilter(s, activePaymentFilter)) {
        return false;
      }
      if (todayDocFilter !== 'ALL') {
        const docType = s.tipoComprobante === '03' ? '03' : s.tipoComprobante === '01' ? '01' : 'TICKET';
        if (docType !== todayDocFilter) return false;
      }
      if (!q) return true;
      const cName = resolveCustomerName(s).toLowerCase();
      return (
        cName.includes(q) ||
        (s.saleNumber && s.saleNumber.toLowerCase().includes(q)) ||
        (s.dteInfo?.numeroControl && s.dteInfo.numeroControl.toLowerCase().includes(q))
      );
    });

    const dir = todaySortDir === 'asc' ? 1 : -1;
    return [...filtered].sort((a, b) => {
      if (todaySortField === 'HORA') {
        return (parseSaleDateObj(a).getTime() - parseSaleDateObj(b).getTime()) * dir;
      }
      if (todaySortField === 'CLIENTE') {
        return resolveCustomerName(a).localeCompare(resolveCustomerName(b), 'es', { sensitivity: 'base' }) * dir;
      }
      if (todaySortField === 'ORDEN') {
        return String(a.saleNumber || '').localeCompare(String(b.saleNumber || ''), undefined, { numeric: true }) * dir;
      }
      if (todaySortField === 'ITEMS') {
        const countA = (a.items || []).reduce((sum, it) => sum + (Number(it.quantity) || 1), 0);
        const countB = (b.items || []).reduce((sum, it) => sum + (Number(it.quantity) || 1), 0);
        return (countA - countB) * dir;
      }
      if (todaySortField === 'FORMA_PAGO') {
        return resolvePaymentCategory(a).localeCompare(resolvePaymentCategory(b)) * dir;
      }
      if (todaySortField === 'MONTO') {
        return (Number(a.total || 0) - Number(b.total || 0)) * dir;
      }
      return 0;
    });
  }, [
    onlyCashToday,
    todayPaymentFilter,
    todayDocFilter,
    todayInvoicedSales,
    todaySearch,
    todaySortField,
    todaySortDir,
    customers,
  ]);

  return (
    <div className="space-y-6 animate-in fade-in">
      {/* Encabezado y Selector de Subpestañas (Estilo Mecanic OS) */}
      <div
        className="clay-card-dark p-5 text-white relative overflow-hidden shadow-xl"
        style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #0f172a 100%)' }}
      >
        <div className="absolute right-0 top-0 translate-x-4 -translate-y-4 opacity-10 pointer-events-none">
          <ReceiptText className="w-64 h-64 text-indigo-200" />
        </div>

        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[11px] font-black uppercase tracking-wider backdrop-blur-sm">
                🏛️ Módulo de Caja & DTE
              </span>
              <span className="text-xs text-indigo-200 font-medium">Facturación Electrónica El Salvador</span>
            </div>
            <h2 className="text-xl md:text-2xl font-black text-white tracking-tight">
              Caja, Ventanilla & Facturación DTE
            </h2>
          </div>

          {/* Switcher de Subpestañas */}
          <div className="flex flex-wrap bg-slate-800/90 backdrop-blur-md p-1.5 rounded-2xl border border-slate-700/80 shadow-inner gap-1">
            <button
              type="button"
              onClick={() => setCajaSubTab('listas_facturar')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                cajaSubTab === 'listas_facturar'
                  ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-950/50 ring-1 ring-emerald-300'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/60'
              }`}
            >
              <CheckCheck className="w-4 h-4" />
              <span>Órdenes Listas ({readyInWindowOrders.length})</span>
              {readyInWindowOrders.length > 0 && (
                <span className="w-2 h-2 rounded-full bg-amber-300 animate-ping" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setCajaSubTab('ventas_dia')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                cajaSubTab === 'ventas_dia'
                  ? 'bg-teal-600 text-white shadow-lg shadow-teal-950/50 ring-1 ring-teal-300'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/60'
              }`}
            >
              <Banknote className="w-4 h-4" />
              <span>Ventas del Día ({todayInvoicedSales.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setCajaSubTab('enlaces_pago')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                cajaSubTab === 'enlaces_pago'
                  ? 'bg-purple-600 text-white shadow-lg shadow-purple-950/50 ring-1 ring-purple-300'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/60'
              }`}
            >
              <Link2 className="w-4 h-4" />
              <span>Enlaces de Pago</span>
            </button>

            <button
              type="button"
              onClick={() => setCajaSubTab('dtes_emitidos')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                cajaSubTab === 'dtes_emitidos'
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-950/50 ring-1 ring-indigo-300'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/60'
              }`}
            >
              <FileCheck className="w-4 h-4" />
              <span>DTEs Emitidos ({completedDteSales.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setCajaSubTab('domicilio')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                cajaSubTab === 'domicilio'
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-950/50 ring-1 ring-blue-300'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/60'
              }`}
            >
              <Truck className="w-4 h-4 text-blue-400" />
              <span>Domicilio</span>
            </button>
          </div>
        </div>
      </div>

      {/* SUBPESTAÑA 1: ÓRDENES LISTAS PARA FACTURAR */}
      {cajaSubTab === 'listas_facturar' && (
        <div className="space-y-4">
          {/* Métricas rápidas de ventanilla */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className={`clay-card p-4 flex items-center justify-between border-l-4 border-emerald-500 ${readyInWindowOrders.length > 0 ? 'bg-emerald-50/40 ring-1 ring-emerald-300' : ''}`}>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Listas en Ventanilla</span>
                <div className="text-2xl font-black text-emerald-700 font-mono mt-0.5">
                  {readyInWindowOrders.length}
                </div>
                <span className="text-[10px] text-emerald-800 font-medium">Listas para cobro inmediato</span>
              </div>
              <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                <CheckCircle2 className="w-5 h-5" />
              </div>
            </div>

            <div className="clay-card p-4 flex items-center justify-between border-l-4 border-amber-500">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">En Preparación (Bodega)</span>
                <div className="text-2xl font-black text-amber-600 font-mono mt-0.5">
                  {pendingPreparationCount}
                </div>
                <span className="text-[10px] text-slate-500 font-medium">Siendo alistadas en estantería</span>
              </div>
              <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
                <Clock className="w-5 h-5" />
              </div>
            </div>

            <div
              onClick={() => setCajaSubTab('ventas_dia')}
              className="clay-card p-4 flex items-center justify-between border-l-4 border-indigo-500 cursor-pointer hover:bg-indigo-50/40 transition-colors"
            >
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Facturadas Hoy</span>
                <div className="text-2xl font-black text-indigo-600 font-mono mt-0.5">
                  {todayInvoicedSales.length}
                </div>
                <span className="text-[10px] text-slate-500 font-medium">
                  ${todayMetrics.total.toFixed(2)} acumulados hoy
                </span>
              </div>
              <div className="w-10 h-10 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold">
                <ReceiptText className="w-5 h-5" />
              </div>
            </div>
          </div>

          {/* Listado de Órdenes Listas en Ventanilla */}
          {readyInWindowOrders.length === 0 ? (
            <div className="clay-card p-12 text-center flex flex-col items-center justify-center space-y-3">
              <div className="w-16 h-16 rounded-3xl bg-amber-100/70 text-amber-600 flex items-center justify-center shadow-inner">
                <Clock className="w-8 h-8" />
              </div>
              <div>
                <h4 className="text-base font-black text-slate-800">
                  No hay órdenes en ventanilla en este momento
                </h4>
                <p className="text-xs text-slate-500 max-w-md mt-1">
                  Cuando las vendedoras creen órdenes desde el Cotizador y el equipo de Bodega termine de prepararlas y presione <strong>"Poner en Ventanilla"</strong>, aparecerán aquí para cobro y emisión oficial de DTE.
                </p>
              </div>
              {pendingPreparationCount > 0 ? (
                <button
                  type="button"
                  onClick={() => setPosTab('bodega_ordenes')}
                  className="clay-btn clay-btn-light px-4 py-2 text-xs font-bold text-amber-800 bg-amber-50 border border-amber-200 mt-2 flex items-center gap-1.5"
                >
                  <Box className="w-3.5 h-3.5 text-amber-600" />
                  <span>Ver {pendingPreparationCount} {pendingPreparationCount === 1 ? 'orden' : 'órdenes'} en preparación en Bodega</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setPosTab('nueva_orden')}
                  className="clay-btn clay-btn-primary px-4 py-2 text-xs font-bold mt-2 flex items-center gap-1.5"
                >
                  <Store className="w-3.5 h-3.5" />
                  <span>Crear Nueva Orden en Cotizador</span>
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
              {readyInWindowOrders.map((order) => {
                const customerPhone = resolveCustomerPhone(order);
                const paymentInfo = getOrderPaymentDisplayInfo(order);
                const isWebOrder =
                  order.channel === 'ONLINE' ||
                  String(order.saleNumber || order.orderNumber || '').toUpperCase().startsWith('WEB-');
                return (
                <div 
                  key={order.id} 
                  className="clay-card p-5 bg-white border-2 border-emerald-400 shadow-[0_8px_24px_rgba(16,185,129,0.15)] flex flex-col justify-between space-y-4"
                >
                  <div>
                    {/* Encabezado de la Tarjeta */}
                    <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono font-black text-sm text-indigo-700 bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 rounded-lg">
                            #{order.orderNumber || order.saleNumber}
                          </span>
                          {isWebOrder && (
                            <span className="px-2 py-0.5 text-[10px] font-black rounded-md bg-purple-50 text-purple-700 border border-purple-200 uppercase">
                              Tienda Online
                            </span>
                          )}
                          <span className={`px-2 py-0.5 text-xs font-black rounded-lg border ${
                            (order.tipoComprobante || (order.cliente?.nrc ? '03' : '01')) === '03'
                              ? 'bg-purple-100 text-purple-800 border-purple-300'
                              : order.tipoComprobante === 'TICKET'
                              ? 'bg-slate-100 text-slate-700 border-slate-300'
                              : 'bg-blue-100 text-blue-800 border-blue-300'
                          }`}>
                            {(order.tipoComprobante || (order.cliente?.nrc ? '03' : '01')) === '03'
                              ? 'Crédito Fiscal (CCF)'
                              : order.tipoComprobante === 'TICKET'
                              ? 'Ticket'
                              : 'Factura (FC)'}
                          </span>
                          <span className="px-2 py-0.5 text-[10px] font-black rounded-full bg-emerald-500 text-white flex items-center gap-1 shadow-sm">
                            <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                            <span>Listo en Ventanilla</span>
                          </span>
                        </div>
                        <span className="text-[10.5px] text-slate-400 font-sans mt-1 block">
                          Creado: {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • Vendedor: {order.vendedor || 'Mostrador'}
                        </span>
                      </div>

                      <div className="text-right">
                        <span className="text-[10px] uppercase font-bold text-slate-400 block">
                          {paymentInfo.isPaid ? 'Total Pagado' : 'Total a Cobrar'}
                        </span>
                        <span className="text-2xl font-black font-mono text-emerald-600">
                          ${order.total.toFixed(2)}
                        </span>
                      </div>
                    </div>

                    {/* Datos del Cliente */}
                    <div className="my-3 p-3 rounded-xl bg-slate-50 border border-slate-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 text-xs">
                      <div className="space-y-0.5">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Cliente</span>
                        <strong className="text-slate-800 text-sm block">{resolveCustomerName(order)}</strong>
                        {customerPhone && (
                          <span className="text-xs font-mono font-bold text-slate-700 block">
                            Tel: {customerPhone}
                          </span>
                        )}
                        {order.cliente?.numDocumento && (
                          <span className="text-[11px] text-slate-500 font-mono block">Doc: {order.cliente.numDocumento}</span>
                        )}
                      </div>

                      <div className="flex flex-col sm:items-end gap-1.5">
                        <div className="flex flex-wrap items-center sm:justify-end gap-1.5">
                          <span
                            className={`px-2.5 py-1 text-[10.5px] font-black rounded-lg border ${
                              paymentInfo.isPaid
                                ? 'bg-green-100 text-green-800 border-green-200'
                                : 'bg-amber-50 text-amber-800 border-amber-200'
                            }`}
                          >
                            {paymentInfo.badgeText}
                          </span>
                          <TransferReceiptButton order={order} />
                          {String(order.paymentMethod || '').toUpperCase().startsWith('TRANSFER') && (
                            !paymentInfo.isPaid ? (
                              <button
                                type="button"
                                onClick={() => handleToggleTransferPayment(order, 'COMPLETED')}
                                className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10.5px] font-black inline-flex items-center gap-1 shadow-xs transition-colors cursor-pointer"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Confirmar Transferencia</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleToggleTransferPayment(order, 'PENDING')}
                                className="px-2 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 text-[10px] font-black inline-flex items-center gap-1 transition-colors cursor-pointer"
                                title="Marcar como pendiente de transferencia"
                              >
                                <RotateCcw className="w-3 h-3" />
                                <span>No transfirió</span>
                              </button>
                            )
                          )}
                        </div>
                        <div className="inline-flex bg-white p-1 rounded-xl border border-slate-200 shadow-2xs gap-1">
                          {(['01', '03'] as const).map((tipo) => {
                            const currentTipo = order.tipoComprobante === '03' || order.cliente?.nrc ? '03' : '01';
                            const isSelected = currentTipo === tipo;
                            return (
                              <button
                                key={tipo}
                                type="button"
                                onClick={() => handleChangeOrderDteType?.(order, tipo)}
                                className={`px-2.5 py-1 rounded-lg text-[10.5px] font-black transition-all ${
                                  isSelected
                                    ? tipo === '03'
                                      ? 'bg-purple-600 text-white shadow-xs'
                                      : 'bg-indigo-600 text-white shadow-xs'
                                    : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
                                }`}
                                title={`Cambiar comprobante a ${tipo === '03' ? 'Crédito Fiscal (CCF-03)' : 'Factura (FC-01)'}`}
                              >
                                {tipo === '03' ? 'CCF (03)' : 'Factura (FC-01)'}
                              </button>
                            );
                          })}
                        </div>
                        {order.cliente?.nrc && (
                          <span className="text-[10px] font-mono text-purple-700 font-bold">NRC: {order.cliente.nrc}</span>
                        )}
                      </div>
                    </div>

                    {/* Desglose de Productos Preparados por Bodega */}
                    <div className="space-y-1.5">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                        Items Preparados ({order.items.length})
                      </span>
                      <div className="divide-y divide-slate-100 border border-slate-200/80 rounded-2xl p-2.5 max-h-44 overflow-y-auto bg-slate-50/40">
                        {order.items.map((it, idx) => (
                          <div key={idx} className="py-1.5 flex items-center justify-between text-xs gap-2">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="font-bold text-slate-800 truncate block">{it.name}</span>
                                {it.puesto && (
                                  <span className="clay-badge text-[9px] font-mono font-black bg-amber-100 text-amber-900 px-1.5 py-0.2 border border-amber-200">
                                    Puesto: {it.puesto}
                                  </span>
                                )}
                              </div>
                              <span className="text-[10.5px] text-slate-500">
                                {it.quantity} {it.unit || 'Oz'} x ${it.price.toFixed(2)}
                              </span>
                            </div>
                            <span className="font-mono font-black text-slate-800">
                              ${it.total.toFixed(2)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Pie de tarjeta con Botón de Cobro */}
                  <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row justify-between items-center gap-2.5">
                    <div className="text-xs text-slate-500 font-medium">
                      Subtotal: <strong className="font-mono text-slate-700">${order.subtotal.toFixed(2)}</strong> • IVA (13%): <strong className="font-mono text-slate-700">${order.ivaTotal.toFixed(2)}</strong>
                    </div>

                    <div className="flex items-center gap-2 w-full sm:w-auto flex-wrap">
                      {handleCancelReadyOrder && (
                        <button
                          type="button"
                          onClick={() => handleCancelReadyOrder(order)}
                          className="clay-btn clay-btn-light px-2.5 py-2 text-xs font-bold text-rose-600 hover:text-rose-700 hover:bg-rose-50 flex items-center justify-center gap-1 border border-rose-200 transition-colors"
                          title="Anular comanda"
                        >
                          <XCircle className="w-3.5 h-3.5 text-rose-500" />
                          <span>Anular</span>
                        </button>
                      )}

                      {handleEditOrderInPos && order.channel !== 'ONLINE' && (
                        <button
                          type="button"
                          onClick={() => handleEditOrderInPos(order)}
                          className="clay-btn clay-btn-light px-2.5 py-2 text-xs font-bold text-amber-700 hover:text-amber-800 hover:bg-amber-50 flex items-center justify-center gap-1 border border-amber-200 transition-colors"
                          title="Devolver al Cotizador para modificar productos"
                        >
                          <RotateCcw className="w-3.5 h-3.5 text-amber-600" />
                          <span>Editar</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setActiveQuoteSale(order);
                          setIsQuoteModalOpen(true);
                        }}
                        className="clay-btn clay-btn-light px-3 py-2 text-xs font-bold text-slate-700 hover:text-indigo-700 flex items-center justify-center gap-1"
                        title="Ver comanda / cotización en PDF"
                      >
                        <FileText className="w-3.5 h-3.5 text-indigo-600" />
                        <span className="hidden sm:inline">Comanda</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleStartInvoiceOrder(order)}
                        className="clay-btn clay-btn-success flex-1 sm:flex-none px-4 py-2.5 text-xs font-black flex items-center justify-center gap-1.5 shadow-[2px_4px_12px_rgba(16,185,129,0.35)]"
                      >
                        <Banknote className="w-4 h-4" />
                        <span>Cobrar y Facturar DTE</span>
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

      {/* SUBPESTAÑA 1.5: VENTAS DEL DÍA (FACTURACIONES DE HOY Y ARQUEO DE EFECTIVO 80MM) */}
      {cajaSubTab === 'ventas_dia' && (
        <div className="space-y-4">
          {/* Barra Superior de Acciones: Operación de Caja a la izquierda | Reportería 80mm a la derecha */}
          <div className="clay-card p-3.5 flex flex-wrap lg:flex-nowrap items-center justify-between gap-2.5 bg-white">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setOnlyCashToday(false);
                  setTodayPaymentFilter('ALL');
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer border whitespace-nowrap ${
                  !onlyCashToday && todayPaymentFilter === 'ALL'
                    ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                    : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                }`}
              >
                <ReceiptText className="w-3.5 h-3.5 shrink-0" />
                <span>Todas las Facturaciones Hoy ({todayInvoicedSales.length})</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const nextCash = !(onlyCashToday || todayPaymentFilter === 'CASH');
                  setOnlyCashToday(nextCash);
                  setTodayPaymentFilter(nextCash ? 'CASH' : 'ALL');
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-2 cursor-pointer border whitespace-nowrap ${
                  onlyCashToday || todayPaymentFilter === 'CASH'
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-md ring-2 ring-emerald-300'
                    : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                }`}
              >
                <Banknote className="w-4 h-4 shrink-0" />
                <span>Venta en Efectivo ({todayMetrics.cashCount})</span>
                <span className="px-2 py-0.5 rounded-md bg-white/90 text-emerald-800 font-mono text-[11px] font-black">
                  +${todayMetrics.cashTotal.toFixed(2)}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setIsCashMovementModalOpen(true)}
                className="px-3.5 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer border bg-amber-500 hover:bg-amber-600 text-white border-amber-600 shadow-sm whitespace-nowrap"
              >
                <PlusCircle className="w-4 h-4 shrink-0" />
                <span>Retiro / Abono</span>
              </button>

              <button
                type="button"
                onClick={() => setIsCashCountModalOpen(true)}
                className="px-3.5 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer border bg-sky-600 hover:bg-sky-700 text-white border-sky-600 shadow-sm whitespace-nowrap"
              >
                <Calculator className="w-4 h-4 shrink-0" />
                <span>Conteo Efectivo</span>
                <span className="px-2 py-0.5 rounded-md bg-white/90 text-sky-800 font-mono text-[11px] font-black">
                  ${saldoEnCaja.toFixed(2)}
                </span>
              </button>
            </div>

            {/* Botones de Reportería / Impresión Térmica 80mm agrupados a la derecha */}
            <div className="flex flex-wrap items-center gap-2 lg:border-l lg:border-slate-200 lg:pl-3">
              <button
                type="button"
                onClick={() =>
                  printDailyCashSalesTicketPdf(todayCashSales, {
                    cashier: getActiveSessionUI().name || 'Caja Principal',
                  })
                }
                className="clay-btn clay-btn-success px-3.5 py-2 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer shadow-sm whitespace-nowrap"
                title="Imprimir ticket de 80mm con el detalle de las Ventas en Efectivo de hoy"
              >
                <Printer className="w-3.5 h-3.5 shrink-0" />
                <span>Ventas en Efectivo</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  printDailyCardSalesTicketPdf(todayCardSales, {
                    cashier: getActiveSessionUI().name || 'Caja Principal',
                  })
                }
                className="clay-btn px-3.5 py-2 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer shadow-sm bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl transition-colors whitespace-nowrap"
                title="Imprimir corte de 80mm solo con las transacciones en Tarjeta POS (Hora, Cliente y Monto)"
              >
                <Printer className="w-3.5 h-3.5 shrink-0" />
                <span>Corte Tarjeta</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  printDailySummaryByPaymentTicketPdf(
                    todayInvoicedSales.map((s) => ({
                      ...s,
                      cliente: { ...s.cliente, nombre: resolveCustomerName(s) },
                    })),
                    {
                      cashier: getActiveSessionUI().name || 'Caja Principal',
                    }
                  )
                }
                className="clay-btn clay-btn-primary px-3.5 py-2 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer shadow-sm whitespace-nowrap"
                title="Imprimir ticket de 80mm con la Venta del Día Resumida y el monto por Forma de Pago"
              >
                <Printer className="w-3.5 h-3.5 shrink-0" />
                <span>Resumen por Forma de Pago</span>
              </button>
            </div>
          </div>

          {/* Tarjetas de Resumen del Día y Efectivo en Caja */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <div
              onClick={() => {
                setOnlyCashToday(false);
                setTodayPaymentFilter((prev) => (prev === 'CASH' ? 'ALL' : 'CASH'));
              }}
              className={`clay-card p-4 border-l-4 border-emerald-500 cursor-pointer transition-all ${
                onlyCashToday || todayPaymentFilter === 'CASH'
                  ? 'bg-emerald-50/70 ring-2 ring-emerald-400'
                  : 'bg-white hover:bg-emerald-50/30'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black text-emerald-700 uppercase tracking-wider">
                  Ventas Efectivo Hoy
                </span>
                <Banknote className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-xl font-black text-emerald-700 font-mono mt-1">
                +${todayMetrics.cashTotal.toFixed(2)}
              </div>
              <span className="text-[10.5px] text-emerald-800 font-bold block mt-0.5">
                {todayMetrics.cashCount} {todayMetrics.cashCount === 1 ? 'venta' : 'ventas'} | Saldo en Caja: ${saldoEnCaja.toFixed(2)}
              </span>
            </div>

            <div
              onClick={() => {
                setOnlyCashToday(false);
                setTodayPaymentFilter((prev) => (prev === 'CARD_POS' ? 'ALL' : 'CARD_POS'));
              }}
              className={`clay-card p-4 border-l-4 border-indigo-500 cursor-pointer transition-all ${
                todayPaymentFilter === 'CARD_POS'
                  ? 'bg-indigo-50/70 ring-2 ring-indigo-400'
                  : 'bg-white hover:bg-indigo-50/30'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                  Tarjeta POS (Mostrador)
                </span>
                <CreditCard className="w-4 h-4 text-indigo-600" />
              </div>
              <div className="text-xl font-black text-indigo-700 font-mono mt-1">
                ${todayMetrics.cardTotal.toFixed(2)}
              </div>
              <span className="text-[10.5px] text-slate-500 font-semibold block mt-0.5">
                {todayMetrics.cardCount} {todayMetrics.cardCount === 1 ? 'cobro en mostrador' : 'cobros en mostrador'}
              </span>
            </div>

            <div
              onClick={() => {
                setOnlyCashToday(false);
                setTodayPaymentFilter((prev) => (prev === 'TRANSFER' ? 'ALL' : 'TRANSFER'));
              }}
              className={`clay-card p-4 border-l-4 border-purple-500 cursor-pointer transition-all ${
                todayPaymentFilter === 'TRANSFER'
                  ? 'bg-purple-50/70 ring-2 ring-purple-400'
                  : 'bg-white hover:bg-purple-50/30'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                  Transferencias
                </span>
                <Send className="w-4 h-4 text-purple-600" />
              </div>
              <div className="text-xl font-black text-purple-700 font-mono mt-1">
                ${todayMetrics.transferTotal.toFixed(2)}
              </div>
              <span className="text-[10.5px] text-slate-500 font-semibold block mt-0.5">
                {todayMetrics.transferCount} {todayMetrics.transferCount === 1 ? 'transferencia' : 'transferencias'}
              </span>
            </div>

            <div
              onClick={() => {
                setOnlyCashToday(false);
                setTodayPaymentFilter((prev) => (prev === 'WOMPI' ? 'ALL' : 'WOMPI'));
              }}
              className={`clay-card p-4 border-l-4 border-violet-500 cursor-pointer transition-all ${
                todayPaymentFilter === 'WOMPI'
                  ? 'bg-violet-50/70 ring-2 ring-violet-400'
                  : 'bg-white hover:bg-violet-50/30'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                  Wompi / Ecommerce
                </span>
                <Link2 className="w-4 h-4 text-violet-600" />
              </div>
              <div className="text-xl font-black text-violet-700 font-mono mt-1">
                ${todayMetrics.wompiTotal.toFixed(2)}
              </div>
              <span className="text-[10.5px] text-slate-500 font-semibold block mt-0.5">
                {todayMetrics.wompiCount} {todayMetrics.wompiCount === 1 ? 'pago web / enlace' : 'pagos web / enlaces'}
              </span>
            </div>

            <div
              onClick={() => {
                setOnlyCashToday(false);
                setTodayPaymentFilter((prev) => (prev === 'CONTRA_ENTREGA' ? 'ALL' : 'CONTRA_ENTREGA'));
              }}
              className={`clay-card p-4 border-l-4 border-blue-500 cursor-pointer transition-all ${
                todayPaymentFilter === 'CONTRA_ENTREGA'
                  ? 'bg-blue-50/70 ring-2 ring-blue-400'
                  : 'bg-white hover:bg-blue-50/30'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                  Contra Entrega
                </span>
                <Truck className="w-4 h-4 text-blue-600" />
              </div>
              <div className="text-xl font-black text-blue-700 font-mono mt-1">
                ${todayMetrics.contraEntregaTotal.toFixed(2)}
              </div>
              <span className="text-[10.5px] text-slate-500 font-semibold block mt-0.5">
                {todayMetrics.contraEntregaCount} {todayMetrics.contraEntregaCount === 1 ? 'envío' : 'envíos'}
              </span>
            </div>

            <div
              onClick={() => {
                setOnlyCashToday(false);
                setTodayPaymentFilter('ALL');
                setTodayDocFilter('ALL');
              }}
              className="clay-card p-4 border-l-4 border-slate-800 bg-white cursor-pointer hover:bg-slate-50 transition-all"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black text-slate-700 uppercase tracking-wider">
                  Venta Total del Día
                </span>
                <ReceiptText className="w-4 h-4 text-slate-700" />
              </div>
              <div className="text-xl font-black text-slate-900 font-mono mt-1">
                ${todayMetrics.total.toFixed(2)}
              </div>
              <span className="text-[10.5px] text-slate-500 font-bold block mt-0.5">
                {todayInvoicedSales.length} facturaciones hoy
              </span>
            </div>
          </div>

          {/* Tabla de Movimientos de Caja de Hoy (Retiros y Abonos) */}
          {todayMovements.length > 0 && (
            <div className="clay-card p-4 bg-white space-y-2.5 border-l-4 border-amber-500">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-2">
                  <PlusCircle className="w-4 h-4 text-amber-600" />
                  <span>Retiros y Abonos de Caja Hoy ({todayMovements.length})</span>
                </h3>
                <span className="text-xs font-mono font-black text-slate-700">
                  Saldo en Caja: ${saldoEnCaja.toFixed(2)}
                </span>
              </div>
              <div className="overflow-x-auto rounded-xl border border-slate-200/80">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/80 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                      <th className="py-2 px-3">Hora</th>
                      <th className="py-2 px-3">Tipo</th>
                      <th className="py-2 px-3">Quién lo hace</th>
                      <th className="py-2 px-3">Quién autoriza</th>
                      <th className="py-2 px-3">Observación</th>
                      <th className="py-2 px-3 text-right">Monto</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {todayMovements.map((m) => {
                      const isIngreso = String(m.type || '').toUpperCase() === 'INGRESO';
                      const d = new Date(m.createdAt);
                      const horaStr = !isNaN(d.getTime())
                        ? d.toLocaleTimeString('es-SV', {
                            timeZone: 'America/El_Salvador',
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : '-';
                      const rawReason = String(m.reason || '');
                      const authMatch = rawReason.match(/\(Autoriza:\s*([^)]+)\)$/i) || rawReason.match(/^Autoriza:\s*(.+)$/i);
                      const authorizedByText = authMatch ? authMatch[1].trim() : '-';
                      const observationText = rawReason
                        .replace(/\s*\(Autoriza:\s*[^)]+\)$/i, '')
                        .replace(/^Autoriza:\s*.+$/i, '')
                        .trim();
                      return (
                        <tr key={m.id} className="hover:bg-slate-50/80">
                          <td className="py-2 px-3 font-mono text-slate-500">{horaStr}</td>
                          <td className="py-2 px-3">
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase border ${
                                isIngreso
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-rose-50 text-rose-700 border-rose-200'
                              }`}
                            >
                              {isIngreso ? 'Ingreso (Abono)' : 'Retiro'}
                            </span>
                          </td>
                          <td className="py-2 px-3 font-bold text-slate-800">{m.performedBy || '-'}</td>
                          <td className="py-2 px-3 font-semibold text-slate-600">
                            {authorizedByText}
                          </td>
                          <td className="py-2 px-3 text-slate-600">
                            {observationText || '-'}
                          </td>
                          <td
                            className={`py-2 px-3 text-right font-mono font-black ${
                              isIngreso ? 'text-emerald-700' : 'text-rose-700'
                            }`}
                          >
                            {isIngreso ? '+' : '-'}${Number(m.amount || 0).toFixed(2)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Tabla de Facturaciones de Hoy */}
          <div className="clay-card p-4 sm:p-5 bg-white space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm font-black text-slate-800 flex items-center gap-2">
                  <Banknote className="w-4 h-4 text-teal-600" />
                  <span>
                    {onlyCashToday || todayPaymentFilter === 'CASH'
                      ? `Facturaciones en Efectivo de Hoy (${displayedTodaySales.length})`
                      : `Facturaciones de Hoy (${displayedTodaySales.length})`}
                  </span>
                </h3>
                {(onlyCashToday || todayPaymentFilter === 'CASH') && (
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-200">
                    Debe haber +${todayMetrics.cashTotal.toFixed(2)} en caja por estas ventas
                  </span>
                )}
              </div>

              <div className="relative w-full sm:w-72">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={todaySearch}
                  onChange={(e) => setTodaySearch(e.target.value)}
                  placeholder="Buscar por cliente, orden o N° control..."
                  className="clay-input has-icon w-full pr-3 py-1.5 text-xs font-bold"
                />
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200/80">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="py-2.5 px-3">
                      <button
                        type="button"
                        onClick={() => toggleTodaySort('HORA')}
                        className="inline-flex items-center gap-1 uppercase font-bold hover:text-slate-900 cursor-pointer transition-colors"
                        title="Ordenar por Hora"
                      >
                        <span>Hora</span>
                        {todaySortField === 'HORA' ? (
                          todaySortDir === 'asc' ? (
                            <ArrowUp className="w-3.5 h-3.5 text-indigo-600" />
                          ) : (
                            <ArrowDown className="w-3.5 h-3.5 text-indigo-600" />
                          )
                        ) : (
                          <ArrowUpDown className="w-3 h-3 text-slate-400" />
                        )}
                      </button>
                    </th>
                    <th className="py-2.5 px-3">
                      <button
                        type="button"
                        onClick={() => toggleTodaySort('CLIENTE')}
                        className="inline-flex items-center gap-1 uppercase font-bold hover:text-slate-900 cursor-pointer transition-colors"
                        title="Ordenar por Cliente (A-Z / Z-A)"
                      >
                        <span>Cliente</span>
                        {todaySortField === 'CLIENTE' ? (
                          todaySortDir === 'asc' ? (
                            <ArrowUp className="w-3.5 h-3.5 text-indigo-600" />
                          ) : (
                            <ArrowDown className="w-3.5 h-3.5 text-indigo-600" />
                          )
                        ) : (
                          <ArrowUpDown className="w-3 h-3 text-slate-400" />
                        )}
                      </button>
                    </th>
                    <th className="py-2.5 px-3">
                      <div className="inline-flex items-center gap-1.5 flex-wrap">
                        <button
                          type="button"
                          onClick={() => toggleTodaySort('ORDEN')}
                          className="inline-flex items-center gap-1 uppercase font-bold hover:text-slate-900 cursor-pointer transition-colors"
                          title="Ordenar por N° de Orden"
                        >
                          <span>Comprobante / Orden</span>
                          {todaySortField === 'ORDEN' ? (
                            todaySortDir === 'asc' ? (
                              <ArrowUp className="w-3.5 h-3.5 text-indigo-600" />
                            ) : (
                              <ArrowDown className="w-3.5 h-3.5 text-indigo-600" />
                            )
                          ) : (
                            <ArrowUpDown className="w-3 h-3 text-slate-400" />
                          )}
                        </button>
                        <div className="inline-flex items-center gap-0.5 bg-white border border-slate-200 rounded-md px-1.5 py-0.5">
                          <Filter className={`w-2.5 h-2.5 ${todayDocFilter !== 'ALL' ? 'text-indigo-600' : 'text-slate-400'}`} />
                          <select
                            value={todayDocFilter}
                            onChange={(e) => setTodayDocFilter(e.target.value as any)}
                            className="bg-transparent text-[9.5px] font-black text-slate-700 focus:outline-none cursor-pointer"
                            title="Filtrar por Tipo de Comprobante"
                          >
                            <option value="ALL">Todos</option>
                            <option value="01">Factura (01)</option>
                            <option value="03">CCF (03)</option>
                            <option value="TICKET">Ticket</option>
                          </select>
                        </div>
                      </div>
                    </th>
                    <th className="py-2.5 px-3">
                      <button
                        type="button"
                        onClick={() => toggleTodaySort('ITEMS')}
                        className="inline-flex items-center gap-1 uppercase font-bold hover:text-slate-900 cursor-pointer transition-colors"
                        title="Ordenar por cantidad de unidades"
                      >
                        <span>Detalle de Venta</span>
                        {todaySortField === 'ITEMS' ? (
                          todaySortDir === 'asc' ? (
                            <ArrowUp className="w-3.5 h-3.5 text-indigo-600" />
                          ) : (
                            <ArrowDown className="w-3.5 h-3.5 text-indigo-600" />
                          )
                        ) : (
                          <ArrowUpDown className="w-3 h-3 text-slate-400" />
                        )}
                      </button>
                    </th>
                    <th className="py-2.5 px-3">
                      <div className="inline-flex items-center gap-1.5 flex-wrap">
                        <button
                          type="button"
                          onClick={() => toggleTodaySort('FORMA_PAGO')}
                          className="inline-flex items-center gap-1 uppercase font-bold hover:text-slate-900 cursor-pointer transition-colors"
                          title="Ordenar por Forma de Pago"
                        >
                          <span>Forma de Pago</span>
                          {todaySortField === 'FORMA_PAGO' ? (
                            todaySortDir === 'asc' ? (
                              <ArrowUp className="w-3.5 h-3.5 text-indigo-600" />
                            ) : (
                              <ArrowDown className="w-3.5 h-3.5 text-indigo-600" />
                            )
                          ) : (
                            <ArrowUpDown className="w-3 h-3 text-slate-400" />
                          )}
                        </button>
                        <div className="inline-flex items-center gap-0.5 bg-white border border-slate-200 rounded-md px-1.5 py-0.5">
                          <Filter
                            className={`w-2.5 h-2.5 ${
                              onlyCashToday || todayPaymentFilter !== 'ALL' ? 'text-indigo-600' : 'text-slate-400'
                            }`}
                          />
                          <select
                            value={onlyCashToday ? 'CASH' : todayPaymentFilter}
                            onChange={(e) => {
                              const val = e.target.value as any;
                              setOnlyCashToday(val === 'CASH');
                              setTodayPaymentFilter(val);
                            }}
                            className="bg-transparent text-[9.5px] font-black text-slate-700 focus:outline-none cursor-pointer"
                            title="Filtrar por Forma de Pago"
                          >
                            <option value="ALL">Todas</option>
                            <option value="CASH">Efectivo</option>
                            <option value="CARD_POS">Tarjeta POS</option>
                            <option value="TRANSFER">Transferencia</option>
                            <option value="WOMPI">Wompi / Ecommerce</option>
                            <option value="CONTRA_ENTREGA">Contra Entrega</option>
                          </select>
                        </div>
                      </div>
                    </th>
                    <th className="py-2.5 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => toggleTodaySort('MONTO')}
                        className="inline-flex items-center justify-end gap-1 uppercase font-bold hover:text-slate-900 cursor-pointer transition-colors ml-auto"
                        title="Ordenar por Monto ($)"
                      >
                        <span>Monto ($)</span>
                        {todaySortField === 'MONTO' ? (
                          todaySortDir === 'asc' ? (
                            <ArrowUp className="w-3.5 h-3.5 text-indigo-600" />
                          ) : (
                            <ArrowDown className="w-3.5 h-3.5 text-indigo-600" />
                          )
                        ) : (
                          <ArrowUpDown className="w-3 h-3 text-slate-400" />
                        )}
                      </button>
                    </th>
                    <th className="py-2.5 px-3 text-center">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {displayedTodaySales.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-slate-400">
                        <ReceiptText className="w-10 h-10 mx-auto mb-2 opacity-30 text-teal-500" />
                        <p className="font-bold text-sm text-slate-600">
                          {onlyCashToday
                            ? 'No hay facturaciones en efectivo registradas hoy'
                            : 'Aún no hay facturaciones registradas el día de hoy'}
                        </p>
                      </td>
                    </tr>
                  ) : (
                    displayedTodaySales.map((sale) => {
                      const d = parseSaleDateObj(sale);
                      const timeStr = d.toLocaleTimeString('es-SV', {
                        timeZone: 'America/El_Salvador',
                        hour: '2-digit',
                        minute: '2-digit',
                        hour12: true,
                      });
                      const customerName = resolveCustomerName(sale);
                      const isCash = (sale.paymentMethod || 'CASH') === 'CASH';
                      const itemsCount = (sale.items || []).reduce(
                        (sum, it) => sum + (Number(it.quantity) || 1),
                        0
                      );
                      const itemsPreview = (sale.items || [])
                        .slice(0, 2)
                        .map((it) => `${it.quantity}x ${it.name}`)
                        .join(' • ');

                      return (
                        <tr key={sale.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-2.5 px-3 font-mono font-bold text-slate-700 whitespace-nowrap">
                            {timeStr}
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="font-extrabold text-slate-900 text-xs">
                              {customerName}
                            </div>
                            {sale.cliente?.numDocumento && sale.cliente.numDocumento !== '00000000-0' && (
                              <span className="text-[10px] font-mono text-slate-400 block">
                                Doc: {sale.cliente.numDocumento}
                                {sale.cliente.nrc ? ` • NRC: ${sale.cliente.nrc}` : ''}
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span
                                className={`clay-badge text-[10px] font-bold py-0.5 px-2 ${
                                  sale.tipoComprobante === '03'
                                    ? 'bg-purple-100 text-purple-800 border border-purple-200'
                                    : sale.tipoComprobante === '01'
                                    ? 'bg-indigo-100 text-indigo-800 border border-indigo-200'
                                    : 'bg-slate-100 text-slate-700'
                                }`}
                              >
                                {sale.tipoComprobante === '03'
                                  ? 'CCF (03)'
                                  : sale.tipoComprobante === '01'
                                  ? 'Factura (01)'
                                  : 'Ticket'}
                              </span>
                              <span className="font-mono font-bold text-slate-700 text-[11px]">
                                #{sale.saleNumber}
                              </span>
                            </div>
                            {sale.dteInfo?.numeroControl && (
                              <span
                                className="text-[9.5px] font-mono text-emerald-700 block truncate max-w-[180px] mt-0.5"
                                title={sale.dteInfo.numeroControl}
                              >
                                {sale.dteInfo.numeroControl}
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 max-w-[230px]">
                            <span className="text-[11px] font-semibold text-slate-700 truncate block" title={itemsPreview}>
                              {itemsPreview || 'Venta general'}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              {itemsCount} {itemsCount === 1 ? 'unidad' : 'unidades'}
                              {(sale.items || []).length > 2 ? ` (+${(sale.items || []).length - 2} más)` : ''}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            {Array.isArray(sale.payments) && sale.payments.length > 1 ? (
                              <div className="flex flex-wrap items-center gap-1">
                                {sale.payments.map((p, pIdx) => {
                                  const pm = String(p.paymentMethod || 'CASH').toUpperCase();
                                  const isPcash = pm === 'CASH';
                                  return (
                                    <span
                                      key={pIdx}
                                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black border ${
                                        isPcash
                                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                          : pm === 'CARD'
                                          ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                                          : pm === 'WOMPI'
                                          ? 'bg-violet-50 text-violet-700 border-violet-200'
                                          : pm === 'CONTRA_ENTREGA'
                                          ? 'bg-blue-50 text-blue-700 border-blue-200'
                                          : 'bg-purple-50 text-purple-700 border-purple-200'
                                      }`}
                                    >
                                      {isPcash
                                        ? 'Efectivo'
                                        : pm === 'CARD'
                                        ? 'Tarjeta'
                                        : pm === 'WOMPI'
                                        ? 'Wompi'
                                        : pm === 'CONTRA_ENTREGA'
                                        ? 'Contra Ent.'
                                        : 'Transf.'}{' '}
                                      ${Number(p.amount || 0).toFixed(2)}
                                    </span>
                                  );
                                })}
                              </div>
                            ) : (
                              <span
                                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-black border ${
                                  isCash
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : isEcommerceWompiSale(sale)
                                    ? 'bg-violet-50 text-violet-700 border-violet-200'
                                    : sale.paymentMethod === 'CARD'
                                    ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                                    : sale.paymentMethod === 'TRANSFER'
                                    ? 'bg-purple-50 text-purple-700 border-purple-200'
                                    : sale.paymentMethod === 'CONTRA_ENTREGA'
                                    ? 'bg-blue-50 text-blue-700 border-blue-200'
                                    : 'bg-amber-50 text-amber-700 border-amber-200'
                                }`}
                              >
                                {isCash
                                  ? 'Efectivo'
                                  : isEcommerceWompiSale(sale)
                                  ? 'Wompi / Ecommerce'
                                  : sale.paymentMethod === 'CARD'
                                  ? 'Tarjeta POS'
                                  : sale.paymentMethod === 'TRANSFER'
                                  ? 'Transferencia'
                                  : sale.paymentMethod === 'CONTRA_ENTREGA'
                                  ? 'Contra Entrega'
                                  : 'Bitcoin'}
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono font-black text-xs text-slate-900 whitespace-nowrap">
                            {(() => {
                              const activeFilter = onlyCashToday ? 'CASH' : todayPaymentFilter;
                              if (activeFilter !== 'ALL' && Array.isArray(sale.payments) && sale.payments.length > 1) {
                                const matchingSum = sale.payments
                                  .filter((p) => {
                                    const pm = String(p.paymentMethod || '').toUpperCase();
                                    if (activeFilter === 'CASH') return pm === 'CASH';
                                    if (activeFilter === 'CARD_POS') return pm === 'CARD';
                                    if (activeFilter === 'TRANSFER') return pm === 'TRANSFER';
                                    if (activeFilter === 'WOMPI') return pm === 'WOMPI';
                                    if (activeFilter === 'CONTRA_ENTREGA') return pm === 'CONTRA_ENTREGA';
                                    return false;
                                  })
                                  .reduce((acc, p) => acc + Number(p.amount || 0), 0);
                                if (matchingSum > 0) {
                                  return (
                                    <div>
                                      <span className="block">${matchingSum.toFixed(2)}</span>
                                      <span className="text-[9.5px] font-semibold text-slate-400 block">
                                        de ${Number(sale.total || 0).toFixed(2)}
                                      </span>
                                    </div>
                                  );
                                }
                              }
                              return `$${Number(sale.total || 0).toFixed(2)}`;
                            })()}
                          </td>
                          <td className="py-2.5 px-3 text-center whitespace-nowrap">
                            <div className="flex items-center justify-center gap-1.5">
                              <TransferReceiptButton order={sale} />
                              <button
                                type="button"
                                onClick={() => setSelectedSaleDetail(sale)}
                                className="clay-btn clay-btn-light px-2.5 py-1 text-[11px] font-bold text-indigo-700 inline-flex items-center gap-1"
                                title="Ver detalle del comprobante"
                              >
                                <Eye className="w-3 h-3" />
                                <span>Ver</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setCompletedSale(sale)}
                                className="clay-btn clay-btn-light px-2 py-1 text-[11px] font-bold text-slate-700 hover:text-indigo-700 inline-flex items-center gap-1"
                                title="Reimprimir Ticket 80mm"
                              >
                                <Printer className="w-3 h-3" />
                              </button>
                            </div>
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

      {/* SUBPESTAÑA 2: DTES EMITIDOS (HISTORIAL OFICIAL ANTE HACIENDA) */}
      {cajaSubTab === 'dtes_emitidos' && (
        <div className="space-y-4">
          {/* Barra de Búsqueda y Filtros de DTE */}
          <div className="clay-card p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
            <div className="relative flex-1 w-full">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none z-10" />
              <input
                type="text"
                placeholder="Buscar por N° de Control (DTE-01-...), Código de Generación, cliente u orden..."
                value={dteSearchQuery}
                onChange={(e) => setDteSearchQuery(e.target.value)}
                className="clay-input has-icon w-full pr-3 py-2 text-xs font-bold"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5 overflow-x-auto w-full md:w-auto">
              <button
                type="button"
                onClick={() => setDteFilterType('ALL')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                  dteFilterType === 'ALL'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                Todos ({completedDteSales.length})
              </button>
              <button
                type="button"
                onClick={() => setDteFilterType('01')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                  dteFilterType === '01'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                Factura (01)
              </button>
              <button
                type="button"
                onClick={() => setDteFilterType('03')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                  dteFilterType === '03'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                Crédito Fiscal (03)
              </button>

              {setDteSortBy && (
                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200/80 ml-1">
                  <button
                    type="button"
                    onClick={() => setDteSortBy('FACTURACION')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all whitespace-nowrap flex items-center gap-1 ${
                      dteSortBy === 'FACTURACION'
                        ? 'bg-white text-emerald-700 shadow-xs'
                        : 'text-slate-500 hover:text-slate-700'
                    }`}
                    title="Ordenar por fecha y hora de emisión del DTE"
                  >
                    <Clock className="w-3 h-3" />
                    <span>Fecha Facturación</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDteSortBy('CREACION')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all whitespace-nowrap flex items-center gap-1 ${
                      dteSortBy === 'CREACION'
                        ? 'bg-white text-indigo-700 shadow-xs'
                        : 'text-slate-500 hover:text-slate-700'
                    }`}
                    title="Ordenar por fecha y hora de creación del pedido"
                  >
                    <Clock className="w-3 h-3" />
                    <span>Fecha Pedido</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Tabla de Auditoría de DTEs Emitidos */}
          <div className="clay-card p-5 space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-black text-slate-800 flex items-center gap-2">
                <FileCheck className="w-4 h-4 text-emerald-600" />
                <span>Registro Oficial de Documentos Tributarios Electrónicos</span>
              </h3>
              <span className="clay-badge text-[10px] bg-slate-100 text-slate-700 font-bold">
                {filteredDteSales.length} documentos
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="py-2.5 px-3">N° Control / Código Generación</th>
                    <th className="py-2.5 px-3">
                      {dteSortBy === 'CREACION' ? 'Fecha & Hora (Pedido)' : 'Fecha & Hora (Facturación)'}
                    </th>
                    <th className="py-2.5 px-3">Tipo DTE</th>
                    <th className="py-2.5 px-3">Cliente</th>
                    <th className="py-2.5 px-3">Método</th>
                    <th className="py-2.5 px-3 text-right">Total ($)</th>
                    <th className="py-2.5 px-3 text-center">Estado Hacienda</th>
                    <th className="py-2.5 px-3 text-center">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredDteSales.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-10 text-center text-slate-400">
                        <ReceiptText className="w-10 h-10 mx-auto mb-2 opacity-30 text-indigo-500" />
                        <p className="font-bold text-sm text-slate-600">No se encontraron DTEs emitidos</p>
                        <p className="text-xs text-slate-400 mt-0.5">Los comprobantes facturados en ventanilla se registrarán aquí.</p>
                      </td>
                    </tr>
                  ) : (
                    filteredDteSales.map((sale) => {
                      const rawDisplayDate =
                        dteSortBy === 'CREACION'
                          ? sale.createdAt || sale.invoicedAt
                          : sale.dteInfo?.fhProcesamiento || sale.invoicedAt || sale.createdAt;
                      const parseDisplayDate = (val?: string) => {
                        if (!val) return new Date();
                        const svMatch = String(val).trim().match(/^(\d{2})\/(\d{2})\/(\d{4})(?:\s+(\d{2}:\d{2}:\d{2}))?/);
                        if (svMatch) {
                          const [, dd, mm, yyyy, t] = svMatch;
                          const d = new Date(`${yyyy}-${mm}-${dd}T${t || '00:00:00'}-06:00`);
                          if (!isNaN(d.getTime())) return d;
                        }
                        const d = new Date(val);
                        return !isNaN(d.getTime()) ? d : new Date();
                      };
                      const displayDate = parseDisplayDate(rawDisplayDate);
                      return (
                      <tr key={sale.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-2.5 px-3 font-mono">
                          {sale.dteInfo?.numeroControl ? (
                            <div className="font-bold text-emerald-700 text-xs truncate max-w-[170px]" title={sale.dteInfo.numeroControl}>
                              {sale.dteInfo.numeroControl}
                            </div>
                          ) : (
                            <div className="font-bold text-slate-700 text-xs">
                              #{sale.saleNumber}
                            </div>
                          )}
                          {sale.dteInfo?.codigoGeneracion && (
                            <span className="text-[9.5px] text-slate-400 truncate block max-w-[170px]" title={sale.dteInfo.codigoGeneracion}>
                              UUID: {sale.dteInfo.codigoGeneracion.slice(0, 18)}...
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-slate-600">
                          <div>{displayDate.toLocaleDateString('es-SV')}</div>
                          <span className="text-[10px] text-slate-400 font-sans">
                            {displayDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </td>
                        <td className="py-2.5 px-3">
                          <span className={`clay-badge text-[10px] font-bold py-0.5 px-2 ${
                            sale.tipoComprobante === '03'
                              ? 'bg-purple-100 text-purple-800 border border-purple-200'
                              : sale.tipoComprobante === '01'
                              ? 'bg-indigo-100 text-indigo-800 border border-indigo-200'
                              : 'bg-slate-100 text-slate-700'
                          }`}>
                            {sale.tipoComprobante === '03' ? 'Crédito Fiscal (03)' : sale.tipoComprobante === '01' ? 'Factura (01)' : 'Ticket'}
                          </span>
                        </td>
                        <td className="py-2.5 px-3">
                          <span className="font-extrabold text-slate-800 block text-xs truncate max-w-[160px]">
                            {resolveCustomerName(sale)}
                          </span>
                          {sale.cliente?.numDocumento && (
                            <span className="text-[10px] font-mono text-slate-400">
                              Doc: {sale.cliente.numDocumento}
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-slate-600 font-bold text-[11px]">
                          {Array.isArray(sale.payments) && sale.payments.length > 1
                            ? sale.payments
                                .map((p) => {
                                  const pm = String(p.paymentMethod || 'CASH').toUpperCase();
                                  const lbl =
                                    pm === 'CASH'
                                      ? 'Efectivo'
                                      : pm === 'CARD'
                                      ? 'Tarjeta'
                                      : pm === 'WOMPI'
                                      ? 'Wompi'
                                      : pm === 'CONTRA_ENTREGA'
                                      ? 'Contra Ent.'
                                      : 'Transf.';
                                  return `${lbl} $${Number(p.amount || 0).toFixed(2)}`;
                                })
                                .join(' + ')
                            : sale.paymentMethod === 'CASH'
                            ? 'Efectivo'
                            : isEcommerceWompiSale(sale)
                            ? 'Wompi / Ecommerce'
                            : sale.paymentMethod === 'CARD'
                            ? 'Tarjeta POS'
                            : sale.paymentMethod === 'TRANSFER'
                            ? 'Transferencia'
                            : sale.paymentMethod === 'CONTRA_ENTREGA'
                            ? 'Contra Entrega'
                            : 'Bitcoin'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-black text-xs text-indigo-700">
                          ${Number(sale.total || 0).toFixed(2)}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          {sale.dteInfo?.codigoGeneracion ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              <span>{sale.dteInfo.simulated ? 'Aprobado (Test)' : 'Sello Hacienda'}</span>
                            </span>
                          ) : (sale.tipoComprobante === '01' || sale.tipoComprobante === '03') ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-300 px-2 py-0.5 rounded-full">
                              <AlertTriangle className="w-3 h-3 text-amber-600" />
                              <span>Pendiente DTE</span>
                            </span>
                          ) : (
                            <span className="text-[10px] text-slate-400 font-medium">Ticket Local</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            {/* Botón Emitir DTE si está pendiente de certificar */}
                            {(sale.tipoComprobante === '01' || sale.tipoComprobante === '03') && !sale.dteInfo?.codigoGeneracion && handleTransmitDte && (
                              <button
                                type="button"
                                disabled={isTransmittingDteId === sale.id || isTransmittingDteId === sale.saleNumber}
                                onClick={() => handleTransmitDte(sale)}
                                className="clay-btn px-2.5 py-1 text-[11px] font-black bg-amber-500 hover:bg-amber-600 text-white inline-flex items-center gap-1 shadow-sm disabled:opacity-50"
                                title="Emitir DTE a Factura Llama y Ministerio de Hacienda"
                              >
                                {isTransmittingDteId === sale.id || isTransmittingDteId === sale.saleNumber ? (
                                  <>
                                    <span className="w-2.5 h-2.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                    <span>Enviando...</span>
                                  </>
                                ) : (
                                  <>
                                    <Send className="w-3 h-3" />
                                    <span>Emitir DTE</span>
                                  </>
                                )}
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => setSelectedSaleDetail(sale)}
                              className="clay-btn clay-btn-light px-2.5 py-1 text-[11px] font-bold text-indigo-700 inline-flex items-center gap-1"
                              title="Ver detalle del comprobante"
                            >
                              <Eye className="w-3 h-3" />
                              <span>Ver</span>
                            </button>
                            {sale.dteInfo?.codigoGeneracion && (
                              <a
                                href={`/api/dte/${sale.dteInfo.codigoGeneracion}/pdf`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="clay-btn clay-btn-light px-2 py-1 text-[11px] font-bold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1"
                                title="Descargar PDF oficial DTE"
                              >
                                <FileDown className="w-3 h-3" />
                                <span>PDF</span>
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => setCompletedSale(sale)}
                              className="clay-btn clay-btn-light px-2 py-1 text-[11px] font-bold text-slate-700 hover:text-indigo-700 inline-flex items-center gap-1"
                              title="Reimprimir Ticket"
                            >
                              <Printer className="w-3 h-3" />
                            </button>
                          </div>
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
      {/* SUBPESTAÑA 3: CIERRE DE CAJA */}
      {cajaSubTab === 'corte_z' && (
        <PosCorteZ />
      )}
      {/* SUBPESTAÑA 4: ENLACES DE PAGO WOMPI */}
      {cajaSubTab === 'enlaces_pago' && (
        <PosWompiLinksDashboard />
      )}
      {/* SUBPESTAÑA 5: DOMICILIO POS */}
      {cajaSubTab === 'domicilio' && (
        <PosDomicilioPanel onOrderChanged={onOrderChanged} />
      )}

      {/* MODAL: REGISTRAR RETIRO O ABONO DE CAJA */}
      {isCashMovementModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="clay-card w-full max-w-md p-6 relative bg-white animate-in fade-in zoom-in-95">
            <button
              type="button"
              onClick={() => setIsCashMovementModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-black text-slate-800 mb-1">Registrar Retiro o Abono</h3>
            <p className="text-xs text-slate-500 mb-4">
              Movimiento de efectivo en caja del día
            </p>

            <form onSubmit={handleSaveCashMovement} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">Tipo de Movimiento</label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setMovementType('INGRESO')}
                    className={`py-2.5 px-3 rounded-xl text-xs font-black border transition-all cursor-pointer ${
                      movementType === 'INGRESO'
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    Ingreso (Abono)
                  </button>
                  <button
                    type="button"
                    onClick={() => setMovementType('RETIRO')}
                    className={`py-2.5 px-3 rounded-xl text-xs font-black border transition-all cursor-pointer ${
                      movementType === 'RETIRO'
                        ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    Retiro
                  </button>
                </div>
              </div>

              <div className="relative">
                <label className="text-xs font-bold text-slate-700 block mb-1">Quién lo hace</label>
                <button
                  type="button"
                  onClick={() => {
                    setIsPerformedByDropdownOpen((prev) => !prev);
                    setIsAuthDropdownOpen(false);
                  }}
                  className="clay-input w-full text-xs flex items-center justify-between px-3 py-2.5 text-left cursor-pointer"
                >
                  {movementPerformedBy ? (
                    <span className="flex items-center gap-2 font-bold text-slate-800">
                      <span className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-[10px] font-black shrink-0">
                        {movementPerformedBy.charAt(0).toUpperCase()}
                      </span>
                      <span>{movementPerformedBy}</span>
                    </span>
                  ) : (
                    <span className="text-slate-400">Seleccionar quién realiza el movimiento...</span>
                  )}
                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 transition-transform duration-150 ${
                      isPerformedByDropdownOpen ? 'rotate-180 text-indigo-600' : ''
                    }`}
                  />
                </button>

                {isPerformedByDropdownOpen && (
                  <div className="absolute left-0 right-0 mt-1.5 z-50 rounded-2xl bg-white border border-slate-200/90 shadow-xl p-1.5 space-y-1 animate-in fade-in zoom-in-95 duration-100">
                    {adminStaffList.map((adm) => {
                      const isSelected = movementPerformedBy === adm.name;
                      return (
                        <button
                          key={adm.id}
                          type="button"
                          onClick={() => {
                            setMovementPerformedBy(adm.name);
                            setIsPerformedByDropdownOpen(false);
                          }}
                          className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-indigo-600 text-white shadow-xs'
                              : 'text-slate-700 hover:bg-indigo-50 hover:text-indigo-700'
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            <span
                              className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-black shrink-0 ${
                                isSelected
                                  ? 'bg-white/20 text-white'
                                  : 'bg-indigo-100 text-indigo-700'
                              }`}
                            >
                              {adm.name.charAt(0).toUpperCase()}
                            </span>
                            <span>{adm.name}</span>
                          </span>
                          {isSelected && <CheckCircle2 className="w-4 h-4 text-white shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="relative">
                <label className="text-xs font-bold text-slate-700 block mb-1">Quién autoriza</label>
                <button
                  type="button"
                  onClick={() => {
                    setIsAuthDropdownOpen((prev) => !prev);
                    setIsPerformedByDropdownOpen(false);
                  }}
                  className="clay-input w-full text-xs flex items-center justify-between px-3 py-2.5 text-left cursor-pointer"
                >
                  {movementAuthorizedBy ? (
                    <span className="flex items-center gap-2 font-bold text-slate-800">
                      <span className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-[10px] font-black shrink-0">
                        {movementAuthorizedBy.charAt(0).toUpperCase()}
                      </span>
                      <span>{movementAuthorizedBy}</span>
                    </span>
                  ) : (
                    <span className="text-slate-400">Seleccionar administrador que autoriza...</span>
                  )}
                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 transition-transform duration-150 ${
                      isAuthDropdownOpen ? 'rotate-180 text-indigo-600' : ''
                    }`}
                  />
                </button>

                {isAuthDropdownOpen && (
                  <div className="absolute left-0 right-0 mt-1.5 z-50 rounded-2xl bg-white border border-slate-200/90 shadow-xl p-1.5 space-y-1 animate-in fade-in zoom-in-95 duration-100">
                    {adminStaffList.map((adm) => {
                      const isSelected = movementAuthorizedBy === adm.name;
                      return (
                        <button
                          key={adm.id}
                          type="button"
                          onClick={() => {
                            setMovementAuthorizedBy(adm.name);
                            setIsAuthDropdownOpen(false);
                          }}
                          className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-indigo-600 text-white shadow-xs'
                              : 'text-slate-700 hover:bg-indigo-50 hover:text-indigo-700'
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            <span
                              className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-black shrink-0 ${
                                isSelected
                                  ? 'bg-white/20 text-white'
                                  : 'bg-indigo-100 text-indigo-700'
                              }`}
                            >
                              {adm.name.charAt(0).toUpperCase()}
                            </span>
                            <span>{adm.name}</span>
                          </span>
                          {isSelected && <CheckCircle2 className="w-4 h-4 text-white shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Monto ($)</label>
                <div className="clay-input flex items-center gap-1.5 px-3 py-2">
                  <span className="font-black text-slate-400 text-sm">$</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={movementAmount}
                    onChange={(e) => setMovementAmount(e.target.value)}
                    placeholder="0.00"
                    className="bg-transparent border-none outline-none w-full text-sm font-black text-slate-800 p-0"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Observación detallada</label>
                <textarea
                  rows={2}
                  required
                  value={movementObservation}
                  onChange={(e) => setMovementObservation(e.target.value)}
                  placeholder="Describe el motivo detallado del retiro o abono..."
                  className="clay-input w-full text-xs resize-none"
                />
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCashMovementModalOpen(false)}
                  className="clay-btn clay-btn-light flex-1 py-2.5 text-xs font-bold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSavingMovement}
                  className="clay-btn clay-btn-primary flex-1 py-2.5 text-xs font-black cursor-pointer"
                >
                  {isSavingMovement ? 'Guardando...' : 'Guardar Movimiento'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal para Conteo Efectivo */}
      {isCashCountModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-3">
          <div className="clay-card bg-white w-full max-w-md p-4 space-y-2.5 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black text-slate-900 leading-tight">Conteo Efectivo</h3>
                <p className="text-[11px] text-slate-500 leading-tight">Cantidad por denominación en caja</p>
              </div>
              <button
                type="button"
                onClick={() => setIsCashCountModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="divide-y divide-slate-100 border border-slate-200/80 rounded-xl px-3 py-0.5 bg-slate-50/40">
              {CASH_DENOMINATIONS.map((denom) => {
                const rawVal = cashCounts[denom.key] ?? '';
                const qty = parseInt(rawVal || '0', 10);
                const subtotal = isNaN(qty) || qty < 0 ? 0 : qty * denom.value;
                return (
                  <div key={denom.key} className="py-1 flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-700 flex-1 leading-tight">{denom.label}</span>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={rawVal}
                      onChange={(e) =>
                        setCashCounts((prev) => ({
                          ...prev,
                          [denom.key]: e.target.value,
                        }))
                      }
                      placeholder="0"
                      className="w-20 h-7 rounded-lg border border-slate-200 bg-white text-xs font-black text-slate-800 text-center px-2 py-0.5 shadow-2xs focus:outline-none focus:ring-2 focus:ring-indigo-400"
                    />
                    <span className="w-20 text-right font-mono text-xs font-black text-slate-700 leading-tight">
                      ${subtotal.toFixed(2)}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200">
                <div>
                  <span className="text-[11px] font-black uppercase tracking-wider text-emerald-800 block leading-tight">
                    Total Conteo en Caja
                  </span>
                  <span className="text-[10px] font-bold text-emerald-700 leading-tight">
                    Ventas efectivo hoy: +${todayMetrics.cashTotal.toFixed(2)}
                  </span>
                </div>
                <span className="text-lg font-black font-mono text-emerald-700 leading-tight">
                  ${cashCountTotal.toFixed(2)}
                </span>
              </div>

              <div className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-slate-600 block leading-tight">
                      Efectivo Teórico Esperado
                    </span>
                    <span className="text-[10px] font-medium text-slate-500 leading-tight">
                      Fondo ${initialCashFondo.toFixed(2)} + Ventas ${todayMetrics.cashTotal.toFixed(2)}
                      {todayMovementTotals.ingresos > 0 ? ` + Abonos $${todayMovementTotals.ingresos.toFixed(2)}` : ''}
                      {todayMovementTotals.retiros > 0 ? ` − Retiros $${todayMovementTotals.retiros.toFixed(2)}` : ''}
                    </span>
                  </div>
                  <span className="text-sm font-black font-mono text-slate-800 leading-tight">
                    ${expectedCashToday.toFixed(2)}
                  </span>
                </div>
                <div
                  className={`flex items-center justify-between pt-1 border-t border-slate-200/80 text-xs font-black ${
                    Math.abs(cashCountDifference) < 0.005
                      ? 'text-emerald-700'
                      : cashCountDifference > 0
                      ? 'text-amber-700'
                      : 'text-rose-700'
                  }`}
                >
                  <span>
                    {Math.abs(cashCountDifference) < 0.005
                      ? 'Cuadre de Caja: Cuadra exacto'
                      : cashCountDifference > 0
                      ? 'Diferencia: Sobrante'
                      : 'Diferencia: Faltante'}
                  </span>
                  <span className="font-mono">
                    {Math.abs(cashCountDifference) < 0.005
                      ? '$0.00'
                      : `${cashCountDifference > 0 ? '+' : '-'}$${Math.abs(cashCountDifference).toFixed(2)}`}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <div className="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase tracking-wider text-amber-800">
                    Remesar (&ge;$10)
                  </span>
                  <span className="text-xs font-black font-mono text-amber-700">
                    ${cashCountBreakdown.remesaTotal.toFixed(2)}
                  </span>
                </div>

                <div className="px-3 py-1.5 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase tracking-wider text-sky-800">
                    En Caja (&le;$5)
                  </span>
                  <span className="text-xs font-black font-mono text-sky-700">
                    ${cashCountBreakdown.fondoCajaTotal.toFixed(2)}
                  </span>
                </div>
              </div>

              {cashCountBreakdown.remesaTotal > 0 && (
                <button
                  type="button"
                  onClick={async () => {
                    await handleSaveCashCount();
                    setMovementType('RETIRO');
                    setMovementAmount(cashCountBreakdown.remesaTotal.toFixed(2));
                    setMovementObservation(
                      `Remesa de billetes mayores a $5 (${cashCountBreakdown.remesaDetail}) — Queda en caja: $${cashCountBreakdown.fondoCajaTotal.toFixed(2)}`
                    );
                    setIsRemesaWithdrawal(true);
                    setIsCashMovementModalOpen(true);
                  }}
                  className="w-full py-2 px-3 rounded-xl text-xs font-black bg-amber-500 hover:bg-amber-600 text-white border border-amber-600 shadow-sm transition-all cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Banknote className="w-3.5 h-3.5 shrink-0" />
                  <span>Generar Retiro de Remesa (${cashCountBreakdown.remesaTotal.toFixed(2)})</span>
                </button>
              )}
            </div>

            <div className="flex gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => setCashCounts({})}
                className="clay-btn clay-btn-light flex-1 py-2 text-xs font-bold cursor-pointer"
              >
                Limpiar
              </button>
              <button
                type="button"
                disabled={isSavingCashCount}
                onClick={handleSaveCashCount}
                className="clay-btn clay-btn-primary flex-1 py-2 text-xs font-black cursor-pointer"
              >
                {isSavingCashCount ? 'Guardando...' : 'Guardar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
});

PosCajaModule.displayName = 'PosCajaModule';
