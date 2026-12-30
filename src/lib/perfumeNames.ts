// src/lib/perfumeNames.ts
import { MOCK_100ML_BOTTLES } from './bottles';

/**
 * Mapeo exacto del nombre de INSPIRACIÓN (contratipo) para cada esencia del catálogo
 * SKU -> Nombre de la fragancia de inspiración
 */
export const INSPIRACION_PERFUME_MAP: Record<string, string> = {
  '1': 'Sauvage H',
  '2': 'Bleu H',
  '3': 'Acqua Di Gio H',
  '4': 'Club De Nuit Intense H',
  '5': 'Aventus H',
  '6': 'La Vida es Bella F',
  '7': 'Odyssey Mandarin Sky H',
  '8': 'Eros H',
  '9': "L'Eau d'Issey H",
  '10': 'Santal 33',
  '11': 'Born in Roma Intense H',
  '12': 'Erba Pura',
  '13': 'Coco Mademoiselle F',
  '14': 'Light Blue H',
  '15': 'Boss Bottled H',
  '16': 'Invictus H',
  '17': 'Burberry Her F',
  '18': '212 VIP Rosé F',
  '19': 'Polo Blue H',
  '20': 'One Million H',
  '21': 'Coco F',
  '22': 'Chance F',
  '23': '9PM H',
  '24': 'Le Male H',
  '25': "J'adore F",
  '26': 'Tommy H',
  '27': 'N° 5 F',
  '28': 'Bad Boy H',
  '29': 'Be Delicious F',
  '30': 'Lost Cherry',
  '31': 'Scandal H',
  '32': 'Born in Roma Donna F',
  '33': "L'Immensité H",
  '34': '212 VIP F',
  '35': 'Swiss Army H',
  '36': 'Blanc L.12.12 H',
  '37': 'Acqua Di Gio F',
  '38': 'Polo Black H',
  '39': 'Ralph F',
  '40': 'Yara F',
  '41': 'Yara Tous F',
  '42': 'Flowerbomb F',
  '43': 'Black Opium F',
  '44': 'Homme Sport H',
  '45': 'CK One',
  '46': '360 Red H',
  '47': 'Green Tea F',
  '48': 'Princess F',
  '49': 'Sauvage Elixir H',
  '50': 'Born in Roma Uomo H',
  '51': 'Acqua Di Gio Profondo H',
  '52': 'Le Male Elixir H',
  '53': 'Stronger With You H',
  '54': '212 Men H',
  '55': 'Man In Black H',
  '56': 'Acqua Di Gio Profumo H',
  '57': 'La Bomba F',
  '58': 'Good Girl F',
  '59': 'Toy Boy H',
  '60': 'Baccarat Rouge 540',
  '61': 'Fahrenheit H',
  '62': 'Amarige F',
  '63': 'Angel F',
  '64': 'Eilish F',
  '65': 'Halloween Man H',
  '66': 'Lavande 31',
  '67': 'Paradoxe F',
  '68': 'Tommy Girl F',
  '69': 'Eau de Rhubarbe Écarlate',
  '70': 'Endless Euphoria F',
  '71': 'Bharara Chocolate',
  '72': 'Cool Water H',
  '73': 'Drakkar Noir H',
  '74': 'Eternity H',
  '75': "L'Eau Super Majeure d'Issey H",
  '76': 'Legend H',
  '77': 'Oud for Glory',
  '78': 'Phantom Parfum H',
  '79': 'Polo Sport H',
  '80': 'Silver Mountain Water H',
  '81': 'Tuscan Leather',
  '82': 'Born in Roma Coral Fantasy H',
  '83': 'Cloud Pink F',
  '84': 'Oud Wood',
  '85': 'Ombré Leather H',
  '86': 'Nautica Voyage H',
  '87': 'Y Eau de Parfum H',
  '88': 'The Most Wanted H',
  '89': 'Paris Hilton H',
  '90': 'Black XS H',
  '91': 'Eros Flame H',
  '92': 'Allure Homme Sport H',
  '93': 'Bharara King H',
  '94': 'Invictus Victory H',
  '95': 'Light Blue F',
  '96': 'Miss Dior F',
  '97': 'The One H',
  '98': 'Layton',
  '99': 'Invictus Victory Elixir H',
  '100': 'Dylan Blue H',
  '101': 'Hugo Man H',
  '102': 'Valentino Uomo H',
  '103': 'Scandal F',
  '104': '212 VIP Black H',
  '105': 'Good Girl Blush F',
  '106': 'Hawas Fire H',
  '107': 'Hawas H',
  '108': 'MYSLF Intense H',
  '109': 'Khamrah',
  '110': 'Amber Oud',
  '111': 'Baccarat Rouge 540 Extrait',
  '112': 'Le Beau H',
  '113': 'Born in Roma Green Stravaganza H',
  '114': 'Imagination H',
  '115': 'Le Male Elixir Absolu H',
  '116': 'Bright Crystal F',
  '117': 'Cloud F',
  '118': 'Chance Eau Tendre F',
  '119': 'Le Beau Paradise Garden H',
  '120': '360 F',
  '121': '9AM Dive H',
  '122': 'Bombshell F',
  '123': 'Wanted H',
  '124': 'Pino Silvestre H',
  '125': 'Toy 2 Bubble Gum F',
  '126': 'Starwalker H',
  '127': 'Phantom H',
  '128': 'Odyssey Bahamas H',
  '129': 'Can Can F',
  '130': 'Ange ou Démon F',
  '131': 'Ari F',
  '132': 'Fantasy F',
  '133': '360° Purple F',
  '134': 'Olympéa F',
  '135': '18 Perry Ellis F',
  '136': 'Carolina Herrera H',
  '137': '1 Million Royal H',
  '138': 'Armani Code Parfum H'
};

