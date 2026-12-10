'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ClipboardList,
  Plus,
  RefreshCw,
  CheckCircle2,
  Clock,
  RotateCcw,
  Trash2,
  User,
  Flag,
  MessageSquare,
  X,
  Loader2,
  AlertTriangle,
  ChevronDown,
  Check,
} from 'lucide-react';
import { getActiveSessionUI, getStaffToken } from '@/lib/auth';

export type TaskPriority = 'ALTA' | 'MEDIA' | 'BAJA';
export type TaskStatus = 'PENDIENTE' | 'RESUELTA';

export interface PosTask {
  id: string;
  title: string;
  description: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  assignedToId: string | null;
  assignedToName: string;
  createdByName: string;
  resolvedByName: string | null;
  resolutionNote: string | null;
  createdAt: string;
  resolvedAt: string | null;
  updatedAt: string;
  durationMinutes: number | null;
}

interface StaffMember {
  id: string;
  name: string;
  role: string;
}

interface PosTareasModuleProps {
  onChanged?: () => void;
}

const fmtDateTimeSv = (iso: string) => {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleString('es-SV', {
    timeZone: 'America/El_Salvador',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
};

const fmtDuration = (totalMinutes: number): string => {
  const mins = Math.max(0, Math.round(totalMinutes));
  if (mins < 1) return '< 1 min';
  if (mins < 60) return `${mins} min`;
  const days = Math.floor(mins / (60 * 24));
  const hours = Math.floor((mins % (60 * 24)) / 60);
  const remMins = mins % 60;
  if (days > 0) {
    return hours > 0 ? `${days}d ${hours}h` : `${days}d`;
  }
  return remMins > 0 ? `${hours}h ${remMins}m` : `${hours}h`;
};

const getInitials = (name: string): string => {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
};

const ROLE_LABEL: Record<string, string> = {
  ADMIN: 'Admin',
  CASHIER: 'Caja',
  BODEGA: 'Bodega',
};

const PRIORITY_STYLE: Record<TaskPriority, { label: string; badge: string; dot: string }> = {
  ALTA: {
    label: 'Alta',
    badge: 'bg-rose-100 text-rose-800 border border-rose-200',
    dot: 'bg-rose-500',
  },
  MEDIA: {
    label: 'Media',
    badge: 'bg-amber-100 text-amber-800 border border-amber-200',
    dot: 'bg-amber-500',
  },
  BAJA: {
    label: 'Baja',
    badge: 'bg-sky-100 text-sky-800 border border-sky-200',
    dot: 'bg-sky-500',
  },
};

export default function PosTareasModule({ onChanged }: PosTareasModuleProps) {
  const [tasks, setTasks] = useState<PosTask[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  // Filtros
  const [statusFilter, setStatusFilter] = useState<'PENDIENTE' | 'RESUELTA' | 'TODAS'>('PENDIENTE');
  const [assigneeFilter, setAssigneeFilter] = useState<string>('TODOS');
  const [priorityFilter, setPriorityFilter] = useState<'TODAS' | TaskPriority>('TODAS');

  // Formulario nueva tarea
  const [isNewOpen, setIsNewOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('MEDIA');
  const [assignedToId, setAssignedToId] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<'assign' | 'filter_assignee' | 'filter_priority' | null>(null);
  const assignDropdownRef = useRef<HTMLDivElement>(null);
  const filterAssigneeRef = useRef<HTMLDivElement>(null);
  const filterPriorityRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        openDropdown === 'assign' &&
        assignDropdownRef.current &&
        !assignDropdownRef.current.contains(target)
      ) {
        setOpenDropdown(null);
      } else if (
        openDropdown === 'filter_assignee' &&
        filterAssigneeRef.current &&
        !filterAssigneeRef.current.contains(target)
      ) {
        setOpenDropdown(null);
      } else if (
        openDropdown === 'filter_priority' &&
        filterPriorityRef.current &&
        !filterPriorityRef.current.contains(target)
      ) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [openDropdown]);

  const selectedAssignStaff = useMemo(
    () => staff.find((s) => s.id === assignedToId) || null,
    [staff, assignedToId]
  );

  // Resolver tarea (nota opcional)
  const [resolvingTask, setResolvingTask] = useState<PosTask | null>(null);
  const [resolutionNote, setResolutionNote] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = await getStaffToken();
      const res = await fetch('/api/pos-tasks', {
        cache: 'no-store',
        headers: token ? { 'x-staff-token': token } : undefined,
      });
      const data = await res.json();
      if (data.success) {
        setTasks(Array.isArray(data.tasks) ? data.tasks : []);
        if (Array.isArray(data.staff)) {
          setStaff(data.staff);
        }
      } else {
        setError(data.error || 'No se pudieron cargar las tareas.');
      }
    } catch {
      setError('Error de conexión al cargar las tareas.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  // Actualiza el reloj cada minuto para que el tiempo transcurrido en tareas pendientes se mantenga al día
  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 60000);
    return () => clearInterval(id);
  }, []);

  const counts = useMemo(() => {
    let pendientes = 0;
    let resueltas = 0;
    for (const t of tasks) {
      if (t.status === 'PENDIENTE') pendientes += 1;
      else resueltas += 1;
    }
    return { pendientes, resueltas, todas: tasks.length };
  }, [tasks]);

  const assigneeOptions = useMemo(() => {
    const names = new Set<string>();
    staff.forEach((s) => names.add(s.name));
    tasks.forEach((t) => {
      if (t.assignedToName) names.add(t.assignedToName);
    });
    return Array.from(names).sort((a, b) => a.localeCompare(b, 'es'));
  }, [staff, tasks]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (statusFilter !== 'TODAS' && t.status !== statusFilter) return false;
      if (assigneeFilter !== 'TODOS' && t.assignedToName !== assigneeFilter) return false;
      if (priorityFilter !== 'TODAS' && t.priority !== priorityFilter) return false;
      return true;
    });
  }, [tasks, statusFilter, assigneeFilter, priorityFilter]);

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) return;
    const targetStaff = staff.find((s) => s.id === assignedToId);
    if (!targetStaff) {
      alert('Selecciona a quién asignar la tarea.');
      return;
    }

    setIsCreating(true);
    try {
      const token = await getStaffToken();
      const session = getActiveSessionUI();
      const res = await fetch('/api/pos-tasks', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'x-staff-token': token } : {}),
        },
        body: JSON.stringify({
          title: cleanTitle,
          description: description.trim() || null,
          priority,
          assignedToId: targetStaff.id,
          assignedToName: targetStaff.name,
          createdByName: session?.name || 'Administrador',
        }),
      });
      const data = await res.json();
      if (data.success) {
        setTitle('');
        setDescription('');
        setPriority('MEDIA');
        setAssignedToId('');
        setIsNewOpen(false);
        await loadTasks();
        onChanged?.();
      } else {
        alert(data.error || 'No se pudo crear la tarea.');
      }
    } catch {
      alert('Error de conexión al crear la tarea.');
    } finally {
      setIsCreating(false);
    }
  };

  const handleConfirmResolve = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolvingTask) return;
    setBusyId(resolvingTask.id);
    try {
      const token = await getStaffToken();
      const session = getActiveSessionUI();
      const res = await fetch('/api/pos-tasks', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'x-staff-token': token } : {}),
        },
        body: JSON.stringify({
          id: resolvingTask.id,
          action: 'resolve',
          resolvedByName: session?.name || resolvingTask.assignedToName,
          resolutionNote: resolutionNote.trim() || null,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setResolvingTask(null);
        setResolutionNote('');
        await loadTasks();
        onChanged?.();
      } else {
        alert(data.error || 'No se pudo marcar como resuelta.');
      }
    } catch {
      alert('Error de conexión al resolver la tarea.');
    } finally {
      setBusyId(null);
    }
  };

  const handleReopen = async (task: PosTask) => {
    setBusyId(task.id);
    try {
      const token = await getStaffToken();
      const res = await fetch('/api/pos-tasks', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'x-staff-token': token } : {}),
        },
        body: JSON.stringify({ id: task.id, action: 'reopen' }),
      });
      const data = await res.json();
      if (data.success) {
        await loadTasks();
        onChanged?.();
      } else {
        alert(data.error || 'No se pudo reabrir la tarea.');
      }
    } catch {
      alert('Error de conexión al reabrir la tarea.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (task: PosTask) => {
    if (!confirm(`¿Eliminar la tarea "${task.title}"?`)) return;
    setBusyId(task.id);
    try {
      const token = await getStaffToken();
      const res = await fetch(`/api/pos-tasks?id=${encodeURIComponent(task.id)}`, {
        method: 'DELETE',
        headers: token ? { 'x-staff-token': token } : undefined,
      });
      const data = await res.json();
      if (data.success) {
        await loadTasks();
        onChanged?.();
      } else {
        alert(data.error || 'No se pudo eliminar la tarea.');
      }
    } catch {
      alert('Error de conexión al eliminar la tarea.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Encabezado */}
      <div className="clay-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
            <ClipboardList className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-black text-slate-900 leading-tight">
              Panel de Tareas
            </h2>
            <p className="text-xs text-slate-500">
              Asignación por colaborador, prioridad y control de tiempo de resolución
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadTasks}
            disabled={loading}
            className="clay-btn clay-btn-light px-3 py-2 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Actualizar</span>
          </button>
          <button
            type="button"
            onClick={() => setIsNewOpen((v) => !v)}
            className="clay-btn clay-btn-primary px-3.5 py-2 text-xs font-black flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Nueva tarea</span>
          </button>
        </div>
      </div>

      {/* Formulario Nueva Tarea */}
      {isNewOpen && (
        <form onSubmit={handleCreateTask} className="clay-card p-4 space-y-3 border border-indigo-200/80 bg-white">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-slate-900">Asignar nueva tarea</h3>
            <button
              type="button"
              onClick={() => setIsNewOpen(false)}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="md:col-span-3">
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Tarea *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ej. Revisar inventario de botes Wolf y confirmar pedido"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:bg-white"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Detalle / indicaciones (opcional)
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Detalles adicionales si hacen falta..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:bg-white resize-none"
              />
            </div>

            <div className="md:col-span-2 relative" ref={assignDropdownRef}>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Asignar a *
              </label>
              <button
                type="button"
                onClick={() => setOpenDropdown((v) => (v === 'assign' ? null : 'assign'))}
                className={`w-full px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
                  openDropdown === 'assign'
                    ? 'border-indigo-400 bg-white ring-2 ring-indigo-100 shadow-xs'
                    : 'border-slate-200 bg-slate-50/70 hover:bg-white hover:border-slate-300'
                }`}
              >
                {selectedAssignStaff ? (
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span className="w-6 h-6 rounded-full bg-indigo-600 text-white text-[10px] font-black flex items-center justify-center shrink-0 shadow-2xs">
                      {getInitials(selectedAssignStaff.name)}
                    </span>
                    <span className="text-xs font-bold text-slate-900 truncate">
                      {selectedAssignStaff.name}
                    </span>
                    {selectedAssignStaff.role && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 shrink-0">
                        {ROLE_LABEL[selectedAssignStaff.role] || selectedAssignStaff.role}
                      </span>
                    )}
                  </span>
                ) : (
                  <span className="flex items-center gap-2 text-xs font-semibold text-slate-400">
                    <User className="w-4 h-4 text-slate-400 shrink-0" />
                    <span>Seleccionar colaborador...</span>
                  </span>
                )}
                <ChevronDown
                  className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-150 ${
                    openDropdown === 'assign' ? 'rotate-180 text-indigo-600' : ''
                  }`}
                />
              </button>

              {openDropdown === 'assign' && (
                <div className="absolute left-0 right-0 mt-1.5 z-40 rounded-2xl bg-white border border-slate-200/90 shadow-xl p-1.5 space-y-0.5 max-h-60 overflow-y-auto animate-in fade-in zoom-in-95 duration-100">
                  {staff.length === 0 ? (
                    <p className="px-3 py-2 text-xs text-slate-400">Sin colaboradores activos</p>
                  ) : (
                    staff.map((s) => {
                      const isSelected = s.id === assignedToId;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => {
                            setAssignedToId(s.id);
                            setOpenDropdown(null);
                          }}
                          className={`w-full px-2.5 py-2 rounded-xl flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-indigo-50 text-indigo-900'
                              : 'hover:bg-slate-50 text-slate-700'
                          }`}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`w-7 h-7 rounded-full text-[10px] font-black flex items-center justify-center shrink-0 ${
                                isSelected
                                  ? 'bg-indigo-600 text-white'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {getInitials(s.name)}
                            </span>
                            <span className="min-w-0">
                              <span className="block text-xs font-bold truncate">{s.name}</span>
                              {s.role && (
                                <span className="block text-[10px] text-slate-400 font-medium">
                                  {ROLE_LABEL[s.role] || s.role}
                                </span>
                              )}
                            </span>
                          </span>
                          {isSelected && <Check className="w-4 h-4 text-indigo-600 shrink-0" />}
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Prioridad
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {(['ALTA', 'MEDIA', 'BAJA'] as TaskPriority[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPriority(p)}
                    className={`py-2 rounded-xl text-[11px] font-black transition-all cursor-pointer border ${
                      priority === p
                        ? p === 'ALTA'
                          ? 'bg-rose-600 text-white border-rose-600'
                          : p === 'MEDIA'
                          ? 'bg-amber-500 text-white border-amber-500'
                          : 'bg-sky-600 text-white border-sky-600'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {PRIORITY_STYLE[p].label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setIsNewOpen(false)}
              className="clay-btn clay-btn-light px-3.5 py-2 text-xs font-bold cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isCreating}
              className="clay-btn clay-btn-primary px-4 py-2 text-xs font-black flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {isCreating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
              <span>{isCreating ? 'Guardando...' : 'Crear tarea'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Barra de filtros */}
      <div className="clay-card p-3 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { key: 'PENDIENTE', label: 'Pendientes', count: counts.pendientes, active: 'bg-indigo-600 text-white' },
              { key: 'RESUELTA', label: 'Resueltas', count: counts.resueltas, active: 'bg-emerald-600 text-white' },
              { key: 'TODAS', label: 'Todas', count: counts.todas, active: 'bg-slate-800 text-white' },
            ] as const
          ).map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={() => setStatusFilter(chip.key)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                statusFilter === chip.key
                  ? chip.active
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80'
              }`}
            >
              <span>{chip.label}</span>
              <span
                className={`text-[10px] font-mono font-black px-1.5 py-0.2 rounded-full ${
                  statusFilter === chip.key ? 'bg-white/20 text-white' : 'bg-white text-slate-700'
                }`}
              >
                {chip.count}
              </span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Dropdown filtro colaborador */}
          <div className="relative" ref={filterAssigneeRef}>
            <button
              type="button"
              onClick={() => setOpenDropdown((v) => (v === 'filter_assignee' ? null : 'filter_assignee'))}
              className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
                openDropdown === 'filter_assignee'
                  ? 'border-indigo-400 bg-white ring-2 ring-indigo-100 text-indigo-800'
                  : assigneeFilter !== 'TODOS'
                  ? 'border-indigo-200 bg-indigo-50/70 text-indigo-800'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <User className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
              <span className="max-w-[160px] truncate">
                {assigneeFilter === 'TODOS' ? 'Todos los colaboradores' : assigneeFilter}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform duration-150 ${
                  openDropdown === 'filter_assignee' ? 'rotate-180 text-indigo-600' : ''
                }`}
              />
            </button>

            {openDropdown === 'filter_assignee' && (
              <div className="absolute right-0 mt-1.5 w-60 z-40 rounded-2xl bg-white border border-slate-200/90 shadow-xl p-1.5 space-y-0.5 max-h-64 overflow-y-auto animate-in fade-in zoom-in-95 duration-100">
                <button
                  type="button"
                  onClick={() => {
                    setAssigneeFilter('TODOS');
                    setOpenDropdown(null);
                  }}
                  className={`w-full px-2.5 py-2 rounded-xl flex items-center justify-between text-xs font-bold transition-colors cursor-pointer ${
                    assigneeFilter === 'TODOS' ? 'bg-indigo-50 text-indigo-900' : 'hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <span>Todos los colaboradores</span>
                  {assigneeFilter === 'TODOS' && <Check className="w-3.5 h-3.5 text-indigo-600" />}
                </button>
                {assigneeOptions.map((name) => {
                  const active = assigneeFilter === name;
                  return (
                    <button
                      key={name}
                      type="button"
                      onClick={() => {
                        setAssigneeFilter(name);
                        setOpenDropdown(null);
                      }}
                      className={`w-full px-2.5 py-2 rounded-xl flex items-center justify-between gap-2 text-left text-xs font-bold transition-colors cursor-pointer ${
                        active ? 'bg-indigo-50 text-indigo-900' : 'hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span
                          className={`w-5 h-5 rounded-full text-[9px] font-black flex items-center justify-center shrink-0 ${
                            active ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {getInitials(name)}
                        </span>
                        <span className="truncate">{name}</span>
                      </span>
                      {active && <Check className="w-3.5 h-3.5 text-indigo-600 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Dropdown filtro prioridad */}
          <div className="relative" ref={filterPriorityRef}>
            <button
              type="button"
              onClick={() => setOpenDropdown((v) => (v === 'filter_priority' ? null : 'filter_priority'))}
              className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
                openDropdown === 'filter_priority'
                  ? 'border-indigo-400 bg-white ring-2 ring-indigo-100 text-indigo-800'
                  : priorityFilter !== 'TODAS'
                  ? 'border-indigo-200 bg-indigo-50/70 text-indigo-800'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Flag className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <span>
                {priorityFilter === 'TODAS'
                  ? 'Todas las prioridades'
                  : `Prioridad ${PRIORITY_STYLE[priorityFilter].label}`}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform duration-150 ${
                  openDropdown === 'filter_priority' ? 'rotate-180 text-indigo-600' : ''
                }`}
              />
            </button>

            {openDropdown === 'filter_priority' && (
              <div className="absolute right-0 mt-1.5 w-48 z-40 rounded-2xl bg-white border border-slate-200/90 shadow-xl p-1.5 space-y-0.5 animate-in fade-in zoom-in-95 duration-100">
                {(
                  [
                    { key: 'TODAS', label: 'Todas las prioridades', dot: 'bg-slate-400' },
                    { key: 'ALTA', label: 'Prioridad Alta', dot: 'bg-rose-500' },
                    { key: 'MEDIA', label: 'Prioridad Media', dot: 'bg-amber-500' },
                    { key: 'BAJA', label: 'Prioridad Baja', dot: 'bg-sky-500' },
                  ] as const
                ).map((opt) => {
                  const active = priorityFilter === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => {
                        setPriorityFilter(opt.key);
                        setOpenDropdown(null);
                      }}
                      className={`w-full px-2.5 py-2 rounded-xl flex items-center justify-between gap-2 text-xs font-bold transition-colors cursor-pointer ${
                        active ? 'bg-indigo-50 text-indigo-900' : 'hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${opt.dot}`} />
                        <span>{opt.label}</span>
                      </span>
                      {active && <Check className="w-3.5 h-3.5 text-indigo-600 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="clay-card p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Lista de tareas */}
      {loading && tasks.length === 0 ? (
        <div className="clay-card p-8 text-center text-xs font-bold text-slate-500 flex items-center justify-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
          <span>Cargando tareas...</span>
        </div>
      ) : filteredTasks.length === 0 ? (
        <div className="clay-card p-8 text-center space-y-1">
          <p className="text-sm font-bold text-slate-700">No hay tareas en esta vista</p>
          <p className="text-xs text-slate-500">
            Usa el botón &ldquo;Nueva tarea&rdquo; para asignar una pendiente.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredTasks.map((task) => {
            const pMeta = PRIORITY_STYLE[task.priority] || PRIORITY_STYLE.MEDIA;
            const createdMs = new Date(task.createdAt).getTime();
            const elapsedMins =
              task.status === 'RESUELTA' && task.durationMinutes !== null
                ? task.durationMinutes
                : Math.max(0, Math.round((nowMs - createdMs) / 60000));
            const isBusy = busyId === task.id;

            return (
              <div
                key={task.id}
                className={`clay-card p-4 space-y-2.5 border transition-all ${
                  task.status === 'RESUELTA'
                    ? 'bg-emerald-50/30 border-emerald-200/70'
                    : task.priority === 'ALTA'
                    ? 'bg-white border-rose-200/80'
                    : 'bg-white border-slate-200/70'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wide ${pMeta.badge}`}
                      >
                        <Flag className="w-2.5 h-2.5" />
                        {pMeta.label}
                      </span>

                      {task.status === 'RESUELTA' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-200">
                          <CheckCircle2 className="w-2.5 h-2.5" />
                          Resuelta
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-slate-100 text-slate-700 border border-slate-200">
                          <Clock className="w-2.5 h-2.5" />
                          Pendiente
                        </span>
                      )}

                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-800 border border-indigo-200/70">
                        <User className="w-2.5 h-2.5" />
                        {task.assignedToName}
                      </span>
                    </div>

                    <h3
                      className={`text-sm font-black leading-snug ${
                        task.status === 'RESUELTA' ? 'text-slate-600 line-through' : 'text-slate-900'
                      }`}
                    >
                      {task.title}
                    </h3>

                    {task.description && (
                      <p className="text-xs text-slate-600 whitespace-pre-line">{task.description}</p>
                    )}
                  </div>

                  {/* Acciones */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    {task.status === 'PENDIENTE' ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          setResolvingTask(task);
                          setResolutionNote('');
                        }}
                        className="px-3 py-1.5 rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1.5 shadow-xs cursor-pointer disabled:opacity-60"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Marcar resuelta</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleReopen(task)}
                        className="px-2.5 py-1.5 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center gap-1 cursor-pointer disabled:opacity-60"
                        title="Reabrir tarea"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Reabrir</span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDelete(task)}
                      className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer disabled:opacity-60"
                      title="Eliminar tarea"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Explicación de resolución (si existe) */}
                {task.status === 'RESUELTA' && task.resolutionNote && (
                  <div className="px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200/80 text-xs text-emerald-950 flex items-start gap-2">
                    <MessageSquare className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-black text-[10px] uppercase tracking-wider text-emerald-700 block">
                        Nota de resolución
                      </span>
                      <p className="whitespace-pre-line">{task.resolutionNote}</p>
                    </div>
                  </div>
                )}

                {/* Registro de fechas y tiempo de resolución */}
                <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span>
                      Creada por <strong className="text-slate-700">{task.createdByName}</strong> el{' '}
                      <strong className="text-slate-700">{fmtDateTimeSv(task.createdAt)}</strong>
                    </span>
                    {task.status === 'RESUELTA' && task.resolvedAt && (
                      <span>
                        · Resuelta por <strong className="text-emerald-700">{task.resolvedByName || task.assignedToName}</strong> el{' '}
                        <strong className="text-emerald-700">{fmtDateTimeSv(task.resolvedAt)}</strong>
                      </span>
                    )}
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg font-mono text-[11px] font-bold ${
                      task.status === 'RESUELTA'
                        ? 'bg-emerald-100/80 text-emerald-800'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    <Clock className="w-3 h-3" />
                    {task.status === 'RESUELTA'
                      ? `Tardó ${fmtDuration(elapsedMins)}`
                      : `Abierta hace ${fmtDuration(elapsedMins)}`}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal para marcar tarea como resuelta (con explicación opcional) */}
      {resolvingTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-3">
          <form
            onSubmit={handleConfirmResolve}
            className="clay-card bg-white w-full max-w-md p-4 space-y-3 shadow-2xl border border-slate-200"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black text-slate-900">Marcar tarea como resuelta</h3>
                <p className="text-[11px] text-slate-500 line-clamp-1">{resolvingTask.title}</p>
              </div>
              <button
                type="button"
                onClick={() => setResolvingTask(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Explicación / comentario de lo realizado (opcional)
              </label>
              <textarea
                rows={3}
                value={resolutionNote}
                onChange={(e) => setResolutionNote(e.target.value)}
                placeholder="Ej. Ya se contaron los botes y se ajustó el stock en bodega..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:bg-white resize-none"
                autoFocus
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setResolvingTask(null)}
                className="clay-btn clay-btn-light px-3.5 py-2 text-xs font-bold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={busyId === resolvingTask.id}
                className="px-4 py-2 rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {busyId === resolvingTask.id ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                )}
                <span>{busyId === resolvingTask.id ? 'Guardando...' : 'Confirmar resuelta'}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
