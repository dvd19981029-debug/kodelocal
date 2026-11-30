// src/lib/svTerritory.ts
// Catálogo oficial de Departamentos y Municipios para DTE de El Salvador (Ministerio de Hacienda / Factura Llama)

import svMunicipiosJson from './svMunicipiosData.json' with { type: 'json' };

export interface DepartamentoCatalogItem {
  id: string; // Código MH de 2 dígitos (ej. "06") - retrocompatibilidad
  nombre: string; // Nombre amigable - retrocompatibilidad
  nombre_depto: string; // Nombre oficial de la entidad (ej. "San Salvador")
  cod_depto: string; // Código de 3 letras para C807 Express (ej. "SLV")
  depto_mh: string; // Código oficial para Ministerio de Hacienda / DTE (ej. "06")
}

export interface MunicipioCatalogItem {
  id: string; // Código MH de 2 dígitos dentro del departamento (ej. "23")
  departamentoId: string; // Código de departamento (ej. "06")
  nombre: string;
}

export const DEPARTAMENTOS_CATALOG: DepartamentoCatalogItem[] = [
  { id: '01', nombre: 'Ahuachapán', nombre_depto: 'Ahuachapán', cod_depto: 'AHU', depto_mh: '01' },
  { id: '02', nombre: 'Santa Ana', nombre_depto: 'Santa Ana', cod_depto: 'ANA', depto_mh: '02' },
  { id: '03', nombre: 'Sonsonate', nombre_depto: 'Sonsonate', cod_depto: 'SON', depto_mh: '03' },
  { id: '04', nombre: 'Chalatenango', nombre_depto: 'Chalatenango', cod_depto: 'CHA', depto_mh: '04' },
  { id: '05', nombre: 'La Libertad', nombre_depto: 'La Libertad', cod_depto: 'LIB', depto_mh: '05' },
  { id: '06', nombre: 'San Salvador', nombre_depto: 'San Salvador', cod_depto: 'SLV', depto_mh: '06' },
  { id: '07', nombre: 'Cuscatlán', nombre_depto: 'Cuscatlán', cod_depto: 'CUS', depto_mh: '07' },
  { id: '08', nombre: 'La Paz', nombre_depto: 'La Paz', cod_depto: 'PAZ', depto_mh: '08' },
  { id: '09', nombre: 'Cabañas', nombre_depto: 'Cabañas', cod_depto: 'CAB', depto_mh: '09' },
  { id: '10', nombre: 'San Vicente', nombre_depto: 'San Vicente', cod_depto: 'VIC', depto_mh: '10' },
  { id: '11', nombre: 'Usulután', nombre_depto: 'Usulután', cod_depto: 'USU', depto_mh: '11' },
  { id: '12', nombre: 'San Miguel', nombre_depto: 'San Miguel', cod_depto: 'MIG', depto_mh: '12' },
  { id: '13', nombre: 'Morazán', nombre_depto: 'Morazán', cod_depto: 'MOR', depto_mh: '13' },
  { id: '14', nombre: 'La Unión', nombre_depto: 'La Unión', cod_depto: 'UNI', depto_mh: '14' },
  { id: '00', nombre: 'Otro (Para extranjeros)', nombre_depto: 'Otro (Para extranjeros)', cod_depto: 'EXT', depto_mh: '00' }
];

