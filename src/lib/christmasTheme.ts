// Temática Navideña y Promoción de Navidad en "Arma tu propio perfume" (Exclusivo Ecommerce)
// Se desactiva automáticamente el 1 de enero de 2027 (o cambiando los flags a false).

export const CHRISTMAS_THEME_ENABLED = false;
export const CHRISTMAS_THEME_END_ISO = '2026-12-31T23:59:59.999-06:00';
export const CHRISTMAS_THEME_END_TIMESTAMP = new Date(CHRISTMAS_THEME_END_ISO).getTime();

// Promoción Navideña exclusiva en Ecommerce para "Arma tu propio perfume" (100 ml):
// - Kit Normal (1 Oz): $9.00 (antes $10.00)
// - Kit PLUS (1.5 Oz): $11.00 (base $9.00 + $2.00 extra shot, antes $13.00)
// - Aplica únicamente a esencias cuyo precio normal por onza es $3.75; las más caras (> $3.75) quedan a precio normal.
export const CHRISTMAS_KIT_PROMO_ENABLED = false;
export const CHRISTMAS_KIT_BASE_PRICE = 9.00;
export const CHRISTMAS_KIT_ORIGINAL_BASE_PRICE = 10.00;
export const CHRISTMAS_KIT_EXTRASHOT_ADDON = 2.00;
export const CHRISTMAS_KIT_PLUS_TOTAL_PRICE = 11.00;
export const CHRISTMAS_KIT_ORIGINAL_PLUS_TOTAL_PRICE = 13.00;

// Promoción Navideña exclusiva en Ecommerce para Esencias por Onza:
// - 1 Onza: $3.50 (antes $3.75) únicamente en esencias cuyo precio normal es $3.75.
// - Las esencias con precio mayor a $3.75 mantienen su precio normal.
// - Media Onza mantiene su precio normal.
export const CHRISTMAS_ESSENCE_PROMO_ENABLED = false;
export const CHRISTMAS_ESSENCE_PROMO_PRICE_1OZ = 3.50;
export const CHRISTMAS_ESSENCE_ORIGINAL_PRICE_1OZ = 3.75;

export function isChristmasThemeActive(nowMs: number = Date.now()): boolean {
  if (!CHRISTMAS_THEME_ENABLED) return false;
  return nowMs <= CHRISTMAS_THEME_END_TIMESTAMP;
}

export function isChristmasKitPromoActive(nowMs: number = Date.now()): boolean {
  if (!CHRISTMAS_KIT_PROMO_ENABLED) return false;
  return isChristmasThemeActive(nowMs);
}

export function isChristmasEssencePromoActive(nowMs: number = Date.now()): boolean {
  if (!CHRISTMAS_ESSENCE_PROMO_ENABLED) return false;
  return isChristmasThemeActive(nowMs);
}

export function isChristmasEssencePromoProduct(
  product?: {
    id?: string | null;
    name?: string | null;
    category?: string | { name?: string | null } | null;
    unit?: string | null;
    price?: number | string | null;
  } | null,
  nowMs: number = Date.now()
): boolean {
  if (!isChristmasEssencePromoActive(nowMs) || !product) return false;
  const priceNum = Number(product.price ?? 0);
  if (!(priceNum >= CHRISTMAS_ESSENCE_PROMO_PRICE_1OZ && priceNum <= CHRISTMAS_ESSENCE_ORIGINAL_PRICE_1OZ + 0.005)) {
    return false;
  }
  return isChristmasKitEligibleEssence(product, nowMs);
}

export function isChristmasKitEligibleEssence(
  product?: {
    id?: string | null;
    name?: string | null;
    category?: string | { name?: string | null } | null;
    unit?: string | null;
    price?: number | string | null;
  } | null,
  nowMs: number = Date.now()
): boolean {
  if (!isChristmasKitPromoActive(nowMs) || !product) return false;

  const rawCat =
    typeof product.category === 'string'
      ? product.category
      : product.category?.name || '';
  const catLower = String(rawCat || '').trim().toLowerCase();
  const unitLower = String(product.unit || '').trim().toLowerCase();
  const nameLower = String(product.name || '').trim().toLowerCase();
  const idLower = String(product.id || '').trim().toLowerCase();

  if (
    nameLower.includes('litro') ||
    nameLower.includes('alcohol') ||
    idLower.startsWith('sticker-') ||
    idLower.startsWith('bote-') ||
    catLower === 'botes' ||
    catLower === 'stickers' ||
    catLower === 'insumos y materia prima' ||
    catLower === 'logística'
  ) {
    return false;
  }

  const isEssence =
    catLower === 'esencias para perfume' ||
    catLower === 'esencias & fragancias' ||
    unitLower === 'onza' ||
    idLower.startsWith('esencia-');

  if (!isEssence) return false;

  // Solo aplican las esencias de precio estándar ($3.75/oz). Las más caras ($4.00, $4.25, $4.50, $6.00) quedan a precio normal.
  const priceNum = Number(product.price ?? 3.75);
  return priceNum > 0 && priceNum <= 3.75 + 0.005;
}
