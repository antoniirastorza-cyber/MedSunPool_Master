import {
  AnalisisTerreno,
  Presupuesto,
  TipoTerrenoExcavacion,
} from '../types/presupuestos';
import { normalizePoolDimensions } from './presupuestoAdapter';

export interface PoolOverlayTransform {
  x: number;
  y: number;
  scaleX: number;
  scaleY: number;
  rotationDeg: number;
  opacity: number;
}

export const DEFAULT_COMPOSER_TRANSFORM: PoolOverlayTransform = {
  x: 0.5, // normalizado [0..1] para centrar por defecto respecto a stageW/stageH si se desea, o en px al inicializar
  y: 0.58,
  scaleX: 0.55,
  scaleY: 0.55,
  rotationDeg: 0,
  opacity: 0.94,
};

const round2 = (n: number): number => Math.round((n + Number.EPSILON) * 100) / 100;

const parseJsonCandidate = (raw: unknown): Record<string, any> => {
  if (!raw) return {};
  if (typeof raw === 'object' && !Array.isArray(raw)) {
    return raw as Record<string, any>;
  }
  if (typeof raw === 'string') {
    const cleaned = raw
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
    try {
      const parsed = JSON.parse(cleaned);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      const start = cleaned.indexOf('{');
      const end = cleaned.lastIndexOf('}');
      if (start >= 0 && end > start) {
        try {
          const parsed = JSON.parse(cleaned.slice(start, end + 1));
          return parsed && typeof parsed === 'object' ? parsed : {};
        } catch {
          return {};
        }
      }
    }
  }
  return {};
};

export const mapSoilToTipoTerreno = (soilRaw?: string): TipoTerrenoExcavacion => {
  const s = (soilRaw || '').toLowerCase();
  if (s.includes('roca') || s.includes('rocos') || s.includes('piedra') || s.includes('rock')) {
    return 'rocoso';
  }
  if (s.includes('arcil') || s.includes('clay') || s.includes('compact') || s.includes('gre')) {
    return 'arcilloso';
  }
  return 'normal';
};

export const parseTerrainAnalysisResponse = (
  raw: unknown,
  presupuestoId: string,
  modelUsed?: string
): AnalisisTerreno => {
  const data = parseJsonCandidate(raw);

  const soilStr = String(
    data.soilType || data.tipoSuelo || data.tipoSueloEstimado || 'Tierra vegetal / Mixto'
  ).trim();
  const tipoTerrenoSugerido = mapSoilToTipoTerreno(soilStr);

  const rawSlope = Number(data.slope ?? data.pendientes ?? data.pendienteGrados ?? 0);
  const pendienteGrados = Number.isFinite(rawSlope) ? Math.max(0, Math.min(60, round2(rawSlope))) : 0;
  const desnivelDetectado =
    typeof data.desnivelDetectado === 'boolean'
      ? data.desnivelDetectado
      : pendienteGrados >= 5;

  const barriers: string[] = Array.isArray(data.barriers)
    ? data.barriers.map((b: unknown) => String(b)).filter(Boolean)
    : Array.isArray(data.barrerasDetectadas)
      ? data.barrerasDetectadas.map((b: unknown) => String(b)).filter(Boolean)
      : [];

  const advertencias: string[] = Array.isArray(data.advertencias)
    ? data.advertencias.map((a: unknown) => String(a)).filter(Boolean)
    : [];

  const rawAccess = String(data.accesoMaquinaria || '').toLowerCase();
  let accesoMaquinaria: 'bueno' | 'regular' | 'malo' = 'bueno';
  if (rawAccess === 'malo' || rawAccess === 'regular' || rawAccess === 'bueno') {
    accesoMaquinaria = rawAccess;
  } else {
    const joined = `${barriers.join(' ')} ${advertencias.join(' ')} ${data.recomendacionIA || ''}`.toLowerCase();
    if (joined.includes('imposible') || joined.includes('muy estrech') || joined.includes('grúa') || joined.includes('malo')) {
      accesoMaquinaria = 'malo';
    } else if (joined.includes('estrech') || joined.includes('muro') || joined.includes('árbol') || joined.includes('pendiente') || pendienteGrados >= 8) {
      accesoMaquinaria = 'regular';
    }
  }

  const rawCosts: any[] = Array.isArray(data.costEstimates)
    ? data.costEstimates
    : Array.isArray(data.costesExtraSugeridos)
      ? data.costesExtraSugeridos
      : [];

  const costesExtraSugeridos = rawCosts
    .map(c => ({
      concepto: String(c?.concepto || 'Partida técnica sugerida').trim(),
      importe: round2(Number(c?.valor ?? c?.importe ?? 0)),
    }))
    .filter(c => c.concepto.length > 0 && Number.isFinite(c.importe) && c.importe > 0);

  const areaNum = Number(data.areaUtil ?? data.areaUtilEstimada);

  const observacionesIA = String(
    data.recomendacionIA ||
      data.observacionesIA ||
      'Terreno analizado mediante visión artificial. Revisar accesos y replanteo antes de excavación.'
  ).trim();

  return {
    id: `analisis_${Date.now()}`,
    presupuestoId: presupuestoId || 'borrador',
    desnivelDetectado,
    pendienteGrados,
    tipoSueloEstimado: soilStr,
    tipoTerrenoSugerido,
    accesoMaquinaria,
    drenaje: data.drainage ? String(data.drainage) : data.drenaje ? String(data.drenaje) : undefined,
    areaUtilEstimada: Number.isFinite(areaNum) && areaNum > 0 ? round2(areaNum) : undefined,
    barrerasDetectadas: barriers,
    advertencias,
    observacionesIA,
    modeloUsado: modelUsed || (typeof data._modelUsed === 'string' ? data._modelUsed : undefined),
    aplicadoAlPresupuesto: false,
    costesExtraSugeridos,
  };
};