export const MUNICIPIOS_CATALOG: MunicipioCatalogItem[] = [
  // 01 - Ahuachapán
  { id: '13', departamentoId: '01', nombre: 'Ahuachapán Norte' },
  { id: '14', departamentoId: '01', nombre: 'Ahuachapán Centro' },
  { id: '15', departamentoId: '01', nombre: 'Ahuachapán Sur' },

  // 02 - Santa Ana
  { id: '14', departamentoId: '02', nombre: 'Santa Ana Norte' },
  { id: '15', departamentoId: '02', nombre: 'Santa Ana Centro' },
  { id: '16', departamentoId: '02', nombre: 'Santa Ana Este' },
  { id: '17', departamentoId: '02', nombre: 'Santa Ana Oeste' },

  // 03 - Sonsonate
  { id: '17', departamentoId: '03', nombre: 'Sonsonate Norte' },
  { id: '18', departamentoId: '03', nombre: 'Sonsonate Centro' },
  { id: '19', departamentoId: '03', nombre: 'Sonsonate Este' },
  { id: '20', departamentoId: '03', nombre: 'Sonsonate Oeste' },

  // 04 - Chalatenango
  { id: '34', departamentoId: '04', nombre: 'Chalatenango Norte' },
  { id: '35', departamentoId: '04', nombre: 'Chalatenango Centro' },
  { id: '36', departamentoId: '04', nombre: 'Chalatenango Sur' },

  // 05 - La Libertad
  { id: '23', departamentoId: '05', nombre: 'La Libertad Norte' },
  { id: '24', departamentoId: '05', nombre: 'La Libertad Centro' },
  { id: '25', departamentoId: '05', nombre: 'La Libertad Oeste' },
  { id: '26', departamentoId: '05', nombre: 'La Libertad Este' },
  { id: '27', departamentoId: '05', nombre: 'La Libertad Costa' },
  { id: '28', departamentoId: '05', nombre: 'La Libertad Sur' },

  // 06 - San Salvador
  { id: '20', departamentoId: '06', nombre: 'San Salvador Norte' },
  { id: '21', departamentoId: '06', nombre: 'San Salvador Oeste' },
  { id: '22', departamentoId: '06', nombre: 'San Salvador Este' },
  { id: '23', departamentoId: '06', nombre: 'San Salvador Centro' },
  { id: '24', departamentoId: '06', nombre: 'San Salvador Sur' },

  // 07 - Cuscatlán
  { id: '17', departamentoId: '07', nombre: 'Cuscatlán Norte' },
  { id: '18', departamentoId: '07', nombre: 'Cuscatlán Sur' },

  // 08 - La Paz
  { id: '23', departamentoId: '08', nombre: 'La Paz Oeste' },
  { id: '24', departamentoId: '08', nombre: 'La Paz Centro' },
  { id: '25', departamentoId: '08', nombre: 'La Paz Este' },

  // 09 - Cabañas
  { id: '10', departamentoId: '09', nombre: 'Cabañas Oeste' },
  { id: '11', departamentoId: '09', nombre: 'Cabañas Este' },

  // 10 - San Vicente
  { id: '14', departamentoId: '10', nombre: 'San Vicente Norte' },
  { id: '15', departamentoId: '10', nombre: 'San Vicente Sur' },

  // 11 - Usulután
  { id: '24', departamentoId: '11', nombre: 'Usulután Norte' },
  { id: '25', departamentoId: '11', nombre: 'Usulután Este' },
  { id: '26', departamentoId: '11', nombre: 'Usulután Oeste' },

  // 12 - San Miguel
  { id: '21', departamentoId: '12', nombre: 'San Miguel Norte' },
  { id: '22', departamentoId: '12', nombre: 'San Miguel Centro' },
  { id: '23', departamentoId: '12', nombre: 'San Miguel Oeste' },

  // 13 - Morazán
  { id: '27', departamentoId: '13', nombre: 'Morazán Norte' },
  { id: '28', departamentoId: '13', nombre: 'Morazán Sur' },

  // 14 - La Unión
  { id: '19', departamentoId: '14', nombre: 'La Unión Norte' },
  { id: '20', departamentoId: '14', nombre: 'La Unión Sur' },

  // 00 - Otro
  { id: '00', departamentoId: '00', nombre: 'Otro (Para extranjeros)' }
];

// Mapeos rápidos de nombres a códigos
export const DEPARTAMENTOS_CODES: Record<string, string> = {
  'Ahuachapán': '01',
  'Ahuachapan': '01',
  'Santa Ana': '02',
  'Sonsonate': '03',
  'Chalatenango': '04',
  'La Libertad': '05',
  'San Salvador': '06',
  'Cuscatlán': '07',
  'Cuscatlan': '07',
  'La Paz': '08',
  'Cabañas': '09',
  'Cabanas': '09',
  'San Vicente': '10',
  'Usulután': '11',
  'Usulutan': '11',
  'San Miguel': '12',
  'Morazán': '13',
  'Morazan': '13',
  'La Unión': '14',
  'La Union': '14',
  'Otro': '00',
  'Extranjero': '00'
};

