import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { prisma } from '@/lib/prisma';
import { verifyCustomerToken } from '@/lib/customerAuthToken';
import {
  RULETA_PROMO_START_DATE,
  PHYSICAL_PRIZE_OUTCOMES,
  isPhysicalPrizeOutcome,
  getPrizeDisplayMeta,
  type RouletteOutcomeType,
  type SlotSymbolId,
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

function generateNonWinningReels(): [SlotSymbolId, SlotSymbolId, SlotSymbolId] {
  const pool: SlotSymbolId[] = ['BOTTLE', 'ESSENCE', 'STICKER', 'KIT_GOLD', 'ALCOHOL', 'DROP', 'PISETA'];
  const teaseRoll = crypto.randomInt(0, 100);

  // ~28% de tiradas sin premio muestran un "casi" emocionante en los primeros 2 rodillos y Piseta en el 3°
  if (teaseRoll < 28) {
    const teaseSymbols: SlotSymbolId[] = ['STICKER', 'ALCOHOL', 'DROP', 'BOTTLE', 'KIT_GOLD'];
    const s = teaseSymbols[crypto.randomInt(0, teaseSymbols.length)];
    return [s, s, 'PISETA'];
  }

  // Combinación mixta garantizada sin 3 iguales ni patrón de bono
  const r1 = pool[crypto.randomInt(0, pool.length)];
  let r2 = pool[crypto.randomInt(0, pool.length)];
  if (r2 === r1) {
    r2 = pool[(pool.indexOf(r1) + 1 + crypto.randomInt(0, pool.length - 1)) % pool.length];
  }
  const r3 = pool[crypto.randomInt(0, pool.length)];
  return [r1, r2, r3];
}

function rollServerSlotOutcome(): {
  outcome: RouletteOutcomeType;
  reels: [SlotSymbolId, SlotSymbolId, SlotSymbolId];
  bonusHalfCreditsDelta: number;
  bonusCreditsAwarded: number;
  prizeLabel: string | null;
} {
  // Distribución exacta sobre 10,000 tiros (1.0 crédito por tiro):
  // Premios físicos a elegir por el cliente en canje manual:
  // - 0.40% (40/10,000): 3× BOTE -> Bote 100ml a elegir Gratis
  // - 0.10% (10/10,000): 3× ESENCIA -> Esencia 1 Oz a elegir Gratis (0.50% total botes+esencias, 4:1 botes)
  // - 6.75% (675/10,000): 3× STICKER -> Sticker a elegir Gratis (-10% relativo sobre el 7.50% anterior)
  // Bonos de créditos ("apenas frecuentes", normalmente +0.5 o +1, máximo con esfuerzo +5 créditos):
  // - 0.20% (20/10,000): 3× KIT_GOLD -> Bono Máximo +5.0 Créditos
  // - 1.00% (100/10,000): ALCOHOL + ALCOHOL + KIT_GOLD -> Bono +2.0 Créditos
  // - 5.00% (500/10,000): 3× ALCOHOL -> Bono +1.0 Crédito
  // - 8.50% (850/10,000): 3× DROP -> Bono +0.5 Créditos
  // - 78.05% (7,805/10,000): Sin premio
  const roll = crypto.randomInt(0, 10000);

  if (roll < 40) {
    return {
      outcome: 'BOTTLE',
      reels: ['BOTTLE', 'BOTTLE', 'BOTTLE'],
      bonusHalfCreditsDelta: 0,
      bonusCreditsAwarded: 0,
      prizeLabel: getPrizeDisplayMeta('BOTTLE').title,
    };
  }
  if (roll < 50) {
    return {
      outcome: 'ESSENCE',
      reels: ['ESSENCE', 'ESSENCE', 'ESSENCE'],
      bonusHalfCreditsDelta: 0,
      bonusCreditsAwarded: 0,
      prizeLabel: getPrizeDisplayMeta('ESSENCE').title,
    };
  }
  if (roll < 725) {
    return {
      outcome: 'STICKER',
      reels: ['STICKER', 'STICKER', 'STICKER'],
      bonusHalfCreditsDelta: 0,
      bonusCreditsAwarded: 0,
      prizeLabel: getPrizeDisplayMeta('STICKER').title,
    };
  }
  if (roll < 745) {
    return {
      outcome: 'BONUS_5',
      reels: ['KIT_GOLD', 'KIT_GOLD', 'KIT_GOLD'],
      bonusHalfCreditsDelta: 10,
      bonusCreditsAwarded: 5.0,
      prizeLabel: 'Bono Máximo +5 Créditos',
    };
  }
  if (roll < 845) {
    return {
      outcome: 'BONUS_2',
      reels: ['ALCOHOL', 'ALCOHOL', 'KIT_GOLD'],
      bonusHalfCreditsDelta: 4,
      bonusCreditsAwarded: 2.0,
      prizeLabel: 'Bono +2 Créditos',
    };
  }
  if (roll < 1345) {
    return {
      outcome: 'BONUS_1',
      reels: ['ALCOHOL', 'ALCOHOL', 'ALCOHOL'],
      bonusHalfCreditsDelta: 2,
      bonusCreditsAwarded: 1.0,
      prizeLabel: 'Bono +1 Crédito',
    };
  }
  if (roll < 2195) {
    return {
      outcome: 'BONUS_0_5',
      reels: ['DROP', 'DROP', 'DROP'],
      bonusHalfCreditsDelta: 1,
      bonusCreditsAwarded: 0.5,
      prizeLabel: 'Bono +0.5 Créditos',
    };
  }

  return {
    outcome: 'NONE',
    reels: generateNonWinningReels(),
    bonusHalfCreditsDelta: 0,
    bonusCreditsAwarded: 0,
    prizeLabel: null,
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
      // Ignorar si no hay órdenes sin vincular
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

  let pendingConfirmationCredits = 0;

  for (const ord of orders) {
    const baseDollars = Number(ord.subtotal) > 0 ? Number(ord.subtotal) : Number(ord.total || 0);
    const credits = Math.floor(baseDollars);
    if (credits < 1) continue;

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
        spinsGranted: credits,
      });
    } else if (ord.paymentMethod !== 'CARD') {
      pendingConfirmationCredits += credits;
    }
  }

  if (eligibleToGrant.length > 0) {
    await prisma.rouletteOrderGrant.createMany({
      data: eligibleToGrant,
      skipDuplicates: true,
    });
  }

  return { pendingConfirmationCredits };
}

