import React from 'react';
import { GrupoFiltracion } from './types/filtracion';
import { LineaIluminacion } from './types/iluminacion';

// Re-export for backward compatibility
export type { GrupoFiltracion, LineaIluminacion };

export enum UserRole {
  ADMIN = 'admin',
  MANAGER = 'manager',
  VENDEDOR = 'vendedor',
  CLIENTE = 'cliente',
}

export interface UserProfile {
  uid: string;
  email: string;
  nombreMostrado: string;
  role: UserRole;
  photoURL?: string;

  // Management Fields
  empresa?: string;
  telefono?: string;
  vendedorAsignado?: string;
  activo: boolean;

  // Audit
  fechaRegistro: any; // Timestamp
  ultimoAcceso?: any; // Timestamp
  createdBy?: string; // UID of creator
  updatedAt?: any;

  // Legacy Address Fields (keep optional)
  direccion?: string;
  ciudad?: string;
  codigoPostal?: string;
  provincia?: string;
  pais?: string;

  permisos?: {
    puedeLeer: boolean;
    puedeEscribir: boolean;
    puedeEditar: boolean;
    puedeEliminar: boolean;
  };
}

// ============================================
// NOTIFICATIONS SYSTEM
// ============================================

export type NotificationChannel = 'app' | 'email';

export type NotificationEventType =
  | 'presupuesto_creado'
  | 'presupuesto_aceptado'
  | 'presupuesto_rechazado'
  | 'presupuesto_modificado'
  | 'usuario_nuevo'
  | 'error_sistema'
  | 'pago_recibido'
  | 'pago_pendiente';

export interface NotificationEventConfig {
  tipo: NotificationEventType;
  habilitado: boolean;
  descripcion: string;
  prioridad: 'baja' | 'media' | 'alta';
}

export interface NotificacionesConfig {
  id: string;
  role: UserRole;
  eventos: NotificationEventConfig[];
  canales: NotificationChannel[];
  updatedAt: any;
}

export interface AppNotification {
  id: string;
  targetUserId: string;
  tipo: NotificationEventType;
  titulo: string;
  mensaje: string;
  leida: boolean;
  link?: string;
  metadata?: {
    presupuestoId?: string;
    clienteNombre?: string;
    monto?: number;
    [key: string]: any;
  };
  createdAt: any;
}

export interface AuthState {
  currentUser: UserProfile | null;
  loading: boolean;
  error: string | null;
}

export interface NavItem {
  label: string;
  path: string;
  icon: React.ReactNode;
  allowedRoles: UserRole[];
}

// --- Search & Filters ---

export interface SearchFilters {
  // Common
  texto?: string;
  ordenar?: string;
  direccion?: 'asc' | 'desc';

  // Quotes
  estado?: string;
  fechaInicio?: string;
  fechaFin?: string;
  vendedorId?: string;
  clienteNombre?: string;
  precioMin?: number;
  precioMax?: number;

  // Products
  categoria?: string;
  categoria_id?: string; // New field for unified catalog filtering
  tipo?: string; // Subcategory or material type
  activo?: boolean; // tristate via string 'all'|'active'|'inactive' if needed

  // Clients
  conPresupuesto?: boolean;
  conEmail?: boolean;
  conTelefono?: boolean;
  vendedorAsignado?: string;
}

export interface SearchResult {
  id: string;
  tipo: 'Presupuesto' | 'Producto' | 'Cliente' | 'Usuario';
  titulo: string;
  descripcion?: string;
  fecha?: any;
  valor?: string; // Formatted price or status
  estado?: string;
  link: string; // URL to navigate
}

export interface SavedSearch {
  id: string;
  name: string;
  context: 'quotes' | 'products' | 'clients';
  filters: SearchFilters;
}

// --- Audit Logs ---

export interface AuditLog {
  id?: string;
  userId: string;
  userEmail: string;
  accion: string; // 'Create User', 'Edit Quote', etc.
  entidad: string; // 'Usuario', 'Presupuesto', 'Configuración'
  entidadId?: string;
  detalles: any;
  fecha: any; // Timestamp
  ip?: string;
}

// --- Catalog Types ---

export interface Category {
  id?: string;
  name: string;
  description?: string;
  icon?: string;
  order: number;
  active: boolean;
}