// Aliases de distritos tradicionales a nuevos municipios
const DISTRITO_ALIASES: Record<string, { dept: string; muni: string }> = {
  // San Salvador
  'SAN SALVADOR': { dept: '06', muni: '23' },
  'MEJICANOS': { dept: '06', muni: '23' },
  'AYUTUXTEPEQUE': { dept: '06', muni: '23' },
  'CUSCATANCINGO': { dept: '06', muni: '23' },
  'CIUDAD DELGADO': { dept: '06', muni: '23' },
  'SAN MARCOS': { dept: '06', muni: '24' },
  'SANTO TOMAS': { dept: '06', muni: '24' },
  'SANTIAGO TEXACUANGOS': { dept: '06', muni: '24' },
  'PANCHIMALCO': { dept: '06', muni: '24' },
  'ROSARIO DE MORA': { dept: '06', muni: '24' },
  'SOYAPANGO': { dept: '06', muni: '22' },
  'ILOPANGO': { dept: '06', muni: '22' },
  'SAN MARTIN': { dept: '06', muni: '22' },
  'TONACATEPEQUE': { dept: '06', muni: '22' },
  'APOPA': { dept: '06', muni: '21' },
  'NEJAPA': { dept: '06', muni: '21' },
  'AGUILARES': { dept: '06', muni: '20' },
  'EL PAISNAL': { dept: '06', muni: '20' },
  'GUAZAPA': { dept: '06', muni: '20' },

  // La Libertad
  'SANTA TECLA': { dept: '05', muni: '28' },
  'COMASAGUA': { dept: '05', muni: '28' },
  'ANTIGUO CUSCATLAN': { dept: '05', muni: '26' },
  'HUIZUCAR': { dept: '05', muni: '26' },
  'NUEVO CUSCATLAN': { dept: '05', muni: '26' },
  'SAN JOSE VILLANUEVA': { dept: '05', muni: '26' },
  'ZARAGOZA': { dept: '05', muni: '26' },
  'COLON': { dept: '05', muni: '25' },
  'LOURDES': { dept: '05', muni: '25' },
  'SAN JUAN OPICO': { dept: '05', muni: '24' },
  'CIUDAD ARCE': { dept: '05', muni: '24' },
  'QUEZALTEPEQUE': { dept: '05', muni: '23' },
  'LA LIBERTAD': { dept: '05', muni: '27' },
  'PUERTO DE LA LIBERTAD': { dept: '05', muni: '27' },

  // Santa Ana
  'SANTA ANA': { dept: '02', muni: '15' },
  'CHALCHUAPA': { dept: '02', muni: '17' },
  'METAPAN': { dept: '02', muni: '14' },
  'COATEPEQUE': { dept: '02', muni: '16' },

  // San Miguel
  'SAN MIGUEL': { dept: '12', muni: '22' },

  // Sonsonate
  'SONSONATE': { dept: '03', muni: '18' },
  'ACAJUTLA': { dept: '03', muni: '20' }
};

const MH_DEPT_TO_C807_ID: Record<string, number> = {
  '01': 2,  // Ahuachapán
  '02': 13, // Santa Ana
  '03': 14, // Sonsonate
  '04': 4,  // Chalatenango
  '05': 6,  // La Libertad
  '06': 11, // San Salvador
  '07': 5,  // Cuscatlán
  '08': 7,  // La Paz
  '09': 3,  // Cabañas
  '10': 12, // San Vicente
  '11': 15, // Usulután
  '12': 10, // San Miguel
  '13': 9,  // Morazán
  '14': 8,  // La Unión
};

const CABECERA_BY_C807_DEPTO: Record<number, string> = {
  2: 'AHUACHAPAN',
  3: 'SENSUNTEPEQUE',
  4: 'CHALATENANGO',
  5: 'COJUTEPEQUE',
  6: 'SANTA TECLA',
  7: 'ZACATECOLUCA',
  8: 'LA UNION',
  9: 'SAN FRANCISCO GOTERA',
  10: 'SAN MIGUEL',
  11: 'SAN SALVADOR',
  12: 'SAN VICENTE',
  13: 'SANTA ANA',
  14: 'SONSONATE',
  15: 'USULUTAN',
};

