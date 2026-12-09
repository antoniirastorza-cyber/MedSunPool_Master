import * as THREE from 'three';
import { PoolDimensions, PoolShapeType } from '../components/scene/types';
import { PerfilCoronacion } from '../types/presupuestos';

export interface SanitizedPoolDims3D {
  largo: number;
  ancho: number;
  profMin: number;
  profMax: number;
  tipoFondo: 'plano' | 'pendiente';
  lado: number;
  diametro: number;
  base: number;
  altura: number;
  largo1: number;
  ancho1: number;
  largo2: number;
  ancho2: number;
  largo_total: number;
  ancho_externo: number;
  ancho_interno: number;
  altura_brazos: number;
  radio_esquinas: number;
  variante_triangulo: 'isosceles' | 'rectangulo' | 'escaleno';
}

export interface PoolBounds2D {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  width: number;
  height: number;
}

export interface CenteredPoolContour {
  shapeName: PoolShapeType;
  shape: THREE.Shape;
  contour: THREE.Vector2[];
  bounds: PoolBounds2D;
}

export interface Pool3DGeometries {
  contourData: CenteredPoolContour;
  dims: SanitizedPoolDims3D;
  floorGeo: THREE.BufferGeometry;
  innerWallsGeo: THREE.BufferGeometry;
  outerShellGeo: THREE.BufferGeometry;
  copingGeo: THREE.BufferGeometry;
  waterSurfaceGeo: THREE.BufferGeometry;
  waterVolumeGeo: THREE.BufferGeometry;
}

const posNum = (val: unknown, fallback: number, min = 0.2, max = 50): number => {
  const n = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(n) || n <= 0) return fallback;
  return Math.min(max, Math.max(min, n));
};

export function normalizePoolShapeName(shape?: string): PoolShapeType {
  const raw = (shape || 'rectangular').toLowerCase().trim();
  const aliasMap: Record<string, PoolShapeType> = {
    l: 'l_shape',
    l_shape: 'l_shape',
    forma_l: 'l_shape',
    u: 'u_shape',
    u_shape: 'u_shape',
    forma_u: 'u_shape',
    t: 'forma_t',
    forma_t: 'forma_t',
    circulo: 'circular',
    circular: 'circular',
    riñon: 'rinon',
    rinon: 'rinon',
    rectangular: 'rectangular',
    cuadrada: 'cuadrada',
    ovalada: 'ovalada',
    triangulo: 'triangulo',
    romana: 'romana',
    grecian: 'grecian',
    griega: 'grecian',
    teardrop: 'teardrop',
    lagrima: 'teardrop',
    lágrima: 'teardrop',
    yin_yang: 'yin_yang',
    eight: 'eight',
    ocho: 'eight',
    forma_8: 'eight',
    '8': 'eight',
  };
  return aliasMap[raw] || 'rectangular';
}

export function sanitizePoolDims3D(dims?: Partial<PoolDimensions> | null): SanitizedPoolDims3D {
  const d = dims || {};
  const largo = posNum(d.largo, 8, 1.5, 40);
  const ancho = posNum(d.ancho, 4, 1.5, 25);

  const rawMin = d.profundidadMin ?? d.profundidad_minima ?? d.profundidadMedia ?? 1.2;
  const rawMax = d.profundidadMax ?? d.profundidad_maxima ?? d.profundidadMedia ?? rawMin;

  let profMin = posNum(rawMin, 1.2, 0.4, 4.0);
  let profMax = posNum(rawMax, 1.6, 0.4, 4.0);
  if (profMin > profMax) {
    [profMin, profMax] = [profMax, profMin];
  }

  const tipoFondo: 'plano' | 'pendiente' =
    d.tipoFondo === 'plano' && Math.abs(profMax - profMin) < 0.005
      ? 'plano'
      : Math.abs(profMax - profMin) >= 0.005
        ? 'pendiente'
        : 'plano';

  const anchoExterno = posNum(d.ancho_externo, 6, 2.5, 25);
  const anchoInterno = Math.min(anchoExterno - 0.8, posNum(d.ancho_interno, Math.min(3, anchoExterno * 0.5), 0.6, 20));
  const largoTotal = posNum(d.largo_total, Math.max(largo, 8), 2.5, 40);
  const alturaBrazos = Math.min(largoTotal - 0.8, posNum(d.altura_brazos, Math.min(5, largoTotal * 0.6), 0.8, 35));

  const varianteRaw = d.variante_triangulo;
  const variante_triangulo: 'isosceles' | 'rectangulo' | 'escaleno' =
    varianteRaw === 'rectangulo' || varianteRaw === 'escaleno' ? varianteRaw : 'isosceles';

  return {
    largo,
    ancho,
    profMin,
    profMax,
    tipoFondo,
    lado: posNum(d.lado, Math.min(largo, ancho) || 5, 1.5, 30),
    diametro: posNum(d.diametro, Math.min(largo, ancho) || 4, 1.5, 25),
    base: posNum(d.base, largo || 6, 1.5, 35),
    altura: posNum(d.altura, ancho || 4, 1.5, 25),
    largo1: posNum(d.largo1, largo || 8, 2, 35),
    ancho1: posNum(d.ancho1, ancho || 4, 1.5, 25),
    largo2: posNum(d.largo2, 4, 1, 25),
    ancho2: posNum(d.ancho2, 3, 1, 20),
    largo_total: largoTotal,
    ancho_externo: anchoExterno,
    ancho_interno: Math.max(0.6, anchoInterno),
    altura_brazos: Math.max(0.8, alturaBrazos),
    radio_esquinas: Math.min(Math.min(largo, ancho) * 0.35, posNum(d.radio_esquinas, 0.8, 0.1, 4)),
    variante_triangulo,
  };
}

