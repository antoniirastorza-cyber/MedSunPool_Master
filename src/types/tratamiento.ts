export interface TratamientoAguaEspecificaciones {
  volumen_piscina_minimo?: number | null;
  volumen_piscina_maximo?: number | null;
  [key: string]: any; // Campos dinámicos según tipo
}

export interface TratamientoAguaItem {
  id: string;
  nombre: string;
  tipo:
    | 'electrolisis'
    | 'regulador_ph'
    | 'regulador_nivel'
    | 'flotador'
    | 'testador'
    | 'uv'
    | 'dosificador'
    | 'quimico'
    | 'test'
    | string;
  descripcion?: string;
  precio: number;
  imagen?: string;
  activo: boolean;
  volumenMin?: number;
  volumenMax?: number;
  especificaciones: TratamientoAguaEspecificaciones;
  createdAt?: any;
  updatedAt?: any;
}

export interface EquipamientoExtraItem {
  id: string;
  nombre: string;
  tipo: 'manta_termica' | 'aislamiento' | 'escalera' | string;
  descripcion?: string;
  precio: number;
  imagen?: string;
  activo: boolean;
  especificaciones?: Record<string, any>;
  createdAt?: any;
  updatedAt?: any;
}

export interface OtrosAccesoriosItem {
  id: string;
  nombre: string;
  tipo: 'desague' | 'valvula' | 'toma_limpiafondos' | string;
  descripcion?: string;
  precio: number;
  imagen?: string;
  activo: boolean;
  especificaciones?: Record<string, any>;
  createdAt?: any;
  updatedAt?: any;
}
