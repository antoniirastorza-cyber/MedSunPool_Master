import { useEffect, useState } from 'react';
import * as THREE from 'three';
import { FormatoPiezaCm, ImpermeabilizacionSeleccion, Material } from '../types/presupuestos';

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
}

export interface CopingMaterialDescriptor {
  pattern: CopingPattern;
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
}

export function computeTileRepeatMetrics(
  pattern: CoatingPattern | CopingPattern,
  formatoPiezaCm?: FormatoPiezaCm | null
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

  if (pattern === 'piedra' || pattern === 'hormigon') {
    const pieceLargoM = Math.max(0.15, (safeLargoCm ?? 60) / 100);
    const pieceAnchoM = Math.max(0.15, (safeAnchoCm ?? 33) / 100);
    const cellsU = 2;
    const cellsV = 1;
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

  if (pattern === 'composite' || pattern === 'madera') {
    const pieceLargoM = Math.max(0.25, (safeLargoCm ?? 100) / 100);
    const pieceAnchoM = Math.max(0.15, (safeAnchoCm ?? 33) / 100);
    const cellsU = 1;
    const cellsV = 4;
    const spanUMeters = pieceLargoM;
    const spanVMeters = pieceAnchoM;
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
      'pattern' | 'label' | 'remoteUrl' | 'tileRepeatU' | 'tileRepeatV' | 'formatoPiezaCm'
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

  return {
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

  const source = `${coronacion?.familia || ''} ${coronacion?.nombre || ''} ${coronacion?.tipo || ''} ${materialName || ''}`.toLowerCase();
  const rawExplicit = (coronacion?.texturaTipo || texturaTipo || '').toLowerCase().trim();
  const explicitPattern = (rawExplicit === 'piedra_natural' ? 'piedra' : rawExplicit) as CopingPattern;

  const customColor = pickCustomColor(
    coronacion?.colorHex || colorHex || coronacion?.color || color
  );
  const customSecondary = pickCustomColor(coronacion?.colorSecundarioHex || colorSecundarioHex);
  const customGrout = pickCustomColor(coronacion?.colorJuntaHex || colorJuntaHex);
  const remoteUrl = copingUrl || coronacion?.imagenUrl || undefined;

  let pattern: CopingPattern = 'piedra';
  if (VALID_COPING_PATTERNS.includes(explicitPattern)) {
    pattern = explicitPattern;
  } else if (source.includes('compos')) {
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
      'pattern' | 'label' | 'remoteUrl' | 'tileRepeatU' | 'tileRepeatV' | 'formatoPiezaCm'
    >
  > = {
    composite: {
      baseColor: '#785a40',
      accentColor: '#5c422c',
      groutColor: '#3f2c1c',
      roughness: 0.55,
      metalness: 0.05,
      tileRepeatMeters: 0.85,
    },
    madera: {
      baseColor: '#9a6b42',
      accentColor: '#7c512d',
      groutColor: '#4e3118',
      roughness: 0.64,
      metalness: 0.03,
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
  const repeatMetrics = computeTileRepeatMetrics(pattern, formatoPiezaCm);

  return {
    pattern,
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

  if (desc.pattern === 'composite' || desc.pattern === 'madera') {
    const slats = 4;
    const slatH = size / slats;
    const midTone = mixHexColors(desc.baseColor, desc.accentColor, 0.5);
    for (let i = 0; i < slats; i++) {
      const rnd = deterministicNoise(i * 23);
      ctx.fillStyle = rnd > 0.6 ? desc.baseColor : rnd > 0.25 ? midTone : desc.accentColor;
      ctx.fillRect(0, i * slatH + 3, size, slatH - 6);
      // Ranura oscura entre lamas longitudinales
      ctx.fillStyle = desc.groutColor;
      ctx.fillRect(0, (i + 1) * slatH - 3, size, 5);

      // Testa / junta transversal escalonada entre lamas
      const jointX = ((i * 193 + 96) % (size - 40)) + 20;
      ctx.fillRect(jointX, i * slatH + 2, 3, slatH - 4);

      // Vetas longitudinales de madera/composite
      ctx.globalAlpha = desc.pattern === 'madera' ? 0.28 : 0.16;
      ctx.strokeStyle = desc.groutColor;
      ctx.lineWidth = 1.6;
      for (let v = 0; v < 6; v++) {
        const yOff = i * slatH + ((v + 1) * slatH) / 7;
        ctx.beginPath();
        ctx.moveTo(0, yOff);
        ctx.lineTo(size, yOff + (deterministicNoise(i * 10 + v) - 0.5) * 8);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  } else if (desc.pattern === 'hormigon') {
    // Bloques prefabricados arquitectónicos con junta transversal nítida y bisel limpio
    const cols = 2;
    const w = size / cols;
    const midTone = mixHexColors(desc.baseColor, desc.accentColor, 0.5);
    const bevelHighlight = adjustHexLightness(desc.baseColor, 0.12);
    ctx.fillStyle = desc.groutColor;
    ctx.fillRect(0, 0, size, size);

    for (let x = 0; x < cols; x++) {
      const rnd = deterministicNoise(x * 37 + 11);
      ctx.fillStyle = rnd > 0.5 ? desc.baseColor : midTone;
      ctx.fillRect(x * w + 5, 6, w - 10, size - 12);

      // Bisel arquitectónico perimetral de cada pieza prefabricada
      ctx.strokeStyle = bevelHighlight;
      ctx.lineWidth = 3;
      ctx.strokeRect(x * w + 7, 8, w - 14, size - 16);

      // Micro-poro fino uniforme de hormigón fratasado
      for (let i = 0; i < 220; i++) {
        const rx = x * w + 10 + deterministicNoise(x * 500 + i * 17) * (w - 20);
        const ry = 12 + deterministicNoise(x * 700 + i * 41) * (size - 24);
        ctx.globalAlpha = 0.12;
        ctx.fillStyle = i % 2 === 0 ? desc.accentColor : desc.groutColor;
        ctx.fillRect(rx, ry, 2, 2);
      }
      ctx.globalAlpha = 1;
    }
  } else {
    // Piedra natural: losas independientes con juntas transversales marcadas y veta mineral
    const cols = 2;
    const w = size / cols;
    const midTone = mixHexColors(desc.baseColor, desc.accentColor, 0.5);
    const bevelLight = adjustHexLightness(desc.baseColor, 0.1);
    ctx.fillStyle = desc.groutColor;
    ctx.fillRect(0, 0, size, size);

    for (let x = 0; x < cols; x++) {
      const rnd = deterministicNoise(x * 53 + 7);
      ctx.fillStyle = rnd > 0.5 ? desc.baseColor : midTone;
      ctx.fillRect(x * w + 5, 5, w - 10, size - 10);

      // Bisel suave en bordes de losa
      ctx.strokeStyle = bevelLight;
      ctx.lineWidth = 2;
      ctx.strokeRect(x * w + 6, 6, w - 12, size - 12);

      // Vetas naturales minerales diagonales/orgánicas dentro de cada losa
      ctx.globalAlpha = 0.24;
      ctx.strokeStyle = desc.groutColor;
      ctx.lineWidth = 1.6;
      for (let v = 0; v < 4; v++) {
        const y0 = 24 + deterministicNoise(x * 97 + v * 13) * (size - 48);
        const y1 = 24 + deterministicNoise(x * 71 + v * 29) * (size - 48);
        ctx.beginPath();
        ctx.moveTo(x * w + 10, y0);
        ctx.bezierCurveTo(
          x * w + w * 0.35,
          y0 + (y1 - y0) * 0.25,
          x * w + w * 0.65,
          y0 + (y1 - y0) * 0.75,
          x * w + w - 10,
          y1
        );
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    for (let i = 0; i < 420; i++) {
      const rx = deterministicNoise(i * 19) * size;
      const ry = deterministicNoise(i * 43) * size;
      ctx.globalAlpha = 0.14;
      ctx.fillStyle = i % 3 === 0 ? adjustHexLightness(desc.baseColor, 0.14) : desc.groutColor;
      ctx.fillRect(rx, ry, 3, 2);
    }
    ctx.globalAlpha = 1;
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
  const [texture, setTexture] = useState<THREE.Texture | null>(() =>
    createProceduralCoatingTexture(desc)
  );

  useEffect(() => {
    let active = true;
    const procedural = createProceduralCoatingTexture(desc);
    setTexture(procedural);

    if (!desc.remoteUrl || typeof Image === 'undefined') {
      return () => {
        active = false;
        procedural?.dispose();
      };
    }

    let remoteTex: THREE.Texture | null = null;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!active) return;
      remoteTex = new THREE.Texture(img);
      configureTexture(remoteTex, desc.tileRepeatU, desc.tileRepeatV, true);
      setTexture(remoteTex);
    };
    img.onerror = () => {
      // Mantiene la textura procedural sin romper WebGL ni contaminar la consola
    };
    img.src = desc.remoteUrl;

    return () => {
      active = false;
      procedural?.dispose();
      remoteTex?.dispose();
    };
  }, [
    desc.pattern,
    desc.baseColor,
    desc.accentColor,
    desc.groutColor,
    desc.tileRepeatMeters,
    desc.tileRepeatU,
    desc.tileRepeatV,
    desc.remoteUrl,
  ]);

  return texture;
}

export function useSafeCopingTexture(desc: CopingMaterialDescriptor): THREE.Texture | null {
  const [texture, setTexture] = useState<THREE.Texture | null>(() =>
    createProceduralCopingTexture(desc)
  );

  useEffect(() => {
    let active = true;
    const procedural = createProceduralCopingTexture(desc);
    setTexture(procedural);

    if (!desc.remoteUrl || typeof Image === 'undefined') {
      return () => {
        active = false;
        procedural?.dispose();
      };
    }

    let remoteTex: THREE.Texture | null = null;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!active) return;
      remoteTex = new THREE.Texture(img);
      configureTexture(remoteTex, desc.tileRepeatU, desc.tileRepeatV, true);
      setTexture(remoteTex);
    };
    img.onerror = () => {
      // Mantiene la textura procedural
    };
    img.src = desc.remoteUrl;

    return () => {
      active = false;
      procedural?.dispose();
      remoteTex?.dispose();
    };
  }, [
    desc.pattern,
    desc.baseColor,
    desc.accentColor,
    desc.groutColor,
    desc.tileRepeatMeters,
    desc.tileRepeatU,
    desc.tileRepeatV,
    desc.remoteUrl,
  ]);

  return texture;
}