/**
 * Calcula la profundidad del fondo en un punto X dentro del rango [minX, maxX].
 * Convención: extremo somero en minX (-profMin) y extremo profundo en maxX (-profMax).
 */
export function getFloorDepthAtX(
  x: number,
  minX: number,
  maxX: number,
  profMin: number,
  profMax: number
): number {
  if (!Number.isFinite(profMin) || !Number.isFinite(profMax)) return 1.5;
  const diff = Math.abs(profMax - profMin);
  const span = maxX - minX;
  if (diff < 0.005 || span <= 1e-4) {
    return profMax;
  }
  const t = Math.min(1, Math.max(0, (x - minX) / span));
  return profMin + t * (profMax - profMin);
}

function buildRawThreeShape(shapeName: PoolShapeType, d: SanitizedPoolDims3D): THREE.Shape {
  const s = new THREE.Shape();
  const L = d.largo;
  const W = d.ancho;

  switch (shapeName) {
    case 'cuadrada': {
      const side = d.lado;
      s.moveTo(0, 0);
      s.lineTo(side, 0);
      s.lineTo(side, side);
      s.lineTo(0, side);
      s.closePath();
      break;
    }
    case 'rectangular': {
      s.moveTo(0, 0);
      s.lineTo(L, 0);
      s.lineTo(L, W);
      s.lineTo(0, W);
      s.closePath();
      break;
    }
    case 'circular': {
      const r = d.diametro / 2;
      s.absarc(r, r, r, 0, Math.PI * 2, false);
      break;
    }
    case 'ovalada': {
      s.absellipse(L / 2, W / 2, L / 2, W / 2, 0, Math.PI * 2, false, 0);
      break;
    }
    case 'triangulo': {
      const b = d.base;
      const h = d.altura;
      if (d.variante_triangulo === 'rectangulo') {
        s.moveTo(0, 0);
        s.lineTo(b, 0);
        s.lineTo(0, h);
        s.closePath();
      } else if (d.variante_triangulo === 'escaleno') {
        s.moveTo(0, 0);
        s.lineTo(b, 0);
        s.lineTo(b * 0.72, h);
        s.closePath();
      } else {
        s.moveTo(0, 0);
        s.lineTo(b, 0);
        s.lineTo(b / 2, h);
        s.closePath();
      }
      break;
    }
    case 'l_shape': {
      const l1 = d.largo1;
      const a1 = d.ancho1;
      const l2 = d.largo2;
      const a2 = Math.min(d.ancho2, l1 - 0.8);
      s.moveTo(0, 0);
      s.lineTo(l1, 0);
      s.lineTo(l1, a1);
      s.lineTo(l1 - a2, a1);
      s.lineTo(l1 - a2, a1 + l2);
      s.lineTo(0, a1 + l2);
      s.closePath();
      break;
    }
    case 'forma_t': {
      const l1 = d.largo1;
      const a1 = d.ancho1;
      const l2 = d.largo2;
      const a2 = Math.min(d.ancho2, l1 - 0.8);
      const offX = (l1 - a2) / 2;
      s.moveTo(0, 0);
      s.lineTo(l1, 0);
      s.lineTo(l1, a1);
      s.lineTo(l1 - offX, a1);
      s.lineTo(l1 - offX, a1 + l2);
      s.lineTo(offX, a1 + l2);
      s.lineTo(offX, a1);
      s.lineTo(0, a1);
      s.closePath();
      break;
    }
    case 'u_shape': {
      const wEx = d.ancho_externo;
      const wIn = d.ancho_interno;
      const lTot = d.largo_total;
      const armH = d.altura_brazos;
      const sideW = (wEx - wIn) / 2;
      s.moveTo(0, 0);
      s.lineTo(wEx, 0);
      s.lineTo(wEx, lTot);
      s.lineTo(wEx - sideW, lTot);
      s.lineTo(wEx - sideW, lTot - armH);
      s.lineTo(sideW, lTot - armH);
      s.lineTo(sideW, lTot);
      s.lineTo(0, lTot);
      s.closePath();
      break;
    }
    case 'rinon': {
      // Silueta riñón clásica con dos lóbulos asimétricos, lomo inferior convexo y cintura superior cóncava
      s.moveTo(L * 0.24, 0);
      s.bezierCurveTo(L * 0.4, 0, L * 0.6, W * 0.08, L * 0.76, W * 0.08);
      s.bezierCurveTo(L * 1.02, W * 0.08, L * 1.02, W * 0.92, L * 0.76, W * 0.92);
      s.bezierCurveTo(L * 0.64, W * 0.92, L * 0.6, W * 0.62, L * 0.5, W * 0.62);
      s.bezierCurveTo(L * 0.4, W * 0.62, L * 0.36, W, L * 0.24, W);
      s.bezierCurveTo(-L * 0.06, W, -L * 0.06, 0, L * 0.24, 0);
      break;
    }
    case 'romana': {
      const r = W / 2;
      const straightLen = Math.max(0.5, L - r);
      s.moveTo(0, 0);
      s.lineTo(straightLen, 0);
      s.absarc(straightLen, r, r, -Math.PI / 2, Math.PI / 2, false);
      s.lineTo(0, W);
      s.closePath();
      break;
    }
    case 'grecian': {
      const c = d.radio_esquinas;
      s.moveTo(c, 0);
      s.lineTo(L - c, 0);
      s.lineTo(L, c);
      s.lineTo(L, W - c);
      s.lineTo(L - c, W);
      s.lineTo(c, W);
      s.lineTo(0, W - c);
      s.lineTo(0, c);
      s.closePath();
      break;
    }
    case 'teardrop': {
      const r = W / 2;
      const cx = Math.max(r + 0.5, L - r);
      s.moveTo(cx, 0);
      s.bezierCurveTo(cx * 0.45, 0, cx * 0.2, r * 0.68, 0, r);
      s.bezierCurveTo(cx * 0.2, r * 1.32, cx * 0.45, W, cx, W);
      s.absarc(cx, r, r, Math.PI / 2, -Math.PI / 2, true);
      break;
    }
    case 'yin_yang': {
      const r = d.diametro / 2;
      s.absarc(r, r, r, Math.PI / 2, -Math.PI / 2, false);
      s.absarc(r, r / 2, r / 2, -Math.PI / 2, Math.PI / 2, false);
      s.absarc(r, (3 * r) / 2, r / 2, -Math.PI / 2, Math.PI / 2, true);
      break;
    }
    case 'eight': {
      const r = Math.min(W / 2, L * 0.3);
      const centerX1 = r;
      const centerX2 = Math.max(centerX1 + r * 0.9, L - r);
      const midX = (centerX1 + centerX2) / 2;
      const spanX = Math.max(0.4, centerX2 - centerX1);
      const waistHalf = r * 0.36;

      // Arranque exacto en el polo superior del lóbulo izquierdo (Math.PI / 2)
      s.moveTo(centerX1, 2 * r);
      s.absarc(centerX1, r, r, Math.PI / 2, (3 * Math.PI) / 2, false);
      // Cintura inferior estrecha y simétrica entre lóbulos
      s.bezierCurveTo(
        centerX1 + spanX * 0.25,
        0,
        midX - spanX * 0.16,
        r - waistHalf,
        midX,
        r - waistHalf
      );
      s.bezierCurveTo(
        midX + spanX * 0.16,
        r - waistHalf,
        centerX2 - spanX * 0.25,
        0,
        centerX2,
        0
      );
      // Lóbulo derecho (-Math.PI / 2 -> Math.PI / 2)
      s.absarc(centerX2, r, r, -Math.PI / 2, Math.PI / 2, false);
      // Cintura superior estrecha de vuelta al lóbulo izquierdo
      s.bezierCurveTo(
        centerX2 - spanX * 0.25,
        2 * r,
        midX + spanX * 0.16,
        r + waistHalf,
        midX,
        r + waistHalf
      );
      s.bezierCurveTo(
        midX - spanX * 0.16,
        r + waistHalf,
        centerX1 + spanX * 0.25,
        2 * r,
        centerX1,
        2 * r
      );
      break;
    }
    default: {
      s.moveTo(0, 0);
      s.lineTo(L, 0);
      s.lineTo(L, W);
      s.lineTo(0, W);
      s.closePath();
      break;
    }
  }

  return s;
}

