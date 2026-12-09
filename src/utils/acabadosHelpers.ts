import {
  AcabadoCatalogoBaseItem,
  CORONACIONES_CATALOGO_BASE,
  CORONACION_FAMILIAS_META,
  FamiliaAcabado,
  FamiliaAcabadoMeta,
  GAMAS_ACABADOS_ORDER,
  GamaAcabado,
  RECUBRIMIENTOS_CATALOGO_BASE,
  RECUBRIMIENTO_FAMILIAS_META,
  TexturaTipoAcabado,
} from '../data/acabadosCatalogoBase';
import {
  DisposicionCoronacion,
  FormatoPiezaCm,
  Material,
  PerfilCoronacion,
} from '../features/presupuestos/types/presupuestos';

export interface AcabadoSelectableItem {
  id: string;
  tipo: 'recubrimiento' | 'coronacion';
  nombre: string;
  familia: string;
  familiaLabel: string;
  gama: GamaAcabado;
  precio: number;
  unidad: 'm2' | 'ml';
  colorHex: string;
  colorSecundarioHex: string;
  colorJuntaHex: string;
  aguaTinteHex?: string;
  texturaTipo: TexturaTipoAcabado;
  fabricante?: string;
  serie?: string;
  urlFabricante?: string;
  imagenUrl?: string;
  formatoPiezaCm?: FormatoPiezaCm;
  disposicionCoronacion?: DisposicionCoronacion;
  perfilCoronacion?: PerfilCoronacion;
  orden: number;
}

export interface AcabadoFamilyGroup {
  familia: string;
  label: string;
  descripcion: string;
  texturaTipo: TexturaTipoAcabado;
  unidad: 'm2' | 'ml';
  minPrice: number;
  items: AcabadoSelectableItem[];
  previewColors: string[];
  gamaMinPrices: Partial<Record<GamaAcabado, number>>;
}

export const HEX_COLOR_REGEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

export function isValidHexColor(hex?: unknown): hex is string {
  return typeof hex === 'string' && HEX_COLOR_REGEX.test(hex.trim());
}

export function pickPositivePrice(...values: unknown[]): number {
  for (const val of values) {
    const num = typeof val === 'string' ? Number(val) : val;
    if (typeof num === 'number' && Number.isFinite(num) && num > 0) {
      return Math.round((num + Number.EPSILON) * 100) / 100;
    }
  }
  return 0;
}

