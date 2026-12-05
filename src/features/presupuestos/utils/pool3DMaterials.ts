import { useEffect, useState } from 'react';
import * as THREE from 'three';
import { ImpermeabilizacionSeleccion, Material } from '../types/presupuestos';

export type CoatingPattern =
  | 'gresite'
  | 'liner'
  | 'porcelanico'
  | 'microcemento'
  | 'epoxi'
  | 'pintura';

export type CopingPattern = 'piedra' | 'composite' | 'madera' | 'hormigon';

export interface CoatingMaterialDescriptor {
  pattern: CoatingPattern;
  label: string;
  baseColor: string;
  accentColor: string;
  groutColor: string;
  roughness: number;
  metalness: number;
  tileRepeatMeters: number;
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
  remoteUrl?: string;
}

const isUsableHex = (c?: string): c is string =>
  typeof c === 'string' && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(c.trim());

const pickCustomColor = (c?: string): string | undefined => {
  if (!isUsableHex(c)) return undefined;
  const norm = c.trim().toLowerCase();
  // Ignorar el gris placeholder por defecto de SelectorRecubrimientos/Coronaciones
  if (norm === '#e0e0e0' || norm === '#e5e7eb') return undefined;
  return norm;
};

export function resolveCoatingMaterialDescriptor(input?: {
  recubrimiento?: Material | null;
  impermeabilizacion?: ImpermeabilizacionSeleccion | null;
  textureUrl?: string;
  materialName?: string;
  color?: string;
}): CoatingMaterialDescriptor {
  const { recubrimiento, impermeabilizacion, textureUrl, materialName, color } = input || {};

  // Prioridad: acabado seleccionado si no hay impermeabilización integral;
  // si hay recubrimiento explícito tras impermeabilización base, manda el recubrimiento.
  const sourceLabel =
    recubrimiento?.nombre ||
    recubrimiento?.tipo ||
    (impermeabilizacion?.esAcabadoIntegral ? impermeabilizacion.nombre : undefined) ||
    materialName ||
    impermeabilizacion?.tipo ||
    'gresite';

  const key = `${sourceLabel} ${recubrimiento?.tipo || ''} ${impermeabilizacion?.tipo || ''}`.toLowerCase();
  const customColor = pickCustomColor(recubrimiento?.color || color);
  const remoteUrl = textureUrl || recubrimiento?.imagenUrl || undefined;

  if (key.includes('liner') || key.includes('lamina') || key.includes('lámina')) {
    return {
      pattern: 'liner',
      label: recubrimiento?.nombre || impermeabilizacion?.nombre || 'Liner PVC Armado',
      baseColor: customColor || '#0891b2',
      accentColor: '#22d3ee',
      groutColor: '#0e7490',
      roughness: 0.34,
      metalness: 0.04,
      tileRepeatMeters: 1.4,
      waterTint: '#06b6d4',
      remoteUrl,
    };
  }

  if (key.includes('porcel') || key.includes('ceram') || key.includes('cerám')) {
    return {
      pattern: 'porcelanico',
      label: recubrimiento?.nombre || impermeabilizacion?.nombre || 'Porcelánico Gran Formato',
      baseColor: customColor || '#cbd5e1',
      accentColor: '#94a3b8',
      groutColor: '#64748b',
      roughness: 0.28,
      metalness: 0.06,
      tileRepeatMeters: 1.2,
      waterTint: '#14b8a6',
      remoteUrl,
    };
  }

  if (key.includes('micro') || key.includes('cemento')) {
    return {
      pattern: 'microcemento',
      label: recubrimiento?.nombre || impermeabilizacion?.nombre || 'Microcemento Mineral',
      baseColor: customColor || '#d6cfc2',
      accentColor: '#bfb5a4',
      groutColor: '#a89f8d',
      roughness: 0.62,
      metalness: 0.02,
      tileRepeatMeters: 1.6,
      waterTint: '#2dd4bf',
      remoteUrl,
    };
  }

  if (key.includes('epox')) {
    return {
      pattern: 'epoxi',
      label: recubrimiento?.nombre || impermeabilizacion?.nombre || 'Resina Epoxi',
      baseColor: customColor || '#0284c7',
      accentColor: '#38bdf8',
      groutColor: '#0369a1',
      roughness: 0.18,
      metalness: 0.08,
      tileRepeatMeters: 2.0,
      waterTint: '#0ea5e9',
      remoteUrl,
    };
  }

  if (key.includes('pintura') || key.includes('cloro')) {
    return {
      pattern: 'pintura',
      label: recubrimiento?.nombre || impermeabilizacion?.nombre || 'Pintura Clorocaucho',
      baseColor: customColor || '#38bdf8',
      accentColor: '#7dd3fc',
      groutColor: '#0284c7',
      roughness: 0.56,
      metalness: 0.02,
      tileRepeatMeters: 2.0,
      waterTint: '#38bdf8',
      remoteUrl,
    };
  }

  // Por defecto: Gresite clásico azul mediterráneo
  return {
    pattern: 'gresite',
    label: recubrimiento?.nombre || impermeabilizacion?.nombre || 'Gresite Vítreo',
    baseColor: customColor || '#0369a1',
    accentColor: '#0ea5e9',
    groutColor: '#e0f2fe',
    roughness: 0.22,
    metalness: 0.08,
    tileRepeatMeters: 0.45,
    waterTint: '#00b4d8',
    remoteUrl,
  };
}

