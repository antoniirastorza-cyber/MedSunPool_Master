import * as THREE from 'three';
import { Escalera } from '../types/presupuestos';
import {
  CenteredPoolContour,
  PoolBounds2D,
  SanitizedPoolDims3D,
  getFloorDepthAtX,
  intersectContourHorizontal,
  intersectContourVertical,
  normalizePoolShapeName,
} from './pool3DGeometry';
import type { CircularStairStyle, ExteriorStairShape, StairPosition } from '../../../types/stairs';

export interface Vec2 {
  x: number;
  y: number;
}

export interface StairStep2D {
  /** 1-based step index from TOP (1 = highest near water surface) to BOTTOM */
  stepIndex: number;
  /** Polygons in centered pool 2D coordinates (x, y) clipped to pool contour for interior stairs */
  polygons: Vec2[][];
  yTop: number;
  yBottom: number;
  /** Radial metadata useful for circular/coliseo step ordering checks */
  radiusOuter?: number;
  radiusInner?: number;
}

export interface ExteriorBay2D {
  shape: ExteriorStairShape;
  floorPolygons: Vec2[][];
  waterPolygons: Vec2[][];
  outerShellPolygons: Vec2[][];
  copingPolygons: Vec2[][];
  innerWallSegments: Array<{ a: Vec2; b: Vec2 }>;
  wallHeight: number;
  openingCenter: Vec2;
  openingWidth: number;
  outward: Vec2;
  tangent: Vec2;
}

export interface StairLayout2D {
  tipo: string;
  side: 'north' | 'south' | 'east' | 'west';
  position: StairPosition;
  circularStyle: CircularStairStyle;
  exteriorShape: ExteriorStairShape;
  anchor: Vec2;
  inward: Vec2;
  outward: Vec2;
  tangent: Vec2;
  localDepth: number;
  stairWidth: number;
  numSteps: number;
  steps: StairStep2D[];
  exteriorBay?: ExteriorBay2D;
}

function polygonSignedArea(poly: ReadonlyArray<Vec2>): number {
  let area = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    area += a.x * b.y - b.x * a.y;
  }
  return area * 0.5;
}

export function polygonArea2D(poly: ReadonlyArray<Vec2>): number {
  return Math.abs(polygonSignedArea(poly));
}

function ensureCCW(poly: ReadonlyArray<Vec2>): Vec2[] {
  const copy = poly.map(p => ({ x: p.x, y: p.y }));
  if (polygonSignedArea(copy) < 0) {
    copy.reverse();
  }
  return copy;
}

function dedupePolygon(poly: ReadonlyArray<Vec2>, tol = 1e-5): Vec2[] {
  const out: Vec2[] = [];
  for (const p of poly) {
    if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) continue;
    const prev = out[out.length - 1];
    if (!prev || Math.hypot(p.x - prev.x, p.y - prev.y) > tol) {
      out.push({ x: p.x, y: p.y });
    }
  }
  if (
    out.length > 2 &&
    Math.hypot(out[0].x - out[out.length - 1].x, out[0].y - out[out.length - 1].y) <= tol
  ) {
    out.pop();
  }
  return out;
}

function pointToSegmentDist(p: Vec2, a: Vec2, b: Vec2): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-12) return Math.hypot(p.x - a.x, p.y - a.y);
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

/**
 * Checks whether a 2D point lies strictly inside or within `eps` of a closed polygon contour.
 */
export function isPointInsidePolygon2D(
  pt: Vec2,
  polygon: ReadonlyArray<Vec2>,
  eps = 1e-3
): boolean {
  const n = polygon.length;
  if (n < 3) return false;

  for (let i = 0; i < n; i++) {
    if (pointToSegmentDist(pt, polygon[i], polygon[(i + 1) % n]) <= eps) {
      return true;
    }
  }

  let inside = false;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = polygon[i].x;
    const yi = polygon[i].y;
    const xj = polygon[j].x;
    const yj = polygon[j].y;

    const intersects =
      yi > pt.y !== yj > pt.y &&
      pt.x < ((xj - xi) * (pt.y - yi)) / (yj - yi + 1e-12) + xi;
    if (intersects) inside = !inside;
  }
  return inside;
}

/**
 * Checks if a CCW polygon is convex.
 */
export function isConvexCCW(polygon: ReadonlyArray<Vec2>): boolean {
  const n = polygon.length;
  if (n < 3) return false;
  let sign = 0;
  for (let i = 0; i < n; i++) {
    const a = polygon[i];
    const b = polygon[(i + 1) % n];
    const c = polygon[(i + 2) % n];
    const cross = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
    if (Math.abs(cross) > 1e-7) {
      const s = cross > 0 ? 1 : -1;
      if (sign === 0) sign = s;
      else if (sign !== s) return false;
    }
  }
  return true;
}

