import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { prisma } from '@/lib/prisma';
import {
  createCustomerToken,
  verifyCustomerToken,
  verifyGoogleHandoffToken,
  hashPasswordSecure,
  verifyPasswordSecure,
  createPasswordResetChallenge,
  verifyPasswordResetChallenge,
} from '@/lib/customerAuthToken';
import { sendPasswordResetEmail } from '@/lib/orderEmailService';
import { checkRateLimit } from '@/lib/rateLimit';
import { sanitizeText, sanitizeEmail, sanitizePhone, sanitizeDocument } from '@/lib/sanitize';
import { supabase } from '@/lib/supabaseClient';
import { resolveGiroMH, formatGiroOption } from '@/lib/svGirosCat019';
import {
  buildCustomerLookupOrConditions,
  consolidateCustomerDiscounts,
  isGenericDocument,
  isGenericEmail,
} from '@/lib/customerDiscounts';

export const dynamic = 'force-dynamic';

function formatAuthCustomerResponse(customer: any, authProvider: 'google' | 'credentials', sessionToken: string) {
  const resolvedGiro = resolveGiroMH(customer.activityDesc, customer.activityCode);
  return {
    id: customer.id,
    name: customer.name,
    email: customer.email || '',
    phone: customer.phone || '',
    documentType: customer.documentType || (customer.nrc ? 'NIT' : 'DUI'),
    documentNum: customer.documentNum || '',
    department: customer.department || 'San Salvador',
    municipality: customer.municipality === 'San Salvador Centro' ? 'San Salvador' : (customer.municipality || 'San Salvador'),
    address: customer.address || '',
    nrc: customer.nrc || '',
    businessName: customer.businessName || customer.tradeName || '',
    activityCode: resolvedGiro?.code || customer.activityCode || '',
    activityDesc: resolvedGiro ? formatGiroOption(resolvedGiro) : (customer.activityDesc || ''),
    avatarUrl: customer.avatarUrl || '',
    authProvider,
    tierId: customer.tierId || null,
    tier: customer.tier || null,
    customDiscountPct: customer.customDiscountPct || null,
    bottleTierId: customer.bottleTierId || null,
    bottleTier: customer.bottleTier || null,
    bottleCustomDiscountPct: customer.bottleCustomDiscountPct || null,
    suppliesTierId: customer.suppliesTierId || null,
    suppliesTier: customer.suppliesTier || null,
    suppliesCustomDiscountPct: customer.suppliesCustomDiscountPct || null,
    specialEssencePrice: customer.specialEssencePrice ? Number(customer.specialEssencePrice) : null,
    specialHalfEssencePrice: (customer as any).specialHalfEssencePrice ? Number((customer as any).specialHalfEssencePrice) : null,
    specialBottlePrice: customer.specialBottlePrice ? Number(customer.specialBottlePrice) : null,
    specialKitNormalPrice: (customer as any).specialKitNormalPrice ? Number((customer as any).specialKitNormalPrice) : null,
    specialKitPlusPrice: (customer as any).specialKitPlusPrice ? Number((customer as any).specialKitPlusPrice) : null,
    tradeName: customer.tradeName || customer.businessName || '',
    taxCategory: customer.taxCategory || 'OTRO',
    preferredDoc: customer.preferredDoc || (customer.nrc ? '03' : '01'),
    sessionToken,
  };
}

