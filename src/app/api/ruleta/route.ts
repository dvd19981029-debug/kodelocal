import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { prisma } from '@/lib/prisma';
import { verifyCustomerToken } from '@/lib/customerAuthToken';
import {
  RULETA_PROMO_START_DATE,
  RULETA_WHEEL_SEGMENTS,
  getPrizeDisplayMeta,
  type RouletteOutcomeType,
} from '@/lib/ruletaManiaka';

export const dynamic = 'force-dynamic';

const CLAIM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateClaimCode(): string {
  let body = '';
  for (let i = 0; i < 6; i++) {
    body += CLAIM_CODE_ALPHABET[crypto.randomInt(0, CLAIM_CODE_ALPHABET.length)];
  }
  return `RM-${body}`;
}

function rollServerOutcome(): { outcome: RouletteOutcomeType; segmentIndex: number; prizeLabel: string | null } {
  // Probabilidades exactas sobre 10,000:
  // - 0.40% (40/10,000): Bote 100ml Gratis
  // - 0.10% (10/10,000): Esencia 1 Oz Gratis  -> Total Botes + Esencias = 0.50% (preferentemente botes 4:1)
  // - 8.50% (850/10,000): Sticker Gratis
  // - 91.00% (9,100/10,000): Sin premio
  const roll = crypto.randomInt(0, 10000);

  let outcome: RouletteOutcomeType = 'NONE';
  if (roll < 40) {
    outcome = 'BOTTLE';
  } else if (roll < 50) {
    outcome = 'ESSENCE';
  } else if (roll < 900) {
    outcome = 'STICKER';
  }

  const matchingSegments = RULETA_WHEEL_SEGMENTS.filter((s) => s.outcome === outcome);
  const chosenSegment = matchingSegments[crypto.randomInt(0, matchingSegments.length)];
  const prizeLabel = outcome === 'NONE' ? null : getPrizeDisplayMeta(outcome).title;

  return {
    outcome,
    segmentIndex: chosenSegment.index,
    prizeLabel,
  };
}

async function getAuthenticatedCustomer(request: Request) {
  const authHeader = request.headers.get('authorization') || '';
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.substring(7).trim() : null;
  const payload = verifyCustomerToken(bearerToken);
  if (!payload?.customerId) return null;

  const customer = await prisma.customer.findUnique({
    where: { id: payload.customerId },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
    },
  });
  return customer;
}

/**
 * Sincroniza órdenes de ecommerce elegibles del cliente registrado (1 giro por cada $1 de compra)
 * garantizando unicidad 1:1 por orderId en base de datos para que jamás se acrediten giros duplicados.
 */
async function syncCustomerOrderGrants(customer: { id: string; email: string | null }) {
  const cleanEmail = (customer.email || '').trim();
  if (cleanEmail) {
    try {
      await prisma.ecommerceOrder.updateMany({
        where: {
          customerId: null,
          customerEmail: { equals: cleanEmail, mode: 'insensitive' },
        },
        data: { customerId: customer.id },
      });
    } catch {
      // Ignorar si no hay órdenes huérfanas
    }
  }

  const orders = await prisma.ecommerceOrder.findMany({
    where: {
      customerId: customer.id,
      createdAt: { gte: RULETA_PROMO_START_DATE },
      orderStatus: { not: 'CANCELADO' },
    },
    select: {
      id: true,
      orderNumber: true,
      subtotal: true,
      total: true,
      paymentMethod: true,
      paymentStatus: true,
      orderStatus: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'asc' },
  });

  const eligibleToGrant: Array<{
    orderId: string;
    orderNumber: string;
    customerId: string;
    orderAmount: number;
    spinsGranted: number;
  }> = [];

  let pendingConfirmationSpins = 0;

  for (const ord of orders) {
    const baseDollars = Number(ord.subtotal) > 0 ? Number(ord.subtotal) : Number(ord.total || 0);
    const spins = Math.floor(baseDollars);
    if (spins < 1) continue;

    const isVerifiedPurchase =
      ord.paymentStatus === 'COMPLETED' ||
      ord.orderStatus === 'CONFIRMADO' ||
      ord.orderStatus === 'EN_PREPARACION' ||
      ord.orderStatus === 'EN_RUTA' ||
      ord.orderStatus === 'ENTREGADO';

    if (isVerifiedPurchase) {
      eligibleToGrant.push({
        orderId: ord.id,
        orderNumber: ord.orderNumber,
        customerId: customer.id,
        orderAmount: Number(baseDollars.toFixed(2)),
        spinsGranted: spins,
      });
    } else if (ord.paymentMethod !== 'CARD') {
      // Pedidos contra entrega o transferencia recién creados pendientes de confirmación
      pendingConfirmationSpins += spins;
    }
  }

  if (eligibleToGrant.length > 0) {
    await prisma.rouletteOrderGrant.createMany({
      data: eligibleToGrant,
      skipDuplicates: true,
    });
  }

  return { pendingConfirmationSpins };
}