function sutherlandHodgmanClip(
  subject: ReadonlyArray<Vec2>,
  convexClipCCW: ReadonlyArray<Vec2>
): Vec2[] {
  let output = subject.map(p => ({ x: p.x, y: p.y }));
  const n = convexClipCCW.length;
  if (n < 3 || output.length < 3) return [];

  for (let i = 0; i < n; i++) {
    const edgeStart = convexClipCCW[i];
    const edgeEnd = convexClipCCW[(i + 1) % n];
    const ex = edgeEnd.x - edgeStart.x;
    const ey = edgeEnd.y - edgeStart.y;

    const isInside = (p: Vec2) => ex * (p.y - edgeStart.y) - ey * (p.x - edgeStart.x) >= -1e-6;
    const intersect = (p1: Vec2, p2: Vec2): Vec2 => {
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const denom = ex * dy - ey * dx;
      if (Math.abs(denom) < 1e-12) return { x: p2.x, y: p2.y };
      const t = (ex * (edgeStart.y - p1.y) - ey * (edgeStart.x - p1.x)) / denom;
      const clampedT = Math.max(0, Math.min(1, t));
      return {
        x: p1.x + clampedT * dx,
        y: p1.y + clampedT * dy,
      };
    };

    const input = output;
    output = [];
    if (input.length === 0) break;

    let s = input[input.length - 1];
    for (const e of input) {
      if (isInside(e)) {
        if (!isInside(s)) {
          output.push(intersect(s, e));
        }
        output.push(e);
      } else if (isInside(s)) {
        output.push(intersect(s, e));
      }
      s = e;
    }
  }

  const cleaned = dedupePolygon(output);
  if (cleaned.length < 3 || polygonArea2D(cleaned) < 1e-5) return [];
  return ensureCCW(cleaned);
}

/**
 * Recorta un polígono arbitrario al interior estricto de `poolContourCCW`
 * (tanto para formas convexas como cóncavas vía triangulación Earcut de Three.js).
 */
export function clipPolygonToPoolContour(
  subject: ReadonlyArray<Vec2>,
  poolContourCCW: ReadonlyArray<Vec2>
): Vec2[][] {
  if (subject.length < 3 || poolContourCCW.length < 3) return [];
  const ccwPool = ensureCCW(dedupePolygon(poolContourCCW));
  if (ccwPool.length < 3) return [];

  if (isConvexCCW(ccwPool)) {
    const clipped = sutherlandHodgmanClip(subject, ccwPool);
    return clipped.length >= 3 ? [clipped] : [];
  }

  // Para formas cóncavas (l_shape, forma_t, u_shape, rinon, eight, yin_yang):
  // triangulamos el vaso y recortamos contra cada triángulo convexo.
  const vec2Contour = ccwPool.map(p => new THREE.Vector2(p.x, p.y));
  const triangles = THREE.ShapeUtils.triangulateShape(vec2Contour, []);
  const results: Vec2[][] = [];
  for (const [i0, i1, i2] of triangles) {
    const tri = ensureCCW([ccwPool[i0], ccwPool[i1], ccwPool[i2]]);
    const piece = sutherlandHodgmanClip(subject, tri);
    if (piece.length >= 3 && polygonArea2D(piece) > 1e-5) {
      results.push(piece);
    }
  }
  return results;
}

export function isCurvedSideForShape(
  shapeInput?: string,
  side: 'north' | 'south' | 'east' | 'west' = 'west'
): boolean {
  const shape = normalizePoolShapeName(shapeInput);
  if (shape === 'romana' || shape === 'teardrop') {
    return side === 'east';
  }
  return (
    shape === 'circular' ||
    shape === 'ovalada' ||
    shape === 'rinon' ||
    shape === 'eight' ||
    shape === 'yin_yang'
  );
}

function buildArcPoints(
  center: Vec2,
  radius: number,
  startAngle: number,
  endAngle: number,
  segments = 24
): Vec2[] {
  const pts: Vec2[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const a = startAngle + (endAngle - startAngle) * t;
    pts.push({
      x: center.x + Math.cos(a) * radius,
      y: center.y + Math.sin(a) * radius,
    });
  }
  return pts;
}

