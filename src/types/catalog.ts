export type CatalogItemType =
  | 'piscina'
  | 'recubrimiento'
  | 'coronacion'
  | 'grupo_filtracion'
  | 'producto'
  | 'iluminacion'
  | 'climatizacion'
  | 'escalera'
  | 'cubierta'
  | 'sistema_limpieza'
  | 'accesorio'
  | 'equipamiento_basico'
  | 'equipamiento_extra'
  | 'otro';

export interface UnifiedCatalogItem {
  id: string;
  nombre: string;
  descripcion?: string;
  precio: number;
  unidad: string;
  categoria_id: string; // ID de la colección maestra o slug de categoría
  categoria_nombre?: string;
  tipo: CatalogItemType;
  visible: boolean;
  createdAt?: any;
  updatedAt?: any;
  [key: string]: any;
}

export interface CatalogFilters {
  tipo?: CatalogItemType;
  categoria_id?: string;
  categoria_nombre?: string;
  precio_min?: number;
  precio_max?: number;
  visible?: boolean;
}
