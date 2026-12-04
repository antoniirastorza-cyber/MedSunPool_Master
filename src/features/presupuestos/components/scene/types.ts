// Tipos de formas soportadas en Fase 1
export type PoolShapeType =
  | 'cuadrada'
  | 'rectangular'
  | 'circular'
  | 'ovalada'
  | 'rinon'
  | 'romana'
  | 'grecian'
  | 'l_shape'
  | 'forma_t'
  | 'u_shape'
  | 'triangulo'
  | 'teardrop'
  | 'yin_yang'
  | 'eight'
  | 'libre'
  | 'personalizada'
  | 'custom';

// Mapeo: forma → campos que necesita
export const SHAPE_FIELDS: Record<PoolShapeType, string[]> = {
  cuadrada: ['lado', 'tipo_esquina', 'radio_esquinas'],
  rectangular: ['largo', 'ancho', 'tipo_esquina', 'radio_esquinas'],
  circular: ['diametro'],
  ovalada: ['largo', 'ancho'],
  rinon: ['largo', 'ancho', 'curvatura'],
  romana: ['largo', 'ancho', 'curvatura_extremo'],
  grecian: ['largo', 'ancho', 'radio_esquinas'],
  l_shape: ['largo1', 'ancho1', 'largo2', 'ancho2'],
  forma_t: ['largo1', 'ancho1', 'largo2', 'ancho2'],
  u_shape: ['ancho_externo', 'ancho_interno', 'altura_brazos', 'largo_total'],
  triangulo: ['variante_triangulo', 'base', 'altura'],
  teardrop: ['largo', 'ancho'],
  yin_yang: ['diametro'],
  eight: ['largo', 'ancho'],
  libre: ['largo', 'ancho'],
  personalizada: ['largo', 'ancho'],
  custom: ['largo', 'ancho'],
};

// Metadatos: etiqueta, unidad, rango, descripción, icono
export const FIELD_METADATA: Record<
  string,
  {
    label: string;
    unit: string;
    min: number;
    max: number;

    description: string;
    icon?: string;
  }