function resolveSideGeometry(
  side: 'north' | 'south' | 'east' | 'west',
  position: StairPosition,
  bounds: PoolBounds2D,
  contour: ReadonlyArray<Vec2>,
  stairWidth: number
): {
  anchor: Vec2;
  inward: Vec2;
  outward: Vec2;
  tangent: Vec2;
  toCenterAlongWall: Vec2;
  wallSpan: number;
  isCorner: boolean;
} {
  const cx = (bounds.minX + bounds.maxX) / 2;
  const cy = (bounds.minY + bounds.maxY) / 2;
  const isNS = side === 'north' || side === 'south';
  const wallSpan = isNS ? bounds.width : bounds.height;
  const isCorner = position === 'corner_left' || position === 'corner_right';
  const maxShift = Math.max(0, wallSpan / 2 - stairWidth / 2 - 0.12);

  if (side === 'north') {
    const shift =
      position === 'corner_left'
        ? -maxShift
        : position === 'corner_right'
          ? maxShift
          : 0;
    const x = cx + shift;
    const y = intersectContourVertical(contour, x, 'maxY') ?? bounds.maxY;
    const toCenterSign = shift < 0 ? 1 : shift > 0 ? -1 : 1;
    return {
      anchor: { x, y },
      inward: { x: 0, y: -1 },
      outward: { x: 0, y: 1 },
      tangent: { x: 1, y: 0 },
      toCenterAlongWall: { x: toCenterSign, y: 0 },
      wallSpan,
      isCorner,
    };
  }

  if (side === 'south') {
    const shift =
      position === 'corner_left'
        ? -maxShift
        : position === 'corner_right'
          ? maxShift
          : 0;
    const x = cx + shift;
    const y = intersectContourVertical(contour, x, 'minY') ?? bounds.minY;
    const toCenterSign = shift < 0 ? 1 : shift > 0 ? -1 : 1;
    return {
      anchor: { x, y },
      inward: { x: 0, y: 1 },
      outward: { x: 0, y: -1 },
      tangent: { x: 1, y: 0 },
      toCenterAlongWall: { x: toCenterSign, y: 0 },
      wallSpan,
      isCorner,
    };
  }

  if (side === 'east') {
    const shift =
      position === 'corner_left'
        ? maxShift
        : position === 'corner_right'
          ? -maxShift
          : 0;
    const y = cy + shift;
    const x = intersectContourHorizontal(contour, y, 'maxX') ?? bounds.maxX;
    const toCenterSign = shift < 0 ? 1 : shift > 0 ? -1 : 1;
    return {
      anchor: { x, y },
      inward: { x: -1, y: 0 },
      outward: { x: 1, y: 0 },
      tangent: { x: 0, y: 1 },
      toCenterAlongWall: { x: 0, y: toCenterSign },
      wallSpan,
      isCorner,
    };
  }

  // 'west'
  const shift =
    position === 'corner_left'
      ? maxShift
      : position === 'corner_right'
        ? -maxShift
        : 0;
  const y = cy + shift;
  const x = intersectContourHorizontal(contour, y, 'minX') ?? bounds.minX;
  const toCenterSign = shift < 0 ? 1 : shift > 0 ? -1 : 1;
  return {
    anchor: { x, y },
    inward: { x: 1, y: 0 },
    outward: { x: -1, y: 0 },
    tangent: { x: 0, y: 1 },
    toCenterAlongWall: { x: 0, y: toCenterSign },
    wallSpan,
    isCorner,
  };
}

function localToWorld2D(anchor: Vec2, inward: Vec2, tangent: Vec2, alongIn: number, alongTan: number): Vec2 {
  return {
    x: anchor.x + inward.x * alongIn + tangent.x * alongTan,
    y: anchor.y + inward.y * alongIn + tangent.y * alongTan,
  };
}

function makeRectInFrame(
  anchor: Vec2,
  inward: Vec2,
  tangent: Vec2,
  inMin: number,
  inMax: number,
  tanMin: number,
  tanMax: number
): Vec2[] {
  return ensureCCW([
    localToWorld2D(anchor, inward, tangent, inMin, tanMin),
    localToWorld2D(anchor, inward, tangent, inMax, tanMin),
    localToWorld2D(anchor, inward, tangent, inMax, tanMax),
    localToWorld2D(anchor, inward, tangent, inMin, tanMax),
  ]);
}

function buildRingOrPolygonExtrudedDiff(
  outerPoly: ReadonlyArray<Vec2>,
  innerVoid: ReadonlyArray<Vec2> | null
): Vec2[][] {
  if (!innerVoid || innerVoid.length < 3) {
    return [ensureCCW(outerPoly)];
  }
  const vecOuter = ensureCCW(outerPoly).map(p => new THREE.Vector2(p.x, p.y));
  const vecHole = ensureCCW(innerVoid).map(p => new THREE.Vector2(p.x, p.y)).reverse();
  const tris = THREE.ShapeUtils.triangulateShape(vecOuter, [vecHole]);
  const allPts = [...vecOuter, ...vecHole];
  const out: Vec2[][] = [];
  for (const [i0, i1, i2] of tris) {
    const tri = ensureCCW([allPts[i0], allPts[i1], allPts[i2]]);
    if (polygonArea2D(tri) > 1e-5) {
      out.push(tri);
    }
  }
  return out;
}