export function resolveCopingMaterialDescriptor(input?: {
  coronacion?: Material | null;
  copingUrl?: string;
  materialName?: string;
  color?: string;
}): CopingMaterialDescriptor {
  const { coronacion, copingUrl, materialName, color } = input || {};
  const source = `${coronacion?.nombre || ''} ${coronacion?.tipo || ''} ${materialName || ''}`.toLowerCase();
  const customColor = pickCustomColor(coronacion?.color || color);
  const remoteUrl = copingUrl || coronacion?.imagenUrl || undefined;

  if (source.includes('compos')) {
    return {
      pattern: 'composite',
      label: coronacion?.nombre || 'Composite Exterior',
      baseColor: customColor || '#785a40',
      accentColor: '#5c422c',
      groutColor: '#3f2c1c',
      roughness: 0.55,
      metalness: 0.05,
      tileRepeatMeters: 0.85,
      remoteUrl,
    };
  }

  if (source.includes('mader') || source.includes('teka') || source.includes('teca') || source.includes('ipe')) {
    return {
      pattern: 'madera',
      label: coronacion?.nombre || 'Madera Tecnológica / Teka',
      baseColor: customColor || '#9a6b42',
      accentColor: '#7c512d',
      groutColor: '#4e3118',
      roughness: 0.64,
      metalness: 0.03,
      tileRepeatMeters: 0.9,
      remoteUrl,
    };
  }

  if (source.includes('hormig') || source.includes('concret') || source.includes('cemento')) {
    return {
      pattern: 'hormigon',
      label: coronacion?.nombre || 'Hormigón Arquitectónico',
      baseColor: customColor || '#cbd5e1',
      accentColor: '#94a3b8',
      groutColor: '#64748b',
      roughness: 0.8,
      metalness: 0.02,
      tileRepeatMeters: 1.2,
      remoteUrl,
    };
  }

  // Por defecto: Piedra Natural / Travertino
  return {
    pattern: 'piedra',
    label: coronacion?.nombre || 'Piedra Natural / Travertino',
    baseColor: customColor || '#e7dec8',
    accentColor: '#d2c4a5',
    groutColor: '#b5a687',
    roughness: 0.72,
    metalness: 0.02,
    tileRepeatMeters: 1.0,
    remoteUrl,
  };
}