export async function GET(request: Request) {
  try {
    const customer = await getAuthenticatedCustomer(request);
    if (!customer) {
      return NextResponse.json(
        { success: false, requiresAuth: true, error: 'Debes iniciar sesión para ver tus giros.' },
        { status: 401 }
      );
    }

    const { pendingConfirmationSpins } = await syncCustomerOrderGrants(customer);

    const [grants, wonPrizes, recentSpinsCount] = await Promise.all([
      prisma.rouletteOrderGrant.findMany({
        where: { customerId: customer.id },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.rouletteSpin.findMany({
        where: {
          customerId: customer.id,
          outcome: { not: 'NONE' },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.rouletteSpin.count({
        where: { customerId: customer.id },
      }),
    ]);

    const totalGranted = grants.reduce((sum, g) => sum + g.spinsGranted, 0);
    const totalUsed = grants.reduce((sum, g) => sum + g.spinsUsed, 0);
    const availableSpins = Math.max(0, totalGranted - totalUsed);

    return NextResponse.json({
      success: true,
      customer: {
        id: customer.id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
      },
      balance: {
        totalGranted,
        totalUsed: Math.max(totalUsed, recentSpinsCount),
        availableSpins,
        pendingConfirmationSpins,
      },
      grants: grants.map((g) => ({
        id: g.id,
        orderNumber: g.orderNumber,
        orderAmount: Number(g.orderAmount),
        spinsGranted: g.spinsGranted,
        spinsUsed: g.spinsUsed,
        remaining: Math.max(0, g.spinsGranted - g.spinsUsed),
        createdAt: g.createdAt.toISOString(),
      })),
      prizes: wonPrizes.map((p) => ({
        id: p.id,
        outcome: p.outcome as RouletteOutcomeType,
        prizeLabel: p.prizeLabel || getPrizeDisplayMeta(p.outcome as RouletteOutcomeType).title,
        claimCode: p.claimCode || '',
        claimStatus: p.claimStatus,
        claimedAt: p.claimedAt ? p.claimedAt.toISOString() : null,
        orderNumber: p.orderNumber,
        customerName: p.customerName,
        createdAt: p.createdAt.toISOString(),
      })),
    });
  } catch (error: any) {
    console.error('Error en GET /api/ruleta:', error);
    return NextResponse.json(
      { success: false, error: 'No se pudo consultar el saldo de giros.' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const customer = await getAuthenticatedCustomer(request);
    if (!customer) {
      return NextResponse.json(
        { success: false, requiresAuth: true, error: 'Inicia sesión para girar la Ruleta Maniaka.' },
        { status: 401 }
      );
    }

    await syncCustomerOrderGrants(customer);

    // Transacción atómica con bloqueo de fila FOR UPDATE para impedir reutilizar o duplicar tiros
    const spinResult = await prisma.$transaction(async (tx) => {
      const lockedGrants = await tx.$queryRaw<
        Array<{ id: string; orderNumber: string; spinsGranted: number; spinsUsed: number }>
      >`
        SELECT "id", "orderNumber", "spinsGranted", "spinsUsed"
        FROM "roulette_order_grants"
        WHERE "customerId" = ${customer.id}
          AND "spinsUsed" < "spinsGranted"
        ORDER BY "createdAt" ASC, "id" ASC
        LIMIT 1
        FOR UPDATE
      `;

      if (!lockedGrants || lockedGrants.length === 0) {
        throw new Error('NO_SPINS_AVAILABLE');
      }

      const grant = lockedGrants[0];
      const nextSpinIndex = grant.spinsUsed + 1;

      const updated = await tx.rouletteOrderGrant.updateMany({
        where: {
          id: grant.id,
          spinsUsed: grant.spinsUsed,
        },
        data: {
          spinsUsed: nextSpinIndex,
        },
      });

      if (updated.count !== 1) {
        throw new Error('SPIN_CONFLICT');
      }

      const { outcome, segmentIndex, prizeLabel } = rollServerOutcome();

      let claimCode: string | null = null;
      if (outcome !== 'NONE') {
        for (let attempt = 0; attempt < 6; attempt++) {
          const candidate = generateClaimCode();
          const exists = await tx.rouletteSpin.findUnique({
            where: { claimCode: candidate },
            select: { id: true },
          });
          if (!exists) {
            claimCode = candidate;
            break;
          }
        }
        if (!claimCode) {
          claimCode = `RM-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
        }
      }

      const createdSpin = await tx.rouletteSpin.create({
        data: {
          grantId: grant.id,
          spinIndex: nextSpinIndex,
          customerId: customer.id,
          customerName: customer.name || 'Cliente Aromaniak',
          customerEmail: customer.email || null,
          customerPhone: customer.phone || null,
          orderNumber: grant.orderNumber,
          outcome,
          prizeLabel,
          claimCode,
          claimStatus: outcome === 'NONE' ? 'NONE' : 'PENDIENTE',
        },
      });

      const remainingAgg = await tx.rouletteOrderGrant.aggregate({
        where: { customerId: customer.id },
        _sum: {
          spinsGranted: true,
          spinsUsed: true,
        },
      });

      const totalGranted = remainingAgg._sum.spinsGranted || 0;
      const totalUsed = remainingAgg._sum.spinsUsed || 0;

      return {
        spin: createdSpin,
        segmentIndex,
        totalGranted,
        totalUsed,
        availableSpins: Math.max(0, totalGranted - totalUsed),
      };
    });

    const isWinner = spinResult.spin.outcome !== 'NONE';

    return NextResponse.json({
      success: true,
      result: {
        spinId: spinResult.spin.id,
        outcome: spinResult.spin.outcome as RouletteOutcomeType,
        isWinner,
        segmentIndex: spinResult.segmentIndex,
        prizeLabel: spinResult.spin.prizeLabel,
        claimCode: spinResult.spin.claimCode,
        claimStatus: spinResult.spin.claimStatus,
        orderNumber: spinResult.spin.orderNumber,
        customerName: spinResult.spin.customerName,
        createdAt: spinResult.spin.createdAt.toISOString(),
      },
      balance: {
        totalGranted: spinResult.totalGranted,
        totalUsed: spinResult.totalUsed,
        availableSpins: spinResult.availableSpins,
      },
    });
  } catch (error: any) {
    if (error?.message === 'NO_SPINS_AVAILABLE') {
      return NextResponse.json(
        {
          success: false,
          code: 'NO_SPINS_AVAILABLE',
          error: 'No tienes giros disponibles. Por cada $1 de compra en nuestra tienda online recibes 1 giro.',
        },
        { status: 400 }
      );
    }
    if (error?.message === 'SPIN_CONFLICT') {
      return NextResponse.json(
        {
          success: false,
          code: 'SPIN_CONFLICT',
          error: 'Ese giro ya fue procesado. Intenta nuevamente.',
        },
        { status: 409 }
      );
    }

    console.error('Error en POST /api/ruleta:', error);
    return NextResponse.json(
      { success: false, error: 'Ocurrió un error al procesar el giro.' },
      { status: 500 }
    );
  }
}
