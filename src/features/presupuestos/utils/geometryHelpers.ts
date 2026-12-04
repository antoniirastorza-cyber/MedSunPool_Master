import { PoolDimensions, PoolShapeType } from '../components/scene/types';
import { normalizePoolDimensions } from './presupuestoAdapter';

const num = (val: unknown, fallback: number): number => {
  if (typeof val === 'number' && Number.isFinite(val)) {
    return Math.max(0, val);
  }
  return fallback;
};

const normalizeShapeKey = (shape: PoolShapeType | string): string => {
  switch (shape) {
    case 'L':
      return 'l_shape';
    case 'u':
      return 'u_shape';
    case 'circulo':
      return 'circular';
    case 'riñon':
      return 'rinon';
    default:
      return shape;
  }
};

export const calculateSurface = (shape: PoolShapeType | string, dims: PoolDimensions): number => {
  const key = normalizeShapeKey(shape);
  const largo = num(dims.largo, 8);
  const ancho = num(dims.ancho, 4);
  const lado = num(dims.lado, largo || 5);
  const diametro = num(dims.diametro, largo || 4);
  const base = num(dims.base, largo || 6);
  const altura = num(dims.altura, ancho || 4);
  const largo1 = num(dims.largo1, largo || 8);
  const ancho1 = num(dims.ancho1, ancho || 4);
  const largo2 = num(dims.largo2, 4);
  const ancho2 = num(dims.ancho2, 4);
  const largoTotal = num(dims.largo_total, largo || 12);
  const anchoExterno = num(dims.ancho_externo, ancho || 6);
  const anchoInterno = num(dims.ancho_interno, Math.min(2, anchoExterno));
  const alturaBrazos = num(dims.altura_brazos, Math.min(4, largoTotal));
  const radioEsquinas = Math.min(num(dims.radio_esquinas, 1), largo / 2, ancho / 2);

  switch (key) {
    case 'cuadrada':
      return lado * lado;
    case 'rectangular':
      return largo * ancho;
    case 'grecian':
      return Math.max(0, largo * ancho - 2 * radioEsquinas * radioEsquinas);
    case 'circular':
      return Math.PI * Math.pow(diametro / 2, 2);
    case 'ovalada':
      return Math.PI * (largo / 2) * (ancho / 2);
    case 'triangulo':
      return (base * altura) / 2;
    case 'l_shape':
      return largo1 * ancho1 + largo2 * ancho2;
    case 'forma_t':
      return largo1 * ancho1 + largo2 * ancho2;
    case 'u_shape': {
      const armsArea = 2 * ((alturaBrazos * Math.max(0, anchoExterno - anchoInterno)) / 2);
      const baseArea = anchoExterno * Math.max(0, largoTotal - alturaBrazos);
      return Math.max(0, baseArea + armsArea);
    }
    case 'romana':
      return largo * ancho + (Math.PI * Math.pow(ancho / 2, 2)) / 2;
    case 'rinon':
      return Math.PI * (largo / 2) * (ancho / 2) * 0.82;
    case 'teardrop':
      return largo * ancho * 0.65;
    case 'yin_yang':
      return (Math.PI * Math.pow(diametro / 2, 2)) / 2;
    case 'eight':
      return Math.PI * Math.pow(ancho / 1.8, 2) + Math.PI * Math.pow(ancho / 2.2, 2);
    case 'libre':
    case 'personalizada':
    case 'custom':
    default:
      return largo * ancho;
  }
};

export const calculatePerimeter = (shape: PoolShapeType | string, dims: PoolDimensions): number => {
  const key = normalizeShapeKey(shape);
  const largo = num(dims.largo, 8);
  const ancho = num(dims.ancho, 4);
  const lado = num(dims.lado, largo || 5);
  const diametro = num(dims.diametro, largo || 4);
  const base = num(dims.base, largo || 6);
  const altura = num(dims.altura, ancho || 4);
  const largo1 = num(dims.largo1, largo || 8);
  const ancho1 = num(dims.ancho1, ancho || 4);
  const largo2 = num(dims.largo2, 4);
  const largoTotal = num(dims.largo_total, largo || 12);
  const anchoExterno = num(dims.ancho_externo, ancho || 6);
  const alturaBrazos = num(dims.altura_brazos, Math.min(4, largoTotal));
  const radioEsquinas = Math.min(num(dims.radio_esquinas, 1), largo / 2, ancho / 2);

  switch (key) {
    case 'cuadrada':
      return lado * 4;
    case 'rectangular':
      return 2 * (largo + ancho);
    case 'grecian':
      return Math.max(0, 2 * (largo + ancho) - 4 * radioEsquinas * (2 - Math.SQRT2));
    case 'circular':
      return Math.PI * diametro;
    case 'ovalada': {
      const a = largo / 2;
      const b = ancho / 2;
      if (a === 0 && b === 0) return 0;
      return Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)));
    }
    case 'triangulo': {
      if (dims.variante_triangulo === 'rectangulo') {
        return base + altura + Math.hypot(base, altura);
      }
      if (dims.variante_triangulo === 'escaleno') {
        return base + Math.hypot((3 * base) / 4, altura) + Math.hypot(base / 4, altura);
      }
      return base + 2 * Math.hypot(base / 2, altura);
    }
    case 'l_shape':
      return 2 * (largo1 + ancho1 + largo2);
    case 'forma_t':
      return 2 * (largo1 + ancho1 + largo2);
    case 'u_shape':
      return 2 * (largoTotal + anchoExterno + alturaBrazos);
    case 'romana':
      // Rectángulo (2*largo + 1 extremo ancho) + semicírculo de diámetro ancho
      return 2 * largo + ancho + (Math.PI * ancho) / 2;
    case 'rinon':
      return (largo + ancho) * 1.55;
    case 'teardrop':
      return (largo + ancho) * 1.6;
    case 'yin_yang':
      return Math.PI * diametro;
    case 'eight':
      return Math.PI * ancho * 1.53 + largo * 0.3;
    case 'libre':
    case 'personalizada':
    case 'custom':
    default:
      return 2 * (largo + ancho);
  }
};

export const calculateVolume = (shape: PoolShapeType | string, dims: PoolDimensions): number => {
  const surface = calculateSurface(shape, dims);
  const normalized = normalizePoolDimensions(dims);
  return surface * normalized.profundidadMedia;
};

export const calculateWetSurface = (
  shape: PoolShapeType | string,
  dims: PoolDimensions
): number => {
  const floorArea = calculateSurface(shape, dims);
  const perimeter = calculatePerimeter(shape, dims);
  const normalized = normalizePoolDimensions(dims);
  return floorArea + perimeter * normalized.profundidadMedia;
};
