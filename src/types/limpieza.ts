// ============================================================
// TIPOS PARA MÓDULO DE LIMPIEZA Y ROBOTS AUTOMÁTICOS
// ============================================================

// --- ENUMS Y TIPOS BASE ---

export type GamaLimpieza = 'economica' | 'media' | 'premium';

export type TipoRobot = 'con_cable_hidraulico' | 'con_cable_electrico' | 'bateria';

export type ZonaLimpieza = 'fondo' | 'paredes' | 'linea_flotacion';

export type TipoComponente = 'herramienta_manual' | 'quimico' | 'dosificador' | 'test';

// --- SISTEMA TRADICIONAL (obligatorio) ---

export interface SistemaTradicional {
  id: string;
  nombre: string;
  descripcion: string;
  componentes_incluidos: string[];
  precio_total: number;
  aplicable_a_todos: boolean;
  obligatorio: boolean;
  activo: boolean;
}

// --- ROBOT LIMPIADOR ---

export interface CaracteristicasRobot {
  con_cable: boolean;
  cable_hidraulico: boolean;
  wifi: boolean;
  app: boolean;
  cepillo_doble: boolean;
  filtro_ultrafino: boolean;
}

export interface RobotLimpiador {
  id: string;
  nombre: string;
  tipo: TipoRobot;
  gama: GamaLimpieza;
  volumen_maximo_m3: number;
  tiempo_ciclo_horas: number;
  limpia: ZonaLimpieza[];
  acceso_filtro: string;
  caracteristicas: CaracteristicasRobot;
  precio: number;
  mantenimiento_anual_estimado: number;
  consumo_electrico_w: number;
  activo: boolean;
}

// --- COMPONENTE AUXILIAR ---

export interface ComponenteAuxiliarLimpieza {
  id: string;
  nombre: string;
  tipo: TipoComponente;
  precio: number;
  aplicable_a: string[];
  opcional: boolean;
  seleccionado_por_defecto: boolean;
  activo: boolean;
}

// --- CONFIGURACIÓN GLOBAL ---

export interface ConfiguracionLimpieza {
  id: string;
  mostrar_personalizacion_presupuestos: boolean;
  incluir_sistema_basico_obligatorio: boolean;
  mostrar_robots_opcionales: boolean;
  recomendacion_automatica_habilitada: boolean;
  componentes_manual_obligatorios: string[];
  margen_instalacion_robot_porcentaje: number;
  iva_porcentaje: number;
  coste_quimicos_anual_estimado: number;
}

// --- LÍNEA DE PRESUPUESTO ---

export interface SistemaBasicoLinea {
  id: string;
  nombre: string;
  obligatorio: boolean;
  precio: number;
  descripcion: string;
  subtotal: number;
}

export interface RobotLinea {
  id: string;
  nombre: string;
  tipo: TipoRobot;
  gama: GamaLimpieza;
  volumen_maximo: number;
  tiempo_ciclo: string;
  limpia: ZonaLimpieza[];
  caracteristicas: CaracteristicasRobot;
  precio: number;
  seleccionado: boolean;
  subtotal: number;
}

export interface ComponenteAuxiliarLinea {
  id: string;
  nombre: string;
  precio: number;
  cantidad: number;
  opcional: boolean;
  seleccionado: boolean;
  subtotal: number;
}

export interface CalculosLimpieza {
  coste_sistema_basico: number;
  coste_robot: number;
  coste_componentes_auxiliares: number;
  coste_total_componentes: number;
  margen_instalacion_robot_porcentaje: number;
  coste_instalacion_robot: number;
  coste_mano_obra_total: number;
  coste_total_sin_iva: number;
  iva_porcentaje: number;
  iva: number;
  coste_total_con_iva: number;
  mantenimiento_anual_estimado: number;
  coste_quimicos_anual: number;
  coste_electricidad_robot_anual: number;
  coste_total_mantenimiento_anual: number;
}

export interface LineaLimpieza {
  id: string;
  modo: 'recomendacion_automatica' | 'personalizacion_manual';
  volumen_piscina_m3: number;
  gama_usuario: GamaLimpieza;
  sistema_basico: SistemaBasicoLinea;
  robot_limpiador: RobotLinea | null;
  componentes_auxiliares: ComponenteAuxiliarLinea[];
  calculos: CalculosLimpieza;
}

// --- VALIDACIÓN ---

export interface ValidacionRobot {
  valido: boolean;
  mensaje: string;
}