export function buildStairLayout2D(input: {
  escalera?: Escalera | null;
  contourData: CenteredPoolContour;
  dims: SanitizedPoolDims3D;
  copingWidth?: number;
}): StairLayout2D | null {
  const { escalera, contourData, dims, copingWidth = 0.36 } = input;
  const tipo = escalera?.tipo;
  if (!escalera || !tipo || tipo === 'sin_escalera') return null;

  const params = escalera.parametros;
  const numSteps = Math.max(2, Math.min(8, escalera.peldaños || params?.numeroEscalones || 4));
  const side: 'north' | 'south' | 'east' | 'west' = params?.poolSide || 'west';
  const position: StairPosition = params?.position || 'center';
  const circularStyle: CircularStairStyle = params?.circularStyle || 'abanico';
  const exteriorShape: ExteriorStairShape = params?.exteriorShape || 'recta';

  const isNS = side === 'north' || side === 'south';
  const wallSpan = isNS ? contourData.bounds.width : contourData.bounds.height;
  const rawRequestedWidth =
    tipo === 'interior_circular'
      ? params?.diametro || escalera.ancho || Math.min(2.4, wallSpan * 0.65)
      : escalera.ancho || params?.largoEscalones || Math.min(2.0, wallSpan * 0.5);
  const stairWidth = Math.max(0.8, Math.min(wallSpan * 0.96, rawRequestedWidth));
  const treadDepth = Math.max(0.22, Math.min(0.45, params?.profundidadHuella || 0.3));

  const poolContour = ensureCCW(contourData.contour.map(p => ({ x: p.x, y: p.y })));
  const sideGeo = resolveSideGeometry(side, position, contourData.bounds, poolContour, stairWidth);
  const { anchor, inward, outward, tangent, toCenterAlongWall, isCorner } = sideGeo;

  const localDepth = getFloorDepthAtX(
    anchor.x,
    contourData.bounds.minX,
    contourData.bounds.maxX,
    dims.profMin,
    dims.profMax
  );
  const stepHeight = localDepth / numSteps;
  const yFloorBottom = -Math.max(dims.profMin, dims.profMax) - 0.04;

  if (tipo === 'inox') {
    return {
      tipo,
      side,
      position,
      circularStyle,
      exteriorShape,
      anchor,
      inward,
      outward,
      tangent,
      localDepth,
      stairWidth: 0.48,
      numSteps,
      steps: [],
    };
  }

  // --- ESCALERAS INTERIORES RECTA / DOBLE ---
  if (tipo === 'interior_recta' || tipo === 'interior_doble') {
    const widthEff =
      tipo === 'interior_doble'
        ? Math.min(wallSpan * 0.92, stairWidth * 1.35)
        : stairWidth;
    const steps: StairStep2D[] = [];

    for (let k = 0; k < numSteps; k++) {
      const stepIndex = k + 1;
      const runLen = stepIndex * treadDepth;
      const yTop = k === 0 ? -0.04 : -(k * stepHeight);

      // Comenzamos ligeramente tras la línea de contorno (-0.45) para ajustarnos
      // a muros curvos antes de recortar estrictamente con clipPolygonToPoolContour.
      const rawPoly = makeRectInFrame(
        anchor,
        inward,
        tangent,
        -0.45,
        runLen,
        -widthEff / 2,
        widthEff / 2
      );
      const clipped = clipPolygonToPoolContour(rawPoly, poolContour);
      if (clipped.length > 0) {
        steps.push({
          stepIndex,
          polygons: clipped,
          yTop,
          yBottom: yFloorBottom,
        });
      }
    }

    return {
      tipo,
      side,
      position,
      circularStyle,
      exteriorShape,
      anchor,
      inward,
      outward,
      tangent,
      localDepth,
      stairWidth: widthEff,
      numSteps,
      steps,
    };
  }

  // --- ESCALERAS INTERIORES CIRCULARES (ABANICO O COLISEO) ---
  if (tipo === 'interior_circular') {
    const steps: StairStep2D[] = [];
    const maxRadius = Math.max(0.65, Math.min(wallSpan * 0.5, stairWidth / 2));
    const inwardAngle = Math.atan2(inward.y, inward.x);

    if (circularStyle === 'coliseo') {
      // MODO COLISEO / ANFITEATRO:
      // El peldaño 1 (arriba) nace pegado al muro/arco con el radio MÁS GRANDE,
      // y los peldaños inferiores descienden concéntricamente reduciendo el radio hacia el centro.
      const isRomanaEast =
        contourData.shapeName === 'romana' && side === 'east' && !isCorner;
      const arcCenter: Vec2 = isRomanaEast
        ? { x: contourData.bounds.maxX - contourData.bounds.height / 2, y: anchor.y }
        : {
            x: anchor.x + inward.x * maxRadius,
            y: anchor.y + inward.y * maxRadius,
          };

      const rOuterMax = isRomanaEast ? contourData.bounds.height / 2 : maxRadius;
      const dr = Math.min(
        treadDepth,
        Math.max(0.18, (rOuterMax - 0.25) / Math.max(1, numSteps))
      );

      // Ángulo hacia el muro exterior (inwardAngle + PI)
      const outwardAngle = inwardAngle + Math.PI;
      const halfSpanAngle = Math.PI / 2;

      for (let k = 0; k < numSteps; k++) {
        const stepIndex = k + 1;
        const rOut = Math.max(0.32, rOuterMax - k * dr);
        const rIn = Math.max(0.18, rOuterMax - (k + 1) * dr);
        const yTop = k === 0 ? -0.04 : -(k * stepHeight);

        let subject: Vec2[];
        if (k === 0) {
          // Peldaño 1: cubre desde el muro exterior (incluso esquinas rectas tras muro)
          // hasta el arco cóncavo interior de radio rIn centrado en arcCenter.
          const outerPad = rOut + 0.65;
          const wallEdgeOuterA = {
            x: arcCenter.x + outward.x * outerPad - tangent.x * maxRadius,
            y: arcCenter.y + outward.y * outerPad - tangent.y * maxRadius,
          };
          const wallEdgeOuterB = {
            x: arcCenter.x + outward.x * outerPad + tangent.x * maxRadius,
            y: arcCenter.y + outward.y * outerPad + tangent.y * maxRadius,
          };
          const arcRight = {
            x: arcCenter.x + Math.cos(outwardAngle - halfSpanAngle) * rIn,
            y: arcCenter.y + Math.sin(outwardAngle - halfSpanAngle) * rIn,
          };
          const arcLeft = {
            x: arcCenter.x + Math.cos(outwardAngle + halfSpanAngle) * rIn,
            y: arcCenter.y + Math.sin(outwardAngle + halfSpanAngle) * rIn,
          };
          void arcRight;
          void arcLeft;

          const innerArcPts = buildArcPoints(
            arcCenter,
            rIn,
            outwardAngle + halfSpanAngle,
            outwardAngle - halfSpanAngle,
            24
          );

          // Determina cuál esquina corresponde a +tangent vs -tangent respecto a (outwardAngle +/- PI/2)
          const firstArc = innerArcPts[0];
          const dotFirstWithPosTan =
            (firstArc.x - arcCenter.x) * tangent.x + (firstArc.y - arcCenter.y) * tangent.y;
          const edgeFirst = dotFirstWithPosTan >= 0 ? wallEdgeOuterB : wallEdgeOuterA;
          const edgeLast = dotFirstWithPosTan >= 0 ? wallEdgeOuterA : wallEdgeOuterB;

          subject = ensureCCW([
            ...innerArcPts,
            {
              x: edgeLast.x - outward.x * outerPad,
              y: edgeLast.y - outward.y * outerPad,
            },
            edgeLast,
            edgeFirst,
            {
              x: edgeFirst.x - outward.x * outerPad,
              y: edgeFirst.y - outward.y * outerPad,
            },
          ]);
        } else {
          // Peldaños 2..N: corona semicircular concéntrica que cierra contra rOut .. rIn
          const outerPts = buildArcPoints(
            arcCenter,
            rOut,
            outwardAngle - halfSpanAngle,
            outwardAngle + halfSpanAngle,
            24
          );
          const innerPts = buildArcPoints(
            arcCenter,
            rIn,
            outwardAngle + halfSpanAngle,
            outwardAngle - halfSpanAngle,
            24
          );
          subject = ensureCCW([...outerPts, ...innerPts]);
        }

        const clipped = clipPolygonToPoolContour(subject, poolContour);
        if (clipped.length > 0) {
          steps.push({
            stepIndex,
            polygons: clipped,
            yTop,
            yBottom: yFloorBottom,
            radiusOuter: rOut,
            radiusInner: rIn,
          });
        }
      }
    } else {
      // MODO ABANICO (CONVEXA):
      // Peldaño 1 (arriba) es el arco más pequeño pegado al muro, y cada peldaño inferior
      // crece en radio hacia el interior del agua.
      const dr = Math.min(treadDepth * 0.9, Math.max(0.18, (maxRadius - 0.3) / numSteps));
      const minRadius = Math.max(0.28, maxRadius - (numSteps - 1) * dr);

      let startAngle = inwardAngle - Math.PI / 2;
      let endAngle = inwardAngle + Math.PI / 2;
      let center: Vec2 = { x: anchor.x, y: anchor.y };

      if (isCorner) {
        const cornerRadius = Math.max(0.65, Math.min(wallSpan * 0.72, stairWidth * 0.85));
        const cornerDr = Math.min(treadDepth * 0.9, Math.max(0.18, (cornerRadius - 0.3) / numSteps));
        const cornerMinR = Math.max(0.28, cornerRadius - (numSteps - 1) * cornerDr);
        // Centro en la esquina real del borde
        const cornerSign =
          (anchor.x * tangent.x + anchor.y * tangent.y) >= 0 ? 1 : -1;
        center = {
          x: anchor.x + tangent.x * cornerSign * (stairWidth / 2 - 0.05),
          y: anchor.y + tangent.y * cornerSign * (stairWidth / 2 - 0.05),
        };
        const toCenterAngle = Math.atan2(toCenterAlongWall.y, toCenterAlongWall.x);
        // Cuarto de círculo entre inwardAngle y toCenterAngle
        let diff = toCenterAngle - inwardAngle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        startAngle = diff >= 0 ? inwardAngle : toCenterAngle;
        endAngle = startAngle + Math.abs(diff);

        for (let k = 0; k < numSteps; k++) {
          const stepIndex = k + 1;
          const r = cornerMinR + k * cornerDr;
          const yTop = k === 0 ? -0.04 : -(k * stepHeight);
          const backCenter = {
            x: center.x - inward.x * 0.3 - toCenterAlongWall.x * 0.3,
            y: center.y - inward.y * 0.3 - toCenterAlongWall.y * 0.3,
          };
          const arc = buildArcPoints(center, r, startAngle, endAngle, 20);
          const subject = ensureCCW([backCenter, ...arc]);
          const clipped = clipPolygonToPoolContour(subject, poolContour);
          if (clipped.length > 0) {
            steps.push({
              stepIndex,
              polygons: clipped,
              yTop,
              yBottom: yFloorBottom,
              radiusOuter: r,
              radiusInner: k === 0 ? 0 : cornerMinR + (k - 1) * cornerDr,
            });
          }
        }
      } else {
        for (let k = 0; k < numSteps; k++) {
          const stepIndex = k + 1;
          const r = minRadius + k * dr;
          const yTop = k === 0 ? -0.04 : -(k * stepHeight);
          // Respaldo de -0.35 hacia el muro para cubrir huecos en paredes curvas antes del recorte
          const pLeft = {
            x: center.x + Math.cos(startAngle) * r - inward.x * 0.35,
            y: center.y + Math.sin(startAngle) * r - inward.y * 0.35,
          };
          const pRight = {
            x: center.x + Math.cos(endAngle) * r - inward.x * 0.35,
            y: center.y + Math.sin(endAngle) * r - inward.y * 0.35,
          };
          const arc = buildArcPoints(center, r, startAngle, endAngle, 24);
          const subject = ensureCCW([pLeft, ...arc, pRight]);
          const clipped = clipPolygonToPoolContour(subject, poolContour);
          if (clipped.length > 0) {
            steps.push({
              stepIndex,
              polygons: clipped,
              yTop,
              yBottom: yFloorBottom,
              radiusOuter: r,
              radiusInner: k === 0 ? 0 : minRadius + (k - 1) * dr,
            });
          }
        }
      }
    }

    return {
      tipo,
      side,
      position,
      circularStyle,
      exteriorShape,
      anchor,
      inward,
      outward,
      tangent,
      localDepth,
      stairWidth: maxRadius * 2,
      numSteps,
      steps,
    };
  }

  // --- ESCALERA EXTERIOR (AÑADIDO CONSTRUCTIVO FUERA DEL VASO) ---
  const boxW = Math.max(
    stairWidth,
    Math.min(wallSpan * 0.94, params?.exteriorBoxWidth || stairWidth + 0.25)
  );
  const boxL = Math.max(1.0, Math.min(3.5, params?.exteriorBoxLength || Math.max(1.3, numSteps * treadDepth + 0.2)));
  const wallThick = 0.2;
  const safeCopingW = Math.min(0.7, Math.max(0.2, copingWidth));
  const steps: StairStep2D[] = [];

  if (exteriorShape === 'circular') {
    const rOuter = boxW / 2;
    const straightPart = Math.max(0.2, boxL - rOuter * 0.55);
    const arcCenter = localToWorld2D(anchor, outward, tangent, straightPart, 0);
    const outwardAngle = Math.atan2(outward.y, outward.x);

    const innerRimPts = [
      localToWorld2D(anchor, outward, tangent, 0, -rOuter),
      ...buildArcPoints(arcCenter, rOuter, outwardAngle - Math.PI / 2, outwardAngle + Math.PI / 2, 24),
      localToWorld2D(anchor, outward, tangent, 0, rOuter),
    ];
    const outerShellPts = [
      localToWorld2D(anchor, outward, tangent, 0, -(rOuter + wallThick)),
      ...buildArcPoints(
        arcCenter,
        rOuter + wallThick,
        outwardAngle - Math.PI / 2,
        outwardAngle + Math.PI / 2,
        24
      ),
      localToWorld2D(anchor, outward, tangent, 0, rOuter + wallThick),
    ];
    const outerCopingPts = [
      localToWorld2D(anchor, outward, tangent, 0, -(rOuter + safeCopingW)),
      ...buildArcPoints(
        arcCenter,
        rOuter + safeCopingW,
        outwardAngle - Math.PI / 2,
        outwardAngle + Math.PI / 2,
        24
      ),
      localToWorld2D(anchor, outward, tangent, 0, rOuter + safeCopingW),
    ];

    // Peldaños curvos descendiendo desde el extremo exterior hacia el vaso
    const maxStepSpan = straightPart + rOuter;
    for (let k = 0; k < numSteps; k++) {
      const stepIndex = k + 1;
      const yTop = k === 0 ? -0.04 : -(k * stepHeight);
      const frac = 1 - k / numSteps;
      const rStep = Math.max(0.25, rOuter * (0.45 + 0.55 * frac));
      const centerStep = localToWorld2D(
        anchor,
        outward,
        tangent,
        Math.max(0.15, maxStepSpan - rStep - (numSteps - 1 - k) * treadDepth * 0.35),
        0
      );
      const backA = localToWorld2D(anchor, outward, tangent, straightPart * frac, -rStep);
      const backB = localToWorld2D(anchor, outward, tangent, straightPart * frac, rStep);
      const arc = buildArcPoints(
        centerStep,
        rStep,
        outwardAngle - Math.PI / 2,
        outwardAngle + Math.PI / 2,
        20
      );
      void backA;
      void backB;
      const poly = ensureCCW([
        localToWorld2D(anchor, outward, tangent, straightPart, -rOuter),
        ...buildArcPoints(arcCenter, rOuter, outwardAngle - Math.PI / 2, outwardAngle + Math.PI / 2, 20),
        localToWorld2D(anchor, outward, tangent, straightPart, rOuter),
        localToWorld2D(anchor, outward, tangent, Math.max(0.08, (numSteps - stepIndex) * treadDepth * 0.55), rOuter),
        ...arc.reverse().map(p => p),
        localToWorld2D(anchor, outward, tangent, Math.max(0.08, (numSteps - stepIndex) * treadDepth * 0.55), -rOuter),
      ]);
      // Usamos anillos limpios concéntricos desde la trasera curva hacia la boca de entrada
      const ringOutR = rOuter;
      const ringInnerArc = buildArcPoints(
        arcCenter,
        Math.max(0.22, ringOutR - stepIndex * Math.min(treadDepth, (rOuter * 0.72) / numSteps)),
        outwardAngle + Math.PI / 2,
        outwardAngle - Math.PI / 2,
        20
      );
      void poly;
      const stepPoly = ensureCCW([
        localToWorld2D(anchor, outward, tangent, straightPart, -rOuter),
        ...buildArcPoints(arcCenter, rOuter, outwardAngle - Math.PI / 2, outwardAngle + Math.PI / 2, 20),
        localToWorld2D(anchor, outward, tangent, straightPart, rOuter),
        ...ringInnerArc,
      ]);
      steps.push({
        stepIndex,
        polygons: [stepPoly],
        yTop,
        yBottom: -localDepth - 0.04,
      });
    }

    const innerWallSegments: Array<{ a: Vec2; b: Vec2 }> = [];
    for (let i = 0; i < innerRimPts.length - 1; i++) {
      innerWallSegments.push({ a: innerRimPts[i], b: innerRimPts[i + 1] });
    }

    const shellCollar = buildRingOrPolygonExtrudedDiff(outerShellPts, innerRimPts);
    const copingCollar = buildRingOrPolygonExtrudedDiff(outerCopingPts, innerRimPts);
    const waterPoly = ensureCCW(innerRimPts);

    return {
      tipo,
      side,
      position,
      circularStyle,
      exteriorShape,
      anchor,
      inward,
      outward,
      tangent,
      localDepth,
      stairWidth: boxW,
      numSteps,
      steps,
      exteriorBay: {
        shape: 'circular',
        floorPolygons: [waterPoly],
        waterPolygons: [waterPoly],
        outerShellPolygons: shellCollar,
        copingPolygons: copingCollar,
        innerWallSegments,
        wallHeight: localDepth,
        openingCenter: anchor,
        openingWidth: boxW,
        outward,
        tangent,
      },
    };
  }

  // Exterior Recta: cajón rectangular proyectado estrictamente hacia +outward
  const innerBay = makeRectInFrame(anchor, outward, tangent, 0, boxL, -boxW / 2, boxW / 2);
  const outerShellRect = makeRectInFrame(
    anchor,
    outward,
    tangent,
    0,
    boxL + wallThick,
    -boxW / 2 - wallThick,
    boxW / 2 + wallThick
  );
  const copingRect = makeRectInFrame(
    anchor,
    outward,
    tangent,
    0,
    boxL + safeCopingW,
    -boxW / 2 - safeCopingW,
    boxW / 2 + safeCopingW
  );

  // Paredes interiores del cajón (izquierda, fondo, derecha) — boca abierta hacia el vaso
  const pFrontLeft = localToWorld2D(anchor, outward, tangent, 0, -boxW / 2);
  const pBackLeft = localToWorld2D(anchor, outward, tangent, boxL, -boxW / 2);
  const pBackRight = localToWorld2D(anchor, outward, tangent, boxL, boxW / 2);
  const pFrontRight = localToWorld2D(anchor, outward, tangent, 0, boxW / 2);

  const stepWidthEff = Math.min(boxW, stairWidth);
  const effectiveRun = Math.min(boxL - 0.1, numSteps * treadDepth);
  const actualTread = effectiveRun / numSteps;

  for (let k = 0; k < numSteps; k++) {
    const stepIndex = k + 1;
    // Peldaño 1 arriba (atrás en el cajón exterior), bajando hacia la entrada del vaso (dist = 0)
    const distFromWall = Math.max(0.05, boxL - stepIndex * actualTread);
    const yTop = k === 0 ? -0.04 : -(k * stepHeight);
    const stepPoly = makeRectInFrame(
      anchor,
      outward,
      tangent,
      distFromWall,
      boxL,
      -stepWidthEff / 2,
      stepWidthEff / 2
    );
    steps.push({
      stepIndex,
      polygons: [stepPoly],
      yTop,
      yBottom: -localDepth - 0.04,
    });
  }

  return {
    tipo,
    side,
    position,
    circularStyle,
    exteriorShape,
    anchor,
    inward,
    outward,
    tangent,
    localDepth,
    stairWidth: stepWidthEff,
    numSteps,
    steps,
    exteriorBay: {
      shape: 'recta',
      floorPolygons: [innerBay],
      waterPolygons: [innerBay],
      outerShellPolygons: buildRingOrPolygonExtrudedDiff(outerShellRect, innerBay),
      copingPolygons: buildRingOrPolygonExtrudedDiff(copingRect, innerBay),
      innerWallSegments: [
        { a: pFrontLeft, b: pBackLeft },
        { a: pBackLeft, b: pBackRight },
        { a: pBackRight, b: pFrontRight },
      ],
      wallHeight: localDepth,
      openingCenter: anchor,
      openingWidth: boxW,
      outward,
      tangent,
    },
  };
}