export const INSPIRACION_BRAND_MAP: Record<string, string> = {
  '1': 'Dior',
  '2': 'Chanel',
  '3': 'Giorgio Armani',
  '4': 'Armaf',
  '5': 'Creed',
  '6': 'Lancôme',
  '7': 'Armaf',
  '8': 'Versace',
  '9': 'Issey Miyake',
  '10': 'Le Labo',
  '11': 'Valentino',
  '12': 'Xerjoff',
  '13': 'Chanel',
  '14': 'Dolce & Gabbana',
  '15': 'Hugo Boss',
  '16': 'Paco Rabanne',
  '17': 'Burberry',
  '18': 'Carolina Herrera',
  '19': 'Ralph Lauren',
  '20': 'Paco Rabanne',
  '21': 'Chanel',
  '22': 'Chanel',
  '23': 'Afnan',
  '24': 'Jean Paul Gaultier',
  '25': 'Dior',
  '26': 'Tommy Hilfiger',
  '27': 'Chanel',
  '28': 'Carolina Herrera',
  '29': 'DKNY',
  '30': 'Tom Ford',
  '31': 'Jean Paul Gaultier',
  '32': 'Valentino',
  '33': 'Louis Vuitton',
  '34': 'Carolina Herrera',
  '35': 'Victorinox',
  '36': 'Lacoste',
  '37': 'Giorgio Armani',
  '38': 'Ralph Lauren',
  '39': 'Ralph Lauren',
  '40': 'Lattafa',
  '41': 'Lattafa',
  '42': 'Viktor & Rolf',
  '43': 'Yves Saint Laurent',
  '44': 'Dior',
  '45': 'Calvin Klein',
  '46': 'Perry Ellis',
  '47': 'Elizabeth Arden',
  '48': 'Vera Wang',
  '49': 'Dior',
  '50': 'Valentino',
  '51': 'Giorgio Armani',
  '52': 'Jean Paul Gaultier',
  '53': 'Giorgio Armani',
  '54': 'Carolina Herrera',
  '55': 'Bvlgari',
  '56': 'Giorgio Armani',
  '57': 'Carolina Herrera',
  '58': 'Carolina Herrera',
  '59': 'Moschino',
  '60': 'Maison Francis Kurkdjian',
  '61': 'Dior',
  '62': 'Givenchy',
  '63': 'Thierry Mugler',
  '64': 'Billie Eilish',
  '65': 'Jesús del Pozo',
  '66': 'Le Labo',
  '67': 'Prada',
  '68': 'Tommy Hilfiger',
  '69': 'Hermès',
  '70': 'Calvin Klein',
  '71': 'Bharara',
  '72': 'Davidoff',
  '73': 'Guy Laroche',
  '74': 'Calvin Klein',
  '75': 'Issey Miyake',
  '76': 'Montblanc',
  '77': 'Lattafa',
  '78': 'Paco Rabanne',
  '79': 'Ralph Lauren',
  '80': 'Creed',
  '81': 'Tom Ford',
  '82': 'Valentino',
  '83': 'Ariana Grande',
  '84': 'Tom Ford',
  '85': 'Tom Ford',
  '86': 'Nautica',
  '87': 'Yves Saint Laurent',
  '88': 'Azzaro',
  '89': 'Paris Hilton',
  '90': 'Paco Rabanne',
  '91': 'Versace',
  '92': 'Chanel',
  '93': 'Bharara',
  '94': 'Paco Rabanne',
  '95': 'Dolce & Gabbana',
  '96': 'Dior',
  '97': 'Dolce & Gabbana',
  '98': 'Parfums de Marly',
  '99': 'Paco Rabanne',
  '100': 'Versace',
  '101': 'Hugo Boss',
  '102': 'Valentino',
  '103': 'Jean Paul Gaultier',
  '104': 'Carolina Herrera',
  '105': 'Carolina Herrera',
  '106': 'Rasasi',
  '107': 'Rasasi',
  '108': 'Yves Saint Laurent',
  '109': 'Lattafa',
  '110': 'Al Haramain',
  '111': 'Maison Francis Kurkdjian',
  '112': 'Jean Paul Gaultier',
  '113': 'Valentino',
  '114': 'Louis Vuitton',
  '115': 'Jean Paul Gaultier',
  '116': 'Versace',
  '117': 'Ariana Grande',
  '118': 'Chanel',
  '119': 'Jean Paul Gaultier',
  '120': 'Perry Ellis',
  '121': 'Afnan',
  '122': "Victoria's Secret",
  '123': 'Azzaro',
  '124': 'Pino Silvestre',
  '125': 'Moschino',
  '126': 'Montblanc',
  '127': 'Paco Rabanne',
  '128': 'Armaf',
  '129': 'Paris Hilton',
  '130': 'Givenchy',
  '131': 'Ariana Grande',
  '132': 'Britney Spears',
  '133': 'Perry Ellis',
  '134': 'Paco Rabanne',
  '135': 'Perry Ellis',
  '136': 'Carolina Herrera',
  '137': 'Paco Rabanne',
  '138': 'Giorgio Armani'
};

export const INCOMING_ESSENCE_SKUS = new Set([
  '62', '63', '64', '65', '66', '67', '68', '69', '70', '71',
  '72', '73', '74', '75', '76', '77', '78', '79', '80', '81', '82',
  '83', '84', '85', '86', '87', '88', '89', '90',
  '91', '92', '93', '94', '95', '96', '97', '98', '99', '100', '101', '102', '103', '104', '105',
  '106', '107', '108', '109', '110', '111',
  '112', '113', '114', '115', '116', '117', '118', '119', '120',
  '121', '122', '123', '124', '125', '126', '127', '128', '129',
  '130', '131', '132', '133', '134', '135', '136', '137', '138'
]);

export function isIncomingEssence(product: { id?: string | null; sku?: string | null; category?: string | null } | null | undefined): boolean {
  if (!product) return false;
  const sku = String(product.sku || '').trim();
  if (sku && INCOMING_ESSENCE_SKUS.has(sku)) return true;
  const id = String(product.id || '').trim().toLowerCase();
  const match = id.match(/^esencia-(?:apae-)?0*(\d+)$/);
  if (match && INCOMING_ESSENCE_SKUS.has(match[1])) return true;
  return false;
}

export function isNewEssence(product: { id?: string | null; sku?: string | null; category?: string | null } | null | undefined): boolean {
  if (!product) return false;
  const id = String(product.id || '').trim().toLowerCase();
  if (product.category === 'Stickers' || id.startsWith('sticker-')) return false;
  return isIncomingEssence(product);
}

// Alias de retrocompatibilidad
export const ORIGINAL_PERFUME_MAP = INSPIRACION_PERFUME_MAP;

const FAMOUS_BRANDS = [
  'MAISON FRANCIS KURKDJIAN', 'DOLCE & GABBANA', 'DOLCE &amp; GABBANA', 'D&G',
  'JEAN PAUL GAULTIER', 'CAROLINA HERRERA', 'GIORGIO ARMANI',
  'YVES SAINT LAURENT', 'RALPH LAUREN', 'TOMMY HILFIGER',
  'ELIZABETH ARDEN', 'THIERRY MUGLER', 'JESÚS DEL POZO', 'JESUS DEL POZO',
  'PACO RABANNE', 'ISSEY MIYAKE', 'LOUIS VUITTON', 'BILLIE EILISH',
  'VIKTOR & ROLF', 'VIKTOR &amp; ROLF', 'CALVIN KLEIN', 'PERRY ELLIS',
  'GUY LAROCHE', 'VERA WANG', 'TOM FORD', 'VALENTINO', 'LANCOME', 'LANCÔME',
  'MONTBLANC', 'MONT BLANC', 'BURBERRY', 'VICTORINOX', 'GIVENCHY', 'DAVIDOFF',
  'LACOSTE', 'LATTAFA', 'BHARARA', 'BVLGARI', 'MOSCHINO', 'CHANEL',
  'XERJOFF', 'LE LABO', 'HERMÈS', 'HERMES', 'MUGLER', 'CREED', 'VERSACE',
  'ARMAF', 'AFNAN', 'PRADA', 'DKNY', 'DIOR', 'HUGO BOSS', 'BOSS',
  'ARIANA GRANDE', 'NAUTICA', 'AZZARO', 'YSL', 'PARIS HILTON', 'PARFUMS DE MARLY',
  'RASASI', 'AL HARAMAIN'
];

/**
 * Convierte texto a formato Capitalizado / Title Case para no gritar en mayúsculas
 */
