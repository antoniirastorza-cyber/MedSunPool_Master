import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import {
  DisposicionCoronacion,
  FormatoPiezaCm,
  ImpermeabilizacionSeleccion,
  Material,
  PerfilCoronacion,
} from '../types/presupuestos';

export type CoatingPattern =
  | 'gresite'
  | 'liner'
  | 'porcelanico'
  | 'microcemento'
  | 'epoxi'
  | 'pintura';

export type CopingPattern = 'piedra' | 'composite' | 'madera' | 'hormigon';

export interface TileRepeatMetrics {
  cellsU: number;
  cellsV: number;
  pieceLargoM: number;
  pieceAnchoM: number;
  spanUMeters: number;
  spanVMeters: number;
  repeatU: number;
  repeatV: number;
}

export interface CoatingMaterialDescriptor {
  familia?: string;
  pattern: CoatingPattern;
  label: string;
  baseColor: string;
  accentColor: string;
  groutColor: string;
  roughness: number;
  metalness: number;
  tileRepeatMeters: number;
  tileRepeatU: number;
  tileRepeatV: number;
  formatoPiezaCm?: FormatoPiezaCm;
  waterTint: string;
  remoteUrl?: string;
  textureKey: string;
}

export interface CopingMaterialDescriptor {
  familia?: string;
  pattern: CopingPattern;
  disposicion: DisposicionCoronacion;
  perfil: PerfilCoronacion;
  label: string;
  baseColor: string;
  accentColor: string;
  groutColor: string;
  roughness: number;
  metalness: number;
  tileRepeatMeters: number;
  tileRepeatU: number;
  tileRepeatV: number;
  formatoPiezaCm?: FormatoPiezaCm;
  remoteUrl?: string;
  textureKey: string;
}

export function computeTileRepeatMetrics(
  pattern: CoatingPattern | CopingPattern,
  formatoPiezaCm?: FormatoPiezaCm | null,
  disposicion?: DisposicionCoronacion
): TileRepeatMetrics {
  const safeLargoCm =
    formatoPiezaCm && Number(formatoPiezaCm.largo) > 0 ? Number(formatoPiezaCm.largo) : undefined;
  const safeAnchoCm =
    formatoPiezaCm && Number(formatoPiezaCm.ancho) > 0 ? Number(formatoPiezaCm.ancho) : undefined;

  if (pattern === 'porcelanico') {
    const pieceLargoM = Math.max(0.05, (safeLargoCm ?? 60) / 100);
    const pieceAnchoM = Math.max(0.05, (safeAnchoCm ?? 60) / 100);
    const cellsU = 2;
    const cellsV = 2;
    const spanUMeters = cellsU * pieceLargoM;
    const spanVMeters = cellsV * pieceAnchoM;
    return {
      cellsU,
      cellsV,
      pieceLargoM,
      pieceAnchoM,
      spanUMeters,
      spanVMeters,
      repeatU: 1 / spanUMeters,
      repeatV: 1 / spanVMeters,
    };
  }

  if (pattern === 'gresite') {
    const sideCm = safeLargoCm ?? 2.5;
    const pieceLargoM = Math.max(0.015, sideCm / 100);
    const pieceAnchoM = Math.max(0.015, (safeAnchoCm ?? sideCm) / 100);
    const cellsU = 16;
    const cellsV = 16;
    const spanUMeters = cellsU * pieceLargoM;
    const spanVMeters = cellsV * pieceAnchoM;
    return {
      cellsU,
      cellsV,
      pieceLargoM,
      pieceAnchoM,
      spanUMeters,
      spanVMeters,
      repeatU: 1 / spanUMeters,
      repeatV: 1 / spanVMeters,
    };
  }

  if (
    pattern === 'piedra' ||
    pattern === 'hormigon' ||
    pattern === 'composite' ||
    pattern === 'madera'
  ) {
    const defaultLargo = pattern === 'composite' || pattern === 'madera' ? 100 : 60;
    const pieceLargoM = Math.max(0.15, (safeLargoCm ?? defaultLargo) / 100);
    const pieceAnchoM = Math.max(0.2, (safeAnchoCm ?? 33) / 100);
    const effectiveDisp: DisposicionCoronacion =
      disposicion ||
      (pattern === 'composite' || pattern === 'madera'
        ? 'lamas_longitudinales'
        : 'losas_rectangulares');

    // En la malla explícita de coronación, v recorre [0..1] exactamente a lo ancho de la pieza -> repeatV = 1
    if (effectiveDisp === 'lamas_longitudinales') {
      const spanUMeters = Math.max(0.4, pieceLargoM);
      return {
        cellsU: 1,
        cellsV: 4,
        pieceLargoM,
        pieceAnchoM,
        spanUMeters,
        spanVMeters: pieceAnchoM,
        repeatU: 1 / spanUMeters,
        repeatV: 1,
      };
    }

    if (effectiveDisp === 'lamas_transversales') {
      const cellsU = 8;
      const spanUMeters = Math.max(0.6, pieceLargoM * 1.4);
      return {
        cellsU,
        cellsV: 1,
        pieceLargoM,
        pieceAnchoM,
        spanUMeters,
        spanVMeters: pieceAnchoM,
        repeatU: 1 / spanUMeters,
        repeatV: 1,
      };
    }

    // losas_rectangulares / losas_rompejuntas
    const cellsU = 2;
    const spanUMeters = cellsU * pieceLargoM;
    return {
      cellsU,
      cellsV: effectiveDisp === 'losas_rompejuntas' ? 2 : 1,
      pieceLargoM,
      pieceAnchoM,
      spanUMeters,
      spanVMeters: pieceAnchoM,
      repeatU: 1 / spanUMeters,
      repeatV: 1,
    };
  }

  const defaultSpan =
    pattern === 'liner' ? 1.4 : pattern === 'microcemento' ? 1.6 : 2.0;
  return {
    cellsU: 1,
    cellsV: 1,
    pieceLargoM: defaultSpan,
    pieceAnchoM: defaultSpan,
    spanUMeters: defaultSpan,
    spanVMeters: defaultSpan,
    repeatU: 1 / defaultSpan,
    repeatV: 1 / defaultSpan,
  };
}