/**
 * Construye una malla sólida prismática 3D a partir de uno o varios polígonos 2D en planta (x, y)
 * extruida verticalmente entre `yBottom` e `yTop`. Convención: (x, y) -> (x, y3d, -y).
 */
export function buildExtrudedPolygonGeometry(
  polygons: ReadonlyArray<ReadonlyArray<Vec2>>,
  yBottom: number,
  yTop: number
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (const rawPoly of polygons) {
    const poly = ensureCCW(dedupePolygon(rawPoly));
    if (poly.length < 3) continue;

    const vec2Pts = poly.map(p => new THREE.Vector2(p.x, p.y));
    const tris = THREE.ShapeUtils.triangulateShape(vec2Pts, []);
    if (tris.length === 0) continue;

    // 1. Tapa superior (+Y normal)
    const topOffset = positions.length / 3;
    for (const p of poly) {
      positions.push(p.x, yTop, -p.y);
      uvs.push(p.x, -p.y);
    }
    for (const [a, b, c] of tris) {
      // En (X = x, Z = -y), CCW en (x, y) pasa a CW vista desde +Y -> invertir (a, c, b) para normal +Y
      indices.push(topOffset + a, topOffset + c, topOffset + b);
    }

    // 2. Tapa inferior (-Y normal)
    const botOffset = positions.length / 3;
    for (const p of poly) {
      positions.push(p.x, yBottom, -p.y);
      uvs.push(p.x, -p.y);
    }
    for (const [a, b, c] of tris) {
      indices.push(botOffset + a, botOffset + b, botOffset + c);
    }

    // 3. Caras laterales exteriores
    let uAccum = 0;
    const n = poly.length;
    for (let i = 0; i < n; i++) {
      const p0 = poly[i];
      const p1 = poly[(i + 1) % n];
      const segLen = Math.hypot(p1.x - p0.x, p1.y - p0.y);
      if (segLen < 1e-6) continue;

      const base = positions.length / 3;
      positions.push(
        p0.x, yTop, -p0.y,
        p0.x, yBottom, -p0.y,
        p1.x, yBottom, -p1.y,
        p1.x, yTop, -p1.y
      );
      uvs.push(
        uAccum, yTop,
        uAccum, yBottom,
        uAccum + segLen, yBottom,
        uAccum + segLen, yTop
      );
      // Normal exterior hacia fuera
      indices.push(base, base + 2, base + 1);
      indices.push(base, base + 3, base + 2);
      uAccum += segLen;
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Construye una malla de paredes verticales para segmentos libres (ej. interior de cajón exterior).
 */
export function buildWallSegmentsGeometry(
  segments: ReadonlyArray<{ a: Vec2; b: Vec2 }>,
  yBottom: number,
  yTop: number
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  let uAccum = 0;

  for (const { a, b } of segments) {
    const segLen = Math.hypot(b.x - a.x, b.y - a.y);
    if (segLen < 1e-6) continue;
    const base = positions.length / 3;
    positions.push(
      a.x, yTop, -a.y,
      a.x, yBottom, -a.y,
      b.x, yBottom, -b.y,
      b.x, yTop, -b.y
    );
    uvs.push(
      uAccum, yTop,
      uAccum, yBottom,
      uAccum + segLen, yBottom,
      uAccum + segLen, yTop
    );
    indices.push(base, base + 1, base + 2);
    indices.push(base, base + 2, base + 3);
    uAccum += segLen;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}