function normalizeMuniStr(str?: string): string {
  return (str || '').trim().toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function toTitleCaseMuni(raw: string): string {
  const minorWords = new Set(['DE', 'DEL', 'LA', 'LAS', 'LOS', 'EL', 'Y']);
  return raw
    .trim()
    .split(/\s+/)
    .map((word, idx) => {
      const upper = word.toUpperCase();
      if (idx > 0 && minorWords.has(upper)) return upper.toLowerCase();
      return upper.charAt(0) + upper.slice(1).toLowerCase();
    })
    .join(' ');
}

/**
 * Obtiene la lista de municipios (nomenclatura tradicional de 262 municipios compatible con C807 y mapeada a MH)
 * correspondientes a un departamento.
 */
export function getMunicipiosByDepartamento(deptIdOrName: string): MunicipioCatalogItem[] {
  const deptCode = resolveDepartamentoCode(deptIdOrName);
  const c807DeptoId = MH_DEPT_TO_C807_ID[deptCode];
  if (!c807DeptoId) {
    return MUNICIPIOS_CATALOG.filter(m => m.departamentoId === deptCode);
  }

  const cabecera = CABECERA_BY_C807_DEPTO[c807DeptoId] || '';
  const records = ((svMunicipiosJson as unknown) as MunicipioRecord[])
    .filter(m => m.id_depto === c807DeptoId)
    .slice()
    .sort((a, b) => {
      const aIsCab = a.nombre_municipio.toUpperCase() === cabecera;
      const bIsCab = b.nombre_municipio.toUpperCase() === cabecera;
      if (aIsCab && !bIsCab) return -1;
      if (!aIsCab && bIsCab) return 1;
      return a.nombre_municipio.localeCompare(b.nombre_municipio, 'es');
    });

  return records.map(m => ({
    id: String(m.id_municipio),
    departamentoId: deptCode,
    nombre: toTitleCaseMuni(m.nombre_municipio),
  }));
}

/**
 * Normaliza un nombre de municipio guardado (incluyendo nomenclatura de 44 municipios como "San Salvador Centro",
 * variantes sin tildes o alias como "Delgado" / "Ciudad Delgado") al nombre exacto de getMunicipiosByDepartamento().
 * Si no pertenece al departamento o no se puede resolver, devuelve ''.
 */
export function normalizeMunicipioForDepartamento(
  deptIdOrName: string,
  muniName?: string,
  direccion?: string
): string {
  if (!deptIdOrName || !muniName || !muniName.trim()) return '';
  const available = getMunicipiosByDepartamento(deptIdOrName);
  if (available.length === 0) return '';

  const trimmed = muniName.trim();
  const exact = available.find(m => m.nombre === trimmed);
  if (exact) return exact.nombre;

  const clean = normalizeMuniStr(trimmed);
  const byNormalized = available.find(m => normalizeMuniStr(m.nombre) === clean);
  if (byNormalized) return byNormalized.nombre;

  const withoutCiudad = clean.replace(/^CIUDAD\s+/, '');
  const byCiudadAlias = available.find(
    m => normalizeMuniStr(m.nombre).replace(/^CIUDAD\s+/, '') === withoutCiudad
  );
  if (byCiudadAlias) return byCiudadAlias.nombre;

  const deptCode = resolveDepartamentoCode(deptIdOrName);
  const c807DeptoId = MH_DEPT_TO_C807_ID[deptCode];
  if (!c807DeptoId) return '';

  const records = ((svMunicipiosJson as unknown) as MunicipioRecord[]).filter(
    m => m.id_depto === c807DeptoId && normalizeMuniStr(m.nombre_mh) === clean
  );
  if (records.length > 0) {
    if (direccion) {
      const normDir = normalizeMuniStr(direccion);
      const byLength = records
        .slice()
        .sort((a, b) => b.nombre_municipio.length - a.nombre_municipio.length);
      const mentioned = byLength.find(m => normDir.includes(normalizeMuniStr(m.nombre_municipio)));
      if (mentioned) return toTitleCaseMuni(mentioned.nombre_municipio);
    }
    const cabecera = CABECERA_BY_C807_DEPTO[c807DeptoId];
    if (cabecera) {
      const cabMatch = records.find(m => normalizeMuniStr(m.nombre_municipio) === cabecera);
      if (cabMatch) return toTitleCaseMuni(cabMatch.nombre_municipio);
    }
    return toTitleCaseMuni(records[0].nombre_municipio);
  }

  return '';
}

/**
 * Normaliza cualquier entrada de departamento (nombre o código) a su código oficial MH de 2 dígitos.
 * Fallback seguro: "06" (San Salvador).
 */
export function resolveDepartamentoCode(deptIdOrName?: string): string {
  if (!deptIdOrName) return '06';
  const clean = deptIdOrName.trim();
  
  // Si ya viene en formato de código válido de 2 dígitos
  const pad = clean.padStart(2, '0');
  if (DEPARTAMENTOS_CATALOG.some(d => d.id === pad)) {
    return pad;
  }

  // Búsqueda por nombre
  const upper = clean.toUpperCase();
  for (const [key, val] of Object.entries(DEPARTAMENTOS_CODES)) {
    if (key.toUpperCase() === upper) {
      return val;
    }
  }

  // Búsqueda por coincidencia parcial en el catálogo
  const found = DEPARTAMENTOS_CATALOG.find(d => 
    d.nombre.toUpperCase().includes(upper) || upper.includes(d.nombre.toUpperCase())
  );
  if (found) return found.id;

  return '06';
}

/**
 * Normaliza cualquier entrada de municipio (sea de los 262 tradicionales o de los 44 nuevos)
 * a un código válido de 2 dígitos dentro del departamento especificado para Hacienda DTE.
 */
export function resolveMunicipioCode(deptCode: string, muniIdOrName?: string): string {
  const munisOfDept = MUNICIPIOS_CATALOG.filter(m => m.departamentoId === deptCode);
  if (munisOfDept.length === 0) return '00';

  if (!muniIdOrName) {
    const centro = munisOfDept.find(m => m.nombre.toUpperCase().includes('CENTRO'));
    return (centro || munisOfDept[0]).id;
  }

  const clean = muniIdOrName.trim();
  const pad = clean.padStart(2, '0');

  // 1. Si ya es un código MH de 2 dígitos y existe en este departamento:
  const matchById = munisOfDept.find(m => m.id === pad);
  if (matchById) return matchById.id;

  const cleanUpper = normalizeMuniStr(clean);

  // 2. Buscar primero en el catálogo de 262 municipios tradicionales (svMunicipiosData.json)
  const c807DeptoId = MH_DEPT_TO_C807_ID[deptCode];
  const allKode = (svMunicipiosJson as unknown) as MunicipioRecord[];
  const exactTraditionalInDept = allKode.find(
    m => (!c807DeptoId || m.id_depto === c807DeptoId) && normalizeMuniStr(m.nombre_municipio) === cleanUpper
  );
  if (exactTraditionalInDept) {
    return String(exactTraditionalInDept.municipio_mh).padStart(2, '0');
  }

  // 3. Búsqueda por nombre en los 44 municipios nuevos del departamento (retrocompatibilidad)
  const matchByName = munisOfDept.find(m => {
    const norm = normalizeMuniStr(m.nombre);
    return norm === cleanUpper || cleanUpper.includes(norm) || norm.includes(cleanUpper);
  });
  if (matchByName) return matchByName.id;

  // 4. Revisar alias tradicionales de distritos
  const aliasKey = Object.keys(DISTRITO_ALIASES).find(k => 
    normalizeMuniStr(k) === cleanUpper
  );
  if (aliasKey) {
    const alias = DISTRITO_ALIASES[aliasKey];
    if (alias.dept === deptCode) {
      const matchAlias = munisOfDept.find(m => m.id === alias.muni);
      if (matchAlias) return matchAlias.id;
    }
  }

  // 5. Fallback garantizado: municipio centro o primer municipio del depto
  const fallback = munisOfDept.find(m => m.nombre.toUpperCase().includes('CENTRO')) || munisOfDept[0];
  return fallback.id;
}

/**
 * Obtiene el nombre legible de un departamento por su código
 */
export function getDepartamentoNombre(deptCode: string): string {
  const found = DEPARTAMENTOS_CATALOG.find(d => d.id === deptCode);
  return found ? found.nombre : 'San Salvador';
}

/**
 * Obtiene el nombre legible de un municipio por sus códigos
 */
export function getMunicipioNombre(deptCode: string, muniCode: string): string {
  const found = MUNICIPIOS_CATALOG.find(m => m.departamentoId === deptCode && m.id === muniCode);
  return found ? found.nombre : 'San Salvador Centro';
}

/**
 * Mapeo de nombres de departamentos a códigos C807 Express (3 letras)
 */
export const DEPARTAMENTOS_C807_CODES: Record<string, string> = {
  'Ahuachapán': 'AHU',
  'Ahuachapan': 'AHU',
  'Santa Ana': 'ANA',
  'Sonsonate': 'SON',
  'Chalatenango': 'CHA',
  'La Libertad': 'LIB',
  'San Salvador': 'SLV',
  'Cuscatlán': 'CUS',
  'Cuscatlan': 'CUS',
  'La Paz': 'PAZ',
  'Cabañas': 'CAB',
  'Cabanas': 'CAB',
  'San Vicente': 'VIC',
  'Usulután': 'USU',
  'Usulutan': 'USU',
  'San Miguel': 'MIG',
  'Morazán': 'MOR',
  'Morazan': 'MOR',
  'La Unión': 'UNI',
  'La Union': 'UNI',
};

/**
 * Resuelve el código de 3 letras requerido por C807 Express (ej. "SLV", "AHU", "LIB")
 * a partir de un nombre de departamento o de su código MH.
 */
export function resolveC807DeptoCode(deptNameOrMhCode?: string): string {
  if (!deptNameOrMhCode) return 'SLV';
  const clean = deptNameOrMhCode.trim();

  // Si ya es un código C807 de 3 letras válido
  const upper = clean.toUpperCase();
  const validCodes = Object.values(DEPARTAMENTOS_C807_CODES);
  if (validCodes.includes(upper)) return upper;

  // Búsqueda por código MH (ej. "06" -> "SLV")
  const pad = clean.padStart(2, '0');
  const byMh = DEPARTAMENTOS_CATALOG.find(d => d.depto_mh === pad || d.id === pad);
  if (byMh) return byMh.cod_depto;

  // Búsqueda en el diccionario de C807
  for (const [key, val] of Object.entries(DEPARTAMENTOS_C807_CODES)) {
    if (key.toUpperCase() === upper) return val;
  }

  // Búsqueda aproximada en el catálogo
  const found = DEPARTAMENTOS_CATALOG.find(d =>
    d.nombre_depto.toUpperCase().includes(upper) || upper.includes(d.nombre_depto.toUpperCase())
  );
  if (found) return found.cod_depto;

  return 'SLV';
}

/**
 * Resuelve el código de 2 dígitos requerido por el Ministerio de Hacienda / DTE (ej. "06", "01")
 * a partir de un nombre de departamento o del código C807 de 3 letras.
 */
export function resolveMhDeptoCode(deptNameOrC807Code?: string): string {
  if (!deptNameOrC807Code) return '06';
  const clean = deptNameOrC807Code.trim().toUpperCase();

  // Si es un código C807 (ej. "SLV" -> "06")
  const byC807 = DEPARTAMENTOS_CATALOG.find(d => d.cod_depto.toUpperCase() === clean);
  if (byC807) return byC807.depto_mh;

  return resolveDepartamentoCode(deptNameOrC807Code);
}

export interface MunicipioRecord {
  id_municipio: number;
  nombre_municipio: string;
  id_depto: number;
  municipio_mh: string;
  nombre_mh: string;
}

export const MUNICIPIOS_KODE: MunicipioRecord[] = (svMunicipiosJson as unknown) as MunicipioRecord[];

/**
 * Mapeo de departamento a su id_depto oficial (2 al 15)
 */
export const DEPTO_TO_ID: Record<string, number> = {
  'Ahuachapán': 2, 'Ahuachapan': 2,
  'Cabañas': 3, 'Cabanas': 3,
  'Chalatenango': 4,
  'Cuscatlán': 5, 'Cuscatlan': 5,
  'La Libertad': 6,
  'La Paz': 7,
  'La Unión': 8, 'La Union': 8,
  'Morazán': 9, 'Morazan': 9,
  'San Miguel': 10,
  'San Salvador': 11,
  'San Vicente': 12,
  'Santa Ana': 13,
  'Sonsonate': 14,
  'Usulután': 15, 'Usulutan': 15
};

/**
 * Obtiene los municipios de un departamento por su id_depto (2 al 15) o nombre de departamento.
 */
export function getMunicipiosByDepto(deptoIdOrName: number | string): MunicipioRecord[] {
  if (typeof deptoIdOrName === 'number') {
    return MUNICIPIOS_KODE.filter(m => m.id_depto === deptoIdOrName);
  }

  const id = DEPTO_TO_ID[deptoIdOrName.trim()] || 11;
  return MUNICIPIOS_KODE.filter(m => m.id_depto === id);
}

/**
 * Resuelve el id_municipio numérico para C807 Express a partir del nombre del municipio (tradicional o MH)
 */
export function resolveC807MunicipioId(muniName: string, idDepto?: number, direccion?: string): number {
  const clean = normalizeMuniStr(muniName);
  if (!clean) return 194;

  // 1. Coincidencia exacta con el municipio tradicional dentro del departamento
  const exactInDept = MUNICIPIOS_KODE.find(
    m => (!idDepto || m.id_depto === idDepto) && normalizeMuniStr(m.nombre_municipio) === clean
  );
  if (exactInDept) return exactInDept.id_municipio;

  // 2. Coincidencia exacta con el municipio tradicional en cualquier departamento
  const exactAny = MUNICIPIOS_KODE.find(m => normalizeMuniStr(m.nombre_municipio) === clean);
  if (exactAny) return exactAny.id_municipio;

  // 3. Si viene un nombre de la nomenclatura nueva (ej. "La Paz Oeste", "San Salvador Centro"),
  //    verificar primero si la dirección menciona explícitamente alguno de los distritos tradicionales de ese grupo
  const groupMatches = MUNICIPIOS_KODE.filter(
    m => (!idDepto || m.id_depto === idDepto) && normalizeMuniStr(m.nombre_mh).includes(clean)
  );
  if (groupMatches.length > 0) {
    if (direccion) {
      const normDir = normalizeMuniStr(direccion);
      // Ordenar de nombre más largo a más corto para evitar falsos positivos parciales
      const byLength = groupMatches
        .slice()
        .sort((a, b) => b.nombre_municipio.length - a.nombre_municipio.length);
      const mentionedInAddress = byLength.find(m => normDir.includes(normalizeMuniStr(m.nombre_municipio)));
      if (mentionedInAddress) return mentionedInAddress.id_municipio;
    }

    // Preferir la cabecera departamental si pertenece a este grupo (ej. San Salvador en San Salvador Centro, Santa Tecla en La Libertad Sur)
    const deptCabecera = idDepto ? CABECERA_BY_C807_DEPTO[idDepto] : undefined;
    if (deptCabecera) {
      const cabMatch = groupMatches.find(m => normalizeMuniStr(m.nombre_municipio) === deptCabecera);
      if (cabMatch) return cabMatch.id_municipio;
    }

    return groupMatches[0].id_municipio;
  }

  return 194;
}

/**
 * Resuelve el código de 2 dígitos del municipio para Factura Llama / MH (ej. "23")
 */
export function resolveMhMunicipioCodeFromKode(muniName: string, idDepto?: number): string {
  const raw = (muniName || '').trim();
  if (/^\d{1,2}$/.test(raw)) {
    return raw.padStart(2, '0');
  }
  const clean = normalizeMuniStr(raw);
  if (!clean) return '23';
  const exact = MUNICIPIOS_KODE.find(
    m => (!idDepto || m.id_depto === idDepto) && normalizeMuniStr(m.nombre_municipio) === clean
  );
  if (exact) return String(exact.municipio_mh).padStart(2, '0');

  const found = MUNICIPIOS_KODE.find(
    m => (!idDepto || m.id_depto === idDepto) && normalizeMuniStr(m.nombre_mh).includes(clean)
  );
  return found ? String(found.municipio_mh).padStart(2, '0') : '23';
}



