import { PoolShapeType, PoolDimensions } from '../components/scene/types';

export const calculateSurface = (shape: PoolShapeType, dims: PoolDimensions): number => {
  const { 
    largo = 8, ancho = 4, lado = 5, diametro = 4, 
    base = 6, altura = 4, largo1 = 8, ancho1 = 4, 
    largo2 = 4, ancho2 = 4, largo_total = 12, 
    ancho_externo = 6, ancho_interno = 2, altura_brazos = 4,
    radio_esquinas = 1
  } = dims;

  switch (shape) {
    case 'cuadrada': return lado * lado;
    case 'rectangular': return largo * ancho;
    case 'grecian': return (largo * ancho) - (2 * radio_esquinas * radio_esquinas);
    case 'circular': return Math.PI * Math.pow(diametro / 2, 2);
    case 'ovalada': return Math.PI * (largo / 2) * (ancho / 2);
    case 'triangulo': return (base * altura) / 2;
    case 'l_shape': return (largo1 * ancho1) + (largo2 * ancho2);
    case 'forma_t': return (largo1 * ancho1) + (largo2 * ancho2);
    case 'u_shape': return (ancho_externo * (largo_total - altura_brazos)) + (2 * (altura_brazos * (ancho_externo - ancho_interno) / 2));
    case 'romana': return (largo * ancho) + (Math.PI * Math.pow(ancho / 2, 2)) / 2;
    case 'rinon': return (Math.PI * (largo / 2) * (ancho / 2)) * 0.82;
    case 'teardrop': return (largo * ancho) * 0.65;
    case 'yin_yang': return (Math.PI * Math.pow(diametro / 2, 2)) / 2;
    case 'eight': return (Math.PI * Math.pow(ancho / 1.8, 2)) + (Math.PI * Math.pow(ancho / 2.2, 2));
    default: return largo * ancho;
  }
};

export const calculatePerimeter = (shape: PoolShapeType, dims: PoolDimensions): number => {
  const { 
    largo = 8, ancho = 4, lado = 5, diametro = 4, 
    base = 6, altura = 4, largo1 = 8, ancho1 = 4, 
    largo2 = 4, ancho2 = 4, largo_total = 12, 
    ancho_externo = 6, ancho_interno = 2, altura_brazos = 4
  } = dims;

  switch (shape) {
    case 'cuadrada': return lado * 4;
    case 'rectangular': return 2 * (largo + ancho);
    case 'grecian': return 2 * (largo + ancho);
    case 'circular': return Math.PI * diametro;
    case 'ovalada': {
      const a = largo / 2; const b = ancho / 2;
      return Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)));
    }
    case 'triangulo': {
      const hip = Math.sqrt(Math.pow(base / 2, 2) + Math.pow(altura, 2));
      return base + (2 * hip);
    }
    case 'l_shape': return 2 * (largo1 + ancho1 + largo2 + ancho2);
    case 'forma_t': return 2 * (largo1 + ancho1 + largo2);
    case 'u_shape': return (2 * largo_total) + (2 * ancho_externo) + (2 * (ancho_externo - ancho_interno));
    case 'rinon': return (largo + ancho) * 1.55;
    case 'teardrop': return (largo + ancho) * 1.6;
    case 'yin_yang': return (Math.PI * diametro) * 0.8;
    case 'eight': return (Math.PI * ancho) + (largo * 0.2);
    default: return 2 * (largo + ancho);
  }
};

export const calculateVolume = (shape: PoolShapeType, dims: PoolDimensions): number => {
  const surface = calculateSurface(shape, dims);
  const pMin = dims.profundidad_minima || 1.2;
  const pMax = dims.profundidad_maxima || 1.6;
  const avgDepth = (pMin + pMax) / 2;
  return surface * avgDepth;
};
