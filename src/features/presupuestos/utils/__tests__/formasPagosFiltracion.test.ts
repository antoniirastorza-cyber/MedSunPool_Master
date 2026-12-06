jest.mock('../../../../services/firebase', () => ({
  db: {},
}));

jest.mock('firebase/firestore', () => ({
  addDoc: jest.fn(),
  collection: jest.fn(),
  deleteDoc: jest.fn(),
  doc: jest.fn(),
  getDoc: jest.fn(),
  getDocs: jest.fn(),
  onSnapshot: jest.fn(),
  query: jest.fn(),
  serverTimestamp: jest.fn(),
  setDoc: jest.fn(),
  updateDoc: jest.fn(),
  where: jest.fn(),
  writeBatch: jest.fn(),
}));

import {
  buildCenteredPoolSvgPath,
  createCenteredPoolContour,
  normalizePoolShapeName,
} from '../pool3DGeometry';
import { generatePoolPath } from '../poolShapeGenerators';
import { sortMetodosPago } from '../../../../services/configuracionService';
import {
  calculateExtraSkimmersCost,
  extractSkimmerCatalogOptions,
  getRecommendedGroup,
} from '../../../../services/filtracionService';
import { GrupoFiltracion, MetodoPago } from '../../../../types';
import { PoolShapeType } from '../../components/scene/types';

describe('Correcciones de formas 2D/3D, métodos de pago y filtración', () => {
  const all14Shapes: PoolShapeType[] = [
    'rectangular',
    'cuadrada',
    'circular',
    'ovalada',
    'triangulo',
    'l_shape',
    'forma_t',
    'u_shape',
    'rinon',
    'romana',
    'grecian',
    'teardrop',
    'yin_yang',
    'eight',
  ];

  test('normaliza alias forma_u y forma_t hacia sus formas canónicas', () => {
    expect(normalizePoolShapeName('forma_u')).toBe('u_shape');
    expect(normalizePoolShapeName('forma_t')).toBe('forma_t');
    expect(normalizePoolShapeName('riñon')).toBe('rinon');
  });

  test.each(all14Shapes)(
    'genera contorno centrado y SVG path unificado válido para %s',
    shape => {
      const { svgPath, contour } = buildCenteredPoolSvgPath(shape, {
        largo: 8,
        ancho: 4,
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

      expect(svgPath.startsWith('M ')).toBe(true);
      expect(svgPath.endsWith(' Z')).toBe(true);
      expect(contour.contour.length).toBeGreaterThanOrEqual(3);
      // Centrado exacto respecto al bounding box
      expect(Math.abs(contour.bounds.minX + contour.bounds.maxX)).toBeLessThan(1e-4);
      expect(Math.abs(contour.bounds.minY + contour.bounds.maxY)).toBeLessThan(1e-4);
      expect(generatePoolPath(shape, { largo: 8, ancho: 4, lado: 5, diametro: 4 })).toBeTruthy();
    }
  );

  test('forma_t tiene contorno real de T y no un rectángulo simple', () => {
    const contour = createCenteredPoolContour('forma_t', {
      largo1: 8,
      ancho1: 4,
      largo2: 4,
      ancho2: 3,
    });
    expect(contour.contour.length).toBe(8);
    expect(contour.bounds.height).toBeCloseTo(8, 2);
    expect(contour.bounds.width).toBeCloseTo(8, 2);
    // El brazo inferior debe ser más estrecho que el ala superior (solo puntos en |x| <= 1.5 en y < 0)
    const lowerArmPoints = contour.contour.filter(p => p.y > 0.1);
    const maxLowerHalfWidth = Math.max(...lowerArmPoints.map(p => Math.abs(p.x)));
    expect(maxLowerHalfWidth).toBeLessThan(2.5);
  });

  test('rinon presenta hendidura cóncava clara en su cintura superior', () => {
    const contour = createCenteredPoolContour('rinon', { largo: 8, ancho: 4 });
    const midPoints = contour.contour.filter(p => Math.abs(p.x) < 0.3 && p.y > 0);
    const leftPeak = Math.max(
      ...contour.contour.filter(p => p.x < -1 && p.y > 0).map(p => p.y)
    );
    const waistY = Math.min(...midPoints.map(p => p.y));
    // La cintura central debe entrar hacia dentro respecto a los picos laterales
    expect(waistY).toBeLessThan(leftPeak - 0.8);
  });

  test('eight presenta cintura estrecha diferenciada entre dos lóbulos', () => {
    const contour = createCenteredPoolContour('eight', { largo: 8, ancho: 4 });
    const waistPoints = contour.contour.filter(p => Math.abs(p.x) < 0.35);
    const waistSpanY =
      Math.max(...waistPoints.map(p => p.y)) - Math.min(...waistPoints.map(p => p.y));
    expect(waistSpanY).toBeLessThan(contour.bounds.height * 0.5);
  });

  test('sortMetodosPago ordena ascendente por orden y respeta legados sin orden', () => {
    const input: MetodoPago[] = [
      { id: 'c', nombre: 'Zeta Legacy', activo: true },
      { id: 'b', nombre: 'Transferencia', activo: true, orden: 2 },
      { id: 'a', nombre: 'Reserva Inicial', activo: true, orden: 1 },
      { id: 'd', nombre: 'Alfa Legacy', activo: true },
    ];
    const sorted = sortMetodosPago(input);
    expect(sorted.map(s => s.nombre)).toEqual([
      'Reserva Inicial',
      'Transferencia',
      'Alfa Legacy',
      'Zeta Legacy',
    ]);
  });

  test('getRecommendedGroup + extractSkimmerCatalogOptions + calculateExtraSkimmersCost', () => {
    const groups: GrupoFiltracion[] = [
      {
        id: 'g30',
        nombre: 'Grupo Filtración 30',
        numero: 'GF30',
        volumenMin: 15,
        volumenMax: 29,
        precio: 1650,
        visible: true,
        recomendado: false,
        componentes: [],
      },
      {
        id: 'g50',
        nombre: 'Grupo Filtración 50',
        numero: 'GF50',
        volumenMin: 30,
        volumenMax: 50,
        precio: 2350,
        visible: true,
        recomendado: true,
        componentes: [],
      },
    ];

    const rec = getRecommendedGroup(groups, 33.6);
    expect(rec?.id).toBe('g50');
    expect(rec?.precio).toBe(2350);

    const skimmers = extractSkimmerCatalogOptions([
      { id: 'bomba-1', nombre: 'Bomba 1CV', tipo: 'Bomba', precio_base: 420 },
      { id: 'skimmer-2', nombre: 'Skimmer 2"', tipo: 'Skimmer', precio_base: 85 },
      { id: 'skimmer-25', nombre: 'Skimmer 2.5"', tipo: 'Skimmer', precio_base: 110 },
    ]);
    expect(skimmers).toHaveLength(2);
    expect(skimmers[0].precio).toBe(85);
    expect(calculateExtraSkimmersCost(2, skimmers[0].precio)).toBe(170);
    expect(calculateExtraSkimmersCost(-3, 85)).toBe(0);
  });
});
