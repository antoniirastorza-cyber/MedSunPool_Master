import * as THREE from 'three';
import {
  buildPool3DGeometries,
  computeAutoFitCameraMetrics,
  getFloorDepthAtX,
  normalizePoolShapeName,
  sanitizePoolDims3D,
} from '../pool3DGeometry';
import {
  resolveCoatingMaterialDescriptor,
  resolveCopingMaterialDescriptor,
} from '../pool3DMaterials';
import { PoolShapeType } from '../../components/scene/types';

function assertGeometryValid(geo: THREE.BufferGeometry, name: string) {
  const pos = geo.getAttribute('position');
  expect(pos).toBeDefined();
  expect(pos.count).toBeGreaterThan(2);
  for (let i = 0; i < pos.count; i++) {
    expect(Number.isFinite(pos.getX(i))).toBe(true);
    expect(Number.isFinite(pos.getY(i))).toBe(true);
    expect(Number.isFinite(pos.getZ(i))).toBe(true);
  }
  const index = geo.getIndex();
  if (index) {
    expect(index.count).toBeGreaterThanOrEqual(3);
  }
  void name;
}

describe('Hito 3: Motor geométrico 3D unificado y pendiente de fondo', () => {
  const allShapes: PoolShapeType[] = [
    'rectangular',
    'cuadrada',
    'l_shape',
    'forma_t',
    'u_shape',
    'circular',
    'ovalada',
    'rinon',
    'triangulo',
    'romana',
    'grecian',
    'teardrop',
    'yin_yang',
    'eight',
  ];

  test.each(allShapes)('genera geometrías 3D válidas sin NaN para forma %s', shape => {
    const geoms = buildPool3DGeometries(shape, {
      largo: 8,
      ancho: 4,
      profundidadMin: 1.1,
      profundidadMax: 2.0,
      lado: 5,
      diametro: 4,
      base: 6,
      altura: 4,
      largo1: 8,
      ancho1: 4,
      largo2: 4,
      ancho2: 3,
      largo_total: 10,
      ancho_externo: 6,
      ancho_interno: 3,
      altura_brazos: 5,
    });

    assertGeometryValid(geoms.floorGeo, `${shape}.floorGeo`);
    assertGeometryValid(geoms.innerWallsGeo, `${shape}.innerWallsGeo`);
    assertGeometryValid(geoms.outerShellGeo, `${shape}.outerShellGeo`);
    assertGeometryValid(geoms.copingGeo, `${shape}.copingGeo`);
    assertGeometryValid(geoms.waterSurfaceGeo, `${shape}.waterSurfaceGeo`);
    assertGeometryValid(geoms.waterVolumeGeo, `${shape}.waterVolumeGeo`);

    geoms.floorGeo.dispose();
    geoms.innerWallsGeo.dispose();
    geoms.outerShellGeo.dispose();
    geoms.copingGeo.dispose();
    geoms.waterSurfaceGeo.dispose();
    geoms.waterVolumeGeo.dispose();
  });

  test('normaliza alias de formas correctamente', () => {
    expect(normalizePoolShapeName('L')).toBe('l_shape');
    expect(normalizePoolShapeName('u')).toBe('u_shape');
    expect(normalizePoolShapeName('circulo')).toBe('circular');
    expect(normalizePoolShapeName('riñon')).toBe('rinon');
    expect(normalizePoolShapeName('romana')).toBe('romana');
  });

  test('sanea NaN, valores <= 0 y profundidades invertidas', () => {
    const clean = sanitizePoolDims3D({
      largo: Number.NaN,
      ancho: -2,
      profundidad_minima: 2.0,
      profundidad_maxima: 1.1,
    });

    expect(clean.largo).toBe(8);
    expect(clean.ancho).toBe(4);
    expect(clean.profMin).toBeCloseTo(1.1, 4);
    expect(clean.profMax).toBeCloseTo(2.0, 4);
    expect(clean.tipoFondo).toBe('pendiente');
  });

  test('calcula pendiente real de fondo entre profMin (1.10) y profMax (2.00)', () => {
    const geoms = buildPool3DGeometries('rectangular', {
      largo: 8,
      ancho: 4,
      profundidadMin: 1.1,
      profundidadMax: 2.0,
    });

    const floorPos = geoms.floorGeo.getAttribute('position');
    let minY = Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < floorPos.count; i++) {
      const y = floorPos.getY(i);
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }

    expect(maxY).toBeCloseTo(-1.1, 3);
    expect(minY).toBeCloseTo(-2.0, 3);
    expect(getFloorDepthAtX(0, -4, 4, 1.1, 2.0)).toBeCloseTo(1.55, 3);

    // Las paredes interiores deben cubrir desde y=0 hasta -1.10 (somero) y -2.00 (profundo)
    const wallPos = geoms.innerWallsGeo.getAttribute('position');
    let wallTop = -Infinity;
    let wallBottom = Infinity;
    for (let i = 0; i < wallPos.count; i++) {
      const y = wallPos.getY(i);
      if (y > wallTop) wallTop = y;
      if (y < wallBottom) wallBottom = y;
    }
    expect(wallTop).toBeCloseTo(0, 4);
    expect(wallBottom).toBeCloseTo(-2.0, 3);

    geoms.floorGeo.dispose();
    geoms.innerWallsGeo.dispose();
    geoms.outerShellGeo.dispose();
    geoms.copingGeo.dispose();
    geoms.waterSurfaceGeo.dispose();
    geoms.waterVolumeGeo.dispose();
  });

  test('mantiene fondo completamente plano cuando profMin === profMax', () => {
    const geoms = buildPool3DGeometries('romana', {
      largo: 8,
      ancho: 4,
      profundidadMin: 1.5,
      profundidadMax: 1.5,
    });

    const floorPos = geoms.floorGeo.getAttribute('position');
    for (let i = 0; i < floorPos.count; i++) {
      expect(floorPos.getY(i)).toBeCloseTo(-1.5, 4);
    }

    geoms.floorGeo.dispose();
    geoms.innerWallsGeo.dispose();
    geoms.outerShellGeo.dispose();
    geoms.copingGeo.dispose();
    geoms.waterSurfaceGeo.dispose();
    geoms.waterVolumeGeo.dispose();
  });
});