const isUsableHex = (c?: string): c is string =>
  typeof c === 'string' && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(c.trim());

const normalizeHex6 = (hex: string): string => {
  const raw = hex.trim().replace('#', '');
  if (raw.length === 3) {
    return `#${raw[0]}${raw[0]}${raw[1]}${raw[1]}${raw[2]}${raw[2]}`.toLowerCase();
  }
  return `#${raw.toLowerCase()}`;
};

const pickCustomColor = (c?: string): string | undefined => {
  if (!isUsableHex(c)) return undefined;
  const norm = normalizeHex6(c);
  // Ignorar el gris placeholder por defecto de SelectorRecubrimientos/Coronaciones
  if (norm === '#e0e0e0' || norm === '#e5e7eb') return undefined;
  return norm;
};

const hexToRgb = (hex: string): [number, number, number] => {
  const clean = normalizeHex6(hex).slice(1);
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
};

const rgbToHex = (r: number, g: number, b: number): string => {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return `#${[clamp(r), clamp(g), clamp(b)]
    .map(v => v.toString(16).padStart(2, '0'))
    .join('')}`;
};

export function mixHexColors(hexA: string, hexB: string, t = 0.5): string {
  if (!isUsableHex(hexA) || !isUsableHex(hexB)) return hexA;
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  const ratio = Math.max(0, Math.min(1, t));
  return rgbToHex(r1 + (r2 - r1) * ratio, g1 + (g2 - g1) * ratio, b1 + (b2 - b1) * ratio);
}

export function adjustHexLightness(hex: string, delta: number): string {
  if (!isUsableHex(hex)) return hex;
  const target = delta >= 0 ? '#ffffff' : '#000000';
  return mixHexColors(hex, target, Math.min(0.85, Math.abs(delta)));
}

const VALID_COATING_PATTERNS: readonly CoatingPattern[] = [
  'gresite',
  'liner',
  'porcelanico',
  'microcemento',
  'epoxi',
  'pintura',
];

const VALID_COPING_PATTERNS: readonly CopingPattern[] = [
  'piedra',
  'composite',
  'madera',
  'hormigon',
];