export interface CalculationMethod {
  id?: string;
  name: string; // 'unidad', 'm2'
  label: string; // 'Unidad', 'Metros Cuadrados'
  active: boolean;
  order: number;
}

export interface ProductImage {
  id: string;
  url: string;
  tipo: 'foto' | 'url';
  principal: boolean;
}

export interface CaracteristicaTecnica {
  nombre: string;
  valor: string;
  editable: boolean;
}

export interface VarianteCalidad {
  id: string; // Added ID for internal handling
  calidad: 'Premium' | 'Estándar' | 'Económica';
  marca: string;
  precioBase: number;
  caracteristicas: CaracteristicaTecnica[];
  comentarios: string;
  visible: boolean;
}

export interface Product {
  id?: string; // Optional for new creations
  nombre: string;
  descripcion: string;
  categoria: string;
  subcategoria?: string;
  metodoCalculo: string; // 'm2', 'ml', 'unidad', 'global'
  precioBase: number;
  precioPrioritario?: number;
  precioConIVA?: number; // New field
  visible: boolean;
  activo: boolean;
  imagenes: ProductImage[];
  comentarios?: string; // Technical comments visible in PDF
  variantesCalidad?: VarianteCalidad[];

  // Extended Fields
  marca?: string;
  modelo?: string;
  unidadMedida?: string;
  destacado?: boolean;
  ordenVisualizacion?: number;

  // Gift Logic
  categoriaRegalo?: boolean;
  condicionRegalo?: string;
  descripcionRegalo?: string;

  stockActual: number; // Renamed from stock
  stockMinimo?: number; // New field
  creadoEn?: any; // Timestamp or Date
  actualizadoEn?: any;
}

// --- Phase 4: Pools & Configuration Types ---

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

export interface PoolDimensions {
  largo?: number;
  ancho?: number;
  // L-Shape extras
  largo2?: number; // Second leg length
  ancho2?: number; // Second leg width
  // Kidney/Oval extras
  radio?: number; // Legacy

  // Phase 1 Extras
  lado?: number;
  diametro?: number;
  largo1?: number;
  ancho1?: number;
  largo3?: number;
  ancho3?: number;
  largo_total?: number;
  ancho_externo?: number;
  ancho_interno?: number;
  altura_brazos?: number;
  base?: number;
  altura?: number;
  curvatura?: number;
  curvatura_extremo?: number;
  radio_esquinas?: number;

  // Depths (Legacy + New)
  profundidadMin?: number;
  profundidadMax?: number;
  profundidad_minima?: number;
  profundidad_maxima?: number;

  // Floor type
  tipoFondo?: 'plano' | 'pendiente';
  [key: string]: any; // Allow dynamic access
}

export interface VisualConfig {
  showDimensions: boolean;
  showWater: boolean;
  wireframe: boolean;
}

// ============================================
// QUOTE STATUS & HISTORY
// ============================================

export type QuoteStatus =
  | 'Borrador'
  | 'Enviado'
  | 'Pendiente'
  | 'Aceptado'
  | 'Rechazado'
  | 'En Revisión'
  | 'Cancelado'
  | 'Aceptado Cliente'
  | 'Rechazado Cliente'
  | 'Aprobado';

export type TipoEventoPresupuesto =
  | 'CREACION'
  | 'CAMBIO_ESTADO'
  | 'SOLICITUD_DESCUENTO'
  | 'APROBACION_DESCUENTO'
  | 'RECHAZO_DESCUENTO'
  | 'ACTUALIZACION_DATOS'
  | 'ENVIO_CLIENTE';

export interface HistorialEvento {
  id?: string;
  fecha: any;
  tipo: TipoEventoPresupuesto | string;
  descripcion: string;
  usuarioId?: string;
  usuarioNombre?: string;
  metadata?: Record<string, any>;
}

export interface DiscountLog {
  fecha: any;
  valor: number;
  tipo: '%' | '€';
  motivo: string;
  solicitadoPor?: string;
  aprobadoPor?: string;
  estado?: 'pendiente' | 'aprobado' | 'rechazado';
  // Extended fields used in UI
  usuarioId?: string;
  usuarioNombre?: string;
  accion?: 'Solicitado' | 'Aprobado' | 'Rechazado' | string;
}