describe('Hito 3: Descriptores de materiales PBR y texturas', () => {
  test('resuelve patrones PBR diferenciados para recubrimientos e impermeabilización integral', () => {
    const gresite = resolveCoatingMaterialDescriptor({
      recubrimiento: { id: '1', nombre: 'Gresite', tipo: 'gresite', precio: 45 },
    });
    const liner = resolveCoatingMaterialDescriptor({
      impermeabilizacion: {
        id: 'imp-1',
        origen: 'impermeabilizaciones_tipos',
        nombre: 'Liner Armado 1.5mm',
        tipo: 'liner',
        precioM2: 65,
        esAcabadoIntegral: true,
        mallaIncluida: true,
      },
    });
    const porcelanico = resolveCoatingMaterialDescriptor({
      recubrimiento: { id: '2', nombre: 'Porcelánico Rosa Gres', tipo: 'porcelanico', precio: 85 },
    });
    const micro = resolveCoatingMaterialDescriptor({
      recubrimiento: { id: '3', nombre: 'Microcemento', tipo: 'microcemento', precio: 70 },
    });
    const epoxi = resolveCoatingMaterialDescriptor({
      recubrimiento: { id: '4', nombre: 'Pintura Epoxi Bicapa', tipo: 'epoxi', precio: 30 },
    });

    expect(gresite.pattern).toBe('gresite');
    expect(liner.pattern).toBe('liner');
    expect(porcelanico.pattern).toBe('porcelanico');
    expect(micro.pattern).toBe('microcemento');
    expect(epoxi.pattern).toBe('epoxi');
    expect(gresite.baseColor).not.toBe(micro.baseColor);
    expect(gresite.roughness).toBeLessThan(micro.roughness);
  });

  test('resuelve patrones PBR diferenciados para coronaciones y preserva remoteUrl', () => {
    const piedra = resolveCopingMaterialDescriptor({
      coronacion: {
        id: 'c1',
        nombre: 'Piedra Natural',
        tipo: 'piedra',
        precio: 75,
        imagenUrl: 'https://example.com/piedra.jpg',
      },
    });
    const composite = resolveCopingMaterialDescriptor({
      coronacion: { id: 'c2', nombre: 'Composite', tipo: 'composite', precio: 95 },
    });
    const madera = resolveCopingMaterialDescriptor({
      coronacion: { id: 'c3', nombre: 'Madera Teka', tipo: 'madera', precio: 110 },
    });
    const hormigon = resolveCopingMaterialDescriptor({
      coronacion: { id: 'c4', nombre: 'Hormigón Precolado', tipo: 'hormigon', precio: 50 },
    });

    expect(piedra.pattern).toBe('piedra');
    expect(piedra.remoteUrl).toBe('https://example.com/piedra.jpg');
    expect(composite.pattern).toBe('composite');
    expect(madera.pattern).toBe('madera');
    expect(hormigon.pattern).toBe('hormigon');
  });

  test('auto-encuadre 3D adapta distancia y límites proporcionalmente para piscinas pequeñas y grandes (8×8 m)', () => {
    const small = computeAutoFitCameraMetrics({ width: 4, height: 3, maxDepth: 1.4, aspect: 1.35 });
    const square8x8 = computeAutoFitCameraMetrics({ width: 8, height: 8, maxDepth: 1.6, aspect: 1.35 });
    const large12x6 = computeAutoFitCameraMetrics({ width: 12, height: 6, maxDepth: 2.0, aspect: 1.35 });
    const narrowCanvas = computeAutoFitCameraMetrics({ width: 8, height: 8, maxDepth: 1.6, aspect: 0.85 });

    expect(square8x8.fitDistance).toBeGreaterThan(small.fitDistance * 1.6);
    expect(large12x6.fitDistance).toBeGreaterThan(square8x8.fitDistance);
    expect(narrowCanvas.fitDistance).toBeGreaterThan(square8x8.fitDistance);
    expect(square8x8.minDistance).toBeLessThan(square8x8.fitDistance);
    expect(square8x8.maxDistance).toBeGreaterThan(square8x8.fitDistance);
  });
});
