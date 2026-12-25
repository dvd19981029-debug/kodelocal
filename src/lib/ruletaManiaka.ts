// src/lib/ruletaManiaka.ts
// Configuración compartida de Slots de Casino Aromaniak (productos, bonos de créditos y premios a elegir)

export type RouletteOutcomeType =
  | 'NONE'
  | 'BONUS_0_5'
  | 'BONUS_1'
  | 'BONUS_2'
  | 'BONUS_5'
  | 'STICKER'
  | 'BOTTLE'
  | 'ESSENCE';

export type SlotSymbolId =
  | 'BOTTLE'
  | 'ESSENCE'
  | 'STICKER'
  | 'KIT_GOLD'
  | 'ALCOHOL'
  | 'DROP'
  | 'PISETA';

export interface SlotSymbolMeta {
  id: SlotSymbolId;
  name: string;
  subtitle: string;
  accentHex: string;
  bgHex: string;
}

export const AROMANIAK_SLOT_SYMBOLS: SlotSymbolMeta[] = [
  {
    id: 'BOTTLE',
    name: 'Bote 100 ml',
    subtitle: 'A elegir gratis',
    accentHex: '#065F46',
    bgHex: '#ECFDF5',
  },
  {
    id: 'ESSENCE',
    name: 'Esencia 1 Oz',
    subtitle: 'A elegir gratis',
    accentHex: '#92400E',
    bgHex: '#FFFBEB',
  },
  {
    id: 'STICKER',
    name: 'Sticker',
    subtitle: 'A elegir gratis',
    accentHex: '#3730A3',
    bgHex: '#EEF2FF',
  },
  {
    id: 'KIT_GOLD',
    name: 'Kit Dorado',
    subtitle: 'Bono +5 Créditos',
    accentHex: '#B45309',
    bgHex: '#FEF3C7',
  },
  {
    id: 'ALCOHOL',
    name: 'Alcohol 1L',
    subtitle: 'Bono +1 / +2 Créd.',
    accentHex: '#0369A1',
    bgHex: '#F0F9FF',
  },
  {
    id: 'DROP',
    name: 'Gota Pura',
    subtitle: 'Bono +0.5 Créd.',
    accentHex: '#6D28D9',
    bgHex: '#F5F3FF',
  },
  {
    id: 'PISETA',
    name: 'Piseta Lab',
    subtitle: 'Insumo taller',
    accentHex: '#475569',
    bgHex: '#F8FAFC',
  },
];

export const PHYSICAL_PRIZE_OUTCOMES: RouletteOutcomeType[] = ['STICKER', 'BOTTLE', 'ESSENCE'];

export function isPhysicalPrizeOutcome(outcome: string): boolean {
  return outcome === 'STICKER' || outcome === 'BOTTLE' || outcome === 'ESSENCE';
}

export const RULETA_PROMO_START_DATE = new Date('2026-12-25T00:00:00-06:00');

export const AROMANIAK_STORE_WHATSAPP = '50360437496';

export function getPrizeDisplayMeta(outcome: RouletteOutcomeType): {
  title: string;
  voucherHeadline: string;
  voucherSubnote: string;
  badgeLabel: string;
} {
  switch (outcome) {
    case 'BOTTLE':
      return {
        title: 'Bote 100ml a elegir Gratis',
        voucherHeadline: 'BOTE DE 100 ML A ELEGIR GRATIS',
        voucherSubnote: 'Elige el modelo de tu bote al momento de hacer efectivo tu canje',
        badgeLabel: 'Bote 100ml (A elegir)',
      };
    case 'ESSENCE':
      return {
        title: 'Esencia 1 Oz a elegir Gratis',
        voucherHeadline: 'ESENCIA DE 1 ONZA A ELEGIR GRATIS',
        voucherSubnote: 'Elige el aroma de tu esencia al momento de hacer efectivo tu canje',
        badgeLabel: 'Esencia 1 Oz (A elegir)',
      };
    case 'STICKER':
      return {
        title: 'Sticker Aromaniak a elegir Gratis',
        voucherHeadline: 'STICKER AROMANIAK A ELEGIR GRATIS',
        voucherSubnote: 'Elige tu sticker disponible al momento de hacer efectivo tu canje',
        badgeLabel: 'Sticker (A elegir)',
      };
    default:
      return {
        title: 'Sin premio físico',
        voucherHeadline: 'SIN PREMIO',
        voucherSubnote: '',
        badgeLabel: 'Sin premio',
      };
  }
}
