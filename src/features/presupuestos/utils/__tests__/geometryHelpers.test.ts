import {
  calculatePerimeter,
  calculateSurface,
  calculateVolume,
  calculateWetSurface,
} from '../geometryHelpers';
import { normalizePoolDimensions } from '../presupuestoAdapter';

describe('geometryHelpers & normalizePoolDimensions', () => {
  test('calculatePerimeter devuelve fórmula exacta para forma romana', () => {
    const dims = { largo: 8, ancho: 4 };
    const expectedPerimeter = 2 * 8 + 4 + (Math.PI * 4) / 2;
    const expectedSurface = 8 * 4 + (Math.PI * Math.pow(2, 2)) / 2;

    expect(calculatePerimeter('romana', dims)).toBeCloseTo(expectedPerimeter, 6);
    expect(calculateSurface('romana', dims)).toBeCloseTo(expectedSurface, 6);
  });

  test('todas las formas geométricas devuelven superficie, perímetro y volumen positivos y coherentes', () => {
    const shapes = [
      'cuadrada',
      'rectangular',
      'circular',
      'ovalada',
      'rinon',
      'romana',
      'grecian',
      'l_shape',
      'forma_t',
      'u_shape',
      'triangulo',
      'teardrop',
      'yin_yang',
      'eight',
    ] as const;

    const dims = {
      largo: 8,
      ancho: 4,
      lado: 5,
      diametro: 5,
      base: 6,
      altura: 4,
      largo1: 8,
      ancho1: 4,
      largo2: 4,
      ancho2: 3,
      largo_total: 10,
      ancho_externo: 6,
      ancho_interno: 2,
      altura_brazos: 4,
      radio_esquinas: 1,
      profundidad_minima: 1.2,
      profundidad_maxima: 1.8,
    };

    shapes.forEach(shape => {
      const area = calculateSurface(shape, dims);
      const perimeter = calculatePerimeter(shape, dims);
      const volume = calculateVolume(shape, dims);
      const wetSurface = calculateWetSurface(shape, dims);

      expect(area).toBeGreaterThan(0);
      expect(perimeter).toBeGreaterThan(0);
      expect(volume).toBeCloseTo(area * 1.5, 5);
      expect(wetSurface).toBeCloseTo(area + perimeter * 1.5, 5);
      // Desigualdad isoperimétrica: P^2 >= 4 * pi * A (tolerancia mínima para aproximaciones empíricas)
      expect(perimeter * perimeter).toBeGreaterThanOrEqual(4 * Math.PI * area * 0.98);
    });
  });

  test('triangulo calcula perímetro según variante', () => {
    expect(
      calculatePerimeter('triangulo', { base: 3, altura: 4, variante_triangulo: 'rectangulo' })
    ).toBeCloseTo(12, 6);
    expect(
      calculatePerimeter('triangulo', { base: 6, altura: 4, variante_triangulo: 'isosceles' })
    ).toBeCloseTo(16, 6);
    expect(
      calculatePerimeter('triangulo', { base: 4, altura: 3, variante_triangulo: 'escaleno' })
    ).toBeCloseTo(4 + Math.hypot(3, 3) + Math.hypot(1, 3), 6);
  });

  test('l_shape y u_shape calculan perímetros exactos sin duplicar uniones internas', () => {
    expect(
      calculatePerimeter('l_shape', { largo1: 8, ancho1: 4, largo2: 4, ancho2: 3 })
    ).toBeCloseTo(2 * (8 + 4 + 4), 6);

    expect(
      calculatePerimeter('u_shape', {
        largo_total: 10,
        ancho_externo: 6,
        ancho_interno: 2,
        altura_brazos: 4,
      })
    ).toBeCloseTo(2 * (10 + 6 + 4), 6);
  });

  test('normalizePoolDimensions unifica camelCase, snake_case y profundidadMedia', () => {
    const fromLegacy = normalizePoolDimensions({
      largo: 8,
      ancho: 4,
      profundidadMin: 1.1,
      profundidadMax: 1.7,
    });
    expect(fromLegacy.profundidadMin).toBe(1.1);
    expect(fromLegacy.profundidadMax).toBe(1.7);
    expect(fromLegacy.profundidad_minima).toBe(1.1);
    expect(fromLegacy.profundidad_maxima).toBe(1.7);
    expect(fromLegacy.profundidadMedia).toBe(1.4);

    const fromSnake = normalizePoolDimensions({
      largo: 6,
      ancho: 3,
      profundidad_minima: 1.2,
      profundidad_maxima: 1.5,
    });
    expect(fromSnake.profundidadMin).toBe(1.2);
    expect(fromSnake.profundidadMax).toBe(1.5);
    expect(fromSnake.profundidadMedia).toBe(1.35);

    const fromMediaOnly = normalizePoolDimensions({
      largo: 5,
      ancho: 3,
      profundidadMedia: 1.5,
    });
    expect(fromMediaOnly.profundidadMin).toBe(1.5);
    expect(fromMediaOnly.profundidadMax).toBe(1.5);
    expect(fromMediaOnly.profundidadMedia).toBe(1.5);
  });
});