export interface BuildPoolPromptOptions {
  hasTerrainPhoto?: boolean;
  hasCompositeGuide?: boolean;
  lightingStyle?: string;
  extraNotes?: string;
}

export const buildPoolVisualizationPrompt = (
  presupuesto: Partial<Presupuesto>,
  options: BuildPoolPromptOptions = {}
): string => {
  const {
    hasTerrainPhoto = false,
    hasCompositeGuide = false,
    lightingStyle = 'Luz natural mediterránea de día soleado, reflejos cristalinos realistas en el agua',
    extraNotes = '',
  } = options;

  const piscina = presupuesto.piscina;
  const dims = normalizePoolDimensions(piscina?.dimensiones);
  const forma = piscina?.forma || 'rectangular';
  const sizeText =
    dims.largo > 0 && dims.ancho > 0
      ? `${dims.largo}m x ${dims.ancho}m`
      : '8m x 4m';
  const depthText =
    Math.abs((dims.profundidadMax ?? 1.6) - (dims.profundidadMin ?? 1.2)) < 0.01
      ? `${(dims.profundidadMax ?? 1.5).toFixed(2)}m uniforme`
      : `fondo inclinado de ${(dims.profundidadMin ?? 1.2).toFixed(2)}m a ${(dims.profundidadMax ?? 1.6).toFixed(2)}m`;

  const acabado =
    presupuesto.impermeabilizacion?.esAcabadoIntegral
      ? `${presupuesto.impermeabilizacion.nombre} (${presupuesto.impermeabilizacion.tipo})`
      : presupuesto.recubrimiento?.nombre ||
        presupuesto.impermeabilizacion?.nombre ||
        'gresite vítreo azul mediterráneo';

  const coronacion = presupuesto.coronacion?.nombre || 'piedra natural crema antideslizante';

  const escalera =
    presupuesto.escalera && presupuesto.escalera.tipo !== 'sin_escalera'
      ? `con escalera integrada tipo ${presupuesto.escalera.nombre || presupuesto.escalera.tipo}`
      : 'sin escalera exterior añadida';

  const playasText =
    presupuesto.playas && presupuesto.playas.length > 0
      ? `Playas/solárium perimetral de ${presupuesto.playas.map(p => `${p.nombre || p.tipo} (${p.superficie}m²)`).join(', ')}.`
      : '';

  const jacuzzisText =
    presupuesto.jacuzzis && presupuesto.jacuzzis.length > 0
      ? `Incluye zona wellness: ${presupuesto.jacuzzis.map(j => j.nombre).join(', ')}.`
      : '';

  const cubiertaText =
    presupuesto.cubierta &&
    presupuesto.cubierta.tipo !== 'ninguna' &&
    presupuesto.cubierta.nombre
      ? `Considerar integración compatible con cubierta (${presupuesto.cubierta.nombre}) abierta/recogida.`
      : '';

  const parts: string[] = [];

  if (hasCompositeGuide) {
    parts.push(
      'TAREA DE INTEGRACIÓN ARQUITECTÓNICA FOTORREALISTA: La imagen de entrada muestra una fotografía real del terreno del cliente con una maqueta 3D superpuesta indicando la posición, orientación, escala y perspectiva exactas de la nueva piscina.'
    );
    parts.push(
      'INSTRUCCIÓN ESTRICTA DE ENCAJE: Sustituye únicamente la maqueta 3D superpuesta por una piscina excavada e integrada fotorrealísticamente en el terreno exactamente en esa posición, tamaño y ángulo. Conserva intactos la vivienda, muros, vallas, árboles, césped circundante y cielo de la fotografía original.'
    );
  } else if (hasTerrainPhoto) {
    parts.push(
      'TAREA DE INTEGRACIÓN EN TERRENO REAL: Integra fotorrealísticamente una piscina excavada en la zona libre principal de esta fotografía del terreno, respetando la perspectiva, escala real del entorno, edificios, muros, árboles y cielo existentes.'
    );
  } else {
    parts.push(
      'TAREA DE VISUALIZACIÓN ARQUITECTÓNICA: Genera una fotografía arquitectónica hiperrealista de una piscina residencial integrada en un jardín mediterráneo realista.'
    );
  }

  parts.push(
    `ESPECIFICACIONES TÉCNICAS DE LA PISCINA: Forma ${forma}, dimensiones ${sizeText}, ${depthText}, revestimiento interior en ${acabado}, borde de coronación en ${coronacion}, ${escalera}.`
  );

  if (playasText) parts.push(playasText);
  if (jacuzzisText) parts.push(jacuzzisText);
  if (cubiertaText) parts.push(cubiertaText);

  parts.push(
    `ILUMINACIÓN Y ACABADO: ${lightingStyle}. Transiciones limpias entre la coronación de la piscina y el suelo del jardín (hierba/pavimento), sombras coherentes con la escena original, agua limpia con refracción realista sobre los peldaños y el fondo.`
  );

  if (extraNotes.trim()) {
    parts.push(`DETALLES ADICIONALES DEL CLIENTE: ${extraNotes.trim()}.`);
  }

  return parts.join(' ');
};