export interface GiftSelection {
  productoId: string;
  productId?: string; // Alias for productoId, for backward compatibility
  nombre: string;
  cantidad: number;
  valorUnitario: number;
  comentario?: string;
}

// ============================================
// QUOTE DETAIL LINES
// ============================================

export type LineaDetalleTipo =
  | 'EXCAVACION'
  | 'VASO'
  | 'IMPERMEABILIZACION'
  | 'ESCALERA'
  | 'CLIMATIZACION'
  | 'FILTRACION'
  | 'HIDRAULICA'
  | 'ILUMINACION'
  | 'LIMPIEZA'
  | 'TRATAMIENTO_AGUA'
  | 'EXTRAS'
  | 'RECUBRIMIENTO'
  | 'CORONACION'
  | 'PLAYA'
  | 'JACUZZI'
  | 'CUBIERTA'
  | 'TERRENO'
  | 'CALIDAD'
  | 'DESCUENTO';

export interface LineaDetallePresupuesto {
  concepto: string;
  tipo: LineaDetalleTipo;
  cantidad: number;
  unidad: string; // 'ud', 'm²', 'ml', etc.
  base?: number; // m², ml, etc. (para cálculos)
  precioUnitario: number;
  subtotal: number;
  descripcion?: string;
  metadata?: any; // Información adicional específica del tipo
}

export interface PiscinaPersonalizadaPayload {
  id?: string;
  tipo: 'Personalizada';
  modo?: 'producto_suelto' | 'piscina_completa' | null;
  desgloseCompleto?: boolean;
  forma?: PoolShapeType; // New field
  largo: number;
  ancho: number;
  largo2?: number; // New
  ancho2?: number; // New
  profundidadMin: number;
  profundidadMax: number;
  superficie: number; // m2
  volumen: number; // m3
  perimetro: number; // ml

  // Selected Product IDs (Legacy)
  grupoFiltracionId?: string; // Or separate Pump/Filter IDs
  bombaId?: string;
  filtroId?: string;

  // New Reference Structure
  linea_filtracion?: {
    grupo_id?: string;
    componentes: {
      coleccion: string;
      componente_id: string;
      cantidad: number;
      // UI helpers
      nombre?: string;
      precio_snapshot?: number;
    }[];
  };
  linea_iluminacion?: any; // To be defined strictly later or generic for now
  lineaIluminacion?: LineaIluminacion; // Phase 5: Full lighting line with calculations
  linea_limpieza?: any;

  // Waterproofing & Materials
  impermeabilizacionId?: string; // New: Linked to impermeabilizaciones_tipos
  recubrimientoId: string; // Linked to recubrimientos_precios
  coronacionId: string; // Linked to coronaciones_precios

  extrasIds: string[];

  // Map of ProductID -> VariantID selected
  seleccionVariantes?: { [productId: string]: string };

  // Selected Gifts
  regalos?: GiftSelection[];

  calidad: 'Premium' | 'Estándar' | 'Económica';

  // Quote Type
  tipoPresupuesto?: 'nueva' | 'reforma';

  // Detailed Lines (Optional, for itemized quotes)
  lineasDetalle?: LineaDetallePresupuesto[];

  costes: {
    excavacion?: number; // Excavation cost
    vaso: number; // Structure cost based on config base price
    impermeabilizacion?: number; // Cost of waterproofing
    recubrimiento: number;
    coronacion: number;
    equipamiento: number; // Filter + Pump
    escalera?: number; // Stair cost
    filtracion?: number; // Filtration group cost
    hidraulica?: number; // Hydraulic piping & house run cost
    iluminacion?: number;
    climatizacion?: number;
    limpieza?: number;
    tratamientoAgua?: number;
    playas?: number;
    jacuzzis?: number;
    cubierta?: number;
    terreno?: number;
    subtotalPartidas?: number;
    ajusteCalidad?: number;
    descuento?: number;
    extras: number;
    totalNeto: number;
    iva: number;
    total: number;
  };

  // Phase 10: Discounts & Advanced Status
  descuentoSolicitado?: {
    valor: number;
    tipo: '%' | '€';
    motivo: string;
    usuarioId: string;
    usuarioNombre?: string;
    fecha: any;
  };
  descuentoAprobado?: {
    valor: number;
    tipo: '%' | '€';
    aprobadoPor: string;
    fecha: any;
    motivo?: string;
  };
  historialDescuentos?: DiscountLog[];
  historial?: HistorialEvento[];

