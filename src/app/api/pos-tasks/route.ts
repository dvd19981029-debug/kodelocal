import { NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { prisma } from '@/lib/prisma';
import { verifyStaffInternalToken } from '@/lib/customerAuthToken';

export const dynamic = 'force-dynamic';

let posTasksTableEnsured = false;

async function ensurePosTasksTable() {
  if (posTasksTableEnsured) return;
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS public.pos_tasks (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT,
      priority TEXT NOT NULL DEFAULT 'MEDIA',
      status TEXT NOT NULL DEFAULT 'PENDIENTE',
      assigned_to_id TEXT,
      assigned_to_name TEXT NOT NULL,
      created_by_name TEXT NOT NULL,
      resolved_by_name TEXT,
      resolution_note TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      resolved_at TIMESTAMPTZ,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
  await prisma.$executeRawUnsafe(
    `CREATE INDEX IF NOT EXISTS idx_pos_tasks_status_created ON public.pos_tasks (status, created_at DESC);`
  );
  await prisma.$executeRawUnsafe(
    `CREATE INDEX IF NOT EXISTS idx_pos_tasks_assigned ON public.pos_tasks (assigned_to_name);`
  );
  posTasksTableEnsured = true;
}

function isAuthorizedStaff(request: Request): boolean {
  const authHeader = request.headers.get('authorization') || '';
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.substring(7).trim() : null;
  const staffHeaderToken = request.headers.get('x-staff-token');
  const cookieHeader = request.headers.get('cookie') || '';
  const staffCookieMatch = cookieHeader.match(/kodelocal_staff_token=([^;]+)/);
  const staffCookieToken = staffCookieMatch ? staffCookieMatch[1] : null;

  return Boolean(
    verifyStaffInternalToken(staffHeaderToken) ||
      verifyStaffInternalToken(bearerToken) ||
      verifyStaffInternalToken(staffCookieToken)
  );
}

const VALID_PRIORITIES = new Set(['ALTA', 'MEDIA', 'BAJA']);

interface PosTaskRow {
  id: string;
  title: string;
  description: string | null;
  priority: string;
  status: string;
  assigned_to_id: string | null;
  assigned_to_name: string;
  created_by_name: string;
  resolved_by_name: string | null;
  resolution_note: string | null;
  created_at: Date;
  resolved_at: Date | null;
  updated_at: Date;
}

function mapTaskRow(r: PosTaskRow) {
  const createdMs = new Date(r.created_at).getTime();
  const resolvedMs = r.resolved_at ? new Date(r.resolved_at).getTime() : null;
  const durationMinutes =
    resolvedMs !== null && !isNaN(resolvedMs) && !isNaN(createdMs)
      ? Math.max(0, Math.round((resolvedMs - createdMs) / 60000))
      : null;

  return {
    id: r.id,
    title: r.title,
    description: r.description || null,
    priority: VALID_PRIORITIES.has(r.priority) ? r.priority : 'MEDIA',
    status: r.status === 'RESUELTA' ? 'RESUELTA' : 'PENDIENTE',
    assignedToId: r.assigned_to_id || null,
    assignedToName: r.assigned_to_name,
    createdByName: r.created_by_name,
    resolvedByName: r.resolved_by_name || null,
    resolutionNote: r.resolution_note || null,
    createdAt: new Date(r.created_at).toISOString(),
    resolvedAt: r.resolved_at ? new Date(r.resolved_at).toISOString() : null,
    updatedAt: new Date(r.updated_at).toISOString(),
    durationMinutes,
  };
}

export async function GET(request: Request) {
  try {
    if (!isAuthorizedStaff(request)) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Se requiere sesión de colaborador.' },
        { status: 401 }
      );
    }

    await ensurePosTasksTable();

    const { searchParams } = new URL(request.url);
    const countOnly = searchParams.get('countOnly') === '1';

    if (countOnly) {
      const rows = await prisma.$queryRawUnsafe<Array<{ cnt: bigint | number }>>(
        `SELECT COUNT(*)::int AS cnt FROM public.pos_tasks WHERE status = 'PENDIENTE';`
      );
      const pendingCount = Number(rows?.[0]?.cnt || 0);
      return NextResponse.json({ success: true, pendingCount });
    }

    const [taskRows, staffRows] = await Promise.all([
      prisma.$queryRawUnsafe<PosTaskRow[]>(`
        SELECT id, title, description, priority, status,
               assigned_to_id, assigned_to_name, created_by_name,
               resolved_by_name, resolution_note,
               created_at, resolved_at, updated_at
        FROM public.pos_tasks
        ORDER BY
          CASE WHEN status = 'PENDIENTE' THEN 0 ELSE 1 END ASC,
          CASE WHEN status = 'PENDIENTE' THEN
            CASE priority WHEN 'ALTA' THEN 0 WHEN 'MEDIA' THEN 1 ELSE 2 END
          ELSE 0 END ASC,
          COALESCE(resolved_at, created_at) DESC;
      `),
      prisma.staffUser.findMany({
        where: { isActive: true },
        select: { id: true, name: true, role: true },
        orderBy: { name: 'asc' },
      }),
    ]);

    const tasks = taskRows.map(mapTaskRow);
    const pendingCount = tasks.filter((t) => t.status === 'PENDIENTE').length;

    return NextResponse.json({
      success: true,
      tasks,
      staff: staffRows,
      pendingCount,
    });
  } catch (error: any) {
    console.error('Error en GET /api/pos-tasks:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Error al cargar las tareas' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    if (!isAuthorizedStaff(request)) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Se requiere sesión de colaborador.' },
        { status: 401 }
      );
    }

    await ensurePosTasksTable();

    const body = await request.json();
    const title = String(body?.title || '').trim();
    const description = body?.description ? String(body.description).trim() : null;
    const rawPriority = String(body?.priority || 'MEDIA').trim().toUpperCase();
    const priority = VALID_PRIORITIES.has(rawPriority) ? rawPriority : 'MEDIA';
    const assignedToId = body?.assignedToId ? String(body.assignedToId).trim() : null;
    const assignedToName = String(body?.assignedToName || '').trim();
    const createdByName = String(body?.createdByName || 'Administrador').trim();

    if (!title) {
      return NextResponse.json({ success: false, error: 'El título de la tarea es obligatorio.' }, { status: 400 });
    }
    if (!assignedToName) {
      return NextResponse.json({ success: false, error: 'Selecciona a quién asignar la tarea.' }, { status: 400 });
    }

    const id = `task-${randomUUID()}`;
    const inserted = await prisma.$queryRawUnsafe<PosTaskRow[]>(
      `INSERT INTO public.pos_tasks (
         id, title, description, priority, status,
         assigned_to_id, assigned_to_name, created_by_name,
         created_at, updated_at
       ) VALUES ($1, $2, $3, $4, 'PENDIENTE', $5, $6, $7, NOW(), NOW())
       RETURNING *;`,
      id,
      title.slice(0, 200),
      description ? description.slice(0, 1500) : null,
      priority,
      assignedToId,
      assignedToName.slice(0, 120),
      createdByName.slice(0, 120)
    );

    return NextResponse.json({
      success: true,
      task: mapTaskRow(inserted[0]),
    });
  } catch (error: any) {
    console.error('Error en POST /api/pos-tasks:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Error al crear la tarea' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    if (!isAuthorizedStaff(request)) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Se requiere sesión de colaborador.' },
        { status: 401 }
      );
    }

    await ensurePosTasksTable();

    const body = await request.json();
    const id = String(body?.id || '').trim();
    const action = String(body?.action || '').trim().toLowerCase();

    if (!id) {
      return NextResponse.json({ success: false, error: 'Falta el ID de la tarea.' }, { status: 400 });
    }

    if (action === 'resolve') {
      const resolvedByName = String(body?.resolvedByName || 'Colaborador').trim().slice(0, 120);
      const resolutionNote = body?.resolutionNote ? String(body.resolutionNote).trim().slice(0, 1500) : null;

      const updated = await prisma.$queryRawUnsafe<PosTaskRow[]>(
        `UPDATE public.pos_tasks
         SET status = 'RESUELTA',
             resolved_by_name = $2,
             resolution_note = $3,
             resolved_at = NOW(),
             updated_at = NOW()
         WHERE id = $1
         RETURNING *;`,
        id,
        resolvedByName,
        resolutionNote
      );

      if (!updated.length) {
        return NextResponse.json({ success: false, error: 'Tarea no encontrada.' }, { status: 404 });
      }
      return NextResponse.json({ success: true, task: mapTaskRow(updated[0]) });
    }

    if (action === 'reopen') {
      const updated = await prisma.$queryRawUnsafe<PosTaskRow[]>(
        `UPDATE public.pos_tasks
         SET status = 'PENDIENTE',
             resolved_by_name = NULL,
             resolution_note = NULL,
             resolved_at = NULL,
             updated_at = NOW()
         WHERE id = $1
         RETURNING *;`,
        id
      );

      if (!updated.length) {
        return NextResponse.json({ success: false, error: 'Tarea no encontrada.' }, { status: 404 });
      }
      return NextResponse.json({ success: true, task: mapTaskRow(updated[0]) });
    }

    return NextResponse.json({ success: false, error: 'Acción no soportada.' }, { status: 400 });
  } catch (error: any) {
    console.error('Error en PATCH /api/pos-tasks:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Error al actualizar la tarea' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    if (!isAuthorizedStaff(request)) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Se requiere sesión de colaborador.' },
        { status: 401 }
      );
    }

    await ensurePosTasksTable();

    const { searchParams } = new URL(request.url);
    const id = String(searchParams.get('id') || '').trim();
    if (!id) {
      return NextResponse.json({ success: false, error: 'Falta el ID de la tarea.' }, { status: 400 });
    }

    await prisma.$executeRawUnsafe(`DELETE FROM public.pos_tasks WHERE id = $1;`, id);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error en DELETE /api/pos-tasks:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Error al eliminar la tarea' },
      { status: 500 }
    );
  }
}