export async function GET(request: Request) {
  try {
    const customer = await getAuthenticatedCustomer(request);
    if (!customer) {
      return NextResponse.json(
        { success: false, requiresAuth: true, error: 'Debes iniciar sesión para ver tus créditos.' },
        { status: 401 }
      );
    }

    const { pendingConfirmationCredits } = await syncCustomerOrderGrants(customer);

    const [grants, wonPrizes] = await Promise.all([
      prisma.rouletteOrderGrant.findMany({
        where: { customerId: customer.id },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.rouletteSpin.findMany({
        where: {
          customerId: customer.id,
          outcome: { in: PHYSICAL_PRIZE_OUTCOMES },
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const purchasedHalf = grants.reduce((sum, g) => sum + g.spinsGranted * 2, 0);
    const bonusHalf = grants.reduce((sum, g) => sum + (g.bonusHalfCredits || 0), 0);
    const totalSpinsPlayed = grants.reduce((sum, g) => sum + g.spinsUsed, 0);
    const spentHalf = totalSpinsPlayed * 2;
    const availableHalf = Math.max(0, purchasedHalf + bonusHalf - spentHalf);

    return NextResponse.json({
      success: true,
      customer: {
        id: customer.id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
      },
      balance: {
        purchasedCredits: purchasedHalf / 2,
        bonusCredits: bonusHalf / 2,
        totalSpinsPlayed,
        availableCredits: availableHalf / 2,
        playableSpins: Math.floor(availableHalf / 2),
        pendingConfirmationCredits,
      },
      grants: grants.map((g) => {
        const gEarnedHalf = g.spinsGranted * 2 + (g.bonusHalfCredits || 0);
        const gRemHalf = Math.max(0, gEarnedHalf - g.spinsUsed * 2);
        return {
          id: g.id,
          orderNumber: g.orderNumber,
          orderAmount: Number(g.orderAmount),
          creditsGranted: g.spinsGranted,
          bonusCredits: (g.bonusHalfCredits || 0) / 2,
          spinsUsed: g.spinsUsed,
          remainingCredits: gRemHalf / 2,
          createdAt: g.createdAt.toISOString(),
        };
      }),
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
      { success: false, error: 'No se pudo consultar el saldo de créditos.' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const authHeader = request.headers.get('authorization') || '';
    const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.substring(7).trim() : null;
    const tokenPayload = verifyCustomerToken(bearerToken);
    if (!tokenPayload?.customerId) {
      return NextResponse.json(
        { success: false, requiresAuth: true, error: 'Inicia sesión para jugar con tus créditos.' },
        { status: 401 }
      );
    }

    const customerId = tokenPayload.customerId;
    const customerEmail = tokenPayload.email || null;
    const fallbackName = customerEmail ? customerEmail.split('@')[0] : 'Cliente Aromaniak';

    // 1 solo round-trip atómico en PostgreSQL (CTE con FOR UPDATE + UPDATE + INSERT) para latencia mínima
    const executeAtomicSpin = async () => {
      const roll = rollServerSlotOutcome();
      const isPhysicalPrize = isPhysicalPrizeOutcome(roll.outcome);
      const claimCode = isPhysicalPrize ? generateClaimCode() : null;
      const claimStatus = isPhysicalPrize ? 'PENDIENTE' : 'NONE';
      const spinId = `rms_${crypto.randomBytes(10).toString('hex')}`;

      const rows = await prisma.$queryRaw<
        Array<{
          spinId: string;
          orderNumber: string;
          customerName: string;
          createdAt: Date;
          purchasedHalf: number;
          bonusHalfAfter: number;
          totalSpinsAfter: number;
          availableHalfAfter: number;
        }>
      >`
        WITH customer_grants AS (
          SELECT "id", "orderNumber", "spinsGranted", "spinsUsed", "bonusHalfCredits", "createdAt"
          FROM "roulette_order_grants"
          WHERE "customerId" = ${customerId}
          ORDER BY "createdAt" ASC, "id" ASC
          FOR UPDATE
        ),
        totals AS (
          SELECT
            COALESCE(SUM("spinsGranted" * 2), 0)::int AS purchased_half,
            COALESCE(SUM("bonusHalfCredits"), 0)::int AS bonus_half,
            COALESCE(SUM("spinsUsed" * 2), 0)::int AS spent_half,
            COALESCE(SUM("spinsUsed"), 0)::int AS total_spins
          FROM customer_grants
        ),
        target AS (
          SELECT g."id", g."orderNumber", g."spinsUsed"
          FROM customer_grants g, totals t
          WHERE (t.purchased_half + t.bonus_half - t.spent_half) >= 2
          ORDER BY
            CASE WHEN (g."spinsGranted" * 2 + g."bonusHalfCredits" - g."spinsUsed" * 2) >= 2 THEN 0 ELSE 1 END ASC,
            g."createdAt" ASC,
            g."id" ASC
          LIMIT 1
        ),
        updated_grant AS (
          UPDATE "roulette_order_grants" rg
          SET
            "spinsUsed" = rg."spinsUsed" + 1,
            "bonusHalfCredits" = rg."bonusHalfCredits" + ${roll.bonusHalfCreditsDelta}::int,
            "updatedAt" = NOW()
          FROM target tg
          WHERE rg."id" = tg."id"
          RETURNING rg."id", rg."orderNumber", rg."spinsUsed" AS new_spin_index
        ),
        inserted_spin AS (
          INSERT INTO "roulette_spins" (
            "id", "grantId", "spinIndex", "customerId", "customerName", "customerEmail",
            "customerPhone", "orderNumber", "outcome", "prizeLabel", "bonusAwarded",
            "claimCode", "claimStatus", "createdAt"
          )
          SELECT
            ${spinId}::text,
            ug."id",
            ug.new_spin_index,
            ${customerId}::text,
            COALESCE((SELECT c."name" FROM "Customer" c WHERE c."id" = ${customerId} LIMIT 1), ${fallbackName}::text),
            ${customerEmail}::text,
            (SELECT c."phone" FROM "Customer" c WHERE c."id" = ${customerId} LIMIT 1),
            ug."orderNumber",
            ${roll.outcome}::text,
            ${roll.prizeLabel}::text,
            ${roll.bonusCreditsAwarded}::numeric,
            ${claimCode}::text,
            ${claimStatus}::text,
            NOW()
          FROM updated_grant ug
          RETURNING "id", "orderNumber", "customerName", "createdAt"
        )
        SELECT
          ins."id" AS "spinId",
          ins."orderNumber",
          ins."customerName",
          ins."createdAt",
          t.purchased_half AS "purchasedHalf",
          (t.bonus_half + ${roll.bonusHalfCreditsDelta}::int)::int AS "bonusHalfAfter",
          (t.total_spins + 1)::int AS "totalSpinsAfter",
          (t.purchased_half + t.bonus_half - t.spent_half - 2 + ${roll.bonusHalfCreditsDelta}::int)::int AS "availableHalfAfter"
        FROM inserted_spin ins, totals t
      `;

      if (!rows || rows.length === 0) {
        throw new Error('NO_CREDITS_AVAILABLE');
      }

      const row = rows[0];
      return {
        spin: {
          id: row.spinId,
          outcome: roll.outcome,
          prizeLabel: roll.prizeLabel,
          claimCode,
          claimStatus,
          orderNumber: row.orderNumber,
          customerName: row.customerName,
          createdAt: new Date(row.createdAt),
        },
        reels: roll.reels,
        isPhysicalPrize,
        bonusCreditsAwarded: roll.bonusCreditsAwarded,
        purchasedCredits: Number(row.purchasedHalf) / 2,
        bonusCreditsTotal: Number(row.bonusHalfAfter) / 2,
        totalSpinsPlayed: Number(row.totalSpinsAfter),
        availableCredits: Math.max(0, Number(row.availableHalfAfter) / 2),
        playableSpins: Math.max(0, Math.floor(Number(row.availableHalfAfter) / 2)),
      };
    };

    let spinResult;
    try {
      spinResult = await executeAtomicSpin();
    } catch (err: any) {
      if (err?.message === 'NO_CREDITS_AVAILABLE') {
        await syncCustomerOrderGrants({ id: customerId, email: customerEmail });
        spinResult = await executeAtomicSpin();
      } else {
        throw err;
      }
    }

    return NextResponse.json({
      success: true,
      result: {
        spinId: spinResult.spin.id,
        outcome: spinResult.spin.outcome as RouletteOutcomeType,
        reels: spinResult.reels,
        isPhysicalPrize: spinResult.isPhysicalPrize,
        bonusCreditsAwarded: spinResult.bonusCreditsAwarded,
        prizeLabel: spinResult.spin.prizeLabel,
        claimCode: spinResult.spin.claimCode,
        claimStatus: spinResult.spin.claimStatus,
        orderNumber: spinResult.spin.orderNumber,
        customerName: spinResult.spin.customerName,
        createdAt: spinResult.spin.createdAt.toISOString(),
      },
      balance: {
        purchasedCredits: spinResult.purchasedCredits,
        bonusCredits: spinResult.bonusCreditsTotal,
        totalSpinsPlayed: spinResult.totalSpinsPlayed,
        availableCredits: spinResult.availableCredits,
        playableSpins: spinResult.playableSpins,
      },
    });
  } catch (error: any) {
    if (error?.message === 'NO_CREDITS_AVAILABLE') {
      return NextResponse.json(
        {
          success: false,
          code: 'NO_CREDITS_AVAILABLE',
          error: 'Necesitas al menos 1.0 crédito para tirar. Por cada $1 de compra en tienda online recibes 1 crédito.',
        },
        { status: 400 }
      );
    }
    if (error?.message === 'SPIN_CONFLICT') {
      return NextResponse.json(
        {
          success: false,
          code: 'SPIN_CONFLICT',
          error: 'Esa tirada ya fue procesada. Intenta nuevamente.',
        },
        { status: 409 }
      );
    }

    console.error('Error en POST /api/ruleta:', error);
    return NextResponse.json(
      { success: false, error: 'Ocurrió un error al procesar la tirada.' },
      { status: 500 }
    );
  }
}