export function resolveCoatingMaterialDescriptor(input?: {
  recubrimiento?: Material | null;
  impermeabilizacion?: ImpermeabilizacionSeleccion | null;
  textureUrl?: string;
  materialName?: string;
  color?: string;
  colorHex?: string;
  colorSecundarioHex?: string;
  colorJuntaHex?: string;
  aguaTinteHex?: string;
  texturaTipo?: string;
}): CoatingMaterialDescriptor {
  const {
    recubrimiento,
    impermeabilizacion,
    textureUrl,
    materialName,
    color,
    colorHex,
    colorSecundarioHex,
    colorJuntaHex,
    aguaTinteHex,
    texturaTipo,
  } = input || {};

  // Prioridad: acabado seleccionado si no hay impermeabilización integral;
  // si hay recubrimiento explícito tras impermeabilización base, manda el recubrimiento.
  const sourceLabel =
    recubrimiento?.nombre ||
    recubrimiento?.tipo ||
    (impermeabilizacion?.esAcabadoIntegral ? impermeabilizacion.nombre : undefined) ||
    materialName ||
    impermeabilizacion?.tipo ||
    'gresite';

  const explicitPatternRaw = (recubrimiento?.texturaTipo || texturaTipo || '')
    .toLowerCase()
    .trim() as CoatingPattern;
  const key = `${recubrimiento?.familia || ''} ${sourceLabel} ${recubrimiento?.tipo || ''} ${impermeabilizacion?.tipo || ''}`.toLowerCase();

  const customColor = pickCustomColor(
    recubrimiento?.colorHex || colorHex || recubrimiento?.color || color
  );
  const customSecondary = pickCustomColor(
    recubrimiento?.colorSecundarioHex || colorSecundarioHex
  );
  const customGrout = pickCustomColor(recubrimiento?.colorJuntaHex || colorJuntaHex);
  const customWaterTint = pickCustomColor(recubrimiento?.aguaTinteHex || aguaTinteHex);
  const remoteUrl = textureUrl || recubrimiento?.imagenUrl || undefined;

  let pattern: CoatingPattern = 'gresite';
  if (VALID_COATING_PATTERNS.includes(explicitPatternRaw)) {
    pattern = explicitPatternRaw;
  } else if (key.includes('liner') || key.includes('lamina') || key.includes('lámina')) {
    pattern = 'liner';
  } else if (key.includes('porcel') || key.includes('ceram') || key.includes('cerám')) {
    pattern = 'porcelanico';
  } else if (key.includes('micro') || key.includes('cemento')) {
    pattern = 'microcemento';
  } else if (key.includes('epox')) {
    pattern = 'epoxi';
  } else if (key.includes('pintura') || key.includes('cloro')) {
    pattern = 'pintura';
  }

  const defaultsByPattern: Record<
    CoatingPattern,
    Omit<
      CoatingMaterialDescriptor,
      | 'pattern'
      | 'label'
      | 'remoteUrl'
      | 'tileRepeatU'
      | 'tileRepeatV'
      | 'formatoPiezaCm'
      | 'familia'
      | 'textureKey'
    >
  > = {
    liner: {
      baseColor: '#0891b2',
      accentColor: '#22d3ee',
      groutColor: '#0e7490',
      roughness: 0.34,
      metalness: 0.04,
      tileRepeatMeters: 1.4,
      waterTint: '#06b6d4',
    },
    porcelanico: {
      baseColor: '#cbd5e1',
      accentColor: '#94a3b8',
      groutColor: '#64748b',
      roughness: 0.28,
      metalness: 0.06,
      tileRepeatMeters: 1.2,
      waterTint: '#14b8a6',
    },
    microcemento: {
      baseColor: '#d6cfc2',
      accentColor: '#bfb5a4',
      groutColor: '#a89f8d',
      roughness: 0.62,
      metalness: 0.02,
      tileRepeatMeters: 1.6,
      waterTint: '#2dd4bf',
    },
    epoxi: {
      baseColor: '#0284c7',
      accentColor: '#38bdf8',
      groutColor: '#0369a1',
      roughness: 0.18,
      metalness: 0.08,
      tileRepeatMeters: 2.0,
      waterTint: '#0ea5e9',
    },
    pintura: {
      baseColor: '#38bdf8',
      accentColor: '#7dd3fc',
      groutColor: '#0284c7',
      roughness: 0.56,
      metalness: 0.02,
      tileRepeatMeters: 2.0,
      waterTint: '#38bdf8',
    },
    gresite: {
      baseColor: '#0369a1',
      accentColor: '#0ea5e9',
      groutColor: '#e0f2fe',
      roughness: 0.22,
      metalness: 0.08,
      tileRepeatMeters: 0.45,
      waterTint: '#00b4d8',
    },
  };

  const defaultLabels: Record<CoatingPattern, string> = {
    liner: 'Liner PVC Armado',
    porcelanico: 'Porcelánico Gran Formato',
    microcemento: 'Microcemento Mineral',
    epoxi: 'Resina Epoxi',
    pintura: 'Pintura Clorocaucho',
    gresite: 'Gresite Vítreo',
  };

  const def = defaultsByPattern[pattern];
  const baseColor = customColor || def.baseColor;
  const accentColor =
    customSecondary ||
    (customColor
      ? adjustHexLightness(
          customColor,
          pattern === 'microcemento' || pattern === 'porcelanico' ? -0.07 : 0.09
        )
      : def.accentColor);
  const groutColor =
    customGrout || (customColor ? adjustHexLightness(customColor, -0.14) : def.groutColor);
  const waterTint = customWaterTint || def.waterTint;
  const formatoPiezaCm = recubrimiento?.formatoPiezaCm;
  const repeatMetrics = computeTileRepeatMetrics(pattern, formatoPiezaCm);
  const familia = recubrimiento?.familia || pattern;
  const textureKey = [
    recubrimiento?.id || '',
    familia,
    pattern,
    baseColor,
    accentColor,
    groutColor,
    formatoPiezaCm?.largo ?? '',
    formatoPiezaCm?.ancho ?? '',
    repeatMetrics.repeatU.toFixed(4),
    repeatMetrics.repeatV.toFixed(4),
    remoteUrl || '',
  ].join('|');

  return {
    familia,
    pattern,
    label: recubrimiento?.nombre || impermeabilizacion?.nombre || defaultLabels[pattern],
    baseColor,
    accentColor,
    groutColor,
    roughness: def.roughness,
    metalness: def.metalness,
    tileRepeatMeters: repeatMetrics.spanUMeters,
    tileRepeatU: repeatMetrics.repeatU,
    tileRepeatV: repeatMetrics.repeatV,
    formatoPiezaCm,
    waterTint,
    remoteUrl,
    textureKey,
  };
}

