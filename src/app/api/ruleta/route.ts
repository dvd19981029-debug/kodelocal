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
  // - 7.50% (750/10,000): 3× STICKER -> Sticker a elegir Gratis
  // Bonos de créditos ("apenas frecuentes", normalmente +0.5 o +1, máximo con esfuerzo +5 créditos):
  // - 0.20% (20/10,000): 3× KIT_GOLD -> Bono Máximo +5.0 Créditos
  // - 1.00% (100/10,000): ALCOHOL + ALCOHOL + KIT_GOLD -> Bono +2.0 Créditos
  // - 5.00% (500/10,000): 3× ALCOHOL -> Bono +1.0 Crédito
  // - 8.50% (850/10,000): 3× DROP -> Bono +0.5 Créditos
  // - 77.30% (7,730/10,000): Sin premio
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
  if (roll < 800) {
    return {
      outcome: 'STICKER',
      reels: ['STICKER', 'STICKER', 'STICKER'],
      bonusHalfCreditsDelta: 0,
      bonusCreditsAwarded: 0,
      prizeLabel: getPrizeDisplayMeta('STICKER').title,
    };
  }
  if (roll < 820) {
    return {
      outcome: 'BONUS_5',
      reels: ['KIT_GOLD', 'KIT_GOLD', 'KIT_GOLD'],
      bonusHalfCreditsDelta: 10,
      bonusCreditsAwarded: 5.0,
      prizeLabel: 'Bono Máximo +5 Créditos',
    };
  }
  if (roll < 920) {
    return {
      outcome: 'BONUS_2',
      reels: ['ALCOHOL', 'ALCOHOL', 'KIT_GOLD'],
      bonusHalfCreditsDelta: 4,
      bonusCreditsAwarded: 2.0,
      prizeLabel: 'Bono +2 Créditos',
    };
  }
  if (roll < 1420) {
    return {
      outcome: 'BONUS_1',
      reels: ['ALCOHOL', 'ALCOHOL', 'ALCOHOL'],
      bonusHalfCreditsDelta: 2,
      bonusCreditsAwarded: 1.0,
      prizeLabel: 'Bono +1 Crédito',
    };
  }
  if (roll < 2270) {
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

    // Ejecución rápida en una sola transacción; solo consulta Customer si gana premio físico o necesita sincronizar órdenes
    const runSpinTransaction = async () =>
      prisma.$transaction(async (tx) => {
        const lockedGrants = await tx.$queryRaw<
          Array<{
            id: string;
            orderNumber: string;
            spinsGranted: number;
            spinsUsed: number;
            bonusHalfCredits: number;
          }>
        >`
          SELECT "id", "orderNumber", "spinsGranted", "spinsUsed", "bonusHalfCredits"
          FROM "roulette_order_grants"
          WHERE "customerId" = ${customerId}
          ORDER BY "createdAt" ASC, "id" ASC
          FOR UPDATE
        `;

        if (!lockedGrants || lockedGrants.length === 0) {
          throw new Error('NO_CREDITS_AVAILABLE');
        }

        const purchasedHalf = lockedGrants.reduce((s, g) => s + Number(g.spinsGranted) * 2, 0);
        const bonusHalf = lockedGrants.reduce((s, g) => s + Number(g.bonusHalfCredits || 0), 0);
        const spentHalf = lockedGrants.reduce((s, g) => s + Number(g.spinsUsed) * 2, 0);
        const availableHalfBefore = purchasedHalf + bonusHalf - spentHalf;

        if (availableHalfBefore < 2) {
          throw new Error('NO_CREDITS_AVAILABLE');
        }

        const targetGrant =
          lockedGrants.find(
            (g) => Number(g.spinsGranted) * 2 + Number(g.bonusHalfCredits || 0) - Number(g.spinsUsed) * 2 >= 2
          ) || lockedGrants[lockedGrants.length - 1];

        const nextSpinIndex = Number(targetGrant.spinsUsed) + 1;
        const roll = rollServerSlotOutcome();
        const nextBonusHalf = Number(targetGrant.bonusHalfCredits || 0) + roll.bonusHalfCreditsDelta;

        const updated = await tx.rouletteOrderGrant.updateMany({
          where: {
            id: targetGrant.id,
            spinsUsed: Number(targetGrant.spinsUsed),
          },
          data: {
            spinsUsed: nextSpinIndex,
            bonusHalfCredits: nextBonusHalf,
          },
        });

        if (updated.count !== 1) {
          throw new Error('SPIN_CONFLICT');
        }

        const isPhysicalPrize = isPhysicalPrizeOutcome(roll.outcome);
        let claimCode: string | null = null;
        let resolvedName = customerEmail ? customerEmail.split('@')[0] : 'Cliente Aromaniak';
        let resolvedPhone: string | null = null;

        if (isPhysicalPrize) {
          const custInfo = await tx.customer.findUnique({
            where: { id: customerId },
            select: { name: true, phone: true },
          });
          if (custInfo?.name) resolvedName = custInfo.name;
          if (custInfo?.phone) resolvedPhone = custInfo.phone;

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
            grantId: targetGrant.id,
            spinIndex: nextSpinIndex,
            customerId,
            customerName: resolvedName,
            customerEmail,
            customerPhone: resolvedPhone,
            orderNumber: targetGrant.orderNumber,
            outcome: roll.outcome,
            prizeLabel: roll.prizeLabel,
            bonusAwarded: roll.bonusCreditsAwarded,
            claimCode,
            claimStatus: isPhysicalPrize ? 'PENDIENTE' : 'NONE',
          },
        });

        const availableHalfAfter = availableHalfBefore - 2 + roll.bonusHalfCreditsDelta;
        const totalBonusHalfAfter = bonusHalf + roll.bonusHalfCreditsDelta;
        const totalSpinsAfter = lockedGrants.reduce((s, g) => s + Number(g.spinsUsed), 0) + 1;

        return {
          spin: createdSpin,
          reels: roll.reels,
          isPhysicalPrize,
          bonusCreditsAwarded: roll.bonusCreditsAwarded,
          purchasedCredits: purchasedHalf / 2,
          bonusCreditsTotal: totalBonusHalfAfter / 2,
          totalSpinsPlayed: totalSpinsAfter,
          availableCredits: Math.max(0, availableHalfAfter / 2),
          playableSpins: Math.max(0, Math.floor(availableHalfAfter / 2)),
        };
      });

    let spinResult;
    try {
      spinResult = await runSpinTransaction();
    } catch (err: any) {
      if (err?.message === 'NO_CREDITS_AVAILABLE') {
        await syncCustomerOrderGrants({ id: customerId, email: customerEmail });
        spinResult = await runSpinTransaction();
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