  manualesIncluidosIds?: string[]; // IDs of Manuals to attach
  catalogosIncluidosIds?: string[]; // IDs of Catalogs to attach

  imagenProyectoUrl?: string;
  imagenProyectoEtiqueta?: string;

  comentarios: string;
  fecha: any;
  updatedAt?: any;
  usuarioId: string; // Creator (Sales rep)
  clienteNombre?: string;
  clienteEmail?: string;
  clienteTelefono?: string;
  estado: QuoteStatus;
}

// --- Phase 6: Materials, Filtration & Gallery ---

// NEW: Waterproofing Type from impermeabilizaciones_tipos
export interface ImpermeabilizacionTipo {
  id: string;
  tipo: string; // liner, gresite, etc.
  espesor: string;
  grosor_malla: string;
  descripcion: string;
  precio_m2: number;
  durabilidad: string;
  instalacion_dias: number;
  createdAt?: any;
  updatedAt?: any;
}

export interface ImpermeabilizacionBase {
  id: string;
  nombre: string;
  tipo: string;
  descripcion: string;
  espesor: string;
  precio_m2: number;
  orden?: number;
  visible?: boolean;
  activo?: boolean;
}

// --- Materials & Finishes ---

// Categorías de Precio
export interface CategoriaPrecioRecubrimiento {
  id?: string;
  nombre: string; // Básico, Premium, Extra
  precio_ref_m2: number; // Precio de referencia por m²
  descripcion?: string;
  activo?: boolean;
}

export interface CategoriaPrecioCoronacion {
  id?: string;
  nombre: string; // Básico, Premium, Extra
  precio_ref_ml: number; // Precio de referencia por metro lineal
  descripcion?: string;
  activo?: boolean;
}

// Materiales (Tipos)
export interface MaterialRecubrimiento {
  id?: string;
  nombre: string; // Gresite, Liner, Pintura, Porcelánico
  descripcion?: string;
  activo?: boolean;
}

export interface MaterialCoronacion {
  id?: string;
  nombre: string; // Composite, Hormigón, Madera, Piedra
  descripcion?: string;
  activo?: boolean;
}

// Tipos genéricos (para compatibilidad con código existente)
export interface PricingCategory {
  id?: string;
  nombre: string;
  precio: number;
  descripcion?: string;
  tipo: 'recubrimiento' | 'coronacion';
}

export interface MaterialType {
  id?: string;
  nombre: string;
  descripcion?: string;
  tipo: 'recubrimiento' | 'coronacion';
}

export interface Recubrimiento {
  id?: string;
  nombre: string;
  material_id: string; // Referencia a MaterialRecubrimiento
  categoria_id: string; // Referencia a CategoriaPrecioRecubrimiento
  calidad?: string;
  visible: boolean;
  activo?: boolean;
  comentarios?: string;
  imagenes: ProductImage[];
  ancho?: number;
  largo?: number;
  unidadMedida?: string; // 'm²'
  unidad?: 'm2' | 'ml' | string;
  tipoSuperficie?: string; // 'superficie_mojada'
  ordenVisualizacion?: number;

  // Catálogo estructurado (3 gamas + colores 3D)
  familia?: string;
  gama?: 'Básico' | 'Medio' | 'Extra' | string;
  precio?: number;
  colorHex?: string;
  colorSecundarioHex?: string;
  colorJuntaHex?: string;
  aguaTinteHex?: string;
  texturaTipo?: string;
  fabricante?: string;
  serie?: string;
  urlFabricante?: string;

  // Campos legacy (mantener para compatibilidad)
  categoria?: string;
  material?: string;
  precioM2?: number;
}

export interface Coronacion {
  id?: string;
  nombre: string;
  material_id: string; // Referencia a MaterialCoronacion
  categoria_id: string; // Referencia a CategoriaPrecioCoronacion
  calidad?: string;
  visible: boolean;
  activo?: boolean;
  comentarios?: string;
  imagenes: ProductImage[];
  ancho?: number;
  largo?: number;
  grosor?: number;
  unidadMedida?: string; // 'ml'
  unidad?: 'm2' | 'ml' | string;
  tipoPerimetro?: string; // 'perimetro_coronacion'
  ordenVisualizacion?: number;