function cleanClosedContour(points: THREE.Vector2[]): THREE.Vector2[] {
  const deduped: THREE.Vector2[] = [];
  for (const p of points) {
    if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) continue;
    const prev = deduped[deduped.length - 1];
    if (!prev || prev.distanceToSquared(p) > 1e-6) {
      deduped.push(p.clone());
    }
  }
  if (deduped.length > 2 && deduped[0].distanceToSquared(deduped[deduped.length - 1]) < 1e-5) {
    deduped.pop();
  }
  if (deduped.length < 3) {
    return [
      new THREE.Vector2(-4, -2),
      new THREE.Vector2(4, -2),
      new THREE.Vector2(4, 2),
      new THREE.Vector2(-4, 2),
    ];
  }
  // THREE.ShapeUtils.isClockWise returns true when polygon is CW
  if (THREE.ShapeUtils.isClockWise(deduped)) {
    deduped.reverse();
  }
  return deduped;
}

export function createCenteredPoolContour(
  shapeInput?: string,
  dimsInput?: Partial<PoolDimensions> | null
): CenteredPoolContour {
  const shapeName = normalizePoolShapeName(shapeInput);
  const d = sanitizePoolDims3D(dimsInput);
  const rawShape = buildRawThreeShape(shapeName, d);

  const curveDivisions =
    shapeName === 'rectangular' ||
    shapeName === 'cuadrada' ||
    shapeName === 'triangulo' ||
    shapeName === 'l_shape' ||
    shapeName === 'forma_t' ||
    shapeName === 'u_shape' ||
    shapeName === 'grecian'
      ? 1
      : 28;

  const sampled = cleanClosedContour(rawShape.getPoints(curveDivisions));

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of sampled) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }

  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const centeredContour = sampled.map(p => new THREE.Vector2(p.x - cx, p.y - cy));

  const centeredShape = new THREE.Shape();
  centeredShape.moveTo(centeredContour[0].x, centeredContour[0].y);
  for (let i = 1; i < centeredContour.length; i++) {
    centeredShape.lineTo(centeredContour[i].x, centeredContour[i].y);
  }
  centeredShape.closePath();

  const bounds: PoolBounds2D = {
    minX: minX - cx,
    maxX: maxX - cx,
    minY: minY - cy,
    maxY: maxY - cy,
    width: Math.max(0.5, maxX - minX),
    height: Math.max(0.5, maxY - minY),
  };

  return {
    shapeName,
    shape: centeredShape,
    contour: centeredContour,
    bounds,
  };
}