async function linkCustomerPurchases(customer: any) {
  if (!customer?.id) return;
  try {
    const cleanEmail = customer.email?.trim()?.toLowerCase();
    const cleanDoc = customer.documentNum?.trim();
    const phoneDigits8 = String(customer.phone || '').replace(/\D/g, '').slice(-8);

    // Sincronizar descuentos/tarifas si existe otro registro del mismo cliente (ej. creado en POS por teléfono o DUI)
    const siblingOr = buildCustomerLookupOrConditions({
      email: cleanEmail,
      phone: customer.phone,
      documentNum: cleanDoc,
    });

    if (siblingOr.length > 0) {
      const siblings = await prisma.customer.findMany({
        where: {
          id: { not: customer.id },
          OR: siblingOr,
        },
        include: { tier: true, bottleTier: true, suppliesTier: true },
      });

      if (siblings.length > 0) {
        const consolidated = consolidateCustomerDiscounts(customer, [customer, ...siblings]);
        if (consolidated) {
          const discountPatch: any = {};
          if (!customer.tierId && consolidated.tierId) {
            discountPatch.tierId = consolidated.tierId;
            customer.tierId = consolidated.tierId;
            customer.tier = consolidated.tier;
          }
          if (customer.customDiscountPct == null && consolidated.customDiscountPct != null) {
            discountPatch.customDiscountPct = consolidated.customDiscountPct;
            customer.customDiscountPct = consolidated.customDiscountPct;
          }
          if (!customer.bottleTierId && consolidated.bottleTierId) {
            discountPatch.bottleTierId = consolidated.bottleTierId;
            customer.bottleTierId = consolidated.bottleTierId;
            customer.bottleTier = consolidated.bottleTier;
          }
          if (customer.bottleCustomDiscountPct == null && consolidated.bottleCustomDiscountPct != null) {
            discountPatch.bottleCustomDiscountPct = consolidated.bottleCustomDiscountPct;
            customer.bottleCustomDiscountPct = consolidated.bottleCustomDiscountPct;
          }
          if (!customer.suppliesTierId && consolidated.suppliesTierId) {
            discountPatch.suppliesTierId = consolidated.suppliesTierId;
            customer.suppliesTierId = consolidated.suppliesTierId;
            customer.suppliesTier = consolidated.suppliesTier;
          }
          if (customer.suppliesCustomDiscountPct == null && consolidated.suppliesCustomDiscountPct != null) {
            discountPatch.suppliesCustomDiscountPct = consolidated.suppliesCustomDiscountPct;
            customer.suppliesCustomDiscountPct = consolidated.suppliesCustomDiscountPct;
          }
          if (customer.specialEssencePrice == null && consolidated.specialEssencePrice != null) {
            discountPatch.specialEssencePrice = consolidated.specialEssencePrice;
            customer.specialEssencePrice = consolidated.specialEssencePrice;
          }
          if ((customer as any).specialHalfEssencePrice == null && (consolidated as any).specialHalfEssencePrice != null) {
            discountPatch.specialHalfEssencePrice = (consolidated as any).specialHalfEssencePrice;
            (customer as any).specialHalfEssencePrice = (consolidated as any).specialHalfEssencePrice;
          }
          if (customer.specialBottlePrice == null && consolidated.specialBottlePrice != null) {
            discountPatch.specialBottlePrice = consolidated.specialBottlePrice;
            customer.specialBottlePrice = consolidated.specialBottlePrice;
          }
          if ((customer as any).specialKitNormalPrice == null && (consolidated as any).specialKitNormalPrice != null) {
            discountPatch.specialKitNormalPrice = (consolidated as any).specialKitNormalPrice;
            (customer as any).specialKitNormalPrice = (consolidated as any).specialKitNormalPrice;
          }
          if ((customer as any).specialKitPlusPrice == null && (consolidated as any).specialKitPlusPrice != null) {
            discountPatch.specialKitPlusPrice = (consolidated as any).specialKitPlusPrice;
            (customer as any).specialKitPlusPrice = (consolidated as any).specialKitPlusPrice;
          }
          if (Object.keys(discountPatch).length > 0) {
            await prisma.customer.update({
              where: { id: customer.id },
              data: discountPatch,
            }).catch(() => {});
          }
        }
      }
    }

    if (cleanEmail && cleanEmail.includes('@') && cleanEmail.length >= 6 && !isGenericEmail(cleanEmail)) {
      await prisma.ecommerceOrder.updateMany({
        where: {
          customerId: null,
          customerEmail: { equals: cleanEmail, mode: 'insensitive' },
        },
        data: { customerId: customer.id },
      });

      await prisma.sale.updateMany({
        where: {
          customerId: null,
          OR: [
            { notes: { contains: cleanEmail, mode: 'insensitive' } },
            { dteDocument: { requestJson: { contains: cleanEmail, mode: 'insensitive' } } },
          ],
        },
        data: { customerId: customer.id },
      });
    }

    const docDigits = (cleanDoc || '').replace(/\D/g, '');
    if (cleanDoc && docDigits.length >= 8 && !isGenericDocument(cleanDoc)) {
      await prisma.sale.updateMany({
        where: {
          customerId: null,
          OR: [
            { notes: { contains: cleanDoc } },
            { dteDocument: { requestJson: { contains: cleanDoc } } },
          ],
        },
        data: { customerId: customer.id },
      });
    }
  } catch (err) {
    console.error('Error linking customer purchases:', err);
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { action } = body;

    // ================= RATE LIMITING (SEC-05 / REQ-SEC-01) =================
    if (
      action === 'login' ||
      action === 'register' ||
      action === 'google' ||
      action === 'get_token' ||
      action === 'request_password_reset' ||
      action === 'confirm_password_reset'
    ) {
      const rl = await checkRateLimit(request, {
        keyPrefix: action === 'request_password_reset' ? 'customer_pwd_req' : 'customer_auth',
        maxRequests: action === 'get_token' ? 20 : action === 'request_password_reset' ? 5 : 8,
        windowMs: 60 * 1000,
      });
      if (!rl.allowed) {
        return NextResponse.json(
          {
            success: false,
            error: `Demasiados intentos. Por favor espera ${rl.resetSeconds} segundos antes de reintentar.`,
          },
          {
            status: 429,
            headers: { 'Retry-After': String(rl.resetSeconds) },
          }
        );
      }
    }

    // ================= 1. REGISTRO / LOGIN CON GOOGLE =================
    if (action === 'google') {
      const { name, avatarUrl, accessToken, directGoogleToken } = body;
      const authHeader = request.headers.get('authorization');
      const tokenToVerify = accessToken || (authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : null);

      let normalizedEmail = '';
      let verifiedGoogleId = '';
      let verifiedName = name || 'Cliente Aromaniak';
      let verifiedAvatar = avatarUrl || '';

      if (directGoogleToken) {
        const directPayload = verifyGoogleHandoffToken(directGoogleToken);
        if (!directPayload) {
          return NextResponse.json(
            { success: false, error: 'Sesión de Google inválida o expirada' },
            { status: 401 }
          );
        }
        normalizedEmail = directPayload.email;
        verifiedGoogleId = directPayload.googleId;
        verifiedName = directPayload.name || verifiedName;
        verifiedAvatar = directPayload.avatarUrl || verifiedAvatar;
      } else {
        if (!tokenToVerify) {
          return NextResponse.json(
            { success: false, error: 'Token de autenticación de Google requerido' },
            { status: 401 }
          );
        }

        // Verificar criptográficamente el access_token contra Supabase Auth
        const { data: userData, error: authErr } = await supabase.auth.getUser(tokenToVerify);
        if (authErr || !userData?.user?.email) {
          return NextResponse.json(
            { success: false, error: 'Sesión de Google inválida o expirada' },
            { status: 401 }
          );
        }

        normalizedEmail = userData.user.email.toLowerCase().trim();
        verifiedGoogleId = userData.user.id;
        verifiedName =
          userData.user.user_metadata?.full_name ||
          userData.user.user_metadata?.name ||
          name ||
          'Cliente Aromaniak';
        verifiedAvatar =
          userData.user.user_metadata?.avatar_url ||
          userData.user.user_metadata?.picture ||
          avatarUrl ||
          '';
      }

      // Buscar si el cliente ya existe por email (case-insensitive) o googleId
      let customer = await prisma.customer.findFirst({
        where: {
          OR: [
            { email: { equals: normalizedEmail, mode: 'insensitive' } },
            ...(verifiedGoogleId ? [{ googleId: verifiedGoogleId }] : []),
          ],
        },
        include: { tier: true, bottleTier: true, suppliesTier: true },
      });

      if (customer) {
        customer = await prisma.customer.update({
          where: { id: customer.id },
          include: { tier: true, bottleTier: true, suppliesTier: true },
          data: {
            email: customer.email || normalizedEmail,
            googleId: verifiedGoogleId || customer.googleId,
            avatarUrl: verifiedAvatar || customer.avatarUrl,
            name: customer.name || verifiedName,
          },
        });
      } else {
        customer = await prisma.customer.create({
          data: {
            name: verifiedName,
            email: normalizedEmail,
            googleId: verifiedGoogleId || `google_${Date.now()}`,
            avatarUrl: verifiedAvatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(verifiedName)}`,
            department: 'San Salvador',
            municipality: 'San Salvador',
            documentType: 'DUI',
          },
          include: { tier: true, bottleTier: true, suppliesTier: true },
        });
      }

      await linkCustomerPurchases(customer);

      const sessionToken = createCustomerToken(customer.id, customer.email || '');

      return NextResponse.json({
        success: true,
        sessionToken,
        customer: formatAuthCustomerResponse(customer, 'google', sessionToken),
      });
    }

    // ================= 2. REGISTRO TRADICIONAL CON FORMULARIO =================
    if (action === 'register') {
      const {
        name,
        email,
        password,
        phone,
        department,
        municipality,
        address,
        documentType,
        documentNum,
        nrc,
        businessName,
        activityCode,
        activityDesc,
        preferredDoc,
        isCreditFiscal,
      } = body;

      if (!name || !email || !password) {
        return NextResponse.json(
          { success: false, error: 'Nombre, correo y contraseña son obligatorios' },
          { status: 400 }
        );
      }

      const cleanEmail = sanitizeEmail(email);
      if (!cleanEmail) {
        return NextResponse.json(
          { success: false, error: 'Formato de correo electrónico no válido' },
          { status: 400 }
        );
      }
      const cleanName = sanitizeText(name, 100);
      if (!cleanName) {
        return NextResponse.json(
          { success: false, error: 'Nombre es requerido' },
          { status: 400 }
        );
      }

      const cleanNrc = sanitizeDocument(nrc, 30) || null;
      const cleanDocNum = sanitizeDocument(documentNum, 30) || null;
      const cleanBusinessName = sanitizeText(businessName, 120) || null;
      const resolvedGiro = resolveGiroMH(activityDesc, activityCode);
      const cleanActCode = resolvedGiro?.code || sanitizeText(activityCode, 20) || null;
      const cleanActDesc = resolvedGiro
        ? formatGiroOption(resolvedGiro)
        : (sanitizeText(activityDesc, 200) || null);
      const wantsCCF = Boolean(isCreditFiscal || cleanNrc || preferredDoc === '03');
      const resolvedDocType = wantsCCF ? 'NIT' : (sanitizeText(documentType, 20) || 'DUI');
      const resolvedPrefDoc = wantsCCF ? '03' : (sanitizeText(preferredDoc, 10) || '01');

      // Verificar si ya existe por correo (case-insensitive) o por DUI/NIT si fue creado en tienda sin correo
      let existing = await prisma.customer.findFirst({
        where: { email: { equals: cleanEmail, mode: 'insensitive' } },
        include: { tier: true, bottleTier: true, suppliesTier: true },
      });

      if (!existing && cleanDocNum && cleanDocNum !== '00000000-0') {
        const byDoc = await prisma.customer.findFirst({
          where: {
            documentNum: cleanDocNum,
            email: null,
            passwordHash: null,
            googleId: null,
          },
          include: { tier: true, bottleTier: true, suppliesTier: true },
        });
        if (byDoc) existing = byDoc;
      }

      const passwordHash = hashPasswordSecure(String(password));
      const avatarUrl = `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(cleanName)}`;

      if (existing) {
        if (existing.passwordHash || existing.googleId) {
          return NextResponse.json(
            { success: false, error: 'Ya existe una cuenta con este correo electrónico. Por favor inicia sesión.' },
            { status: 409 }
          );
        } else {
          // El cliente fue creado desde el POS o en pedido previo (sin contraseña). Asociamos su contraseña y datos fiscales a su mismo registro.
          const updatedCustomer = await prisma.customer.update({
            where: { id: existing.id },
            include: { tier: true, bottleTier: true, suppliesTier: true },
            data: {
              email: cleanEmail,
              name: cleanName || existing.name,
              passwordHash,
              avatarUrl: existing.avatarUrl || avatarUrl,
              phone: sanitizePhone(phone) || existing.phone || '',
              department: sanitizeText(department, 50) || existing.department || 'San Salvador',
              municipality: sanitizeText(municipality, 60) || existing.municipality || 'San Salvador',
              address: sanitizeText(address, 255) || existing.address || '',
              documentType: cleanDocNum ? resolvedDocType : (existing.documentType || resolvedDocType),
              documentNum: cleanDocNum || existing.documentNum || '',
              nrc: cleanNrc || existing.nrc || null,
              businessName: cleanBusinessName || existing.businessName || (wantsCCF ? cleanName : null),
              tradeName: cleanBusinessName || existing.tradeName || null,
              activityCode: cleanActCode || existing.activityCode || null,
              activityDesc: cleanActDesc || existing.activityDesc || null,
              preferredDoc: wantsCCF ? '03' : (existing.preferredDoc || resolvedPrefDoc),
            }
          });

          await linkCustomerPurchases(updatedCustomer);
          
          const sessionToken = createCustomerToken(updatedCustomer.id, updatedCustomer.email || '');
          
          return NextResponse.json({
            success: true,
            sessionToken,
            customer: formatAuthCustomerResponse(updatedCustomer, 'credentials', sessionToken),
          });
        }
      }

      const customer = await prisma.customer.create({
        data: {
          name: cleanName,
          email: cleanEmail,
          passwordHash,
          avatarUrl,
          phone: sanitizePhone(phone) || '',
          department: sanitizeText(department, 50) || 'San Salvador',
          municipality: sanitizeText(municipality, 60) || 'San Salvador',
          address: sanitizeText(address, 255) || '',
          documentType: resolvedDocType,
          documentNum: cleanDocNum || '',
          nrc: cleanNrc,
          businessName: cleanBusinessName || (wantsCCF ? cleanName : null),
          tradeName: cleanBusinessName,
          activityCode: cleanActCode,
          activityDesc: cleanActDesc,
          preferredDoc: resolvedPrefDoc,
        },
        include: { tier: true, bottleTier: true, suppliesTier: true },
      });

      await linkCustomerPurchases(customer);

      const sessionToken = createCustomerToken(customer.id, customer.email || '');

      return NextResponse.json({
        success: true,
        sessionToken,
        customer: formatAuthCustomerResponse(customer, 'credentials', sessionToken),
      });
    }

    // ================= 3. INICIO DE SESIÓN CON CORREO Y CONTRASEÑA =================
    if (action === 'login') {
      const { email, password } = body;

      if (!email || !password) {
        return NextResponse.json(
          { success: false, error: 'Correo y contraseña requeridos' },
          { status: 400 }
        );
      }

      const normalizedEmail = email.toLowerCase().trim();

      const customer = await prisma.customer.findFirst({
        where: { email: { equals: normalizedEmail, mode: 'insensitive' } },
        include: { tier: true, bottleTier: true, suppliesTier: true },
      });

      if (!customer) {
        return NextResponse.json(
          { success: false, error: 'No existe una cuenta registrada con este correo' },
          { status: 404 }
        );
      }

      if (customer.passwordHash) {
        const check = verifyPasswordSecure(String(password), customer.passwordHash);
        if (!check.valid) {
          return NextResponse.json(
            { success: false, error: 'Contraseña incorrecta. Verifica tus datos.' },
            { status: 401 }
          );
        }
        if (check.needsRehash) {
          await prisma.customer.update({
            where: { id: customer.id },
            data: { passwordHash: hashPasswordSecure(String(password)) },
          }).catch(() => {});
        }
      } else if (customer.googleId) {
        return NextResponse.json(
          { 
            success: false, 
            error: 'Esta cuenta fue creada con Google. Por favor haz clic en "Continuar con Google".' 
          },
          { status: 400 }
        );
      } else {
        return NextResponse.json(
          {
            success: false,
            error: 'Tu cuenta fue registrada en tienda física. Crea tu contraseña en la pestaña "Crear Cuenta" usando este mismo correo.',
          },
          { status: 400 }
        );
      }

      await linkCustomerPurchases(customer);

      const sessionToken = createCustomerToken(customer.id, customer.email || '');

      return NextResponse.json({
        success: true,
        sessionToken,
        customer: formatAuthCustomerResponse(customer, 'credentials', sessionToken),
      });
    }

    // ================= 4. ACTUALIZAR PERFIL / FACTURACIÓN =================
    if (action === 'update_profile') {
      const { 
        customerId, 
        name, 
        phone, 
        documentType, 
        documentNum, 
        department, 
        municipality, 
        address,
        nrc,
        businessName,
        activityCode,
        activityDesc,
        preferredDoc,
      } = body;

      if (!customerId) {
        return NextResponse.json(
          { success: false, error: 'ID de cliente requerido' },
          { status: 400 }
        );
      }

      // Proteger contra IDOR: validar que quien edita sea el titular del token
      const authHeader = request.headers.get('authorization');
      const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : (body.sessionToken || null);
      const verified = verifyCustomerToken(token);

      if (!verified || verified.customerId !== customerId) {
        return NextResponse.json(
          { success: false, error: 'No autorizado: se requiere sesión activa del titular de la cuenta.' },
          { status: 403 }
        );
      }

      const resolvedGiro = (activityDesc !== undefined || activityCode !== undefined)
        ? resolveGiroMH(activityDesc, activityCode)
        : null;
      const cleanNrcVal = nrc !== undefined ? (sanitizeDocument(nrc, 30) || '') : undefined;
      const cleanBizVal = businessName !== undefined ? sanitizeText(businessName, 120) : undefined;

      const updated = await prisma.customer.update({
        where: { id: customerId },
        include: { tier: true, bottleTier: true, suppliesTier: true },
        data: {
          ...(name !== undefined ? { name: sanitizeText(name, 100) } : {}),
          ...(phone !== undefined ? { phone: sanitizePhone(phone) || '' } : {}),
          ...(documentType !== undefined ? { documentType: sanitizeText(documentType, 20) } : {}),
          ...(documentNum !== undefined ? { documentNum: sanitizeDocument(documentNum, 30) || '' } : {}),
          ...(department !== undefined ? { department: sanitizeText(department, 50) } : {}),
          ...(municipality !== undefined ? { municipality: sanitizeText(municipality, 60) } : {}),
          ...(address !== undefined ? { address: sanitizeText(address, 255) } : {}),
          ...(cleanNrcVal !== undefined ? { nrc: cleanNrcVal || null } : {}),
          ...(cleanBizVal !== undefined ? { businessName: cleanBizVal || null, tradeName: cleanBizVal || null } : {}),
          ...(activityDesc !== undefined || activityCode !== undefined
            ? {
                activityCode: resolvedGiro?.code || (activityCode ? sanitizeText(activityCode, 20) : null),
                activityDesc: resolvedGiro ? formatGiroOption(resolvedGiro) : (activityDesc ? sanitizeText(activityDesc, 200) : null),
              }
            : {}),
          ...(preferredDoc !== undefined
            ? { preferredDoc: sanitizeText(preferredDoc, 10) }
            : cleanNrcVal !== undefined
            ? { preferredDoc: cleanNrcVal ? '03' : '01' }
            : {}),
        },
      });

      await linkCustomerPurchases(updated);

      const sessionToken = createCustomerToken(updated.id, updated.email || '');

      return NextResponse.json({
        success: true,
        sessionToken,
        customer: formatAuthCustomerResponse(updated, updated.googleId ? 'google' : 'credentials', sessionToken),
      });
    }

    // ================= 5. REFRESCAR / OBTENER TOKEN DE SESIÓN =================
    if (action === 'get_token') {
      const { customerId, email, phone } = body;
      if (!customerId && !email) {
        return NextResponse.json({ success: false, error: 'Datos insuficientes' }, { status: 400 });
      }

      const authHeader = request.headers.get('authorization');
      const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : (body.sessionToken || null);
      const verified = verifyCustomerToken(token);

      const existing = await prisma.customer.findFirst({
        where: { id: customerId },
        include: { tier: true, bottleTier: true, suppliesTier: true },
      });

      if (!existing) {
        return NextResponse.json({ success: false, error: 'Cliente no encontrado' }, { status: 404 });
      }

      const emailMatches =
        email &&
        existing.email &&
        existing.email.trim().toLowerCase() === String(email).trim().toLowerCase();
      const phoneDigits8 = String(phone || '').replace(/\D/g, '').slice(-8);
      const existingPhone8 = String(existing.phone || '').replace(/\D/g, '').slice(-8);
      const phoneMatches = phoneDigits8.length === 8 && phoneDigits8 === existingPhone8;

      if ((!verified || verified.customerId !== customerId) && !emailMatches && !phoneMatches) {
        return NextResponse.json(
          { success: false, error: 'Sesión inválida o expirada. Por favor inicia sesión nuevamente.' },
          { status: 401 }
        );
      }

      await linkCustomerPurchases(existing);

      const sessionToken = createCustomerToken(existing.id, existing.email || '');
      return NextResponse.json({
        success: true,
        sessionToken,
        customer: formatAuthCustomerResponse(existing, existing.googleId ? 'google' : 'credentials', sessionToken),
      });
    }

    // ================= 6. SOLICITAR CÓDIGO DE RECUPERACIÓN DE CONTRASEÑA =================
    if (action === 'request_password_reset') {
      const cleanEmail = sanitizeEmail(body.email);
      if (!cleanEmail) {
        return NextResponse.json(
          { success: false, error: 'Ingresa un correo electrónico válido.' },
          { status: 400 }
        );
      }

      const customer = await prisma.customer.findFirst({
        where: { email: { equals: cleanEmail, mode: 'insensitive' } },
      });

      if (!customer) {
        return NextResponse.json(
          {
            success: false,
            error: 'No encontramos ninguna cuenta registrada con ese correo electrónico.',
          },
          { status: 404 }
        );
      }

      const code = String(crypto.randomInt(100000, 1000000));
      const resetToken = createPasswordResetChallenge({
        customerId: customer.id,
        email: cleanEmail,
        code,
        currentPasswordHash: customer.passwordHash,
      });

      const emailSent = await sendPasswordResetEmail({
        customerName: customer.name || 'Cliente Aromaniak',
        customerEmail: cleanEmail,
        code,
      });

      if (!emailSent) {
        return NextResponse.json(
          {
            success: false,
            error: 'No se pudo enviar el correo en este momento. Intenta nuevamente en unos segundos.',
          },
          { status: 502 }
        );
      }

      return NextResponse.json({
        success: true,
        resetToken,
        message: `Enviamos un código de 6 dígitos a ${cleanEmail}. Revisa tu bandeja de entrada o spam.`,
      });
    }

    // ================= 7. CONFIRMAR CÓDIGO Y ESTABLECER NUEVA CONTRASEÑA =================
    if (action === 'confirm_password_reset') {
      const cleanEmail = sanitizeEmail(body.email);
      const cleanCode = String(body.code || '').replace(/\D/g, '').trim();
      const newPassword = String(body.newPassword || '');
      const resetToken = String(body.resetToken || '').trim();

      if (!cleanEmail || !cleanCode || cleanCode.length !== 6 || !resetToken) {
        return NextResponse.json(
          { success: false, error: 'Ingresa el código de 6 dígitos enviado a tu correo.' },
          { status: 400 }
        );
      }

      if (newPassword.length < 6) {
        return NextResponse.json(
          { success: false, error: 'La nueva contraseña debe tener al menos 6 caracteres.' },
          { status: 400 }
        );
      }

      const customer = await prisma.customer.findFirst({
        where: { email: { equals: cleanEmail, mode: 'insensitive' } },
        include: { tier: true, bottleTier: true, suppliesTier: true },
      });

      if (!customer) {
        return NextResponse.json(
          { success: false, error: 'Cuenta no encontrada.' },
          { status: 404 }
        );
      }

      const check = verifyPasswordResetChallenge({
        resetToken,
        email: cleanEmail,
        code: cleanCode,
        currentPasswordHash: customer.passwordHash,
      });

      if (!check.valid || check.customerId !== customer.id) {
        return NextResponse.json(
          { success: false, error: check.error || 'Código inválido o expirado.' },
          { status: 401 }
        );
      }

      const newPasswordHash = hashPasswordSecure(newPassword);
      const updatedCustomer = await prisma.customer.update({
        where: { id: customer.id },
        include: { tier: true, bottleTier: true, suppliesTier: true },
        data: {
          passwordHash: newPasswordHash,
        },
      });

      await linkCustomerPurchases(updatedCustomer);

      const sessionToken = createCustomerToken(updatedCustomer.id, updatedCustomer.email || '');
      return NextResponse.json({
        success: true,
        sessionToken,
        customer: formatAuthCustomerResponse(updatedCustomer, 'credentials', sessionToken),
      });
    }

    return NextResponse.json({ success: false, error: 'Acción no válida' }, { status: 400 });
  } catch (error: any) {
    console.error('Customer Auth Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Error en el servidor de autenticación' },
      { status: 500 }
    );
  }
}
