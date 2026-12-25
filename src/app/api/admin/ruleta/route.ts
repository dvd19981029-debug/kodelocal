import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyStaffRequest } from '@/lib/customerAuthToken';
import { PHYSICAL_PRIZE_OUTCOMES, isPhysicalPrizeOutcome } from '@/lib/ruletaManiaka';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { authorized } = verifyStaffRequest(request);
    if (!authorized) {
      return NextResponse.json({ success: false, error: 'No autorizado' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const query = (searchParams.get('q') || '').trim();

    const whereWinners: Record<string, any> = {
      outcome: { in: PHYSICAL_PRIZE_OUTCOMES },
    };

    if (query) {
      whereWinners.OR = [
        { claimCode: { contains: query, mode: 'insensitive' } },
        { customerName: { contains: query, mode: 'insensitive' } },
        { customerPhone: { contains: query, mode: 'insensitive' } },
        { customerEmail: { contains: query, mode: 'insensitive' } },
        { orderNumber: { contains: query, mode: 'insensitive' } },
      ];
    }

    const winners = await prisma.rouletteSpin.findMany({
      where: whereWinners,
      orderBy: { createdAt: 'desc' },
      take: 200,
    });

    return NextResponse.json({
      success: true,
      winners: winners.map((w) => ({
        id: w.id,
        claimCode: w.claimCode || '',
        outcome: w.outcome,
        prizeLabel: w.prizeLabel || w.outcome,
        claimStatus: w.claimStatus,
        claimedAt: w.claimedAt ? w.claimedAt.toISOString() : null,
        claimedBy: w.claimedBy || null,
        customerName: w.customerName,
        customerPhone: w.customerPhone || 'N/A',
        customerEmail: w.customerEmail || null,
        orderNumber: w.orderNumber,
        createdAt: w.createdAt.toISOString(),
      })),
    });
  } catch (error: any) {
    console.error('Error en GET /api/admin/ruleta:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const staffCheck = verifyStaffRequest(request) as {
      authorized: boolean;
      payload?: { name?: string; email?: string };
    };
    if (!staffCheck.authorized) {
      return NextResponse.json({ success: false, error: 'No autorizado' }, { status: 401 });
    }

    const body = await request.json();
    const spinId = String(body.spinId || '').trim();
    const nextStatus = body.claimStatus === 'PENDIENTE' ? 'PENDIENTE' : 'ENTREGADO';

    if (!spinId) {
      return NextResponse.json({ success: false, error: 'ID de premio requerido' }, { status: 400 });
    }

    const existing = await prisma.rouletteSpin.findUnique({
      where: { id: spinId },
    });

    if (!existing || !isPhysicalPrizeOutcome(existing.outcome)) {
      return NextResponse.json({ success: false, error: 'Premio no encontrado' }, { status: 404 });
    }

    const staffLabel = staffCheck.payload?.name || staffCheck.payload?.email || 'Administración';

    const updated = await prisma.rouletteSpin.update({
      where: { id: spinId },
      data:
        nextStatus === 'ENTREGADO'
          ? {
              claimStatus: 'ENTREGADO',
              claimedAt: new Date(),
              claimedBy: staffLabel,
            }
          : {
              claimStatus: 'PENDIENTE',
              claimedAt: null,
              claimedBy: null,
            },
    });

    return NextResponse.json({
      success: true,
      winner: {
        id: updated.id,
        claimCode: updated.claimCode || '',
        claimStatus: updated.claimStatus,
        claimedAt: updated.claimedAt ? updated.claimedAt.toISOString() : null,
        claimedBy: updated.claimedBy || null,
      },
    });
  } catch (error: any) {
    console.error('Error en PATCH /api/admin/ruleta:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
