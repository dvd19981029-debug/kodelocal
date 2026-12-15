// Temática Navideña para el Ecommerce público de Aromaniak
// Se desactiva automáticamente el 1 de enero de 2027 (o cambiando CHRISTMAS_THEME_ENABLED a false).

export const CHRISTMAS_THEME_ENABLED = true;
export const CHRISTMAS_THEME_END_ISO = '2026-12-31T23:59:59.999-06:00';
export const CHRISTMAS_THEME_END_TIMESTAMP = new Date(CHRISTMAS_THEME_END_ISO).getTime();

export function isChristmasThemeActive(nowMs: number = Date.now()): boolean {
  if (!CHRISTMAS_THEME_ENABLED) return false;
  return nowMs <= CHRISTMAS_THEME_END_TIMESTAMP;
}
