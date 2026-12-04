export type GamaClimatizacion = 'economica' | 'media' | 'premium';
export type TipoSistemaClimatizacion = 'bomba_calor' | 'paneles_solares' | 'hibrido';

// 1.1 Colección: climatizacion_sistemas
export interface SistemaClimatizacion {
  id: string;
  tipo: TipoSistemaClimatizacion;
  gama: GamaClimatizacion;
  nombre: string;
  descripcion: string;
  activo: boolean;

  // Rangos de aplicabilidad
  rango_potencia_kw?: {
    minimo: number;
    maximo: number;
  };
  volumenes_recomendados_m3: {
    minimo: number;
    maximo: number;
  };

  // Precios Base (para cálculo genérico)
  precio_base_por_kw?: number; // Para Bomba Calor
  precio_base_por_m2?: number; // Para Paneles Solares

  // Specs Técnicas Genéricas
  temperatura_minima_funcionamiento?: number;
  cop_promedio?: number;
  consumo_estimado_anual_kwh?: Record<string, number>; // "volumen_20m3": 800
}

// 1.2 Colección: climatizacion_modelos (Modelos reales proveedores)
export interface ModeloClimatizacion {
  id: string;
  sistema_id: string; // Link a la categoría/sistema genérico
  marca: string;
  modelo: string;

  potencia_kw?: number; // Para BC
  superficie_m2?: number; // Para Solar

  precio_actual: number;
  tipo: TipoSistemaClimatizacion;
  gama: GamaClimatizacion;

  especificaciones?: {
    cop?: number;
    temperatura_minima?: number;
    consumo_kw?: number;
    volumen_ideal_m3?: string;
  };
  activo: boolean;
}

// 1.3 Colección: climatizacion_componentes_auxiliares
export interface ComponenteAuxiliarClimatizacion {
  id: string;
  nombre: string;
  tipo:
    | 'bomba_filtracion'
    | 'valvula_selectora'
    | 'valvula_antirretorno'
    | 'termostato'
    | 'tuberias'
    | 'manta_termica'
    | 'aislamiento_tuberias'
    | 'otro';
  precio: number;
  aplicable_a: TipoSistemaClimatizacion[]; // ['bomba_calor', 'hibrido']
  gama?: GamaClimatizacion;
  especificaciones?: any;
  opcional: boolean; // Si es true, el usuario puede desmarcarlo
  seleccionado_por_defecto: boolean;
}

// 1.4 Colección: configuracion_climatizacion
export interface ConfiguracionClimatizacion {
  id: string; // 'configuracion_general'
  mostrar_personalizacion_presupuestos: boolean;
  incluir_mantenimiento_opcional: boolean;
  modo_predefinido_por_defecto: boolean;

  margen_instalacion_porcentaje: number; // e.g. 25
  iva_porcentaje: number; // e.g. 21
  precio_electricidad_kwh: number; // e.g. 0.30

  componentes_auxiliares_obligatorios: string[]; // IDs o Tipos
  componentes_auxiliares_opcionales: string[];
}

// ESTRUCTURA LINEA PRESUPUESTO
export interface LineaClimatizacion {
  id: string;
  tipo_sistema: TipoSistemaClimatizacion;
  modo: 'recomendacion_automatica' | 'personalizado';

  volumen_piscina_m3: number;
  temperatura_deseada: number;

  // Detalles Bomba Calor
  bomba_calor?: {
    sistema_id: string; // 'bomba_calor_media'
    potencia_calculada_kw: number;
    potencia_seleccionada_kw: number;
    gama: GamaClimatizacion;
    precio_unitario: number; // Precio base calculado o modelo específico
    cantidad: number;
    subtotal: number;
  };

  // Detalles Paneles Solares
  paneles_solares?: {
    sistema_id: string;
    superficie_calculada_m2: number;
    superficie_seleccionada_m2: number;
    gama: GamaClimatizacion;
    precio_por_m2: number;
    cantidad: number; // m2 totales
    subtotal: number;
  };

  // Componentes
  componentes_auxiliares: Array<{
    id: string;
    nombre: string;
    precio: number;
    cantidad: number;
    subtotal: number;
    opcional: boolean;
  }>;

  // Totales Objeto de Cálculo
  calculos: {
    coste_componentes: number;
    margen_instalacion_porcentaje: number;
    coste_instalacion: number;
    coste_total_sin_iva: number;
    iva_porcentaje: number;
    iva: number;
    coste_total_con_iva: number;

    coste_anual_estimado?: {
      incluir: boolean;
      bomba_calor_kwh_anual?: number;
      coste_electricidad?: number;
      texto: string;
    };
  };

  // Metadata
  fecha_creacion: string;
  notas?: string;
}
