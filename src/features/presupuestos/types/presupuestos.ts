// ... (Tipos anteriores: TipoPiscina, FormaPiscina, Dimensiones, Piscina, Escalera, Cubierta) ...

export type TipoPiscina = 'estandar' | 'personalizada';
export type FormaPiscina =
  | 'rectangular'
  | 'riñon'
  | 'libre'
  | 'ovalada'
  | 'L'
  | 'rinon'
  | 'circulo'
  | 'triangulo'
  | 'u'
  | 'rectangular'
  | 'riñon'
  | 'libre'
  | 'ovalada'
  | 'L'
  | 'rinon'
  | 'circulo'
  | 'triangulo'
  | 'u'
  | 'forma_t'
  | 'teardrop'
  | 'yin_yang'
  | 'eight';

export interface Dimensiones {
  largo: number;
  ancho: number;
  profundidadMedia: number; // For standard pools or simple calc
  largo2?: number; // L-shape extension
  ancho2?: number; // L-shape extension
  profundidadMin?: number; // Custom pools
  profundidadMax?: number; // Custom pools
  profundidad_minima?: number; // Phase 1 compatibility
  profundidad_maxima?: number; // Phase 1 compatibility
  tipoFondo?: 'plano' | 'pendiente';
  [key: string]: any; // Allow for other dynamic fields like largo_total, etc.
}

export interface Piscina {
  tipo: TipoPiscina;
  forma: FormaPiscina | string; // Allow string for flexibility with 'PoolShapeType'
  dimensiones: Dimensiones;
  metrosCuadrados: number;
  metrosLineales: number;
  volumen: number;
}

export type TipoEscalera =
  | 'inox'
  | 'interior_recta'
  | 'interior_circular'
  | 'interior_doble'
  | 'exterior'
  | 'sin_escalera';

export interface Escalera {
  tipo: TipoEscalera;
  peldaños?: number;
  ancho?: number;
}

export type TipoCubierta = 'manual' | 'motorizada' | 'ninguna';

export interface Cubierta {
  tipo: TipoCubierta;
  modelo?: string;
  cajaAlojamiento?: boolean;
}

// --- NUEVOS TIPOS FASE 4 ---

export interface Material {
  id: string;
  nombre: string;
  tipo: string; // 'gresite', 'porcelanico', 'liner', etc.
  precio: number; // Precio por m2 o m lineal
  imagenUrl?: string;
  color?: string;
}

export type TipoPlaya = 'progresiva' | 'tumbona' | 'interactiva';

export interface Playa {
  id?: string; // Para identificar si hay varias
  tipo: TipoPlaya;
  superficie: number; // m2
  precioM2: number;
  costeTotal: number;
}

export type TipoJacuzzi = 'burbuja' | 'chorros' | 'cascada';

export interface Jacuzzi {
  id?: string; // uuid
  tipo: TipoJacuzzi;
  nombre: string;
  precio: number;
}

// ---------------------------

export interface ComponentePresupuesto {
  id: string;
  categoria: 'iluminacion' | 'climatizacion' | 'limpieza' | 'tratamiento' | 'otro';
  nombre: string;
  cantidad: number;
  precioUnitario: number;
  variante?: string;
}

export type EstadoPresupuesto =
  | 'BORRADOR'
  | 'EN_REVISION'
  | 'APROBADO'
  | 'ENVIADO'
  | 'DESCARGADO'
  | 'RECHAZADO';
export type ModoPresupuesto = 'producto_suelto' | 'piscina_completa' | null;

export interface Presupuesto {
  id?: string;
  userId?: string;
  clienteId?: string;
  fechaCreacion: Date;
  fechaActualizacion: Date;
  estado: EstadoPresupuesto;
  modo: ModoPresupuesto;

  piscina?: Piscina;
  escalera?: Escalera;
  cubierta?: Cubierta;

  // Modificado/Nuevo
  recubrimiento?: Material;
  coronacion?: Material;
  playas: Playa[];
  jacuzzis: Jacuzzi[];

  items: ComponentePresupuesto[];

  fotoTerrenoUrl?: string;
  analisisTerrenoId?: string;

  subtotal: number;
  iva: number;
  total: number;
}

export interface AnalisisTerreno {
  id: string;
  presupuestoId: string;
  desnivelDetectado: boolean;
  tipoSueloEstimado: string;
  accesoMaquinaria: 'bueno' | 'regular' | 'malo';
  observacionesIA: string;
  costesExtraSugeridos: {
    concepto: string;
    importe: number;
  }[];
}