export function resolveCopingMaterialDescriptor(input?: {
  coronacion?: Material | null;
  copingUrl?: string;
  materialName?: string;
  color?: string;
  colorHex?: string;
  colorSecundarioHex?: string;
  colorJuntaHex?: string;
  texturaTipo?: string;
}): CopingMaterialDescriptor {
  const {
    coronacion,
    copingUrl,
    materialName,
    color,
    colorHex,
    colorSecundarioHex,
    colorJuntaHex,
    texturaTipo,
  } = input || {};

  const source = `${coronacion?.id || ''} ${coronacion?.familia || ''} ${coronacion?.nombre || ''} ${coronacion?.tipo || ''} ${materialName || ''}`.toLowerCase();
  const explicitFamilia = (coronacion?.familia || '').toLowerCase().trim();
  const rawExplicit = (coronacion?.texturaTipo || texturaTipo || '').toLowerCase().trim();
  const explicitPattern = (rawExplicit === 'piedra_natural' ? 'piedra' : rawExplicit) as CopingPattern;

  const customColor = pickCustomColor(
    coronacion?.colorHex || colorHex || coronacion?.color || color
  );
  const customSecondary = pickCustomColor(coronacion?.colorSecundarioHex || colorSecundarioHex);
  const customGrout = pickCustomColor(coronacion?.colorJuntaHex || colorJuntaHex);
  const remoteUrl = copingUrl || coronacion?.imagenUrl || undefined;

  let pattern: CopingPattern = 'piedra';
  if (explicitFamilia === 'composite' || coronacion?.id?.startsWith('cor_comp_')) {
    pattern = 'composite';
  } else if (VALID_COPING_PATTERNS.includes(explicitPattern)) {
    pattern = explicitPattern;
  } else if (
    source.includes('compos') ||
    source.includes('tecnol') ||
    source.includes('wpc') ||
    source.includes('tarimatec') ||
    source.includes('visendum') ||
    source.includes('teak')
  ) {
    pattern = 'composite';
  } else if (
    source.includes('mader') ||
    source.includes('teka') ||
    source.includes('teca') ||
    source.includes('ipe') ||
    source.includes('ipé') ||
    source.includes('pino') ||
    source.includes('bamb') ||
    source.includes('elondo')
  ) {
    pattern = 'madera';
  } else if (source.includes('hormig') || source.includes('concret') || source.includes('cemento')) {
    pattern = 'hormigon';
  }

  const defaultsByPattern: Record<
    CopingPattern,
    Omit<
      CopingMaterialDescriptor,
      | 'pattern'
      | 'disposicion'
      | 'perfil'
      | 'label'
      | 'remoteUrl'
      | 'tileRepeatU'
      | 'tileRepeatV'
      | 'formatoPiezaCm'
      | 'familia'
      | 'textureKey'
    >
  > = {
    composite: {
      baseColor: '#785a40',
      accentColor: '#5c422c',
      groutColor: '#3f2c1c',
      roughness: 0.48,
      metalness: 0.06,
      tileRepeatMeters: 0.85,
    },
    madera: {
      baseColor: '#9a6b42',
      accentColor: '#7c512d',
      groutColor: '#4e3118',
      roughness: 0.72,
      metalness: 0.02,
      tileRepeatMeters: 0.9,
    },
    hormigon: {
      baseColor: '#cbd5e1',
      accentColor: '#94a3b8',
      groutColor: '#64748b',
      roughness: 0.8,
      metalness: 0.02,
      tileRepeatMeters: 1.2,
    },
    piedra: {
      baseColor: '#e7dec8',
      accentColor: '#d2c4a5',
      groutColor: '#b5a687',
      roughness: 0.72,
      metalness: 0.02,
      tileRepeatMeters: 1.0,
    },
  };

  const defaultLabels: Record<CopingPattern, string> = {
    composite: 'Composite Exterior',
    madera: 'Madera Tecnológica / Teka',
    hormigon: 'Hormigón Arquitectónico',
    piedra: 'Piedra Natural / Travertino',
  };

  const def = defaultsByPattern[pattern];
  const baseColor = customColor || def.baseColor;
  const accentColor =
    customSecondary || (customColor ? adjustHexLightness(customColor, -0.09) : def.accentColor);
  const groutColor =
    customGrout || (customColor ? adjustHexLightness(customColor, -0.2) : def.groutColor);
  const formatoPiezaCm = coronacion?.formatoPiezaCm;
  const disposicion: DisposicionCoronacion =
    coronacion?.disposicionCoronacion ||
    (pattern === 'composite' || pattern === 'madera'
      ? 'lamas_longitudinales'
      : 'losas_rectangulares');
  const perfil: PerfilCoronacion = coronacion?.perfilCoronacion || 'recto';
  const repeatMetrics = computeTileRepeatMetrics(pattern, formatoPiezaCm, disposicion);
  const familia = coronacion?.familia || pattern;
  const textureKey = [
    coronacion?.id || '',
    familia,
    pattern,
    disposicion,
    perfil,
    baseColor,
    accentColor,
    groutColor,
    formatoPiezaCm?.largo ?? '',
    formatoPiezaCm?.ancho ?? '',
    repeatMetrics.repeatU.toFixed(4),
    repeatMetrics.repeatV.toFixed(4),
    remoteUrl || '',
  ].join('|');

  return {
    familia,
    pattern,
    disposicion,
    perfil,
    label: coronacion?.nombre || defaultLabels[pattern],
    baseColor,
    accentColor,
    groutColor,
    roughness: def.roughness,
    metalness: def.metalness,
    tileRepeatMeters: repeatMetrics.spanUMeters,
    tileRepeatU: repeatMetrics.repeatU,
    tileRepeatV: repeatMetrics.repeatV,
    formatoPiezaCm,
    remoteUrl,
    textureKey,
  };
}