function deterministicNoise(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function configureTexture(
  tex: THREE.Texture,
  repeatMeters: number,
  isColor = true
): THREE.Texture {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  const rep = 1 / Math.max(0.2, repeatMeters);
  tex.repeat.set(rep, rep);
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
    ctx.fillStyle = desc.groutColor;
    ctx.fillRect(0, 0, size, size);

    for (let gx = 0; gx < cells; gx++) {
      for (let gy = 0; gy < cells; gy++) {
        const rnd = deterministicNoise(gx * 31 + gy * 17);
        if (rnd < 0.25) ctx.fillStyle = desc.accentColor;
        else if (rnd < 0.72) ctx.fillStyle = desc.baseColor;
        else if (rnd < 0.9) ctx.fillStyle = '#0284c7';
        else ctx.fillStyle = '#38bdf8';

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
    const cols = 4;
    const rows = 4;
    const w = size / cols;
    const h = size / rows;
    ctx.fillStyle = desc.groutColor;
    ctx.fillRect(0, 0, size, size);

    for (let x = 0; x < cols; x++) {
      for (let y = 0; y < rows; y++) {
        const rnd = deterministicNoise(x * 19 + y * 43);
        ctx.fillStyle = rnd > 0.5 ? desc.baseColor : desc.accentColor;
        ctx.fillRect(x * w + 2, y * h + 2, w - 4, h - 4);

        ctx.strokeStyle = 'rgba(255,255,255,0.16)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x * w + 8, y * h + rnd * (h - 16) + 8);
        ctx.bezierCurveTo(
          x * w + w * 0.4,
          y * h + h * 0.3,
          x * w + w * 0.7,
          y * h + h * 0.7,
          x * w + w - 8,
          y * h + (1 - rnd) * (h - 16) + 8
        );
        ctx.stroke();
      }
    }
  } else if (desc.pattern === 'microcemento') {
    for (let i = 0; i < 240; i++) {
      const rx = deterministicNoise(i * 3) * size;
      const ry = deterministicNoise(i * 7 + 1) * size;
      const r = 12 + deterministicNoise(i * 11) * 38;
      ctx.fillStyle =
        i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(110,95,75,0.06)';
      ctx.beginPath();
      ctx.arc(rx, ry, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (desc.pattern === 'liner') {
    // Micro-trama PVC con soldadura sutil
    for (let i = 0; i < 400; i++) {
      const x = deterministicNoise(i * 13) * size;
      const y = deterministicNoise(i * 29) * size;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)';
      ctx.fillRect(x, y, 6, 2);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.09)';
    ctx.fillRect(0, size / 2 - 1, size, 2);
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
  return configureTexture(tex, desc.tileRepeatMeters, true) as THREE.CanvasTexture;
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
    const slats = 8;
    const slatH = size / slats;
    for (let i = 0; i < slats; i++) {
      const rnd = deterministicNoise(i * 23);
      ctx.fillStyle = rnd > 0.45 ? desc.baseColor : desc.accentColor;
      ctx.fillRect(0, i * slatH + 2, size, slatH - 4);
      // Ranura oscura entre lamas
      ctx.fillStyle = desc.groutColor;
      ctx.fillRect(0, (i + 1) * slatH - 2, size, 3);

      // Vetas longitudinales
      ctx.strokeStyle =
        desc.pattern === 'madera' ? 'rgba(60,30,10,0.18)' : 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 1.5;
      for (let v = 0; v < 5; v++) {
        const yOff = i * slatH + ((v + 1) * slatH) / 6;
        ctx.beginPath();
        ctx.moveTo(0, yOff);
        ctx.lineTo(size, yOff + (deterministicNoise(i * 10 + v) - 0.5) * 6);
        ctx.stroke();
      }
    }
  } else {
    // Piedra natural / Hormigón en losas
    const cols = 2;
    const rows = 4;
    const w = size / cols;
    const h = size / rows;
    ctx.fillStyle = desc.groutColor;
    ctx.fillRect(0, 0, size, size);

    for (let x = 0; x < cols; x++) {
      for (let y = 0; y < rows; y++) {
        const rnd = deterministicNoise(x * 37 + y * 53);
        ctx.fillStyle = rnd > 0.5 ? desc.baseColor : desc.accentColor;
        ctx.fillRect(x * w + 2, y * h + 2, w - 4, h - 4);
      }
    }

    for (let i = 0; i < 700; i++) {
      const rx = deterministicNoise(i * 17) * size;
      const ry = deterministicNoise(i * 41) * size;
      ctx.fillStyle =
        i % 3 === 0 ? 'rgba(255,255,255,0.14)' : 'rgba(80,70,55,0.10)';
      ctx.fillRect(rx, ry, 3, 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  return configureTexture(tex, desc.tileRepeatMeters, true) as THREE.CanvasTexture;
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
  return configureTexture(tex, 1.4, false) as THREE.CanvasTexture;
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
      configureTexture(remoteTex, desc.tileRepeatMeters, true);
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
      configureTexture(remoteTex, desc.tileRepeatMeters, true);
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
    desc.remoteUrl,
  ]);

  return texture;
}