function stripAccents(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function normalizeGama(raw?: string | null): GamaAcabado {
  const s = stripAccents(raw || '');
  if (s.includes('extra') || s.includes('premium') || s.includes('lujo') || s.includes('alta')) {
    return 'Extra';
  }
  if (s.includes('medio') || s.includes('media') || s.includes('estandar') || s.includes('standard')) {
    return 'Medio';
  }
  return 'Básico';
}

export function normalizeFamiliaKey(
  raw: string | undefined | null,
  tipo: 'recubrimiento' | 'coronacion'
): string {
  const s = stripAccents(raw || '');
  if (tipo === 'recubrimiento') {
    if (s.includes('liner') || s.includes('lamina') || s.includes('pvc') || s.includes('armada')) {
      return 'liner';
    }
    if (s.includes('micro') || s.includes('cemento')) {
      return 'microcemento';
    }
    if (s.includes('porcel') || s.includes('ceram') || s.includes('gres_porcel')) {
      return 'porcelanico';
    }
    if (s.includes('pintura') || s.includes('clorocaucho')) {
      return 'pintura';
    }
    if (
      s.includes('gresite') ||
      s.includes('mosaico') ||
      s.includes('vitreo') ||
      s === 'recubrimiento' ||
      s === 'recubrimientos' ||
      s === ''
    ) {
      return 'gresite';
    }
    return s.replace(/\s+/g, '_');
  }

  if (
    s.includes('cor_comp') ||
    s.includes('compos') ||
    s.includes('tecnol') ||
    s.includes('wpc') ||
    s.includes('tarimatec') ||
    s.includes('visendum') ||
    s.includes('teak')
  ) {
    return 'composite';
  }
  if (s.includes('hormig') || s.includes('concret') || s.includes('prefabricad')) {
    return 'hormigon';
  }
  if (
    s.includes('mader') ||
    s.includes('teka') ||
    s.includes('teca') ||
    s.includes('ipe') ||
    s.includes('pino') ||
    s.includes('bamb') ||
    s.includes('elondo')
  ) {
    return 'madera';
  }
  if (
    s.includes('piedra') ||
    s.includes('travert') ||
    s.includes('caliza') ||
    s.includes('pizarra') ||
    s === 'coronacion' ||
    s === 'coronaciones' ||
    s === ''
  ) {
    return 'piedra_natural';
  }
  return s.replace(/\s+/g, '_');
}

export function getFamiliaMetaList(tipo: 'recubrimiento' | 'coronacion'): readonly FamiliaAcabadoMeta[] {
  return tipo === 'recubrimiento' ? RECUBRIMIENTO_FAMILIAS_META : CORONACION_FAMILIAS_META;
}

export function getFamiliaLabel(familia: string, tipo: 'recubrimiento' | 'coronacion'): string {
  const meta = getFamiliaMetaList(tipo).find(m => m.id === familia);
  if (meta) return meta.label;
  if (familia === 'pintura') return 'Pintura (Clorocaucho / Epoxi)';
  return familia
    .replace(/_/g, ' ')
    .replace(/\b\w/g, c => c.toUpperCase());
}

export function getDefaultTexturaForFamilia(
  familia: string,
  tipo: 'recubrimiento' | 'coronacion'
): TexturaTipoAcabado {
  const meta = getFamiliaMetaList(tipo).find(m => m.id === familia);
  if (meta) return meta.texturaTipo;
  if (familia === 'pintura') return 'pintura';
  return tipo === 'recubrimiento' ? 'gresite' : 'piedra';
}

export function getBasePriceForFamiliaGama(
  familia: string,
  gama: GamaAcabado,
  tipo: 'recubrimiento' | 'coronacion'
): number {
  const meta = getFamiliaMetaList(tipo).find(m => m.id === familia);
  if (meta) return meta.preciosGama[gama];
  return tipo === 'recubrimiento' ? 45 : 48;
}

function getFallbackDefaultsByFamilia(
  familia: string,
  tipo: 'recubrimiento' | 'coronacion'
): {
  colorHex: string;
  colorSecundarioHex: string;
  colorJuntaHex: string;
  aguaTinteHex?: string;
} {
  const list = tipo === 'recubrimiento' ? RECUBRIMIENTOS_CATALOGO_BASE : CORONACIONES_CATALOGO_BASE;
  const match = list.find(i => i.familia === familia) || list[0];
  return {
    colorHex: match.colorHex,
    colorSecundarioHex: match.colorSecundarioHex,
    colorJuntaHex: match.colorJuntaHex,
    aguaTinteHex: match.aguaTinteHex,
  };
}

function fromBaseCatalogItem(item: AcabadoCatalogoBaseItem): AcabadoSelectableItem {
  return {
    id: item.id,
    tipo: item.tipo,
    nombre: item.nombre,
    familia: item.familia,
    familiaLabel: item.familiaLabel,
    gama: item.gama,
    precio: item.precio,
    unidad: item.unidad,
    colorHex: item.colorHex,
    colorSecundarioHex: item.colorSecundarioHex,
    colorJuntaHex: item.colorJuntaHex,
    aguaTinteHex: item.aguaTinteHex,
    texturaTipo: item.texturaTipo,
    fabricante: item.fabricante,
    serie: item.serie,
    urlFabricante: item.urlFabricante,
    formatoPiezaCm: getDefaultFormatoPieza(item.familia, item.tipo),
    disposicionCoronacion:
      item.tipo === 'coronacion'
        ? getDefaultDisposicionCoronacion(item.familia)
        : undefined,
    perfilCoronacion: item.tipo === 'coronacion' ? 'recto' : undefined,
    orden: item.orden,
  };
}

export const PORCELANICO_FORMATOS_CM: readonly FormatoPiezaCm[] = [
  { largo: 20, ancho: 20, etiqueta: '20×20 cm' },
  { largo: 60, ancho: 30, etiqueta: '30×60 cm' },
  { largo: 60, ancho: 60, etiqueta: '60×60 cm' },
  { largo: 120, ancho: 60, etiqueta: '60×120 cm' },
];

export const GRESITE_FORMATOS_CM: readonly FormatoPiezaCm[] = [
  { largo: 2.5, ancho: 2.5, etiqueta: '2,5×2,5 cm' },
  { largo: 5, ancho: 5, etiqueta: '5×5 cm' },
];

export const CORONACION_FORMATOS_CM: readonly FormatoPiezaCm[] = [
  { largo: 50, ancho: 33, etiqueta: '50×33 cm' },
  { largo: 60, ancho: 33, etiqueta: '60×33 cm' },
  { largo: 80, ancho: 33, etiqueta: '80×33 cm' },
  { largo: 100, ancho: 33, etiqueta: '100×33 cm' },
  { largo: 50, ancho: 50, etiqueta: '50×50 cm' },
  { largo: 60, ancho: 60, etiqueta: '60×60 cm' },
];

export const DISPOSICIONES_CORONACION: readonly {
  id: DisposicionCoronacion;
  label: string;
  descripcion: string;
}[] = [
  {
    id: 'losas_rectangulares',
    label: 'Losas rectas',
    descripcion: 'Piezas alineadas con juntas perpendiculares al borde del agua.',
  },
  {
    id: 'losas_rompejuntas',
    label: 'A rompejuntas',
    descripcion: 'Doble hilada trabada escalonada ideal para bordes anchos.',
  },
  {
    id: 'lamas_longitudinales',
    label: 'Lamas largas',
    descripcion: 'Tiras paralelas al perímetro de la piscina.',
  },
  {
    id: 'lamas_transversales',
    label: 'Lamas cruzadas',
    descripcion: 'Tiras cortas perpendiculares al borde del agua.',
  },
] as const;

export const PERFILES_CORONACION: readonly {
  id: PerfilCoronacion;
  label: string;
}[] = [
  { id: 'recto', label: 'Borde recto' },
  { id: 'media_cana', label: 'Media caña' },
  { id: 'biselado', label: 'Biselado' },
] as const;

export interface DefaultCoronacionConfig {
  disposicion: DisposicionCoronacion;
  perfil: PerfilCoronacion;
  formatoPiezaCm: FormatoPiezaCm;
}

export interface FamilyPreferencesSnapshot {
  formatoPiezaCm?: FormatoPiezaCm;
  disposicionCoronacion?: DisposicionCoronacion;
  perfilCoronacion?: PerfilCoronacion;
}

export function getDefaultCoronacionConfig(familia: string): DefaultCoronacionConfig {
  const key = normalizeFamiliaKey(familia, 'coronacion');
  if (key === 'composite' || key === 'madera') {
    return {
      disposicion: 'lamas_longitudinales',
      perfil: 'recto',
      formatoPiezaCm: { ...CORONACION_FORMATOS_CM[3] }, // 100×33 cm
    };
  }
  // hormigon | piedra_natural | fallback
  return {
    disposicion: 'losas_rectangulares',
    perfil: 'recto',
    formatoPiezaCm: { ...CORONACION_FORMATOS_CM[1] }, // 60×33 cm
  };
}

export function getDefaultRecubrimientoFormato(familia: string): FormatoPiezaCm | undefined {
  const key = normalizeFamiliaKey(familia, 'recubrimiento');
  if (key === 'porcelanico') return { ...PORCELANICO_FORMATOS_CM[2] }; // 60×60 cm
  if (key === 'gresite') return { ...GRESITE_FORMATOS_CM[0] }; // 2,5×2,5 cm
  return undefined; // liner / microcemento: superficie continua sin rejilla de baldosa
}

export function getDefaultDisposicionCoronacion(familia: string): DisposicionCoronacion {
  return getDefaultCoronacionConfig(familia).disposicion;
}

export function getDisposicionCoronacionLabel(disposicion?: DisposicionCoronacion): string {
  return DISPOSICIONES_CORONACION.find(d => d.id === disposicion)?.label || 'Losas rectas';
}

export function getPerfilCoronacionLabel(perfil?: PerfilCoronacion): string {
  return PERFILES_CORONACION.find(p => p.id === perfil)?.label || 'Borde recto';
}

export function getCopingWidthMeters(formato?: FormatoPiezaCm | null): number {
  const anchoCm = Number(formato?.ancho);
  if (!Number.isFinite(anchoCm) || anchoCm <= 0) return 0.36;
  return Math.min(0.7, Math.max(0.2, anchoCm / 100));
}

export function getFormatosPresetsParaFamilia(
  familia: string,
  tipo: 'recubrimiento' | 'coronacion'
): FormatoPiezaCm[] {
  if (tipo === 'recubrimiento') {
    const key = normalizeFamiliaKey(familia, 'recubrimiento');
    if (key === 'porcelanico') return [...PORCELANICO_FORMATOS_CM];
    if (key === 'gresite') return [...GRESITE_FORMATOS_CM];
    return [];
  }
  return [...CORONACION_FORMATOS_CM];
}

export function getDefaultFormatoPieza(
  familia: string,
  tipo: 'recubrimiento' | 'coronacion'
): FormatoPiezaCm | undefined {
  if (tipo === 'recubrimiento') {
    return getDefaultRecubrimientoFormato(familia);
  }
  return getDefaultCoronacionConfig(familia).formatoPiezaCm;
}

/**
 * Construye una selección de acabado completamente aislada de cualquier familia previa:
 * utiliza exclusivamente las preferencias guardadas para esa familia o sus valores por defecto.
 */
export function buildIsolatedAcabadoSelection(
  targetModel: AcabadoSelectableItem,
  savedFamilyPrefs?: FamilyPreferencesSnapshot
): AcabadoSelectableItem {
  if (targetModel.tipo === 'coronacion') {
    const defaults = getDefaultCoronacionConfig(targetModel.familia);
    return {
      ...targetModel,
      formatoPiezaCm: savedFamilyPrefs?.formatoPiezaCm
        ? { ...savedFamilyPrefs.formatoPiezaCm }
        : { ...defaults.formatoPiezaCm },
      disposicionCoronacion: savedFamilyPrefs?.disposicionCoronacion ?? defaults.disposicion,
      perfilCoronacion: savedFamilyPrefs?.perfilCoronacion ?? defaults.perfil,
    };
  }

  const presets = getFormatosPresetsParaFamilia(targetModel.familia, 'recubrimiento');
  const defaultFmt = getDefaultRecubrimientoFormato(targetModel.familia);
  return {
    ...targetModel,
    formatoPiezaCm:
      presets.length === 0
        ? undefined
        : savedFamilyPrefs?.formatoPiezaCm
          ? { ...savedFamilyPrefs.formatoPiezaCm }
          : defaultFmt
            ? { ...defaultFmt }
            : undefined,
    disposicionCoronacion: undefined,
    perfilCoronacion: undefined,
  };
}

export function formatFormatoPiezaLabel(formato?: FormatoPiezaCm | null): string {
  if (!formato) return '';
  if (formato.etiqueta && !formato.esPersonalizado) return formato.etiqueta;
  const fmtNum = (n: number) =>
    Number.isInteger(n) ? String(n) : String(n).replace('.', ',');
  const a = Number(formato.ancho) || 0;
  const l = Number(formato.largo) || 0;
  if (a <= 0 || l <= 0) return '';
  return a <= l ? `${fmtNum(a)}×${fmtNum(l)} cm` : `${fmtNum(l)}×${fmtNum(a)} cm`;
}

const GENERIC_LEGACY_NAMES = new Set([
  '',
  'sin nombre',
  'gresite',
  'liner',
  'lamina armada',
  'liner / lamina armada',
  'microcemento',
  'porcelanico',
  'composite',
  'hormigon',
  'madera',
  'piedra',
  'piedra natural',
  'recubrimiento',
  'recubrimientos',
  'coronacion',
  'coronaciones',
]);

const BASE_ITEMS_BY_ID = new Map<string, AcabadoCatalogoBaseItem>(
  [...RECUBRIMIENTOS_CATALOGO_BASE, ...CORONACIONES_CATALOGO_BASE].map(item => [item.id, item])
);

/**
 * Detecta los documentos genéricos legacy (sin colorHex real ni modelo específico)
 * para filtrarlos sin borrar documentos de Firestore ni ocultar acabados reales creados en Admin.
 */
export function isGenericLegacyPlaceholder(
  raw: any,
  tipo: 'recubrimiento' | 'coronacion'
): boolean {
  if (!raw) return true;
  const id = String(raw.id || '').trim();
  if (id && BASE_ITEMS_BY_ID.has(id)) return false;
  if (isValidHexColor(raw.colorHex)) return false;

  const rawPrice = pickPositivePrice(
    tipo === 'recubrimiento' ? raw.precioM2 : raw.precioML,
    raw.precio,
    raw.precioBase,
    raw.precio_base,
    raw.price
  );
  if (rawPrice <= 0 || rawPrice === 10) return true;

  const normName = stripAccents(String(raw.nombre || raw.name || ''));
  if (GENERIC_LEGACY_NAMES.has(normName)) return true;

  const hasImage =
    (Array.isArray(raw.imagenes) && raw.imagenes.some((img: any) => Boolean(img?.url))) ||
    Boolean(raw.imagenUrl || raw.image || raw.imagen);
  const hasBrandMeta = Boolean(raw.fabricante || raw.serie);

  return !hasImage && !hasBrandMeta;
}

const pickNonGenericFamilySource = (raw: any): string | undefined => {
  const candidates = [raw.familia, raw.material, raw.tipo, raw.nombre];
  for (const c of candidates) {
    if (typeof c !== 'string') continue;
    const norm = stripAccents(c);
    if (!norm || norm === 'recubrimiento' || norm === 'recubrimientos' || norm === 'coronacion' || norm === 'coronaciones') {
      continue;
    }
    return c;
  }
  return raw.nombre;
};

/**
 * Normaliza los acabados desde Firestore (o usa el catálogo base cuando faltan familias/modelos),
 * descartando entradas legacy genéricas/de relleno sin borrar nada en Firestore y preservando
 * cualquier acabado real creado manualmente en Admin.
 */
export function normalizeAcabadosCatalog(
  rawItems: any[],
  tipo: 'recubrimiento' | 'coronacion'
): AcabadoSelectableItem[] {
  const baseList = tipo === 'recubrimiento' ? RECUBRIMIENTOS_CATALOGO_BASE : CORONACIONES_CATALOGO_BASE;
  const defaultUnit: 'm2' | 'ml' = tipo === 'recubrimiento' ? 'm2' : 'ml';

  const mapped: AcabadoSelectableItem[] = [];
  const seenIds = new Set<string>();

  for (const raw of rawItems || []) {
    if (!raw) continue;
    const isVisible = raw.visible !== false && raw.activo !== false && raw.active !== false;
    if (!isVisible) continue;

    if (isGenericLegacyPlaceholder(raw, tipo)) {
      continue;
    }

    const id = String(raw.id || '').trim();
    const baseRef = id ? BASE_ITEMS_BY_ID.get(id) : undefined;
    const familiaRaw = baseRef?.familia || pickNonGenericFamilySource(raw);
    const familia = normalizeFamiliaKey(familiaRaw, tipo);
    const gama = normalizeGama(raw.gama || raw.categoria || raw.calidad || baseRef?.gama);

    const rawPrice = pickPositivePrice(
      tipo === 'recubrimiento' ? raw.precioM2 : raw.precioML,
      raw.precio,
      raw.precioBase,
      raw.precio_base,
      raw.price
    );

    const precio =
      rawPrice > 0
        ? rawPrice
        : baseRef?.precio ?? getBasePriceForFamiliaGama(familia, gama, tipo);

    const defaults = getFallbackDefaultsByFamilia(familia, tipo);
    const colorHex = isValidHexColor(raw.colorHex)
      ? raw.colorHex.trim()
      : baseRef?.colorHex || defaults.colorHex;
    const colorSecundarioHex = isValidHexColor(raw.colorSecundarioHex)
      ? raw.colorSecundarioHex.trim()
      : baseRef?.colorSecundarioHex || defaults.colorSecundarioHex;
    const colorJuntaHex = isValidHexColor(raw.colorJuntaHex)
      ? raw.colorJuntaHex.trim()
      : baseRef?.colorJuntaHex || defaults.colorJuntaHex;
    const aguaTinteHex =
      tipo === 'recubrimiento'
        ? isValidHexColor(raw.aguaTinteHex)
          ? raw.aguaTinteHex.trim()
          : baseRef?.aguaTinteHex || defaults.aguaTinteHex
        : undefined;

    const imagenUrl =
      (Array.isArray(raw.imagenes) && raw.imagenes[0]?.url) ||
      (typeof raw.imagenUrl === 'string' && raw.imagenUrl) ||
      (typeof raw.image === 'string' && raw.image) ||
      undefined;

    const item: AcabadoSelectableItem = {
      id: id || `${tipo}_${familia}_${mapped.length + 1}`,
      tipo,
      nombre: raw.nombre || baseRef?.nombre || getFamiliaLabel(familia, tipo),
      familia,
      familiaLabel: getFamiliaLabel(familia, tipo),
      gama,
      precio,
      unidad: defaultUnit,
      colorHex,
      colorSecundarioHex,
      colorJuntaHex,
      aguaTinteHex,
      texturaTipo:
        familia === 'composite'
          ? 'composite'
          : (raw.texturaTipo as TexturaTipoAcabado) ||
            baseRef?.texturaTipo ||
            getDefaultTexturaForFamilia(familia, tipo),
      fabricante: raw.fabricante || baseRef?.fabricante,
      serie: raw.serie || baseRef?.serie,
      urlFabricante: raw.urlFabricante || baseRef?.urlFabricante,
      imagenUrl: imagenUrl || undefined,
      formatoPiezaCm: raw.formatoPiezaCm || getDefaultFormatoPieza(familia, tipo),
      disposicionCoronacion:
        tipo === 'coronacion'
          ? raw.disposicionCoronacion || getDefaultDisposicionCoronacion(familia)
          : undefined,
      perfilCoronacion:
        tipo === 'coronacion' ? raw.perfilCoronacion || 'recto' : undefined,
      orden:
        typeof raw.ordenVisualizacion === 'number'
          ? raw.ordenVisualizacion
          : typeof raw.orden === 'number'
            ? raw.orden
            : baseRef?.orden ?? 999,
    };

    if (!seenIds.has(item.id)) {
      seenIds.add(item.id);
      mapped.push(item);
    }
  }

  // Asegurar que las 4 familias base tengan al menos los modelos base si Firestore aún no se ha sincronizado
  for (const baseItem of baseList) {
    if (!seenIds.has(baseItem.id)) {
      const hasRichModelsInFamily = mapped.some(
        m => m.familia === baseItem.familia && m.id.startsWith(tipo === 'recubrimiento' ? 'rec_' : 'cor_')
      );
      if (!hasRichModelsInFamily) {
        seenIds.add(baseItem.id);
        mapped.push(fromBaseCatalogItem(baseItem));
      }
    }
  }

  mapped.sort((a, b) => {
    if (a.orden !== b.orden) return a.orden - b.orden;
    const gamaDiff = GAMAS_ACABADOS_ORDER.indexOf(a.gama) - GAMAS_ACABADOS_ORDER.indexOf(b.gama);
    if (gamaDiff !== 0) return gamaDiff;
    return a.precio - b.precio || a.nombre.localeCompare(b.nombre);
  });

  return mapped;
}

export function groupAcabadosByFamily(
  items: AcabadoSelectableItem[],
  tipo: 'recubrimiento' | 'coronacion'
): AcabadoFamilyGroup[] {
  const metas = getFamiliaMetaList(tipo);
  const byFamily = new Map<string, AcabadoSelectableItem[]>();

  items.forEach(item => {
    const key = item.familia || normalizeFamiliaKey(item.familiaLabel, tipo);
    const list = byFamily.get(key) || [];
    list.push(item);
    byFamily.set(key, list);
  });

  const orderedKeys: string[] = [
    ...metas.map(m => m.id as FamiliaAcabado),
    ...Array.from(byFamily.keys()).filter(k => !metas.some(m => m.id === k)),
  ];

  const groups: AcabadoFamilyGroup[] = [];
  orderedKeys.forEach(key => {
    const list = byFamily.get(key);
    if (!list || list.length === 0) return;

    const meta = metas.find(m => m.id === key);
    const minPrice = Math.min(...list.map(i => i.precio));
    const gamaMinPrices: Partial<Record<GamaAcabado, number>> = {};
    GAMAS_ACABADOS_ORDER.forEach(g => {
      const gItems = list.filter(i => i.gama === g);
      if (gItems.length > 0) {
        gamaMinPrices[g] = Math.min(...gItems.map(i => i.precio));
      }
    });

    const previewColors: string[] = [];
    list.forEach(i => {
      if (previewColors.length < 6 && !previewColors.includes(i.colorHex)) {
        previewColors.push(i.colorHex);
      }
    });

    groups.push({
      familia: key,
      label: meta?.label || getFamiliaLabel(key, tipo),
      descripcion: meta?.descripcion || '',
      texturaTipo: meta?.texturaTipo || getDefaultTexturaForFamilia(key, tipo),
      unidad: tipo === 'recubrimiento' ? 'm2' : 'ml',
      minPrice,
      items: list,
      previewColors,
      gamaMinPrices,
    });
  });

  return groups;
}

export function toPresupuestoMaterial(
  item: AcabadoSelectableItem,
  formatoOverride?: FormatoPiezaCm,
  disposicionOverride?: DisposicionCoronacion,
  perfilOverride?: PerfilCoronacion
): Material {
  const isCoronacion = item.tipo === 'coronacion';
  const copingDefaults = isCoronacion ? getDefaultCoronacionConfig(item.familia) : undefined;
  const coatingPresets = isCoronacion
    ? null
    : getFormatosPresetsParaFamilia(item.familia, 'recubrimiento');
  const resolvedFormato = isCoronacion
    ? formatoOverride ?? item.formatoPiezaCm ?? copingDefaults?.formatoPiezaCm
    : coatingPresets && coatingPresets.length > 0
      ? formatoOverride ?? item.formatoPiezaCm ?? getDefaultRecubrimientoFormato(item.familia)
      : undefined;

  return {
    id: item.id,
    nombre: item.nombre,
    tipo: item.texturaTipo || item.familia,
    precio: item.precio,
    color: item.colorHex,
    imagenUrl: item.imagenUrl,
    familia: item.familia,
    gama: item.gama,
    unidad: item.unidad,
    colorHex: item.colorHex,
    colorSecundarioHex: item.colorSecundarioHex,
    colorJuntaHex: item.colorJuntaHex,
    aguaTinteHex: item.aguaTinteHex,
    texturaTipo: item.texturaTipo,
    fabricante: item.fabricante,
    serie: item.serie,
    urlFabricante: item.urlFabricante,
    formatoPiezaCm: resolvedFormato ? { ...resolvedFormato } : undefined,
    disposicionCoronacion: isCoronacion
      ? disposicionOverride ?? item.disposicionCoronacion ?? copingDefaults?.disposicion
      : undefined,
    perfilCoronacion: isCoronacion
      ? perfilOverride ?? item.perfilCoronacion ?? copingDefaults?.perfil
      : undefined,
  };
}
