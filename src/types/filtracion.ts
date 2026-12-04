export interface ComponenteFiltracion {
  id: string;
  nombre: string;
  tipo: string; // 'Bomba', 'Filtro', 'Skimmer' etc.
  categoria?: string;
  coleccion?: string; // Indicar colección de origen (e.g. 'equipamiento_basico')
  precio_base: number;
  precio?: number; // Compatibilidad
  activo: boolean;
  especificaciones?: any;
  descripcion?: string;
  imagenes?: string[] | any;
  [key: string]: any;
}

export interface ComponenteGrupo {
  tipo: string;
  cantidad: number;
  componente_id: string; // ID preferido
  componenteId?: string; // Legacy
  productoId?: string; // Legacy
  id?: string; // Legacy
  coleccion?: string; // Colección donde buscar el componente
  obligatorio?: boolean;
}

export interface GrupoFiltracion {
  id: string;
  nombre: string;
  numero?: string;
  referencia?: string;
  descripcion?: string;
  precio: number;
  precio_base?: number; // Compatibilidad
  volumenMin: number;
  volumenMax: number;
  visible: boolean;
  activo?: boolean; // Compatibilidad
  recomendado: boolean;
  componentes: ComponenteGrupo[];
  rango_volumen?: {
    minimo: number;
    maximo: number;
  };
}