export const clampComposerTransform = (
  t: Partial<PoolOverlayTransform>
): PoolOverlayTransform => {
  const num = (v: unknown, fb: number) =>
    typeof v === 'number' && Number.isFinite(v) ? v : fb;

  return {
    x: Math.max(-500, Math.min(2000, num(t.x, 300))),
    y: Math.max(-500, Math.min(2000, num(t.y, 240))),
    scaleX: Math.max(0.1, Math.min(2.5, num(t.scaleX, 0.55))),
    scaleY: Math.max(0.1, Math.min(2.5, num(t.scaleY, 0.55))),
    rotationDeg: Math.max(-180, Math.min(180, num(t.rotationDeg, 0))),
    opacity: Math.max(0.25, Math.min(1, num(t.opacity, 0.94))),
  };
};

export const computeCompositeDrawParams = (
  stageWidth: number,
  stageHeight: number,
  overlayWidth: number,
  overlayHeight: number,
  transform: PoolOverlayTransform
) => {
  const safeW = Math.max(1, Number.isFinite(stageWidth) ? stageWidth : 800);
  const safeH = Math.max(1, Number.isFinite(stageHeight) ? stageHeight : 450);
  const safeOW = Math.max(1, Number.isFinite(overlayWidth) ? overlayWidth : 400);
  const safeOH = Math.max(1, Number.isFinite(overlayHeight) ? overlayHeight : 300);
  const clean = clampComposerTransform(transform);

  return {
    stageWidth: safeW,
    stageHeight: safeH,
    x: clean.x,
    y: clean.y,
    width: round2(safeOW * clean.scaleX),
    height: round2(safeOH * clean.scaleY),
    rotationDeg: clean.rotationDeg,
    opacity: clean.opacity,
  };
};