export function contourToSvgPath(contour: THREE.Vector2[], flipY: boolean = true): string {
  if (!contour || contour.length === 0) return '';
  const ySign = flipY ? -1 : 1;
  return (
    contour
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(4)} ${(p.y * ySign).toFixed(4)}`)
      .join(' ') + ' Z'
  );
}

export function buildCenteredPoolSvgPath(
  shapeInput?: string,
  dimsInput?: Partial<PoolDimensions> | null,
  flipY: boolean = true
): {
  svgPath: string;
  contour: CenteredPoolContour;
} {
  const contour = createCenteredPoolContour(shapeInput, dimsInput);
  return {
    svgPath: contourToSvgPath(contour.contour, flipY),
    contour,
  };
}

/**
 * Calcula la coordenada X de intersección más extrema (`minX` o `maxX`)
 * del contorno poligonal 2D a la altura `yTarget`.
 */
export function intersectContourHorizontal(
  contour: ReadonlyArray<{ x: number; y: number }>,
  yTarget: number,
  side: 'minX' | 'maxX'
): number | null {
  if (!contour || contour.length < 3) return null;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of contour) {
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  const safeY = Math.min(maxY - 1e-4, Math.max(minY + 1e-4, yTarget));
  const xs: number[] = [];
  const n = contour.length;

  for (let i = 0; i < n; i++) {
    const a = contour[i];
    const b = contour[(i + 1) % n];
    const dy = b.y - a.y;
    if (Math.abs(dy) < 1e-6) {
      if (Math.abs(safeY - a.y) < 1e-3) {
        xs.push(a.x, b.x);
      }
      continue;
    }
    if ((a.y <= safeY && b.y >= safeY) || (b.y <= safeY && a.y >= safeY)) {
      const t = (safeY - a.y) / dy;
      xs.push(a.x + t * (b.x - a.x));
    }
  }

  if (xs.length === 0) return null;
  return side === 'maxX' ? Math.max(...xs) : Math.min(...xs);
}

/**
 * Calcula la coordenada Y de intersección más extrema (`minY` o `maxY`)
 * del contorno poligonal 2D en la abscisa `xTarget`.
 */
export function intersectContourVertical(
  contour: ReadonlyArray<{ x: number; y: number }>,
  xTarget: number,
  side: 'minY' | 'maxY'
): number | null {
  if (!contour || contour.length < 3) return null;
  let minX = Infinity;
  let maxX = -Infinity;
  for (const p of contour) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
  }
  const safeX = Math.min(maxX - 1e-4, Math.max(minX + 1e-4, xTarget));
  const ys: number[] = [];
  const n = contour.length;

  for (let i = 0; i < n; i++) {
    const a = contour[i];
    const b = contour[(i + 1) % n];
    const dx = b.x - a.x;
    if (Math.abs(dx) < 1e-6) {
      if (Math.abs(safeX - a.x) < 1e-3) {
        ys.push(a.y, b.y);
      }
      continue;
    }
    if ((a.x <= safeX && b.x >= safeX) || (b.x <= safeX && a.x >= safeX)) {
      const t = (safeX - a.x) / dx;
      ys.push(a.y + t * (b.y - a.y));
    }
  }

  if (ys.length === 0) return null;
  return side === 'maxY' ? Math.max(...ys) : Math.min(...ys);
}

function segmentsIntersect(
  a1: THREE.Vector2,
  a2: THREE.Vector2,
  b1: THREE.Vector2,
  b2: THREE.Vector2
): boolean {
  const ccw = (p1: THREE.Vector2, p2: THREE.Vector2, p3: THREE.Vector2) =>
    (p3.y - p1.y) * (p2.x - p1.x) > (p2.y - p1.y) * (p3.x - p1.x);
  return ccw(a1, b1, b2) !== ccw(a2, b1, b2) && ccw(a1, a2, b1) !== ccw(a1, a2, b2);
}

function hasSelfIntersection(pts: THREE.Vector2[]): boolean {
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const a1 = pts[i];
    const a2 = pts[(i + 1) % n];
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      const b1 = pts[j];
      const b2 = pts[(j + 1) % n];
      if (segmentsIntersect(a1, a2, b1, b2)) return true;
    }
  }
  return false;
}

/**
 * Desplaza un contorno CCW hacia el exterior (`distance > 0`) o interior (`distance < 0`).
 * Limita el miter y reduce la distancia automáticamente si hay auto-intersección.
 */
export function offsetContour2D(contourCCW: THREE.Vector2[], distance: number): THREE.Vector2[] {
  const n = contourCCW.length;
  if (n < 3) return contourCCW.map(p => p.clone());

  const computeOffset = (dist: number): THREE.Vector2[] => {
    const out: THREE.Vector2[] = [];
    for (let i = 0; i < n; i++) {
      const pPrev = contourCCW[(i - 1 + n) % n];
      const pCurr = contourCCW[i];
      const pNext = contourCCW[(i + 1) % n];

      const e1 = new THREE.Vector2().subVectors(pCurr, pPrev);
      const e2 = new THREE.Vector2().subVectors(pNext, pCurr);

      if (e1.lengthSq() < 1e-10) e1.copy(e2);
      if (e2.lengthSq() < 1e-10) e2.copy(e1);

      e1.normalize();
      e2.normalize();

      // Para contorno CCW, el exterior queda a la derecha: (e.y, -e.x)
      const n1 = new THREE.Vector2(e1.y, -e1.x);
      const n2 = new THREE.Vector2(e2.y, -e2.x);

      const bisector = new THREE.Vector2().addVectors(n1, n2);
      if (bisector.lengthSq() < 1e-8) {
        out.push(pCurr.clone().addScaledVector(n2, dist));
        continue;
      }
      bisector.normalize();

      const cosHalf = Math.max(0.45, bisector.dot(n2));
      const miterLen = Math.min(Math.abs(dist) * 1.85, Math.abs(dist) / cosHalf) * Math.sign(dist);
      out.push(pCurr.clone().addScaledVector(bisector, miterLen));
    }
    return out;
  };

  let candidate = computeOffset(distance);
  if (hasSelfIntersection(candidate)) {
    candidate = computeOffset(distance * 0.55);
  }
  if (hasSelfIntersection(candidate)) {
    // Último fallback seguro: escalado radial desde el origen (centro del contorno)
    const scale = distance >= 0 ? 1.12 : 0.96;
    candidate = contourCCW.map(p => new THREE.Vector2(p.x * scale, p.y * scale));
  }
  return candidate;
}

function shapeFromContour(pts: THREE.Vector2[]): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    s.lineTo(pts[i].x, pts[i].y);
  }
  s.closePath();
  return s;
}

/**
 * Construye suelo con pendiente real de profMin (x = minX) a profMax (x = maxX).
 * Convención 2D->3D: (x2d, y2d) -> (X = x2d, Y = -depth(x2d), Z = -y2d).
 */
export function buildSlopedFloorGeometry(
  contourData: CenteredPoolContour,
  profMin: number,
  profMax: number
): THREE.BufferGeometry {
  const { shape, bounds } = contourData;
  const flatGeo = new THREE.ShapeGeometry(shape, 1);
  const posAttr = flatGeo.getAttribute('position');
  const uvAttr = flatGeo.getAttribute('uv');

  for (let i = 0; i < posAttr.count; i++) {
    const x2d = posAttr.getX(i);
    const y2d = posAttr.getY(i);
    const depth = getFloorDepthAtX(x2d, bounds.minX, bounds.maxX, profMin, profMax);
    posAttr.setXYZ(i, x2d, -depth, -y2d);
    if (uvAttr) {
      uvAttr.setXY(i, x2d, -y2d);
    }
  }
  posAttr.needsUpdate = true;
  if (uvAttr) uvAttr.needsUpdate = true;

  // Asegurar que las normales apuntan hacia arriba (+Y)
  const indexAttr = flatGeo.getIndex();
  if (indexAttr && indexAttr.count >= 3) {
    const a = new THREE.Vector3().fromBufferAttribute(posAttr, indexAttr.getX(0));
    const b = new THREE.Vector3().fromBufferAttribute(posAttr, indexAttr.getX(1));
    const c = new THREE.Vector3().fromBufferAttribute(posAttr, indexAttr.getX(2));
    const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
    if (n.y < 0) {
      const arr = indexAttr.array as Uint16Array | Uint32Array;
      for (let i = 0; i < arr.length; i += 3) {
        const tmp = arr[i + 1];
        arr[i + 1] = arr[i + 2];
        arr[i + 2] = tmp;
      }
      indexAttr.needsUpdate = true;
    }
  }

  flatGeo.computeVertexNormals();
  flatGeo.computeBoundingSphere();
  return flatGeo;
}

export interface StairOpeningSpec {
  center: { x: number; y: number };
  outward: { x: number; y: number };
  tangent: { x: number; y: number };
  width: number;
}

function getKeptWallIntervals(
  p0: THREE.Vector2,
  p1: THREE.Vector2,
  opening?: StairOpeningSpec | null
): Array<[number, number]> {
  if (!opening || opening.width <= 0.1) return [[0, 1]];
  const dx = p1.x - p0.x;
  const dy = p1.y - p0.y;
  const segLen = Math.hypot(dx, dy);
  if (segLen < 1e-6) return [];

  // Para contorno CCW, normal exterior de borde (p0->p1) es (dy, -dx) / segLen
  const nx = dy / segLen;
  const ny = -dx / segLen;
  const dotN = nx * opening.outward.x + ny * opening.outward.y;
  if (dotN <= 0.35) return [[0, 1]];

  const midX = (p0.x + p1.x) * 0.5 - opening.center.x;
  const midY = (p0.y + p1.y) * 0.5 - opening.center.y;
  if (midX * opening.outward.x + midY * opening.outward.y < -0.55) {
    return [[0, 1]];
  }

  const u0 = (p0.x - opening.center.x) * opening.tangent.x + (p0.y - opening.center.y) * opening.tangent.y;
  const u1 = (p1.x - opening.center.x) * opening.tangent.x + (p1.y - opening.center.y) * opening.tangent.y;
  const halfW = opening.width / 2;

  const du = u1 - u0;
  if (Math.abs(du) < 1e-6) {
    return Math.abs(u0) < halfW ? [] : [[0, 1]];
  }

  const tA = (-halfW - u0) / du;
  const tB = (halfW - u0) / du;
  const tCutMin = Math.max(0, Math.min(tA, tB));
  const tCutMax = Math.min(1, Math.max(tA, tB));

  if (tCutMax <= 0 || tCutMin >= 1 || tCutMax - tCutMin < 1e-4) {
    return [[0, 1]];
  }

  const out: Array<[number, number]> = [];
  if (tCutMin > 1e-4) out.push([0, tCutMin]);
  if (tCutMax < 1 - 1e-4) out.push([tCutMax, 1]);
  return out;
}

/**
 * Construye paredes perimetrales (interiores o exteriores) siguiendo la profundidad variable en X.
 */
function buildPerimeterWallsGeometry(
  contourCCW: THREE.Vector2[],
  bounds: PoolBounds2D,
  topY: number,
  depthFn: (x2d: number) => number,
  inwardNormals: boolean,
  stairOpening?: StairOpeningSpec | null
): THREE.BufferGeometry {
  const n = contourCCW.length;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  let uAccum = 0;
  for (let i = 0; i < n; i++) {
    const segStart = contourCCW[i];
    const segEnd = contourCCW[(i + 1) % n];
    const totalLen = segStart.distanceTo(segEnd);
    const intervals = getKeptWallIntervals(segStart, segEnd, stairOpening);

    for (const [t0, t1] of intervals) {
      const p0 = new THREE.Vector2().lerpVectors(segStart, segEnd, t0);
      const p1 = new THREE.Vector2().lerpVectors(segStart, segEnd, t1);
      const d0 = -depthFn(p0.x);
      const d1 = -depthFn(p1.x);

      const baseIndex = positions.length / 3;
      positions.push(
        p0.x, topY, -p0.y,
        p0.x, d0, -p0.y,
        p1.x, d1, -p1.y,
        p1.x, topY, -p1.y
      );

      const u0 = uAccum + totalLen * t0;
      const u1 = uAccum + totalLen * t1;
      uvs.push(
        u0, topY,
        u0, d0,
        u1, d1,
        u1, topY
      );

      if (inwardNormals) {
        indices.push(baseIndex, baseIndex + 1, baseIndex + 2);
        indices.push(baseIndex, baseIndex + 2, baseIndex + 3);
      } else {
        indices.push(baseIndex, baseIndex + 2, baseIndex + 1);
        indices.push(baseIndex, baseIndex + 3, baseIndex + 2);
      }
    }

    uAccum += totalLen;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  void bounds;
  return geo;
}

export function buildHollowCopingGeometry(
  contourData: CenteredPoolContour,
  copingWidth = 0.36,
  perfil: PerfilCoronacion = 'recto',
  stairOpening?: StairOpeningSpec | null
): THREE.BufferGeometry {
  const safeWidth = Math.min(0.7, Math.max(0.2, Number(copingWidth) || 0.36));
  const innerContour = contourData.contour;
  const outerContour = offsetContour2D(innerContour, safeWidth);
  const n = Math.min(innerContour.length, outerContour.length);

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const pushQuad = (
    p0: [number, number, number],
    p1: [number, number, number],
    p2: [number, number, number],
    p3: [number, number, number],
    uv0: [number, number],
    uv1: [number, number],
    uv2: [number, number],
    uv3: [number, number]
  ) => {
    const base = positions.length / 3;
    positions.push(...p0, ...p1, ...p2, ...p3);
    uvs.push(...uv0, ...uv1, ...uv2, ...uv3);
    indices.push(base, base + 1, base + 2);
    indices.push(base, base + 2, base + 3);
  };

  const lerpPt = (a: THREE.Vector2, b: THREE.Vector2, t: number): [number, number] => [
    a.x + (b.x - a.x) * t,
    a.y + (b.y - a.y) * t,
  ];

  const topY = 0.052;
  const bottomY = 0.0;
  let uAccum = 0;

  for (let i = 0; i < n; i++) {
    const I_seg0 = innerContour[i];
    const I_seg1 = innerContour[(i + 1) % n];
    const O_seg0 = outerContour[i];
    const O_seg1 = outerContour[(i + 1) % n];
    const fullSegLen = I_seg0.distanceTo(I_seg1);
    if (fullSegLen < 1e-5) continue;

    const intervals = getKeptWallIntervals(I_seg0, I_seg1, stairOpening);
    for (const [t0, t1] of intervals) {
      const I0 = new THREE.Vector2().lerpVectors(I_seg0, I_seg1, t0);
      const I1 = new THREE.Vector2().lerpVectors(I_seg0, I_seg1, t1);
      const O0 = new THREE.Vector2().lerpVectors(O_seg0, O_seg1, t0);
      const O1 = new THREE.Vector2().lerpVectors(O_seg0, O_seg1, t1);

      const dx = I1.x - I0.x;
      const dy = I1.y - I0.y;
      const segLen = Math.hypot(dx, dy);
      if (segLen < 1e-5) continue;

      const dirX = dx / segLen;
      const dirY = dy / segLen;

      const uI0 = uAccum + fullSegLen * t0;
      const uI1 = uAccum + fullSegLen * t1;

      const rawUO0 = uI0 + (O0.x - I0.x) * dirX + (O0.y - I0.y) * dirY;
      const rawUO1 = uI0 + (O1.x - I0.x) * dirX + (O1.y - I0.y) * dirY;
      const validMono = rawUO1 > rawUO0 + 0.02;
      const uO0 = validMono ? rawUO0 : uI0;
      const uO1 = validMono ? rawUO1 : uI1;

      const uTopAtV = (t: number): [number, number] => [
        uI0 + (uO0 - uI0) * t,
        uI1 + (uO1 - uI1) * t,
      ];

      if (perfil === 'biselado') {
        const bevelT = Math.min(0.12, 0.015 / safeWidth);
        const bevelY = topY - 0.015;
        const [b0x, b0y] = lerpPt(I0, O0, bevelT);
        const [b1x, b1y] = lerpPt(I1, O1, bevelT);
        const [uB0, uB1] = uTopAtV(bevelT);

        pushQuad(
          [I0.x, bevelY, -I0.y],
          [I1.x, bevelY, -I1.y],
          [I1.x, bottomY, -I1.y],
          [I0.x, bottomY, -I0.y],
          [uI0, 0],
          [uI1, 0],
          [uI1, 0.04],
          [uI0, 0.04]
        );
        pushQuad(
          [I0.x, bevelY, -I0.y],
          [b0x, topY, -b0y],
          [b1x, topY, -b1y],
          [I1.x, bevelY, -I1.y],
          [uI0, 0],
          [uB0, bevelT],
          [uB1, bevelT],
          [uI1, 0]
        );
        pushQuad(
          [b0x, topY, -b0y],
          [O0.x, topY, -O0.y],
          [O1.x, topY, -O1.y],
          [b1x, topY, -b1y],
          [uB0, bevelT],
          [uO0, 1],
          [uO1, 1],
          [uB1, bevelT]
        );
      } else if (perfil === 'media_cana') {
        const radius = Math.min(0.025, topY * 0.48, safeWidth * 0.14);
        const bullT = radius / safeWidth;
        const arcBaseY = topY - radius;

        pushQuad(
          [I0.x, arcBaseY, -I0.y],
          [I1.x, arcBaseY, -I1.y],
          [I1.x, bottomY, -I1.y],
          [I0.x, bottomY, -I0.y],
          [uI0, 0],
          [uI1, 0],
          [uI1, 0.03],
          [uI0, 0.03]
        );

        const segments = 4;
        for (let k = 0; k < segments; k++) {
          const theta0 = (k / segments) * (Math.PI / 2);
          const theta1 = ((k + 1) / segments) * (Math.PI / 2);
          const tA = (radius * (1 - Math.cos(theta0))) / safeWidth;
          const tB = (radius * (1 - Math.cos(theta1))) / safeWidth;
          const y0 = arcBaseY + radius * Math.sin(theta0);
          const y1 = arcBaseY + radius * Math.sin(theta1);

          const [p0x, p0y] = lerpPt(I0, O0, tA);
          const [p1x, p1y] = lerpPt(I1, O1, tA);
          const [q0x, q0y] = lerpPt(I0, O0, tB);
          const [q1x, q1y] = lerpPt(I1, O1, tB);
          const [uP0, uP1] = uTopAtV(tA);
          const [uQ0, uQ1] = uTopAtV(tB);

          pushQuad(
            [p0x, y0, -p0y],
            [q0x, y1, -q0y],
            [q1x, y1, -q1y],
            [p1x, y0, -p1y],
            [uP0, tA],
            [uQ0, tB],
            [uQ1, tB],
            [uP1, tA]
          );
        }

        const [b0x, b0y] = lerpPt(I0, O0, bullT);
        const [b1x, b1y] = lerpPt(I1, O1, bullT);
        const [uB0, uB1] = uTopAtV(bullT);
        pushQuad(
          [b0x, topY, -b0y],
          [O0.x, topY, -O0.y],
          [O1.x, topY, -O1.y],
          [b1x, topY, -b1y],
          [uB0, bullT],
          [uO0, 1],
          [uO1, 1],
          [uB1, bullT]
        );
      } else {
        pushQuad(
          [I0.x, topY, -I0.y],
          [O0.x, topY, -O0.y],
          [O1.x, topY, -O1.y],
          [I1.x, topY, -I1.y],
          [uI0, 0],
          [uO0, 1],
          [uO1, 1],
          [uI1, 0]
        );
        pushQuad(
          [I0.x, topY, -I0.y],
          [I1.x, topY, -I1.y],
          [I1.x, bottomY, -I1.y],
          [I0.x, bottomY, -I0.y],
          [uI0, 0],
          [uI1, 0],
          [uI1, 0.06],
          [uI0, 0.06]
        );
      }

      pushQuad(
        [O0.x, topY, -O0.y],
        [O0.x, bottomY, -O0.y],
        [O1.x, bottomY, -O1.y],
        [O1.x, topY, -O1.y],
        [uO0, 1],
        [uO0, 0.94],
        [uO1, 0.94],
        [uO1, 1]
      );

      pushQuad(
        [I0.x, bottomY, -I0.y],
        [I1.x, bottomY, -I1.y],
        [O1.x, bottomY, -O1.y],
        [O0.x, bottomY, -O0.y],
        [uI0, 0],
        [uI1, 0],
        [uO1, 1],
        [uO0, 1]
      );
    }

    uAccum += fullSegLen;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

export function buildWaterSurfaceGeometry(
  contourData: CenteredPoolContour,
  waterY = -0.1
): THREE.BufferGeometry {
  const geo = new THREE.ShapeGeometry(contourData.shape, 1);
  const posAttr = geo.getAttribute('position');
  const uvAttr = geo.getAttribute('uv');

  for (let i = 0; i < posAttr.count; i++) {
    const x2d = posAttr.getX(i);
    const y2d = posAttr.getY(i);
    posAttr.setXYZ(i, x2d, waterY, -y2d);
    if (uvAttr) uvAttr.setXY(i, x2d * 0.35, -y2d * 0.35);
  }
  posAttr.needsUpdate = true;
  if (uvAttr) uvAttr.needsUpdate = true;

  const indexAttr = geo.getIndex();
  if (indexAttr && indexAttr.count >= 3) {
    const a = new THREE.Vector3().fromBufferAttribute(posAttr, indexAttr.getX(0));
    const b = new THREE.Vector3().fromBufferAttribute(posAttr, indexAttr.getX(1));
    const c = new THREE.Vector3().fromBufferAttribute(posAttr, indexAttr.getX(2));
    const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
    if (n.y < 0) {
      const arr = indexAttr.array as Uint16Array | Uint32Array;
      for (let i = 0; i < arr.length; i += 3) {
        const tmp = arr[i + 1];
        arr[i + 1] = arr[i + 2];
        arr[i + 2] = tmp;
      }
      indexAttr.needsUpdate = true;
    }
  }

  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

export function buildPool3DGeometries(
  shapeInput?: string,
  dimsInput?: Partial<PoolDimensions> | null,
  copingWidth = 0.36,
  perfilCoronacion: PerfilCoronacion = 'recto',
  stairOpening?: StairOpeningSpec | null
): Pool3DGeometries {
  const dims = sanitizePoolDims3D(dimsInput);
  const contourData = createCenteredPoolContour(shapeInput, dims);
  const { contour, bounds } = contourData;

  const floorGeo = buildSlopedFloorGeometry(contourData, dims.profMin, dims.profMax);

  const innerWallsGeo = buildPerimeterWallsGeometry(
    contour,
    bounds,
    0,
    x2d => getFloorDepthAtX(x2d, bounds.minX, bounds.maxX, dims.profMin, dims.profMax),
    true,
    stairOpening
  );

  // Carcasa exterior de hormigón gunitado (visible desde Perfil y vistas inferiores)
  const outerWallContour = offsetContour2D(contour, 0.22);
  const outerShellGeo = buildPerimeterWallsGeometry(
    outerWallContour,
    bounds,
    0,
    x2d => getFloorDepthAtX(x2d, bounds.minX, bounds.maxX, dims.profMin, dims.profMax) + 0.16,
    false,
    stairOpening
  );

  const copingGeo = buildHollowCopingGeometry(
    contourData,
    copingWidth,
    perfilCoronacion,
    stairOpening
  );
  const waterSurfaceGeo = buildWaterSurfaceGeometry(contourData, -0.1);

  const insetContour = offsetContour2D(contour, -0.015);
  const waterVolumeGeo = buildPerimeterWallsGeometry(
    insetContour,
    bounds,
    -0.1,
    x2d => Math.max(0.12, getFloorDepthAtX(x2d, bounds.minX, bounds.maxX, dims.profMin, dims.profMax) - 0.015),
    true
  );

  return {
    contourData,
    dims,
    floorGeo,
    innerWallsGeo,
    outerShellGeo,
    copingGeo,
    waterSurfaceGeo,
    waterVolumeGeo,
  };
}

export interface AutoFitCameraParams {
  width: number;
  height: number;
  maxDepth: number;
  fovDeg?: number;
  aspect?: number;
  copingMargin?: number;
  paddingFactor?: number;
}

export interface AutoFitCameraMetrics {
  radius: number;
  fitDistance: number;
  minDistance: number;
  maxDistance: number;
}

/**
 * Calcula la distancia óptima de cámara y límites de OrbitControls para encuadrar
 * la piscina completa (pequeña o grande) con margen visual cómodo según aspect y FOV.
 */
export function computeAutoFitCameraMetrics({
  width,
  height,
  maxDepth,
  fovDeg = 42,
  aspect = 1.4,
  copingMargin = 0.55,
  paddingFactor = 1.28,
}: AutoFitCameraParams): AutoFitCameraMetrics {
  const safeW = Math.max(1.5, Number.isFinite(width) ? width : 8);
  const safeH = Math.max(1.5, Number.isFinite(height) ? height : 4);
  const safeD = Math.max(0.5, Number.isFinite(maxDepth) ? maxDepth : 1.5);
  const safeAspect = Math.max(0.65, Number.isFinite(aspect) ? aspect : 1.4);

  const halfX = safeW / 2 + copingMargin;
  const halfZ = safeH / 2 + copingMargin;
  const halfY = safeD / 2 + 0.35;
  const radius = Math.sqrt(halfX * halfX + halfZ * halfZ + halfY * halfY);

  const halfV = Math.tan(((fovDeg * Math.PI) / 180) / 2);
  const halfH = halfV * safeAspect;
  const limitingTan = Math.max(0.15, Math.min(halfV, halfH));
  const fitDistance = Math.max(7, (radius * paddingFactor) / limitingTan);

  return {
    radius: Number(radius.toFixed(2)),
    fitDistance: Number(fitDistance.toFixed(2)),
    minDistance: Number(Math.max(2.5, radius * 0.55).toFixed(2)),
    maxDistance: Number(Math.max(30, fitDistance * 2.5).toFixed(2)),
  };
}
