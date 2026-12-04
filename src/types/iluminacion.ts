// Tipos para el módulo de iluminación de piscinas

export type TipoIluminacion = 'blanco' | 'rgb' | 'flotante';
export type GamaIluminacion = 'economica' | 'media' | 'premium';
export type TipoComponenteIluminacion =
  | 'transformador'
  | 'cable'
  | 'mando'
  | 'controlador_wifi'
  | 'sincronizador'
  | 'protector_diferencial'
  | 'caja_conexiones';

export interface CaracteristicasIluminacion {
  tipo_luz?: 'blanco_frio' | 'blanco_calido' | 'rgb' | 'rgbw';
  control?: 'simple_onoff' | 'dimmer' | 'rgb_basico' | 'rgb_avanzado';
  wifi?: boolean;
  app?: boolean;
  memoria_color?: boolean;
}

export interface SistemaIluminacion {
  id: string;
  tipo: TipoIluminacion;
  gama: GamaIluminacion;
  nombre: string;
  descripcion: string;
  activo: boolean;

  // Especificaciones técnicas
  potencia_w: number;
  cantidad_focos_recomendada_por_50m2?: number;
  temperatura_color_k?: number; // Para blancos
  ip_rating: string;
  voltaje: string;

  // Precio
  precio_por_foco: number;

  // Características
  caracteristicas: CaracteristicasIluminacion;
}

export interface ComponenteAuxiliarIluminacion {
  id: string;
  nombre: string;
  tipo: TipoComponenteIluminacion;
  gama?: GamaIluminacion;
  potencia_w?: number; // Para transformadores
  precio: number;
  precio_por_metro?: number; // Para cable
  aplicable_a: TipoIluminacion[];
  obligatorio: boolean;
  seleccionado_por_defecto?: boolean;
}

export interface ConfiguracionIluminacion {
  id: string;
  mostrar_personalizacion_presupuestos: boolean;
  cantidad_focos_por_superficie_m2: number; // Default 15
  metros_cable_promedio: number; // Default 30
  margen_instalacion_porcentaje: number;
  iva_porcentaje: number;
  componentes_obligatorios: string[];
  componentes_opcionales: string[];
}

// Estructura de línea en presupuesto
export interface LineaIluminacion {
  id: string;
  modo: 'recomendacion_automatica' | 'personalizado';
  piscina_largo_m: number;
  piscina_ancho_m: number;
  piscina_superficie_m2: number;

  focos_led: {
    sistema_id: string;
    tipo: TipoIluminacion;
    gama: GamaIluminacion;
    cantidad_calculada: number;
    cantidad_seleccionada: number;
    potencia_unitaria_w: number;
    precio_por_foco: number;
    subtotal: number;
  };

  componentes_auxiliares: {
    id: string;
    nombre: string;
    precio: number;
    cantidad: number;
    metros?: number; // Para cable
    obligatorio: boolean;
    opcional?: boolean;
    seleccionado?: boolean;
    subtotal: number;
  }[];

  calculos: {
    coste_focos: number;
    coste_auxiliares_obligatorios: number;
    coste_auxiliares_opcionales: number;
    subtotal_componentes: number;
    margen_instalacion_porcentaje: number;
    coste_instalacion: number;
    coste_total_sin_iva: number;
    iva_porcentaje: number;
    iva: number;
    coste_total_con_iva: number;
    consumo_estimado_anual_kwh?: number;
    coste_electricidad_anual?: number;
  };

  fecha_creacion: string;
}
