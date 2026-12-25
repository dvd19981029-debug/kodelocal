// src/lib/ruletaManiaka.ts
// Configuración compartida de segmentos y tipos de premios para Ruleta Maniaka

export type RouletteOutcomeType = 'NONE' | 'STICKER' | 'BOTTLE' | 'ESSENCE';

export interface RouletteWheelSegment {
  index: number;
  outcome: RouletteOutcomeType;
  shortTitle: string;
  subLabel: string;
  bgHex: string;
  textHex: string;
  accentHex: string;
}

// 8 casillas visuales balanceadas (el resultado real se sortea exclusivamente en el servidor)
export const RULETA_WHEEL_SEGMENTS: RouletteWheelSegment[] = [
  {
    index: 0,
    outcome: 'NONE',
    shortTitle: 'Sigue',
    subLabel: 'intentando',
    bgHex: '#FAF7F0',
    textHex: '#334155',
    accentHex: '#CBD5E1',
  },
  {
    index: 1,
    outcome: 'STICKER',
    shortTitle: 'Sticker',
    subLabel: 'Gratis',
    bgHex: '#312E81',
    textHex: '#FFFFFF',
    accentHex: '#A5B4FC',
  },
  {
    index: 2,
    outcome: 'NONE',
    shortTitle: 'Casi',
    subLabel: 'lo logras',
    bgHex: '#F3EFE6',
    textHex: '#334155',
    accentHex: '#CBD5E1',
  },
  {
    index: 3,
    outcome: 'BOTTLE',
    shortTitle: 'Bote 100ml',
    subLabel: 'Gratis',
    bgHex: '#065F46',
    textHex: '#FEF3C7',
    accentHex: '#FCD34D',
  },
  {
    index: 4,
    outcome: 'NONE',
    shortTitle: 'Sigue',
    subLabel: 'intentando',
    bgHex: '#FAF7F0',
    textHex: '#334155',
    accentHex: '#CBD5E1',
  },
  {
    index: 5,
    outcome: 'STICKER',
    shortTitle: 'Sticker',
    subLabel: 'Gratis',
    bgHex: '#4338CA',
    textHex: '#FFFFFF',
    accentHex: '#C7D2FE',
  },
  {
    index: 6,
    outcome: 'NONE',
    shortTitle: 'Sin premio',
    subLabel: 'esta vez',
    bgHex: '#F3EFE6',
    textHex: '#334155',
    accentHex: '#CBD5E1',
  },
  {
    index: 7,
    outcome: 'ESSENCE',
    shortTitle: 'Esencia 1 Oz',
    subLabel: 'Gratis',
    bgHex: '#78350F',
    textHex: '#FEF3C7',
    accentHex: '#FBBF24',
  },
];

// Inicio de acreditación de compras online para Ruleta Maniaka (sin retroactivos antiguos)
export const RULETA_PROMO_START_DATE = new Date('2026-12-25T00:00:00-06:00');

export const AROMANIAK_STORE_WHATSAPP = '50360437496';

export function getPrizeDisplayMeta(outcome: RouletteOutcomeType): {
  title: string;
  voucherHeadline: string;
  badgeLabel: string;
} {
  switch (outcome) {
    case 'BOTTLE':
      return {
        title: 'Bote de Perfume 100ml Gratis',
        voucherHeadline: 'BOTE DE PERFUME 100 ML GRATIS',
        badgeLabel: 'Bote 100ml',
      };
    case 'ESSENCE':
      return {
        title: 'Esencia de 1 Onza Gratis',
        voucherHeadline: 'ESENCIA DE 1 ONZA GRATIS',
        badgeLabel: 'Esencia 1 Oz',
      };
    case 'STICKER':
      return {
        title: 'Sticker Aromaniak Gratis',
        voucherHeadline: 'STICKER AROMANIAK GRATIS',
        badgeLabel: 'Sticker',
      };
    default:
      return {
        title: 'Sin premio',
        voucherHeadline: 'SIN PREMIO',
        badgeLabel: 'Sin premio',
      };
  }
}
