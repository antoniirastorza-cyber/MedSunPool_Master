import { collection, getDocs } from 'firebase/firestore';
import { FIRESTORE_COLLECTIONS } from '../constants/firestore';
import { db } from './firebase';

export interface CubiertaCatalogo {
  id: string;
  nombre: string;
  tipo: string;
  descripcion: string;
  precio: number;
  unidad: string;
  imagenUrl?: string;
  activo: boolean;
}

export const getCubiertas = async (onlyActive: boolean = true): Promise<CubiertaCatalogo[]> => {
  try {
    const snapshot = await getDocs(collection(db, FIRESTORE_COLLECTIONS.CUBIERTAS));
    const items = snapshot.docs.map(docSnap => {
      const data = docSnap.data() as Record<string, any>;
      const isActive = data.activo ?? data.active ?? data.visible ?? true;
      const rawPrice =
        data.precio ??
        data.price ??
        data.precio_m2 ??
        data.precioM2 ??
        data.precio_base ??
        0;
      const firstImage =
        data.imagen_url ||
        data.imagenUrl ||
        data.imagen ||
        data.image ||
        (Array.isArray(data.imagenes) && data.imagenes[0]?.url) ||
        undefined;

      return {
        id: docSnap.id,
        nombre: data.nombre || data.name || 'Cubierta sin nombre',
        tipo: String(data.tipo || data.subcategoria || data.categoria || 'cubierta'),
        descripcion: data.descripcion || data.description || '',
        precio: Number(rawPrice) || 0,
        unidad: String(data.unidad || data.unidadMedida || 'ud'),
        imagenUrl: firstImage,
        activo: Boolean(isActive),
      };
    });

    return onlyActive ? items.filter(item => item.activo) : items;
  } catch (error) {
    console.error('Error fetching cubiertas:', error);
    throw error;
  }
};
