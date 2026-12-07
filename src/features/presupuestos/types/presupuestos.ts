import { LineaDetallePresupuesto, PoolShapeType } from '../../../types';
import { StairParams } from '../../../types/stairs';

export type TipoPiscina = 'estandar' | 'personalizada';
export type FormaPiscina =
  | PoolShapeType
  | 'L'
  | 'u'
  | 'circulo'
  | 'riñon';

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
  metrosCuadrados: number; // Superficie mojada (suelo + paredes)
  superficieEspejo?: number; // Superficie de lámina de agua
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
  nombre?: string;
  peldaños?: number;
  ancho?: number;
  precio?: number;
  parametros?: StairParams;
}

export type TipoCubierta =
  | 'manual'
  | 'motorizada'
  | 'automatica'
  | 'elevada'
  | 'telescopica'
  | 'manta'
  | 'ninguna'
  | string;

export interface Cubierta {
  id?: string;
  tipo: TipoCubierta;
  nombre?: string;
  modelo?: string;
  precioUnitario?: number;
  unidad?: string;
  superficieCalculada?: number;
  costeTotal?: number;
  cajaAlojamiento?: boolean;
}

// --- NUEVOS TIPOS FASE 4 ---

export interface FormatoPiezaCm {
  largo: number;
  ancho: number;
  etiqueta?: string;
  esPersonalizado?: boolean;
}

export type DisposicionCoronacion =
  | 'losas_rectangulares'
  | 'losas_rompejuntas'
  | 'lamas_longitudinales'
  | 'lamas_transversales';

export type PerfilCoronacion = 'recto' | 'media_cana' | 'biselado';

export type LadoCaseta =
  | 'extremo_profundo'
  | 'extremo_somero'
  | 'lateral_izquierdo'
  | 'lateral_derecho';

export interface ConfiguracionHidraulica {
  distanciaCasetaM: number;
  ladoCaseta: LadoCaseta;
  incluirHidraulicaEnPresupuesto: boolean;
}

export interface ComponenteHidraulico {
  id: string;
  concepto: string;
  categoria: 'tuberia' | 'valvulas' | 'accesorios' | 'adhesivo';
  cantidad: number;
  unidad: string;
  precioUnitario: number;
  subtotal: number;
  diametroMm?: 50 | 63;
}

export interface HidraulicaCalculo {
  distanciaCasetaM: number;
  ladoCaseta: LadoCaseta;
  incluirHidraulicaEnPresupuesto: boolean;
  volumenM3: number;
  superficieEspejoM2: number;
  perimetroM: number;
  caudalDisenoM3h: number;
  numSkimmers: number;
  skimmersRecomendados: number;
  avisoSkimmers?: string;
  numImpulsores: number;
  numSumideros: number;
  numTomasLimpiafondos: number;
  diametroAspiracionMm: 50 | 63;
  diametroImpulsionMm: 50 | 63;
  diametroDesagueMm: 50 | 63;
  velocidadAspiracionMs: number;
  velocidadImpulsionMs: number;
  justificacionDiametro: string;
  metrosPerimetralM: number;
  metrosZanjaCasetaM: number;
  metrosPvc50M: number;
  metrosPvc63M: number;
  metrosTotalesM: number;
  componentes: ComponenteHidraulico[];
  costeTotal: number;
}

export interface Material {
  id: string;
  nombre: string;
  tipo: string; // 'gresite', 'porcelanico', 'liner', etc.
  precio: number; // Precio por m2 o m lineal
  imagenUrl?: string;
  color?: string;
  familia?: string;
  gama?: string;
  unidad?: string;
  colorHex?: string;
  colorSecundarioHex?: string;
  colorJuntaHex?: string;
  aguaTinteHex?: string;
  texturaTipo?: string;
  fabricante?: string;
  serie?: string;
  urlFabricante?: string;
  formatoPiezaCm?: FormatoPiezaCm;
  disposicionCoronacion?: DisposicionCoronacion;
  perfilCoronacion?: PerfilCoronacion;
}

export type TipoPlaya =
  | 'progresiva'
  | 'solarium'
  | 'tumbonas'
  | 'tumbona'
  | 'interactiva'
  | 'otro'
  | string;

export interface Playa {
  id?: string; // Para identificar si hay varias
  nombre?: string;
  tipo: TipoPlaya;
  superficie: number; // m2
  precioM2: number;
  costeTotal: number;
}

export type TipoJacuzzi =
  | 'burbuja'
  | 'chorros'
  | 'cascada'
  | 'hidromasaje'
  | 'otro'
  | string;

export interface Jacuzzi {
  id?: string; // uuid
  tipo: TipoJacuzzi;
  nombre: string;
  personas?: number;
  precio: number;
}

// ---------------------------