> = {
  lado: {
    label: 'Lado',
    unit: 'm',
    min: 2,
    max: 20,
    description: 'Longitud de cada lado del cuadrado',
    icon: '📏',
  },
  largo: {
    label: 'Largo (Eje X)',
    unit: 'm',
    min: 3,
    max: 30,
    description: 'Longitud principal de la piscina',
    icon: '📏',
  },
  ancho: {
    label: 'Ancho (Eje Y)',
    unit: 'm',
    min: 2,
    max: 20,
    description: 'Anchura de la piscina',
    icon: '📏',
  },
  diametro: {
    label: 'Diámetro',
    unit: 'm',
    min: 3,
    max: 20,
    description: 'Diámetro del círculo (punta a punta)',
    icon: '🔵',
  },
  base: {
    label: 'Base',
    unit: 'm',
    min: 2,
    max: 20,
    description: 'Base del triángulo',
    icon: '📐',
  },
  altura: {
    label: 'Altura',
    unit: 'm',
    min: 2,
    max: 20,
    description: 'Altura del triángulo',
    icon: '📐',
  },
  curvatura: {
    label: 'Curvatura (Riñón)',
    unit: '%',
    min: 0,
    max: 1,
    description: 'Intensidad de la curva interior (0=óvalo puro, 1=máxima curva)',
    icon: '🌊',
  },
  curvatura_extremo: {
    label: 'Curvatura del extremo',
    unit: '%',
    min: 0,
    max: 1,
    description: 'Redondez del extremo semicircular (0=afilado, 1=muy redondeado)',
    icon: '🌊',
  },
  radio_esquinas: {
    label: 'Radio de esquinas',
    unit: 'm',
    min: 0.3,
    max: 3,
    description: 'Cuán redondeadas son las esquinas (0=afiladas, max=muy suaves)',
    icon: '🔘',
  },
  // L-Shape fields
  largo1: {
    label: 'Largo Principal',
    unit: 'm',
    min: 3,
    max: 20,
    description: 'Longitud del lado más largo',
    icon: '📏',
  },
  ancho1: {
    label: 'Ancho Principal',
    unit: 'm',
    min: 2,
    max: 10,
    description: 'Anchura del tramo principal',
    icon: '📏',
  },
  largo2: {
    label: 'Largo Secundario',
    unit: 'm',
    min: 2,
    max: 15,
    description: 'Longitud del segundo brazo',
    icon: '📏',
  },
  ancho2: {
    label: 'Ancho Secundario',
    unit: 'm',
    min: 2,
    max: 10,
    description: 'Anchura del segundo brazo',
    icon: '📏',
  },

  // Double-L fields (add missing ones, reuse others)
  largo3: {
    label: 'Largo Tercer Brazo',
    unit: 'm',
    min: 2,
    max: 15,
    description: 'Longitud del tercer tramo',
    icon: '📏',
  },
  ancho3: {
    label: 'Ancho Tercer Brazo',
    unit: 'm',
    min: 2,
    max: 10,
    description: 'Anchura del tercer tramo',
    icon: '📏',
  },

  // U-Shape fields
  largo_total: {
    label: 'Largo Total',
    unit: 'm',
    min: 4,
    max: 25,
    description: 'Longitud total de extremo a extremo',
    icon: '📏',
  },
  ancho_externo: {
    label: 'Ancho Externo',
    unit: 'm',
    min: 4,
    max: 20,
    description: 'Anchura total externa (base U)',
    icon: '📏',
  },
  ancho_interno: {
    label: 'Ancho Interno',
    unit: 'm',
    min: 2,
    max: 15,
    description: 'Espacio interior entre brazos',
    icon: '📏',
  },
  altura_brazos: {
    label: 'Longitud Brazos',
    unit: 'm',
    min: 3,
    max: 20,
    description: 'Longitud de los brazos de la U',
    icon: '📏',
  },

  profundidad_minima: {
    label: 'Profundidad mínima',
    unit: 'm',
    min: 0.8,
    max: 2,
    description: 'Profundidad más baja (zona somera)',
    icon: '📊',
  },
  profundidad_maxima: {
    label: 'Profundidad máxima',
    unit: 'm',
    min: 1.2,
    max: 3,
    description: 'Profundidad más profunda (zona profunda)',
    icon: '📊',
  },
  tipo_esquina: {
    label: 'Estilo de Esquinas',
    unit: '',
    min: 0,
    max: 2,
    description: '0: Viva, 1: Redondeada, 2: Achaflanada',
    icon: '📐',
  },
  variante_triangulo: {
    label: 'Variante de Triángulo',
    unit: '',
    min: 0,
    max: 2,
    description: '0: Isósceles, 1: Rectángulo, 2: Escaleno',
    icon: '📐',
  },
};

export type CornerStyle = 'viva' | 'redondeada' | 'achaflanada';
export type TriangleVariant = 'isosceles' | 'rectangulo' | 'escaleno';

export interface PoolDimensions {
  // Legacy names
  profundidadMin?: number;
  profundidadMax?: number;
  // New names
  profundidad_minima?: number;
  profundidad_maxima?: number;
  // Common dimensions
  largo?: number;
  ancho?: number;
  largo2?: number;
  ancho2?: number;
  largo1?: number;
  ancho1?: number;
  largo3?: number;
  ancho3?: number;
  largo_total?: number;
  lado?: number;
  diametro?: number;
  base?: number;
  altura?: number;
  ancho_externo?: number;
  ancho_interno?: number;
  altura_brazos?: number;
  curvatura?: number;
  curvatura_extremo?: number;
  radio_esquinas?: number;
  radio?: number;
  // Phase 2
  tipo_esquina?: CornerStyle;
  variante_triangulo?: TriangleVariant;
  // Floor type
  tipoFondo?: 'plano' | 'pendiente';
  [key: string]: any; // Allow dynamic access
}

export type PoolObjectType = 'stair' | 'jacuzzi' | 'cover' | 'railing' | 'feature';

export interface PoolObjectState {
  id: string;
  type: PoolObjectType;
  variantId: string;
  position: { x: number; y: number };
  rotation: number;
  dimensions: { width: number; height: number; length?: number; depth?: number };
  props?: Record<string, any>;
}

export interface PoolSceneData {
  shape: PoolShapeType;
  dimensions: PoolDimensions;
  elements: PoolObjectState[];
  coping: { material: string; width: number };
  coating: { material: string; color: string };
}

// 2D vector for coordinate transformations
export interface Vector2D {
  x: number;
  y: number;
}