function toTitleCase(str: string): string {
  if (!str) return '';
  return str
    .toLowerCase()
    .split(' ')
    .map(word => {
      if (!word) return '';
      // Excepciones comunes de palabras cortas o acrónimos
      if (['de', 'di', 'del', 'en', 'la', 'el', 'd\'', 'l\'', 'pour', 'for'].includes(word)) {
        return word;
      }
      if (['ck', 'vip', '9pm', '540', '212', '360', 'n°'].includes(word)) {
        return word.toUpperCase();
      }
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(' ');
}

/**
 * Formatea un nombre agregando el sufijo ' H' para Hombre/Caballero o ' F' para Mujer/Dama.
 * Elimina cualquier sufijo redundante previo ('M', 'U', 'M F', 'F F', 'H H', etc.).
 * Las fragancias Unisex no llevan sufijo.
 */
export function formatWithGenderSuffix(name: string | null | undefined, gender: string | null | undefined): string {
  if (!name) return '';
  const trimmed = name.trim();
  if (!trimmed) return '';

  // Limpiar cualquier combinación de sufijos de género al final (ej. "M", "U", "M F", "F F", "H H")
  const base = trimmed.replace(/(?:\s+[HhFfMmUu])+$/, '').trim();
  if (!base) return '';

  const g = (gender || '').trim().toLowerCase();
  if (g.includes('caballero') || g.includes('hombre') || g === 'h' || g === 'male') {
    return `${base} H`;
  }
  if (g.includes('dama') || g.includes('mujer') || g === 'f' || g === 'female') {
    return `${base} F`;
  }

  // Si no se proporcionó género explícito pero el texto traía sufijo, normalizar M/F -> F y H -> H
  if (!g) {
    const match = trimmed.match(/\s+([HhFfMm])$/);
    if (match) {
      const letter = match[1].toUpperCase();
      if (letter === 'H') return `${base} H`;
      if (letter === 'F' || letter === 'M') return `${base} F`;
    }
  }

  return base;
}

/**
 * Devuelve el nombre comercial / oficial del producto con el sufijo H o F correspondiente.
 */
export function formatPerfumeDisplayName(product: { officialName?: string | null; name?: string | null; gender?: string | null; category?: string | null } | null | undefined): string {
  if (!product) return '';
  const baseName = (product.officialName && product.officialName.trim()) 
    ? product.officialName.trim() 
    : (product.name ? product.name.trim() : '');
  if (product.category === 'Stickers' || baseName.toLowerCase().startsWith('sticker ')) {
    return baseName;
  }
  return formatWithGenderSuffix(baseName, product.gender);
}

/**
 * Devuelve el nombre de inspiración con el sufijo H o F correspondiente y la marca de la casa perfumera
 * (ej. "La Bomba F Carolina Herrera", "Sauvage H Dior").
 */
export function getInspiracionPerfumeName(product: { id?: string | null; sku?: string | null; description?: string | null; name?: string | null; brand?: string | null; officialName?: string | null; gender?: string | null } | null | undefined): string {
  if (!product) return '';

  const rawSku = String(product.sku || '').trim();
  const idMatch = String(product.id || '').trim().toLowerCase().match(/^esencia-(?:apae-)?0*(\d+)$/);
  const sku = rawSku || (idMatch ? idMatch[1] : '');

  // Resolver la marca del perfume original
  const rawBrand = (product.brand || '').replace(/&amp;/g, '&').trim();
  const isGenericBrand = !rawBrand || /^(aromaniak|aromaniak sv|gen[eé]rico|apae|apaesa)$/i.test(rawBrand);
  const brand = (!isGenericBrand ? rawBrand : '') || (sku && INSPIRACION_BRAND_MAP[sku] ? INSPIRACION_BRAND_MAP[sku] : '');

  let inspiracion = '';

  // 1. Si product.name tiene valor y es diferente a officialName, ese es el nombre de inspiración dinámico de la BD
  if (product.name && product.name.trim()) {
    const cleanName = product.name.trim();
    const offName = (product.officialName || '').trim();
    if (offName && cleanName.toLowerCase() !== offName.toLowerCase()) {
      inspiracion = cleanName;
    }
  }

  // 2. Mapeo directo por SKU si existe
  if (!inspiracion && sku && INSPIRACION_PERFUME_MAP[sku]) {
    inspiracion = INSPIRACION_PERFUME_MAP[sku];
  }

  // 3. Si product.name está definido (incluso si no hay officialName), usar product.name
  if (!inspiracion && product.name && product.name.trim()) {
    inspiracion = product.name.trim();
  }

  // 4. Extracción dinámica limpiando "Inspirado en", marcas y sufijos de laboratorio
  if (!inspiracion) {
    let text = (product.description || '').trim();
    text = text.replace(/^Inspirado en\s+/i, '').replace(/&amp;/g, '&').trim();

    // Remover sufijos de laboratorio
    text = text.replace(/\bTYPE\s+FINE\s+INSPIRATION\b/gi, '')
               .replace(/\bTYPE\s+AFNAN\b/gi, '')
               .replace(/\bTYPE\s+B\b/gi, '')
               .replace(/\bWOMAN\s+TYPE\b/gi, '')
               .replace(/\bTYPE\b/gi, '')
               .replace(/\bZ\s*1\b/gi, '')
               .replace(/\s+Z$/gi, '')
               .replace(/\bMEN\b/gi, '')
               .replace(/\bFOR\s+MEN\b/gi, '')
               .replace(/\bM$/gi, '')
               .trim();

    const brandList = [
      ...(product.brand ? [product.brand.replace(/&amp;/g, '&')] : []),
      ...FAMOUS_BRANDS
    ];

    for (const b of brandList) {
      if (!b) continue;
      const escaped = b.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      text = text.replace(new RegExp('^' + escaped + '\\s+', 'i'), '');
      text = text.replace(new RegExp('\\s+' + escaped + '$', 'i'), '');
      text = text.replace(new RegExp('\\s+BY\\s+' + escaped + '$', 'i'), '');
      text = text.replace(new RegExp('\\s+BY\\s+' + escaped, 'i'), '');
      text = text.replace(new RegExp('\\s+DE\\s+' + escaped + '$', 'i'), '');
      text = text.replace(new RegExp('^' + escaped + '$', 'i'), '');
    }

    text = text.replace(/\s+/g, ' ').trim();
    if (text.toUpperCase() === 'HER' || text.toUpperCase() === 'BURBERRY HER') {
      inspiracion = 'Burberry Her';
    } else {
      const result = text || product.name || '';
      // Si viene todo en mayúsculas, convertir a Title Case
      inspiracion = (result === result.toUpperCase() && result.length > 2) ? toTitleCase(result) : result;
    }
  }

  // Si el nombre ya traía la marca al final, separarla para que la letra H/F quede antes de la marca
  if (brand) {
    const escapedBrand = brand.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    inspiracion = inspiracion.replace(new RegExp('\\s+' + escapedBrand + '(?:\\s+[HhFfMmUu])*$', 'i'), '').trim();
  }

  // Garantizar sufijo de género H / F justo después del nombre del perfume
  const baseWithGender = formatWithGenderSuffix(inspiracion, product.gender);
  if (!baseWithGender) return '';

  if (brand && !baseWithGender.toLowerCase().includes(brand.toLowerCase())) {
    return `${baseWithGender} ${brand}`;
  }

  return baseWithGender;
}

// Alias de retrocompatibilidad
export const getOriginalPerfumeName = getInspiracionPerfumeName;

export interface BottleLabelConfig {
  lines: string[];
  fontSize: string;
}

/**
 * Calcula la distribución óptima en 1 o 2 líneas y el tamaño de fuente para la etiqueta del frasco.
 * - Permite doble línea balanceada para fragancias compuestas (ej. EUROBOY INTENSE, NICHO Y PAPIRO)
 * - Escala dinámicamente la tipografía según la longitud y líneas
 */
export function getBottleLabelConfig(name: string): BottleLabelConfig {
  const clean = (name || '').toUpperCase().replace(/(?:\s+[HFMU])+$/i, '').trim();
  if (!clean) return { lines: [''], fontSize: '3.4cqw' };

  const words = clean.split(/\s+/).filter(Boolean);

  // 1 sola palabra (ej. "FIERA", "MARINO", "HIEDRAFRAIS")
  if (words.length === 1) {
    const len = clean.length;
    const fontSize = len <= 6 ? '5.5cqw' : len <= 9 ? '4.8cqw' : len <= 12 ? '4.2cqw' : '3.6cqw';
    return { lines: [clean], fontSize };
  }

  // 2 palabras (ej. "EUROBOY INTENSE", "DAVID OCEAN", "FIERA ELIXIR")
  if (words.length === 2) {
    const maxLen = Math.max(words[0].length, words[1].length);
    const fontSize = maxLen <= 6 ? '4.5cqw' : maxLen <= 8 ? '4.0cqw' : maxLen <= 11 ? '3.5cqw' : '3.0cqw';
    return { lines: [words[0], words[1]], fontSize };
  }

  // 3 palabras (ej. "NICHO Y PAPIRO", "GOOD GIRL VELVET")
  if (words.length === 3) {
    let line1 = '';
    let line2 = '';
    if (words[1].length <= 2) {
      // Conectores cortos como "Y", "DE", "EN", "EL" se agrupan en línea 1: "NICHO Y" / "PAPIRO"
      line1 = `${words[0]} ${words[1]}`;
      line2 = words[2];
    } else {
      const opt1 = [`${words[0]}`, `${words[1]} ${words[2]}`];
      const opt2 = [`${words[0]} ${words[1]}`, `${words[2]}`];
      if (Math.abs(opt1[0].length - opt1[1].length) <= Math.abs(opt2[0].length - opt2[1].length)) {
        line1 = opt1[0];
        line2 = opt1[1];
      } else {
        line1 = opt2[0];
        line2 = opt2[1];
      }
    }
    const maxLen = Math.max(line1.length, line2.length);
    const fontSize = maxLen <= 7 ? '4.2cqw' : maxLen <= 9 ? '3.6cqw' : '3.0cqw';
    return { lines: [line1, line2], fontSize };
  }

  // 4 o más palabras: partir en 2 líneas balanceadas por longitud
  let bestSplit = 1;
  let minDiff = 999;
  for (let i = 1; i < words.length; i++) {
    const l1 = words.slice(0, i).join(' ').length;
    const l2 = words.slice(i).join(' ').length;
    const diff = Math.abs(l1 - l2);
    if (diff < minDiff) {
      minDiff = diff;
      bestSplit = i;
    }
  }
  const line1 = words.slice(0, bestSplit).join(' ');
  const line2 = words.slice(bestSplit).join(' ');
  const maxLen = Math.max(line1.length, line2.length);
  const fontSize = maxLen <= 8 ? '4.0cqw' : maxLen <= 11 ? '3.3cqw' : '2.8cqw';
  return { lines: [line1, line2], fontSize };
}

export interface OriginalFragranceInfo {
  originalName: string;
  brand?: string;
  sku?: string;
}

/**
 * Mapeo de nombres oficiales/comerciales de catálogo de Aromaniak hacia su perfume original / contratipo
 */
export const OFFICIAL_TO_ORIGINAL_MAP: Record<string, { originalName: string; brand: string; sku: string }> = {
  'FIERA': { originalName: 'Sauvage H', brand: 'Dior', sku: '1' },
  'MARINO': { originalName: 'Bleu H', brand: 'Chanel', sku: '2' },
  'DAVID OCEAN': { originalName: 'Acqua Di Gio H', brand: 'Giorgio Armani', sku: '3' },
  'VIDEOCLUB': { originalName: 'Club De Nuit Intense H', brand: 'Armaf', sku: '4' },
  'EXPLORADOR': { originalName: 'Aventus H', brand: 'Creed', sku: '5' },
  'ELLA ES LINDA': { originalName: 'La Vida es Bella F', brand: 'Lancôme', sku: '6' },
  'CITRIC HEAVEN': { originalName: 'Odyssey Mandarin Sky H', brand: 'Armaf', sku: '7' },
  'ATREVIDO': { originalName: 'Eros H', brand: 'Versace', sku: '8' },
  'NIPPON': { originalName: "L'Eau d'Issey H", brand: 'Issey Miyake', sku: '9' },
  'NICHO Y PAPIRO': { originalName: 'Santal 33', brand: 'Le Labo', sku: '10' },
  'EUROBOY INTENSE': { originalName: 'Born in Roma Intense H', brand: 'Valentino', sku: '11' },
  'HIEDRAFRAIS': { originalName: 'Erba Pura', brand: 'Xerjoff', sku: '12' },
  'PINK LADY': { originalName: 'Coco Mademoiselle F', brand: 'Chanel', sku: '13' },
  'OCEAN LORD': { originalName: 'Light Blue H', brand: 'Dolce & Gabbana', sku: '14' },
  'WALLSTREET WOLF': { originalName: 'Boss Bottled H', brand: 'Hugo Boss', sku: '15' },
  'KICKBOX': { originalName: 'Invictus H', brand: 'Paco Rabanne', sku: '16' },
  'EURO HEIRESS': { originalName: 'Burberry Her F', brand: 'Burberry', sku: '17' },
  'MANEATER': { originalName: '212 VIP Rosé F', brand: 'Carolina Herrera', sku: '18' },
  'ELITE': { originalName: 'Polo Blue H', brand: 'Ralph Lauren', sku: '19' },
  'RICHRICH': { originalName: 'One Million H', brand: 'Paco Rabanne', sku: '20' },
  'LADY MONEY': { originalName: 'Coco F', brand: 'Chanel', sku: '21' },
  'NEW YORK LADY': { originalName: 'Chance F', brand: 'Chanel', sku: '22' },
  'HABIBI': { originalName: '9PM H', brand: 'Afnan', sku: '23' },
  'THE MAN': { originalName: 'Le Male H', brand: 'Jean Paul Gaultier', sku: '24' },
  'MAGNOLIA': { originalName: "J'adore F", brand: 'Dior', sku: '25' },
  'AMERICAN BOY': { originalName: 'Tommy H', brand: 'Tommy Hilfiger', sku: '26' },
  'OBERLIN': { originalName: 'N° 5 F', brand: 'Chanel', sku: '27' },
  'IRRESISTIBLE': { originalName: 'Bad Boy H', brand: 'Carolina Herrera', sku: '28' },
  'CHARLI APPLE': { originalName: 'Be Delicious F', brand: 'DKNY', sku: '29' },
  'MON CHERRY': { originalName: 'Lost Cherry', brand: 'Tom Ford', sku: '30' },
  'PARTYBOY': { originalName: 'Scandal H', brand: 'Jean Paul Gaultier', sku: '31' },
  'EURO GIRL': { originalName: 'Born in Roma Donna F', brand: 'Valentino', sku: '32' },
  'KING LUIS': { originalName: "L'Immensité H", brand: 'Louis Vuitton', sku: '33' },
  'WIFE MATERIAL': { originalName: '212 VIP F', brand: 'Carolina Herrera', sku: '34' },
  'EURO SAMURAI': { originalName: 'Swiss Army H', brand: 'Victorinox', sku: '35' },
  'BASIC WHITE': { originalName: 'Blanc L.12.12 H', brand: 'Lacoste', sku: '36' },
  'GEORGIA ICON': { originalName: 'Acqua Di Gio F', brand: 'Giorgio Armani', sku: '37' },
  'NIGHT SKY': { originalName: 'Polo Black H', brand: 'Ralph Lauren', sku: '38' },
  'COWBOY GIRL': { originalName: 'Ralph F', brand: 'Ralph Lauren', sku: '39' },
  'DUBAI': { originalName: 'Yara F', brand: 'Lattafa', sku: '40' },
  'BURJ KHALIFA': { originalName: 'Yara Tous F', brand: 'Lattafa', sku: '41' },
  'ATOMIC FLOWER': { originalName: 'Flowerbomb F', brand: 'Viktor & Rolf', sku: '42' },
  'AROMA ADDICT': { originalName: 'Black Opium F', brand: 'Yves Saint Laurent', sku: '43' },
  'EMPERADOR': { originalName: 'Homme Sport H', brand: 'Dior', sku: '44' },
  'CLASSIC MAN': { originalName: 'CK One', brand: 'Calvin Klein', sku: '45' },
  'ENGLAND PHONE': { originalName: '360 Red H', brand: 'Perry Ellis', sku: '46' },
  'ENGLAND FOREST': { originalName: 'Green Tea F', brand: 'Elizabeth Arden', sku: '47' },
  'ROMANOV': { originalName: 'Princess F', brand: 'Vera Wang', sku: '48' },
  'FIERA ELIXIR': { originalName: 'Sauvage Elixir H', brand: 'Dior', sku: '49' },
  'EUROBOY': { originalName: 'Born in Roma Uomo H', brand: 'Valentino', sku: '50' },
  'DEEP OCEAN': { originalName: 'Acqua Di Gio Profondo H', brand: 'Giorgio Armani', sku: '51' },
  'THE MAN ELIXIR': { originalName: 'Le Male Elixir H', brand: 'Jean Paul Gaultier', sku: '52' },
  'ALWAYS WITH YOU': { originalName: 'Stronger With You H', brand: 'Giorgio Armani', sku: '53' },
  'MANHATTAN': { originalName: '212 Men H', brand: 'Carolina Herrera', sku: '54' },
  'BLACK VOLCANO': { originalName: 'Man In Black H', brand: 'Bvlgari', sku: '55' },
  'BLACK OCEAN': { originalName: 'Acqua Di Gio Profumo H', brand: 'Giorgio Armani', sku: '56' },
  'SWEET BOMB': { originalName: 'La Bomba F', brand: 'Carolina Herrera', sku: '57' },
  'FEMME FATALE': { originalName: 'Good Girl F', brand: 'Carolina Herrera', sku: '58' },
  'BLACK BEAR': { originalName: 'Toy Boy H', brand: 'Moschino', sku: '59' },
  'CRISTAL ROUGE': { originalName: 'Baccarat Rouge 540', brand: 'Maison Francis Kurkdjian', sku: '60' },
  'KELVIN': { originalName: 'Fahrenheit H', brand: 'Dior', sku: '61' },
  'BELLA AMOUR': { originalName: 'Amarige F', brand: 'Givenchy', sku: '62' },
  'CELESTE STAR': { originalName: 'Angel F', brand: 'Thierry Mugler', sku: '63' },
  'GOLDEN MUSE': { originalName: 'Eilish F', brand: 'Billie Eilish', sku: '64' },
  'MIDNIGHT TRICK': { originalName: 'Halloween Man H', brand: 'Jesús del Pozo', sku: '65' },
  'NICHO LAVANDA': { originalName: 'Lavande 31', brand: 'Le Labo', sku: '66' },
  'MILANO CHIC': { originalName: 'Paradoxe F', brand: 'Prada', sku: '67' },
  'AMERICAN GIRL': { originalName: 'Tommy Girl F', brand: 'Tommy Hilfiger', sku: '68' },
  'SCARLET LUXE': { originalName: 'Eau de Rhubarbe Écarlate', brand: 'Hermès', sku: '69' },
  'BLOSSOM DREAM': { originalName: 'Endless Euphoria F', brand: 'Calvin Klein', sku: '70' },
  'CHOCO ROYALTY': { originalName: 'Bharara Chocolate', brand: 'Bharara', sku: '71' },
  'BLUE WAVE': { originalName: 'Cool Water H', brand: 'Davidoff', sku: '72' },
  'VIKINGO NOIR': { originalName: 'Drakkar Noir H', brand: 'Guy Laroche', sku: '73' },
  'INMORTAL': { originalName: 'Eternity H', brand: 'Calvin Klein', sku: '74' },
  'NIPPON MAJEURE': { originalName: "L'Eau Super Majeure d'Issey H", brand: 'Issey Miyake', sku: '75' },
  'TITAN BLANC': { originalName: 'Legend H', brand: 'Montblanc', sku: '76' },
  'SULTAN IMPERIAL': { originalName: 'Oud for Glory', brand: 'Lattafa', sku: '77' },
  'SULTÁN IMPERIAL': { originalName: 'Oud for Glory', brand: 'Lattafa', sku: '77' },
  'CYBERBOT': { originalName: 'Phantom Parfum H', brand: 'Paco Rabanne', sku: '78' },
  'VARSITY BLUE': { originalName: 'Polo Sport H', brand: 'Ralph Lauren', sku: '79' },
  'CUMBRE DE PLATA': { originalName: 'Silver Mountain Water H', brand: 'Creed', sku: '80' },
  'CUERO TOSCANO': { originalName: 'Tuscan Leather', brand: 'Tom Ford', sku: '81' },
  'EUROBOY CORAL': { originalName: 'Born in Roma Coral Fantasy H', brand: 'Valentino', sku: '82' },
  'PINK HEAVEN': { originalName: 'Cloud Pink F', brand: 'Ariana Grande', sku: '83' },
  'NICHO OUD': { originalName: 'Oud Wood', brand: 'Tom Ford', sku: '84' },
  'BLACK LEATHER': { originalName: 'Ombré Leather H', brand: 'Tom Ford', sku: '85' },
  'BLUE OCEAN': { originalName: 'Nautica Voyage H', brand: 'Nautica', sku: '86' },
  'STARBOY': { originalName: 'Y Eau de Parfum H', brand: 'Yves Saint Laurent', sku: '87' },
  'PLAYBOY': { originalName: 'The Most Wanted H', brand: 'Azzaro', sku: '88' },
  'BEVERLY BOY': { originalName: 'Paris Hilton H', brand: 'Paris Hilton', sku: '89' },
  'ROCKSTAR': { originalName: 'Black XS H', brand: 'Paco Rabanne', sku: '90' },
  'ATREVIDO FLAME': { originalName: 'Eros Flame H', brand: 'Versace', sku: '91' },
  'GRAND SPORT': { originalName: 'Allure Homme Sport H', brand: 'Chanel', sku: '92' },
  'KING ROYALTY': { originalName: 'Bharara King H', brand: 'Bharara', sku: '93' },
  'KICKBOX VICTORY': { originalName: 'Invictus Victory H', brand: 'Paco Rabanne', sku: '94' },
  'OCEAN LADY': { originalName: 'Light Blue F', brand: 'Dolce & Gabbana', sku: '95' },
  'MADEMOISELLE BLOOM': { originalName: 'Miss Dior F', brand: 'Dior', sku: '96' },
  'GOLDEN ONE': { originalName: 'The One H', brand: 'Dolce & Gabbana', sku: '97' },
  'ROYAL STALLION': { originalName: 'Layton', brand: 'Parfums de Marly', sku: '98' },
  'KICKBOX ELIXIR': { originalName: 'Invictus Victory Elixir H', brand: 'Paco Rabanne', sku: '99' },
  'MEDUSA BLUE': { originalName: 'Dylan Blue H', brand: 'Versace', sku: '100' },
  'GREEN WOLF': { originalName: 'Hugo Man H', brand: 'Hugo Boss', sku: '101' },
  'ROMA UOMO': { originalName: 'Valentino Uomo H', brand: 'Valentino', sku: '102' },
  'PARTYGIRL': { originalName: 'Scandal F', brand: 'Jean Paul Gaultier', sku: '103' },
  'MANHATTAN VIP': { originalName: '212 VIP Black H', brand: 'Carolina Herrera', sku: '104' },
  'FEMME BLUSH': { originalName: 'Good Girl Blush F', brand: 'Carolina Herrera', sku: '105' },
  'ARABIAN FIRE': { originalName: 'Hawas Fire H', brand: 'Rasasi', sku: '106' },
  'ARABIAN AQUA': { originalName: 'Hawas H', brand: 'Rasasi', sku: '107' },
  'STARBOY INTENSE': { originalName: 'MYSLF Intense H', brand: 'Yves Saint Laurent', sku: '108' },
  'SULTÁN ELIXIR': { originalName: 'Khamrah', brand: 'Lattafa', sku: '109' },
  'SULTAN ELIXIR': { originalName: 'Khamrah', brand: 'Lattafa', sku: '109' },
  'GOLDEN OUD': { originalName: 'Amber Oud', brand: 'Al Haramain', sku: '110' },
  'CRISTAL ROUGE EXTRAIT': { originalName: 'Baccarat Rouge 540 Extrait', brand: 'Maison Francis Kurkdjian', sku: '111' },
  'THE MAN TROPICS': { originalName: 'Le Beau H', brand: 'Jean Paul Gaultier', sku: '112' },
  'EUROBOY GREEN': { originalName: 'Born in Roma Green Stravaganza H', brand: 'Valentino', sku: '113' },
  'ROYAL VISION': { originalName: 'Imagination H', brand: 'Louis Vuitton', sku: '114' },
  'THE MAN ABSOLU': { originalName: 'Le Male Elixir Absolu H', brand: 'Jean Paul Gaultier', sku: '115' },
  'MEDUSA CRYSTAL': { originalName: 'Bright Crystal F', brand: 'Versace', sku: '116' },
  'BLUE HEAVEN': { originalName: 'Cloud F', brand: 'Ariana Grande', sku: '117' },
  'NEW YORK TENDRE': { originalName: 'Chance Eau Tendre F', brand: 'Chanel', sku: '118' },
  'THE MAN PARADISE': { originalName: 'Le Beau Paradise Garden H', brand: 'Jean Paul Gaultier', sku: '119' },
  'ENGLAND LADY': { originalName: '360 F', brand: 'Perry Ellis', sku: '120' },
  'HABIBI DIVE': { originalName: '9AM Dive H', brand: 'Afnan', sku: '121' },
  'SECRET BOMB': { originalName: 'Bombshell F', brand: "Victoria's Secret", sku: '122' },
  'PLAYBOY CLASSIC': { originalName: 'Wanted H', brand: 'Azzaro', sku: '123' },
  'BOSQUE VERDE': { originalName: 'Pino Silvestre H', brand: 'Pino Silvestre', sku: '124' },
  'PINK BEAR': { originalName: 'Toy 2 Bubble Gum F', brand: 'Moschino', sku: '125' },
  'TITAN STAR': { originalName: 'Starwalker H', brand: 'Montblanc', sku: '126' },
  'CYBERBOT CLASSIC': { originalName: 'Phantom H', brand: 'Paco Rabanne', sku: '127' },
  'ISLAND BREEZE': { originalName: 'Odyssey Bahamas H', brand: 'Armaf', sku: '128' },
  'BEVERLY GLAM': { originalName: 'Can Can F', brand: 'Paris Hilton', sku: '129' },
  'MYSTIC ANGEL': { originalName: 'Ange ou Démon F', brand: 'Givenchy', sku: '130' },
  'SWEET HEAVEN': { originalName: 'Ari F', brand: 'Ariana Grande', sku: '131' },
  'CUPCAKE DREAM': { originalName: 'Fantasy F', brand: 'Britney Spears', sku: '132' },
  'ENGLAND PURPLE': { originalName: '360° Purple F', brand: 'Perry Ellis', sku: '133' },
  'DIVINE GODDESS': { originalName: 'Olympéa F', brand: 'Paco Rabanne', sku: '134' },
  'ENGLAND EIGHTEEN': { originalName: '18 Perry Ellis F', brand: 'Perry Ellis', sku: '135' },
  'NOBLE CLASSIC': { originalName: 'Carolina Herrera H', brand: 'Carolina Herrera', sku: '136' },
  'RICHRICH ROYAL': { originalName: '1 Million Royal H', brand: 'Paco Rabanne', sku: '137' },
  'BLACK CODE': { originalName: 'Armani Code Parfum H', brand: 'Giorgio Armani', sku: '138' },
};

// Generar variaciones con sufijos H / F / M / U para match instantáneo
Object.keys(OFFICIAL_TO_ORIGINAL_MAP).forEach((key) => {
  const val = OFFICIAL_TO_ORIGINAL_MAP[key];
  OFFICIAL_TO_ORIGINAL_MAP[`${key} H`] = val;
  OFFICIAL_TO_ORIGINAL_MAP[`${key} F`] = val;
  OFFICIAL_TO_ORIGINAL_MAP[`${key} M`] = val;
  OFFICIAL_TO_ORIGINAL_MAP[`${key} U`] = val;
});

/**
 * Resuelve el nombre del perfume original / contratipo para cualquier producto o ítem de comanda.
 * Retorna null si el ítem es un insumo, frasco o no corresponde a una fragancia.
 */
export function getOriginalFragranceInfo(
  item: {
    productId?: string | null;
    productSku?: string | null;
    name?: string | null;
    inspiredBy?: string | null;
    originalName?: string | null;
    brand?: string | null;
    product?: any;
  } | null | undefined,
  allProducts?: any[]
): OriginalFragranceInfo | null {
  if (!item) return null;

  // 1. Si ya trae inspiredBy u originalName explícito y no vacío
  if (item.originalName && typeof item.originalName === 'string' && item.originalName.trim()) {
    return { originalName: item.originalName.trim(), brand: item.brand || undefined };
  }
  if (item.inspiredBy && typeof item.inspiredBy === 'string' && item.inspiredBy.trim()) {
    return { originalName: item.inspiredBy.trim(), brand: item.brand || undefined };
  }

  // 2. Extraer el nombre limpio (quitando prefijo "Arma tu propio perfume:" y sufijos de presentación)
  const rawName = String(item.name || (item as any).productName || '').trim();
  const cleanName = rawName
    .replace(/^Arma tu propio perfume:\s*/i, '')
    .replace(/\s*\(Arma tu propio perfume[\s\S]*$/i, '')
    .replace(/\s*\|[\s\S]*$/, '')
    .replace(/\s*\([^)]*\)/g, '')
    .trim();
  const upperClean = cleanName.toUpperCase();

  // Filtrar artículos que sabemos NO son fragancias (Botes, Alcohol, Empaque)
  const nonFragranceKeywords = [
    'ALCOHOL', 'FIJADOR', 'GOLIAT', 'REY LUIS', 'BOTE', 'FRASCO', 
    'ATOMIZADOR', 'VALVULA', 'VÁLVULA', 'TAPA', 'CAJA', 'BOLSA', 
    'EMPAQUE', 'SOLVENTE', 'DILUYENTE', 'PIPETAS', 'PROBETA'
  ];
  if (nonFragranceKeywords.some(kw => upperClean.includes(kw))) {
    return null;
  }

  // 3. Buscar en el mapeo directo OFFICIAL_TO_ORIGINAL_MAP
  if (OFFICIAL_TO_ORIGINAL_MAP[upperClean]) {
    const found = OFFICIAL_TO_ORIGINAL_MAP[upperClean];
    return {
      originalName: found.originalName,
      brand: found.brand,
      sku: found.sku,
    };
  }

  // Buscar sin sufijos de género (ej: "FIERA ELIXIR" si upperClean es "FIERA ELIXIR H")
  const withoutGender = upperClean.replace(/\s+[HFUM]$/i, '').trim();
  if (OFFICIAL_TO_ORIGINAL_MAP[withoutGender]) {
    const found = OFFICIAL_TO_ORIGINAL_MAP[withoutGender];
    return {
      originalName: found.originalName,
      brand: found.brand,
      sku: found.sku,
    };
  }

  // 4. Buscar en la lista de productos (allProducts o item.product)
  const prod = item.product || (Array.isArray(allProducts) ? allProducts.find(p => 
    p.id === item.productId || 
    p.sku === item.productId ||
    p.sku === item.productSku ||
    (p.officialName && p.officialName.trim().toUpperCase() === upperClean) ||
    (p.officialName && p.officialName.trim().toUpperCase() === withoutGender) ||
    (p.name && p.name.trim().toUpperCase() === upperClean)
  ) : null);

  if (prod) {
    if (prod.category && !prod.category.toLowerCase().includes('esencia') && !prod.category.toLowerCase().includes('perfume')) {
      return null;
    }

    const official = (prod.officialName || '').trim();
    const prodName = (prod.name || '').trim();

    if (prodName && official && prodName.toLowerCase() !== official.toLowerCase()) {
      return {
        originalName: prodName,
        brand: prod.brand || undefined,
        sku: prod.sku || undefined,
      };
    }

    if (prod.sku && INSPIRACION_PERFUME_MAP[String(prod.sku)]) {
      const orig = INSPIRACION_PERFUME_MAP[String(prod.sku)];
      if (orig.toLowerCase() !== cleanName.toLowerCase()) {
        return {
          originalName: orig,
          brand: prod.brand || undefined,
          sku: String(prod.sku),
        };
      }
    }
  }

  // 5. Fallback por SKU si item.productId o item.productSku es un SKU numérico (1-61)
  const potentialSku = String(item.productSku || item.productId || '').trim();
  if (potentialSku && INSPIRACION_PERFUME_MAP[potentialSku]) {
    const orig = INSPIRACION_PERFUME_MAP[potentialSku];
    if (orig.toLowerCase() !== cleanName.toLowerCase()) {
      return {
        originalName: orig,
        sku: potentialSku,
      };
    }
  }

  return null;
}

export interface BottleImageInfo {
  imageUrl: string;
  bottleName: string;
  puesto: string;
}

/**
 * Resuelve la imagen real del bote (/images/botes/...) y su nombre/puesto
 * para cualquier ítem de comanda de bote o selección de frasco de 100ml.
 * Retorna null si el ítem NO es un bote.
 */
export function resolveBottleImageInfo(
  item: any,
  allProducts?: any[]
): BottleImageInfo | null {
  if (!item) return null;

  const rawId = String(item.productId || item.id || item.bottleId || '').trim();
  const rawSku = String(item.productSku || item.sku || '').trim();
  const rawName = String(
    item.productName || item.name || item.bottleName || (typeof item === 'string' ? item : '') || ''
  ).trim();
  const cleanName = rawName.replace(/\s*\([^)]*\)\s*$/g, '').trim();
  const rawOrig = String(item.originalName || item.inspiredBy || '').trim();
  const rawUnit = String(item.unit || item.presentation || '').trim();

  // Si es una esencia pura por onza, no es un bote independiente
  if (
    rawId.startsWith('esencia-') ||
    (/onza|\boz\b/i.test(rawUnit) && !/arma tu propio perfume|kit_preparado/i.test(`${rawName} ${rawUnit}`))
  ) {
    return null;
  }

  const isBottleCandidate = (p: any) =>
    Boolean(
      p &&
        (String(p.category || '').toLowerCase() === 'botes' ||
          String(p.id || '').toLowerCase().startsWith('bote-') ||
          String(p.sku || '').toUpperCase().startsWith('BOT-') ||
          String(p.imageUrl || '').includes('/images/botes/'))
    );

  const candidates: any[] = [
    ...(item.product && isBottleCandidate(item.product) ? [item.product] : []),
    ...(Array.isArray(allProducts) ? allProducts.filter(isBottleCandidate) : []),
    ...MOCK_100ML_BOTTLES,
  ];

  const lowerClean = cleanName.toLowerCase();
  const lowerRaw = rawName.toLowerCase();
  const lowerOrig = rawOrig.toLowerCase();

  let matched = candidates.find(
    (p) =>
      (rawId && p.id === rawId) ||
      (rawSku && p.sku && String(p.sku).toLowerCase() === rawSku.toLowerCase())
  );

  if (!matched && (lowerClean || lowerOrig)) {
    matched = candidates.find((p) => {
      const pName = String(p.name || '').trim().toLowerCase();
      const pOff = String(p.officialName || '').trim().toLowerCase();
      return (
        (lowerClean && (pName === lowerClean || pOff === lowerClean)) ||
        (lowerRaw && (pName === lowerRaw || pOff === lowerRaw)) ||
        (lowerOrig && (pName === lowerOrig || pOff === lowerOrig))
      );
    });
  }

  // Fallback si el nombre menciona explícitamente "bote" o uno de los modelos y coincide parcialmente
  if (!matched && (/\bbote\b|\bfrasco\b/i.test(cleanName) || /\bbote\b|\bfrasco\b/i.test(rawOrig))) {
    matched = candidates.find((p) => {
      const pName = String(p.name || '').trim().toLowerCase();
      const pOff = String(p.officialName || '').trim().toLowerCase();
      return (
        (pOff && (lowerClean.includes(pOff) || lowerOrig.includes(pOff))) ||
        (pName && (lowerClean.includes(pName) || pName.includes(lowerClean)))
      );
    });
  }

  if (!matched) return null;

  // Buscar la imagen primero en el candidato o en MOCK_100ML_BOTTLES
  const fallbackMock = MOCK_100ML_BOTTLES.find(
    (m) =>
      m.id === matched.id ||
      m.sku === matched.sku ||
      m.name.toLowerCase() === String(matched.name || '').toLowerCase() ||
      (m.officialName &&
        m.officialName.toLowerCase() === String(matched.officialName || matched.name || '').toLowerCase())
  );

  const imageUrl = matched.imageUrl || fallbackMock?.imageUrl;
  if (!imageUrl) return null;

  return {
    imageUrl,
    bottleName: matched.name || fallbackMock?.name || matched.officialName || cleanName || 'Bote 100ml',
    puesto: item.puesto || matched.puesto || fallbackMock?.puesto || 'B6',
  };
}

export interface ParsedKitOrderItem {
  isKit: true;
  fragranceName: string;
  originalName?: string;
  brand?: string;
  essencePuesto: string;
  isPlus: boolean;
  concentrationTitle: string;
  bottleName: string;
  bottlePuesto: string;
  bottleImageUrl?: string;
  hasLabel: boolean;
  labelTitle: string;
  labelPuesto?: string;
  boxPuesto?: string;
}

/**
 * Detecta y extrae todos los detalles de un pedido de "Arma tu propio perfume"
 * (Fragancia, Inspiración Original, Puesto de Esencia, Concentración 1 Oz / 1.5 Oz PLUS, Frasco 100ml, Puesto del Bote y Etiqueta).
 */
export function parseKitOrderItem(
  item: any,
  allProducts?: any[]
): ParsedKitOrderItem | null {
  if (!item) return null;

  const rawName = String(item.productName || item.name || '').trim();
  const rawPresentation = String(item.presentation || item.unit || '').trim();
  const combined = `${rawName} | ${rawPresentation}`;
  const kitDetails = item.kitDetails;
  const rawId = String(item.productId || '').trim();

  const isKit =
    Boolean(kitDetails) ||
    /arma tu propio perfume|kit_preparado/i.test(combined) ||
    rawId.startsWith('kit-');

  if (!isKit) return null;

  let kitEssenceIdFromId = '';
  let kitBottleIdFromId = '';
  if (rawId.startsWith('kit-')) {
    const idMatch = rawId.match(/^kit-(.+?)-(bote-[a-z0-9-]+|bottle-\d+)-(label|nolabel)-(plus|std)$/i);
    if (idMatch) {
      kitEssenceIdFromId = idMatch[1];
      kitBottleIdFromId = idMatch[2];
    }
  }

  // 1. Nombre de la fragancia (Aromaniak) e inspiración inline (formato POS: "Fiera Elixir H (Sauvage Elixir H) • Bote...")
  let fragranceName = String(kitDetails?.essenceName || '').trim();
  let inlineOriginalName: string | undefined = undefined;
  if (!fragranceName) {
    const headSegment = rawName
      .replace(/\s*\(Arma tu propio perfume[\s\S]*$/i, '')
      .replace(/\s*[|•][\s\S]*$/, '')
      .replace(/^Arma tu propio perfume:\s*/i, '')
      .trim();

    const parenMatch = headSegment.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
    if (parenMatch) {
      fragranceName = parenMatch[1].trim();
      const candidateOrig = parenMatch[2].trim();
      if (candidateOrig && !/arma tu propio|1\s*oz|1\.5\s*oz|plus/i.test(candidateOrig)) {
        inlineOriginalName = candidateOrig;
      }
    } else {
      fragranceName = headSegment.replace(/\s*\([^)]*\)/g, '').trim();
    }
  }
  if (!fragranceName || /\$1|alcohol/i.test(fragranceName)) {
    const prodOff = String(item.product?.officialName || item.product?.name || '').trim();
    if (prodOff && !/\$1|alcohol/i.test(prodOff)) {
      fragranceName = prodOff
        .replace(/\s*\(Arma tu propio perfume[\s\S]*$/i, '')
        .replace(/\s*[|•][\s\S]*$/, '')
        .replace(/^Arma tu propio perfume:\s*/i, '')
        .replace(/\s*\([^)]*\)/g, '')
        .trim();
    }
  }

  // 2. Buscar el producto de esencia en el catálogo para puesto e inspiración
  const upperFrag = fragranceName.toUpperCase();
  const withoutGender = upperFrag.replace(/\s+[HFUM]$/i, '').trim();
  const targetEssenceId = String(kitDetails?.essenceId || kitEssenceIdFromId || item.productId || '').trim();
  const essenceProd =
    (item.product && !String(item.product.id || '').startsWith('kit-') && !/\$1|alcohol|arma tu propio perfume/i.test(String(item.product.name || '')) ? item.product : null) ||
    (Array.isArray(allProducts)
      ? allProducts.find(
          (p) =>
            (targetEssenceId && p.id === targetEssenceId && !/\$1|alcohol/i.test(String(p.name || ''))) ||
            (upperFrag && p.officialName && p.officialName.trim().toUpperCase() === upperFrag) ||
            (withoutGender && p.officialName && p.officialName.trim().toUpperCase() === withoutGender) ||
            (upperFrag && p.name && p.name.trim().toUpperCase() === upperFrag)
        )
      : null);

  if (!fragranceName && essenceProd) {
    fragranceName = essenceProd.officialName || essenceProd.name || 'Fragancia';
  }

  const origInfo = getOriginalFragranceInfo(
    {
      ...item,
      productId: essenceProd?.id || targetEssenceId || item.productId,
      name: fragranceName,
      product: essenceProd,
      originalName: inlineOriginalName || (!/\$1|alcohol/i.test(String(item.originalName || '')) ? item.originalName : undefined),
      inspiredBy: inlineOriginalName || (!/\$1|alcohol/i.test(String(item.inspiredBy || '')) ? item.inspiredBy : undefined),
    },
    allProducts
  );

  const essencePuesto =
    essenceProd?.puesto ||
    (item.puesto && item.puesto !== 'A1' ? item.puesto : null) ||
    item.puesto ||
    'A1';

  // 3. Concentración (Estándar 1 Oz vs PLUS 1.5 Oz)
  const isPlus =
    typeof kitDetails?.isPlus === 'boolean'
      ? kitDetails.isPlus
      : /plus|1\.5\s*oz/i.test(combined);
  const concentrationTitle = isPlus
    ? '1.5 Oz PLUS (1 Oz base + ½ Oz extra)'
    : '1 Oz Estándar (1 Onza pura)';

  // 4. Bote / Frasco de 100ml y su puesto
  let bottleName = String(kitDetails?.bottleName || item.selectedBottle?.name || '').trim();
  let explicitBottlePuesto = String(kitDetails?.bottlePuesto || '').trim();

  if (!bottleName) {
    const colonBottleMatch = combined.match(/(?:Frasco|Bote):\s*([^|•)\]]+?)(?:\s*\[([A-Z0-9-]+)\])?(?=\s*(?:\||•|\)|$))/i);
    if (colonBottleMatch) {
      bottleName = colonBottleMatch[1].trim();
      if (colonBottleMatch[2]) explicitBottlePuesto = colonBottleMatch[2].trim();
    } else {
      const bulletBottleMatch = combined.match(/(?:[•|])\s*((?:Bote|Frasco)\s+[^|•)\]]+?)(?:\s*\[([A-Z0-9-]+)\])?(?=\s*(?:\||•|\)|$))/i);
      if (bulletBottleMatch) {
        bottleName = bulletBottleMatch[1].trim();
        if (bulletBottleMatch[2]) explicitBottlePuesto = bulletBottleMatch[2].trim();
      }
    }
  }
  const targetBottleId = String(kitDetails?.bottleId || kitBottleIdFromId || '').trim();

  const bottleProd = Array.isArray(allProducts)
    ? allProducts.find(
        (p) =>
          (targetBottleId && p.id === targetBottleId) ||
          (bottleName && p.name && p.name.trim().toLowerCase() === bottleName.toLowerCase()) ||
          (bottleName && p.officialName && p.officialName.trim().toLowerCase() === bottleName.toLowerCase())
      )
    : null;

  if (!bottleName && bottleProd) {
    bottleName = bottleProd.name;
  }
  if (!bottleName) {
    bottleName = 'Bote Rey Luis 100ml Rosca';
  }

  const resolvedBottleImg = resolveBottleImageInfo(
    {
      productId: targetBottleId || bottleProd?.id,
      name: bottleName,
      product: bottleProd,
    },
    allProducts
  );

  const bottlePuesto = explicitBottlePuesto || bottleProd?.puesto || resolvedBottleImg?.puesto || 'B6';
  const bottleImageUrl = resolvedBottleImg?.imageUrl || '/images/botes/bote_100ml_rey_luis.jpg';

  // 5. Selección de Etiqueta y posición de Sticker + Caja
  const hasLabel =
    typeof kitDetails?.hasLabel === 'boolean'
      ? kitDetails.hasLabel
      : /sin\s+etiqueta|nolabel/i.test(combined)
      ? false
      : true;
  const labelTitle = hasLabel ? 'Con Etiqueta (Nombre impreso)' : 'Sin Etiqueta (Frasco liso)';

  const rawEssenceSku = String(essenceProd?.sku || '').trim();
  const idNumMatch = String(essenceProd?.id || targetEssenceId || '').match(/(\d+)$/);
  const numericEssenceSku = rawEssenceSku || (idNumMatch ? String(Number(idNumMatch[1])) : '');
  const targetStickerSku = numericEssenceSku ? `STK-${numericEssenceSku}`.toUpperCase() : '';
  const targetStickerId = numericEssenceSku ? `sticker-${numericEssenceSku}`.toLowerCase() : '';
  const cleanOrigForSticker = (origInfo?.originalName || inlineOriginalName || '')
    .replace(/\s+[HFUM]$/i, '')
    .trim()
    .toLowerCase();

  const stickerProd = Array.isArray(allProducts)
    ? allProducts.find((p) => {
        const pSku = String(p?.sku || '').trim().toUpperCase();
        const pId = String(p?.id || '').trim().toLowerCase();
        return (targetStickerSku && pSku === targetStickerSku) || (targetStickerId && pId === targetStickerId);
      }) ||
      (cleanOrigForSticker
        ? allProducts.find((p) => {
            const pSku = String(p?.sku || '').trim().toUpperCase();
            const pId = String(p?.id || '').trim().toLowerCase();
            if (!pSku.startsWith('STK-') && !pId.startsWith('sticker-')) return false;
            return String(p?.name || '').toLowerCase().includes(cleanOrigForSticker);
          })
        : undefined)
    : undefined;

  const labelPuesto = stickerProd?.puesto ? String(stickerProd.puesto).trim() : undefined;

  const boxProd = Array.isArray(allProducts)
    ? allProducts.find(
        (p) =>
          String(p?.sku || '').trim().toUpperCase() === 'EMP-CAJ-FIE' ||
          String(p?.id || '').trim().toLowerCase() === 'caja-regalo-edicion-fiestas'
      )
    : undefined;
  const boxPuesto = boxProd?.puesto ? String(boxProd.puesto).trim() : 'C2';

  return {
    isKit: true,
    fragranceName: fragranceName || 'Fragancia',
    originalName: origInfo?.originalName || inlineOriginalName,
    brand: origInfo?.brand || (essenceProd?.brand && !/aromaniak/i.test(essenceProd.brand) ? essenceProd.brand : undefined),
    essencePuesto,
    isPlus,
    concentrationTitle,
    bottleName,
    bottlePuesto,
    bottleImageUrl,
    hasLabel,
    labelTitle,
    labelPuesto,
    boxPuesto,
  };
}




