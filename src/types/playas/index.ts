export interface Playa {
  id?: string;
  nombre: string;
  tipo: 'progresiva' | 'solarium' | 'tumbonas' | 'interactiva' | 'otro';
  descripcion: string;
  precio_m2: number;
  imagen_url?: string;
  activo: boolean;
}