  // Catálogo estructurado (3 gamas + colores 3D)
  familia?: string;
  gama?: 'Básico' | 'Medio' | 'Extra' | string;
  precio?: number;
  colorHex?: string;
  colorSecundarioHex?: string;
  colorJuntaHex?: string;
  texturaTipo?: string;
  fabricante?: string;
  serie?: string;
  urlFabricante?: string;

  // Campos legacy (mantener para compatibilidad)
  categoria?: string;
  material?: string;
  precioML?: number;
}

// --- Filtration System ---

// Componente individual de filtración (bomba, filtro, skimmer, etc.)
export interface ComponenteFiltracion {
  id?: string;
  nombre: string;
  tipo:
    | 'Filtro'
    | 'Bomba'
    | 'Skimmer'
    | 'Boquilla'
    | 'Desagüe'
    | 'Accesorio'
    | 'Cuadro'
    | 'Iluminación'
    | 'Otro';
  categoria?: string; // 'equipamiento', 'accesorios', etc.
  precio_base: number;
  activo: boolean;
  especificaciones?: {
    potencia?: string; // Para bombas: "0.5cv", "1cv"
    caudal?: string; // Para bombas: "10 m³/h"
    diametro?: string; // Para filtros: "400mm", "500mm"
    material?: string; // "ABS", "Acero inoxidable"
    presion?: string; // Para filtros: "2.5 bar"
    [key: string]: any;
  };
  descripcion?: string;
  imagenes?: ProductImage[];
}

// Componente vinculado a un grupo de filtración
export interface ComponenteGrupo {
  tipo: string; // Tipo de componente
  cantidad: number;
  componente_id?: string; // Nuevo ID preferido
  componenteId?: string; // ID del componente en componentes_filtracion (Legacy)
  visible: boolean;
  recomendado?: boolean;
  componentes: ComponenteGrupo[];
}

export interface ImagenInstalacion {
  id: string;
  url: string;
  tags: string[];
  visible: boolean;
  orden: number;
  comentarios?: string;
  titulo?: string;
}

export interface GaleriaInstalacion {
  id?: string;
  categoria: string; // Piscinas, Salas, etc.
  titulo: string;
  imagenes: ImagenInstalacion[];
  visible: boolean;
  orden: number;
}

// --- Phase 7: Terrain Analysis ---

export interface AnalisisTerreno {
  id?: string;
  clienteId?: string; // Optional if run by sales rep for generic prospect
  direccion: string;
  ubicacion: { lat: number; lng: number };
  imagenes: string[]; // URLs
  videos?: string[]; // URLs

  // AI Results
  tipoSuelo: string; // Arcilla, Arena, Roca, Grava
  pendientes: number; // Degrees approx
  drenaje: string; // Bueno, Regular, Malo
  advertencias: string[]; // "Arbol cercano", "Muro contención", "Acceso difícil"
  areaUtil: number; // m2 approx
  barreras: string[];
  recomendacionIA: string;

  // Admin/Budgeting
  sugerenciaCostesExtra: { concepto: string; valor: number }[];
  visibleEnPresupuesto: boolean;
  fecha: any;
  usuarioId: string;
}

// --- Phase 8: Chatbot ---

export interface ChatMessage {
  id: string;
  role: 'user' | 'model' | 'system'; // model = chatbot
  text: string;
  timestamp: Date;
  isVoice?: boolean;
}

export interface KnowledgeEntry {
  id?: string;
  pregunta: string;
  respuesta: string;
  categoria: string; // Comercial, Técnico, App
  activo: boolean;
  fecha: any;
}

// --- Phase 9: Multimedia & Veo ---

export interface ImagenRender {
  id: string;
  url: string;
  descripcionPrompt: string;
  fechaCreacion: any;
  ratio: '1:1' | '16:9' | '4:3';
  editable: boolean;
  visible: boolean;
}

export interface VideoPromo {
  id: string;
  url: string;
  duracion: number;
  musica: string;
  estiloCamara: string; // orbital, fly-through, cenital
  overlayAnalisis: boolean;
  fechaCreacion: any;
  exportado: boolean;
  visible: boolean;
}

