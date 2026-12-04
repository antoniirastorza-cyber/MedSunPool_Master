export interface Jacuzzi {
  id?: string;
  nombre: string;
  tipo: 'burbuja' | 'chorros' | 'cascada' | 'hidromasaje' | 'otro';
  personas: number;
  precio_unidad: number;
  descripcion: string;
  imagen_url?: string;
  activo: boolean;
}
