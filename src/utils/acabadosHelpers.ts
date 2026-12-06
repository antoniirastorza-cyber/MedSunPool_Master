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
import { Material } from '../features/presupuestos/types/presupuestos';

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

  if (s.includes('compos')) {
    return 'composite';
  }
  if (s.includes('hormig') || s.includes('concret') || s.includes('prefabricad')) {
    return 'hormigon';
  }
  if (s.includes('mader') || s.includes('teka') || s.includes('teca') || s.includes('ipe') || s.includes('pino')) {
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
    orden: item.orden,
  };
}

const BASE_ITEMS_BY_ID = new Map<string, AcabadoCatalogoBaseItem>(
  [...RECUBRIMIENTOS_CATALOGO_BASE, ...CORONACIONES_CATALOGO_BASE].map(item => [item.id, item])
);

/**
 * Normaliza los acabados desde Firestore (o usa el catálogo base cuando faltan familias/modelos),
 * descartando entradas legacy de relleno (precio <= 0 o 10 € sin colorHex real) cuando ya existen
 * acabados reales en esa familia.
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

    const id = String(raw.id || '').trim();
    const baseRef = id ? BASE_ITEMS_BY_ID.get(id) : undefined;
    const familiaRaw = raw.familia || raw.material || raw.tipo || baseRef?.familia || raw.nombre;
    const familia = normalizeFamiliaKey(familiaRaw, tipo);
    const gama = normalizeGama(raw.gama || raw.categoria || raw.calidad || baseRef?.gama);

    const rawPrice = pickPositivePrice(
      tipo === 'recubrimiento' ? raw.precioM2 : raw.precioML,
      raw.precio,
      raw.precioBase,
      raw.precio_base,
      raw.price
    );

    const hasOwnColor = isValidHexColor(raw.colorHex);
    const isLegacyZeroOrPlaceholder =
      !baseRef && !hasOwnColor && (rawPrice <= 0 || rawPrice === 10);

    if (isLegacyZeroOrPlaceholder) {
      // Omitimos plantillas legacy rotas (0.00 € o 10.00 € de relleno sin color real)
      continue;
    }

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
      texturaTipo: (raw.texturaTipo as TexturaTipoAcabado) ||
        baseRef?.texturaTipo ||
        getDefaultTexturaForFamilia(familia, tipo),
      fabricante: raw.fabricante || baseRef?.fabricante,
      serie: raw.serie || baseRef?.serie,
      urlFabricante: raw.urlFabricante || baseRef?.urlFabricante,
      imagenUrl: imagenUrl || undefined,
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

export function toPresupuestoMaterial(item: AcabadoSelectableItem): Material {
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
  };
}