export interface ProyectoMultimedia {
  id?: string; // ID of this media collection doc
  presupuestoId: string; // Link to the quote
  imagenes: ImagenRender[];
  videos: VideoPromo[];
}

// --- Phase 10: Notifications & Resources ---

export interface NotificationPreferences {
  userId: string; // or 'default'
  emailNotifications: boolean;
  types: {
    quotes: boolean; // Presupuestos
    discounts: boolean; // Descuentos
    system: boolean; // Sistema / Admin
    marketing: boolean; // Marketing
  };
}

export interface ManualSection {
  id: string;
  titulo: string;
  contenido: string;
  tipo: 'texto' | 'tip' | 'advertencia' | 'paso';
  imagenUrl?: string;
  orden: number;
}

export interface Manual {
  id?: string;
  titulo: string;
  categoria: string; // Filtración, Limpieza, Mantenimiento, Puesta en Marcha
  descripcion?: string;
  // Legacy simple URL or new structured content
  url?: string;
  secciones?: ManualSection[];
  activo: boolean;
  updatedAt?: any;
}

export interface Catalogo {
  id?: string;
  titulo: string;
  fabricante: string;
  url: string; // PDF URL
  visibleParaClientes: boolean;
  descripcion?: string;
  categoria?: string;
  descargas?: number;
}

// --- Phase H: Business Insights (Think More) ---

export interface PriceOptimization {
  productCategory: string;
  currentAvgPrice: number;
  suggestedAction: 'Increase' | 'Decrease' | 'Hold';
  reasoning: string;
  potentialRevenueImpact: string;
}

export interface SalesPrediction {
  quoteId: string;
  clientName: string;
  closeProbability: number; // 0-100
  keyFactors: string[];
}

export interface Anomaly {
  id: string;
  type: 'Margin' | 'Configuration' | 'Discount';
  description: string;
  severity: 'High' | 'Medium' | 'Low';
}

export interface BusinessInsights {
  optimizations: PriceOptimization[];
  predictions: SalesPrediction[];
  anomalies: Anomaly[];
  summary: string;
  generatedAt: Date;
}

// ============================================
// CONFIGURATION & BUSINESS ENTITIES
// ============================================

export interface DatosEmpresa {
  nombre: string;
  email?: string;
  telefono?: string;
  direccion?: string;
  ciudad?: string;
  codigoPostal?: string;
  cif?: string;
  web?: string;
  logoUrl?: string;
  informacionAdicional?: string;
}

export interface ConfiguracionGeneral {
  iva: number;
  maxDescuento: number;
  precioBaseM2: number;
  precioBaseM3: number;
  moneda?: string;
  idioma?: string;
  proximoNumeroPresupuesto?: number;
  datosEmpresa: DatosEmpresa;
}

export interface Garantia {
  id?: string;
  nombre: string;
  descripcion?: string;
  duracion: {
    cantidad: number;
    unidad: 'meses' | 'años' | 'dias';
  };
  tipo: 'Vaso' | 'Equipamiento' | 'Instalación' | 'Otro';
  activa: boolean;
  precio: number;
  porDefecto?: boolean;
}

export interface MetodoPago {
  id?: string;
  nombre: string;
  descripcion?: string;
  activo: boolean;
  porDefecto?: boolean;
  porcentaje?: number;
  orden?: number;
}

export interface PrecioBaseVaso {
  id?: string;
  rangoMinM3: number;
  rangoMaxM3: number;
  precioGunite: number;
  grosorMuro?: number;
  mallas?: number;
  descripcion?: string;
}

export interface PiscinaEstandar {
  id?: string;
  nombre: string;
  forma: PoolShapeType | string;
  largo: number;
  ancho: number;
  largo2?: number;
  ancho2?: number;
  radio?: number;
  profundidadMin: number;
  profundidadMax: number;
  superficie: number;
  volumen: number;
  perimetro: number;
  imagen?: string;
  imagenes?: ProductImage[];
  precio?: number;
  precioBase?: number;
  precioPrioritario?: number;
  activa?: boolean;
  activo?: boolean; // Alias for activa
  variantesCalidad?: any[];
  comentariosTecnicos?: string;
  descripcion?: string;
  categoria?: string;
}

export * from './types/catalog';