function deterministicNoise(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function configureTexture(
  tex: THREE.Texture,
  repeatU: number,
  repeatV: number = repeatU,
  isColor = true
): THREE.Texture {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(Math.max(0.05, repeatU), Math.max(0.05, repeatV));
  tex.anisotropy = 8;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralCoatingTexture(
  desc: CoatingMaterialDescriptor
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = desc.baseColor;
  ctx.fillRect(0, 0, size, size);

  if (desc.pattern === 'gresite') {
    const cells = 16;
    const cellSize = size / cells;
    const midTone = mixHexColors(desc.baseColor, desc.accentColor, 0.5);
    const brightTone = adjustHexLightness(desc.baseColor, 0.06);
    ctx.fillStyle = desc.groutColor;
    ctx.fillRect(0, 0, size, size);

    for (let gx = 0; gx < cells; gx++) {
      for (let gy = 0; gy < cells; gy++) {
        const rnd = deterministicNoise(gx * 31 + gy * 17);
        if (rnd < 0.25) ctx.fillStyle = desc.accentColor;
        else if (rnd < 0.68) ctx.fillStyle = desc.baseColor;
        else if (rnd < 0.88) ctx.fillStyle = midTone;
        else ctx.fillStyle = brightTone;

        const pad = 2;
        ctx.fillRect(
          gx * cellSize + pad,
          gy * cellSize + pad,
          cellSize - pad * 2,
          cellSize - pad * 2
        );
        // Sutil reflejo vítreo superior
        ctx.fillStyle = `rgba(255,255,255,${(0.08 + rnd * 0.14).toFixed(2)})`;
        ctx.fillRect(
          gx * cellSize + pad + 1,
          gy * cellSize + pad + 1,
          cellSize - pad * 2 - 2,
          3
        );
      }
    }
  } else if (desc.pattern === 'porcelanico') {
    const cols = 2;
    const rows = 2;
    const w = size / cols;
    const h = size / rows;
    const midTone = mixHexColors(desc.baseColor, desc.accentColor, 0.45);
    const bevelTone = adjustHexLightness(desc.baseColor, 0.08);
    ctx.fillStyle = desc.groutColor;
    ctx.fillRect(0, 0, size, size);

    for (let x = 0; x < cols; x++) {
      for (let y = 0; y < rows; y++) {
        const rnd = deterministicNoise(x * 19 + y * 43);
        ctx.fillStyle = rnd > 0.62 ? desc.baseColor : rnd > 0.25 ? midTone : desc.accentColor;
        ctx.fillRect(x * w + 4, y * h + 4, w - 8, h - 8);

        // Bisel superior e izquierdo sutil para distinguir cada baldosa
        ctx.strokeStyle = bevelTone;
        ctx.lineWidth = 2;
        ctx.strokeRect(x * w + 5, y * h + 5, w - 10, h - 10);

        ctx.strokeStyle = rnd > 0.5 ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.06)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x * w + 12, y * h + rnd * (h - 24) + 12);
        ctx.bezierCurveTo(
          x * w + w * 0.4,
          y * h + h * 0.3,
          x * w + w * 0.7,
          y * h + h * 0.7,
          x * w + w - 12,
          y * h + (1 - rnd) * (h - 24) + 12
        );
        ctx.stroke();
      }
    }
  } else if (desc.pattern === 'microcemento') {
    const midTone = mixHexColors(desc.baseColor, desc.accentColor, 0.55);
    const softHighlight = adjustHexLightness(desc.baseColor, 0.05);
    for (let i = 0; i < 240; i++) {
      const rx = deterministicNoise(i * 3) * size;
      const ry = deterministicNoise(i * 7 + 1) * size;
      const r = 12 + deterministicNoise(i * 11) * 38;
      ctx.globalAlpha = 0.14;
      ctx.fillStyle = i % 3 === 0 ? softHighlight : i % 2 === 0 ? desc.accentColor : midTone;
      ctx.beginPath();
      ctx.arc(rx, ry, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (desc.pattern === 'liner') {
    // Micro-trama PVC con soldadura sutil usando el tono secundario real
    for (let i = 0; i < 360; i++) {
      const x = deterministicNoise(i * 13) * size;
      const y = deterministicNoise(i * 29) * size;
      ctx.globalAlpha = 0.18;
      ctx.fillStyle = i % 2 === 0 ? desc.accentColor : desc.groutColor;
      ctx.fillRect(x, y, 7, 2);
    }
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = desc.accentColor;
    ctx.fillRect(0, size / 2 - 1, size, 2);
    ctx.globalAlpha = 1;
  } else {
    // Epoxi / pintura: acabado continuo con leve brillo satinado
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, desc.baseColor);
    grad.addColorStop(0.5, desc.accentColor);
    grad.addColorStop(1, desc.baseColor);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  const tex = new THREE.CanvasTexture(canvas);
  return configureTexture(tex, desc.tileRepeatU, desc.tileRepeatV, true) as THREE.CanvasTexture;
}

export function createProceduralCopingTexture(
  desc: CopingMaterialDescriptor
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = desc.baseColor;
  ctx.fillRect(0, 0, size, size);

  const midTone = mixHexColors(desc.baseColor, desc.accentColor, 0.5);
  const bevelLight = adjustHexLightness(desc.baseColor, 0.11);
  const disposicion: DisposicionCoronacion =
    desc.disposicion ||
    (desc.pattern === 'composite' || desc.pattern === 'madera'
      ? 'lamas_longitudinales'
      : 'losas_rectangulares');

  const drawMaterialDetail = (
    x: number,
    y: number,
    w: number,
    h: number,
    seed: number,
    horizontalGrain: boolean
  ) => {
    if (desc.pattern === 'composite') {
      // Composite WPC: micro-acanalado tecnológico recto, nítido y uniforme sin veta curva ni nudos
      ctx.globalAlpha = 0.36;
      ctx.strokeStyle = desc.groutColor;
      ctx.lineWidth = 1.45;
      const flutes = horizontalGrain ? 7 : 6;
      for (let v = 0; v < flutes; v++) {
        ctx.beginPath();
        if (horizontalGrain) {
          const yOff = y + ((v + 1) * h) / (flutes + 1);
          ctx.moveTo(x + 2, yOff);
          ctx.lineTo(x + w - 2, yOff);
        } else {
          const xOff = x + ((v + 1) * w) / (flutes + 1);
          ctx.moveTo(xOff, y + 2);
          ctx.lineTo(xOff, y + h - 2);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      return;
    }

    if (desc.pattern === 'madera') {
      // Madera natural: veta orgánica ondulada pronunciada + nudo ovalado
      ctx.globalAlpha = 0.36;
      ctx.strokeStyle = desc.groutColor;
      ctx.lineWidth = 1.75;
      const lines = horizontalGrain ? 5 : 4;
      for (let v = 0; v < lines; v++) {
        const wave = (deterministicNoise(seed * 19 + v * 7) - 0.5) * 11;
        ctx.beginPath();
        if (horizontalGrain) {
          const yOff = y + ((v + 1) * h) / (lines + 1);
          ctx.moveTo(x + 2, yOff);
          ctx.bezierCurveTo(x + w * 0.33, yOff + wave, x + w * 0.66, yOff - wave, x + w - 2, yOff);
        } else {
          const xOff = x + ((v + 1) * w) / (lines + 1);
          ctx.moveTo(xOff, y + 2);
          ctx.bezierCurveTo(xOff + wave, y + h * 0.33, xOff - wave, y + h * 0.66, xOff, y + h - 2);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 0.24;
      const kx = x + w * (0.25 + deterministicNoise(seed * 41) * 0.5);
      const ky = y + h * (0.25 + deterministicNoise(seed * 67) * 0.5);
      ctx.beginPath();
      ctx.ellipse(kx, ky, horizontalGrain ? 8 : 3.5, horizontalGrain ? 3.5 : 8, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
      return;
    }

    if (desc.pattern === 'piedra') {
      // Vetas naturales minerales suaves (sin diagonales de corte de malla)
      ctx.globalAlpha = 0.18;
      ctx.strokeStyle = desc.groutColor;
      ctx.lineWidth = 1.3;
      for (let v = 0; v < 3; v++) {
        const y0 = y + 8 + deterministicNoise(seed * 97 + v * 13) * Math.max(8, h - 16);
        const y1 = y + 8 + deterministicNoise(seed * 71 + v * 29) * Math.max(8, h - 16);
        ctx.beginPath();
        ctx.moveTo(x + 6, y0);
        ctx.bezierCurveTo(
          x + w * 0.35,
          y0 + (y1 - y0) * 0.3,
          x + w * 0.65,
          y0 + (y1 - y0) * 0.7,
          x + w - 6,
          y1
        );
        ctx.stroke();
      }
      ctx.globalAlpha = 0.13;
      for (let p = 0; p < 85; p++) {
        const px = x + 4 + deterministicNoise(seed * 101 + p * 17) * Math.max(4, w - 8);
        const py = y + 4 + deterministicNoise(seed * 131 + p * 43) * Math.max(4, h - 8);
        ctx.fillStyle = p % 3 === 0 ? bevelLight : desc.groutColor;
        ctx.fillRect(px, py, 2.5, 2);
      }
      ctx.globalAlpha = 1;
      return;
    }

    // Hormigón arquitectónico fratasado fino
    ctx.globalAlpha = 0.1;
    for (let p = 0; p < 70; p++) {
      const px = x + 4 + deterministicNoise(seed * 89 + p * 19) * Math.max(4, w - 8);
      const py = y + 4 + deterministicNoise(seed * 113 + p * 37) * Math.max(4, h - 8);
      ctx.fillStyle = p % 2 === 0 ? desc.accentColor : desc.groutColor;
      ctx.fillRect(px, py, 2, 2);
    }
    ctx.globalAlpha = 1;
  };

  if (disposicion === 'lamas_longitudinales') {
    const slats = desc.pattern === 'composite' ? 4 : desc.pattern === 'madera' ? 3 : 4;
    const slatH = size / slats;
    ctx.fillStyle = desc.groutColor;
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < slats; i++) {
      if (desc.pattern === 'composite') {
        // Composite WPC: 4 lamas tecnológicas bien marcadas con canal oscuro de 8px y bisel sutil, sin cortes transversales
        const gap = 8;
        ctx.fillStyle = i % 2 === 0 ? desc.baseColor : midTone;
        ctx.fillRect(0, i * slatH + gap * 0.5, size, slatH - gap);
        ctx.fillStyle = bevelLight;
        ctx.fillRect(0, i * slatH + gap * 0.5, size, 2.5);
        drawMaterialDetail(0, i * slatH + gap * 0.5 + 2, size, slatH - gap - 4, i + 1, true);
      } else {
        const rnd = deterministicNoise(i * 23);
        ctx.fillStyle = rnd > 0.6 ? desc.baseColor : rnd > 0.25 ? midTone : desc.accentColor;
        ctx.fillRect(0, i * slatH + 3, size, slatH - 6);

        const jointX = ((i * 193 + 96) % (size - 40)) + 20;
        ctx.fillStyle = desc.groutColor;
        ctx.fillRect(jointX, i * slatH + 3, 6, slatH - 6);
        drawMaterialDetail(0, i * slatH + 3, size, slatH - 6, i + 1, true);
      }
    }
  } else if (disposicion === 'lamas_transversales') {
    const cols = 8;
    const colW = size / cols;
    ctx.fillStyle = desc.groutColor;
    ctx.fillRect(0, 0, size, size);

    for (let x = 0; x < cols; x++) {
      const rnd = deterministicNoise(x * 31 + 5);
      ctx.fillStyle = rnd > 0.6 ? desc.baseColor : rnd > 0.25 ? midTone : desc.accentColor;
      ctx.fillRect(x * colW + 2, 4, colW - 4, size - 8);
      drawMaterialDetail(x * colW + 2, 4, colW - 4, size - 8, x + 1, false);
    }
  } else if (disposicion === 'losas_rompejuntas') {
    const cols = 2;
    const rows = 2;
    const w = size / cols;
    const h = size / rows;
    ctx.fillStyle = desc.groutColor;
    ctx.fillRect(0, 0, size, size);

    for (let row = 0; row < rows; row++) {
      const offsetX = row % 2 === 1 ? w * 0.5 : 0;
      for (let col = -1; col <= cols; col++) {
        const px = col * w + offsetX;
        const py = row * h;
        const rnd = deterministicNoise((col + 2) * 37 + row * 61);
        ctx.fillStyle = rnd > 0.55 ? desc.baseColor : rnd > 0.2 ? midTone : desc.accentColor;
        ctx.fillRect(px + 3, py + 3, w - 6, h - 6);
        ctx.strokeStyle = bevelLight;
        ctx.lineWidth = 2;
        ctx.strokeRect(px + 4, py + 4, w - 8, h - 8);
        drawMaterialDetail(px + 4, py + 4, w - 8, h - 8, (col + 3) * 11 + row, true);
      }
    }
  } else {
    // losas_rectangulares: juntas 100% perpendiculares y rectas al borde del agua
    const cols = 2;
    const w = size / cols;
    ctx.fillStyle = desc.groutColor;
    ctx.fillRect(0, 0, size, size);

    for (let x = 0; x < cols; x++) {
      const rnd = deterministicNoise(x * 53 + 7);
      ctx.fillStyle = rnd > 0.55 ? desc.baseColor : rnd > 0.2 ? midTone : desc.accentColor;
      ctx.fillRect(x * w + 4, 4, w - 8, size - 8);

      ctx.strokeStyle = bevelLight;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(x * w + 5.5, 5.5, w - 11, size - 11);

      drawMaterialDetail(x * w + 6, 6, w - 12, size - 12, x + 1, true);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  return configureTexture(tex, desc.tileRepeatU, desc.tileRepeatV, true) as THREE.CanvasTexture;
}

export function createWaterBumpTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 120; i++) {
    const x = deterministicNoise(i * 7 + 3) * size;
    const y = deterministicNoise(i * 19 + 5) * size;
    const r = 14 + deterministicNoise(i * 23) * 28;
    const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
    grad.addColorStop(0, 'rgba(245,245,245,0.22)');
    grad.addColorStop(0.5, 'rgba(130,130,130,0.08)');
    grad.addColorStop(1, 'rgba(60,60,60,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  return configureTexture(tex, 1 / 1.4, 1 / 1.4, false) as THREE.CanvasTexture;
}

/**
 * Carga la textura procedural inmediatamente y, si hay remoteUrl válida,
 * intenta cargarla con crossOrigin="anonymous" con fallback silencioso.
 */
export function useSafeCoatingTexture(desc: CoatingMaterialDescriptor): THREE.Texture | null {
  const procedural = useMemo(() => createProceduralCoatingTexture(desc), [desc.textureKey]);
  const [remoteState, setRemoteState] = useState<{
    key: string;
    texture: THREE.Texture;
  } | null>(null);

  useEffect(() => {
    return () => {
      procedural?.dispose();
    };
  }, [procedural]);

  useEffect(() => {
    if (!desc.remoteUrl || typeof Image === 'undefined') {
      setRemoteState(null);
      return;
    }

    let active = true;
    let remoteTex: THREE.Texture | null = null;
    const targetKey = desc.textureKey;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!active) return;
      remoteTex = new THREE.Texture(img);
      configureTexture(remoteTex, desc.tileRepeatU, desc.tileRepeatV, true);
      setRemoteState({ key: targetKey, texture: remoteTex });
    };
    img.onerror = () => {
      // Mantiene la textura procedural sin romper WebGL ni contaminar la consola
    };
    img.src = desc.remoteUrl;

    return () => {
      active = false;
      remoteTex?.dispose();
    };
  }, [desc.textureKey, desc.remoteUrl, desc.tileRepeatU, desc.tileRepeatV]);

  return remoteState && remoteState.key === desc.textureKey ? remoteState.texture : procedural;
}

export function useSafeCopingTexture(desc: CopingMaterialDescriptor): THREE.Texture | null {
  const procedural = useMemo(() => createProceduralCopingTexture(desc), [desc.textureKey]);
  const [remoteState, setRemoteState] = useState<{
    key: string;
    texture: THREE.Texture;
  } | null>(null);

  useEffect(() => {
    return () => {
      procedural?.dispose();
    };
  }, [procedural]);

  useEffect(() => {
    if (!desc.remoteUrl || typeof Image === 'undefined') {
      setRemoteState(null);
      return;
    }

    let active = true;
    let remoteTex: THREE.Texture | null = null;
    const targetKey = desc.textureKey;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!active) return;
      remoteTex = new THREE.Texture(img);
      configureTexture(remoteTex, desc.tileRepeatU, desc.tileRepeatV, true);
      setRemoteState({ key: targetKey, texture: remoteTex });
    };
    img.onerror = () => {
      // Mantiene la textura procedural
    };
    img.src = desc.remoteUrl;

    return () => {
      active = false;
      remoteTex?.dispose();
    };
  }, [desc.textureKey, desc.remoteUrl, desc.tileRepeatU, desc.tileRepeatV]);

  return remoteState && remoteState.key === desc.textureKey ? remoteState.texture : procedural;
}