export interface ComponentePresupuesto {
  id: string;
  categoria:
    | 'filtracion'
    | 'escalera'
    | 'iluminacion'
    | 'climatizacion'
    | 'limpieza'
    | 'tratamiento'
    | 'accesorio'
    | 'otro';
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

export type CalidadPresupuesto = 'Económica' | 'Estándar' | 'Premium';

export interface DescuentoPresupuesto {
  tipo: '%' | '€';
  valor: number;
  motivo?: string;
}

export type VasoTarifaFuente =
  | 'precios_base_vaso'
  | 'config_general'
  | 'tramo_aproximado'
  | 'sin_tarifa';

export type TipoTerrenoExcavacion = 'normal' | 'arcilloso' | 'rocoso';

export interface ObraCivilConfig {
  tipoObra: 'nueva' | 'reforma';
  incluirExcavacion: boolean;
  incluirVasoEstructura: boolean;
  tipoTerreno: TipoTerrenoExcavacion;
  precioExcavacionM3?: number;
}

export interface ImpermeabilizacionSeleccion {
  id: string;
  origen: 'impermeabilizaciones' | 'impermeabilizaciones_tipos';
  nombre: string;
  tipo: string;
  espesor?: string;
  durabilidad?: string;
  instalacionDias?: number;
  precioM2: number;
  esAcabadoIntegral: boolean;
  mallaIncluida: boolean;
  mallaAdicional?: {
    id: string;
    nombre: string;
    grosorMalla?: string;
    precioM2: number;
  };
}

export interface ExcavacionDetalle {
  volumenBancoM3: number;
  volumenEsponjadoM3: number;
  factorEsponjamiento: number;
  coeficienteTerreno: number;
  precioUnitarioM3: number;
  fuenteTarifa: 'config_general' | 'personalizada' | 'referencia_obra' | 'no_aplica';
}

export interface VasoEspecificacion {
  grosorParedesCm: number;
  grosorSueloCm: number;
  capasMalla: number;
  zunchosPerimetrales: number;
  descripcion?: string;
}

export interface PresupuestoDesglose {
  excavacion: number;
  excavacionDetalle?: ExcavacionDetalle;
  vaso: number;
  vasoFuente: VasoTarifaFuente;
  vasoEspecificacion?: VasoEspecificacion;
  impermeabilizacion: number;
  impermeabilizacionMallaExtra: number;
  recubrimiento: number;
  recubrimientoIncluidoEnImpermeabilizacion: boolean;
  coronacion: number;
  filtracion: number;
  hidraulica: number;
  hidraulicaCalculo?: HidraulicaCalculo;
  escaleras: number;
  climatizacion: number;
  iluminacion: number;
  limpieza: number;
  tratamientoAgua: number;
  playas: number;
  jacuzzis: number;
  cubierta: number;
  accesoriosOtros: number;
  sobrecostesTerreno: number;
  subtotalPartidas: number;
  calidad: CalidadPresupuesto;
  multiplicadorCalidad: number;
  ajusteCalidad: number;
  subtotalConCalidad: number;
  importeDescuento: number;
  baseImponible: number;
  ivaPorcentaje: number;
  iva: number;
  total: number;
  lineasDetalle: LineaDetallePresupuesto[];
}

export interface Presupuesto {
  id?: string;
  userId?: string;
  clienteId?: string;
  clienteNombre?: string;
  clienteEmail?: string;
  clienteTelefono?: string;
  comentarios?: string;
  fechaCreacion: Date;
  fechaActualizacion: Date;
  estado: EstadoPresupuesto;
  modo: ModoPresupuesto;
  calidad?: CalidadPresupuesto;
  descuento?: DescuentoPresupuesto;

  piscina?: Piscina;
  obraCivil?: ObraCivilConfig;
  impermeabilizacion?: ImpermeabilizacionSeleccion;
  hidraulica?: ConfiguracionHidraulica;
  escalera?: Escalera;
  cubierta?: Cubierta;

  // Modificado/Nuevo
  recubrimiento?: Material;
  coronacion?: Material;
  playas: Playa[];
  jacuzzis: Jacuzzi[];

  items: ComponentePresupuesto[];

  fotoTerrenoUrl?: string;
  captura3dUrl?: string;
  composicion3dUrl?: string;
  renderIaUrl?: string;
  renderIaModelo?: string;
  storageWarning?: string;
  analisisTerrenoId?: string;
  sobrecostesTerreno?: {
    concepto: string;
    importe: number;
  }[];

  costes?: {
    excavacion?: number;
    vaso: number;
    impermeabilizacion?: number;
    recubrimiento: number;
    coronacion: number;
    filtracion: number;
    hidraulica?: number;
    escaleras: number;
    climatizacion: number;
    iluminacion: number;
    limpieza: number;
    tratamientoAgua: number;
    playas: number;
    jacuzzis: number;
    cubierta: number;
    accesoriosOtros: number;
    sobrecostesTerreno: number;
    subtotalPartidas: number;
    ajusteCalidad: number;
    descuento: number;
    baseImponible: number;
    iva: number;
    total: number;
  };
  lineasDetalle?: LineaDetallePresupuesto[];

  subtotal: number;
  iva: number;
  total: number;
}

export interface AnalisisTerreno {
  id: string;
  presupuestoId: string;
  desnivelDetectado: boolean;
  pendienteGrados?: number;
  tipoSueloEstimado: string;
  tipoTerrenoSugerido?: TipoTerrenoExcavacion;
  accesoMaquinaria: 'bueno' | 'regular' | 'malo';
  drenaje?: string;
  areaUtilEstimada?: number;
  barrerasDetectadas?: string[];
  advertencias?: string[];
  observacionesIA: string;
  modeloUsado?: string;
  aplicadoAlPresupuesto?: boolean;
  costesExtraSugeridos: {
    concepto: string;
    importe: number;
  }[];
}
