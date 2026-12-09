export type StairType = 'inox' | 'interior_recta' | 'interior_circular' | 'exterior';

export type StairPosition = 'center' | 'corner_left' | 'corner_right';

export type CircularStairStyle = 'abanico' | 'coliseo';

export type ExteriorStairShape = 'recta' | 'circular';

export interface PoolDimensions {
  length: number;
  width: number;
  depth: number; // Profundidad en la zona de la escalera (o máxima si es única)
  shape?: 'rectangular' | 'custom';
}

// Estructura de parámetros para cálculos y guardado
export interface StairParams {
  anchoEscalon: number; // metros (0.15 - 0.25)
  altoEscalon: number; // metros (0.20 - 0.30)
  profundidadHuella: number; // metros (0.25 - 0.35)

  // Posición y Contexto Piscina
  poolDimensions?: PoolDimensions;
  position?: StairPosition;

  // Estilo de escalera circular y forma exterior
  circularStyle?: CircularStairStyle;
  exteriorShape?: ExteriorStairShape;

  // Campos variables según tipo
  largoEscalones?: number; // metros (recta/exterior) - ancho de la escalera
  diametro?: number; // metros (circular)

  // Exterior Box (Cajón de obra)
  exteriorBoxWidth?: number; // Ancho del cajón (paralelo a piscina)
  exteriorBoxLength?: number; // Saliente hacia fuera

  poolSide?: 'north' | 'south' | 'east' | 'west';

  // Campos calculados/opcionales
  numeroEscalones?: number;
  superficieMojada?: number; // m²

  // Detailed Surface Metrics for Persistance (New)
  m2_detalles?: {
    m2_huella: number; // Horizontal (Treads)
    m2_contrahuella: number; // Vertical (Risers)
    m2_pared_pool_restar: number; // Area of pool wall obstructed (to subtract from pool shell)
    m2_fondo_pool_restar: number; // Area of pool floor obstructed (to subtract from pool shell)
    m2_exterior_cajon_paredes: number; // Exposed box walls (Exterior only)
    m2_exterior_cajon_fondo: number; // Exposed box floor (Exterior only)
  };

  // Deprecated/Legacy (kept for compatibility during migration if needed, but prefer poolDimensions.depth)
  profundidadPiscina?: number;
}

// Estructura de Recubrimiento en Línea Presupuesto
export interface StairRecubrimiento {
  aplicable: boolean;
  incluido: boolean;
  material: string; // id del material
  ml_calculados: number;
  precio_ml: number;
  subtotal_recubrimiento: number;
}

// Estructura para items de recubrimiento en Firestore (config_escaleras/recubrimientos)
export interface RecubrimientoItem {
  id: string;
  nombre: string;
  precio_ml_default: number;
  precio_m2?: number; // Optional M2 price
  descripcion: string;
}

// Configuración de Precios (config_escaleras/precios)
export interface StairPricingConfig {
  precios_base: {
    inox: Record<number, number>; // {3: 350, 4: 450...}
    interior_recta_base: number;
    interior_circular_base: number;
    exterior: {
      precio_m2: number;
      coste_obra_base: number;
    };
  };
  // Materiales ahora se cargan aparte, pero mantenemos referencia en la interfaz de uso
  // para facilitar el paso de props, o se puede separar.
  materiales_recubrimiento?: RecubrimientoItem[];
  iva: number;
}

// Result de cálculo (interno)
export interface StairCalculationResult {
  valid: boolean;
  errors: string[];
  params: StairParams; // Params con valores calculados (num escalones, superficies)
  metrics: {
    ml_borde: number;
    superficie_mojada: number;
    // Datos para 2D/3D
    step_height_final: number; // Altura real calculada (ajustada)
    pool_depth_at_pos: number;

    // Detailed Surface Metrics for Recubrimiento Integration
    m2_detalles: {
      m2_huella: number; // Horizontal (Treads)
      m2_contrahuella: number; // Vertical (Risers)
      m2_pared_pool_restar: number; // Area of pool wall obstructed (to subtract from pool shell)
      m2_fondo_pool_restar: number; // Area of pool floor obstructed (to subtract from pool shell)
      m2_exterior_cajon_paredes: number; // Exposed box walls (Exterior only)
      m2_exterior_cajon_fondo: number; // Exposed box floor (Exterior only)
    };
  };
  pricing: {
    precioEscalera: number; // Base
    precioRecubrimiento: number;
    precioObraExterior?: number; // Desglose solo exterior
    subtotal: number;
    iva: number;
    total: number;
  };
}

// Estructura completa para guardar en Firestore (Línea Presupuesto)
export interface StairQuoteLine {
  id?: string;
  presupuestoId?: string;
  producto_id?: string; // Para INOX o generado
  nombre: string;
  tipo: StairType;
  cantidad: number;
  unidad: 'ud' | 'm²';

  parametros?: StairParams; // Opcional para INOX
  recubrimiento?: StairRecubrimiento; // Opcional para INOX

  precioBase: number;
  precioUnitario: number;
  subtotal: number;
  iva: number;
  total: number;
  timestamp?: string;
}

// Tipos para INOX
export interface InoxModel {
  modelo: 3 | 4 | 5 | 6;
  precio: number;
}
