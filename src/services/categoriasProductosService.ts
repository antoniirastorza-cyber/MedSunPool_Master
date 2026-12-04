import { collection, getDocs, query } from 'firebase/firestore';
import { FIRESTORE_COLLECTIONS } from '../constants/firestore';
import { Category } from '../types';
import { db } from './firebase';

export const getCategories = async (onlyActive = true): Promise<Category[]> => {
  try {
    const q = query(collection(db, FIRESTORE_COLLECTIONS.CATEGORIAS_PRODUCTOS));
    const snap = await getDocs(q);

    let categories = snap.docs.map(doc => {
      const data = doc.data() as any;
      return {
        id: doc.id,
        name: data.name || data.nombre || 'Sin Nombre',
        description: data.description || data.descripcion || '',
        icon: data.icon,
        order: typeof data.order === 'number' ? data.order : 99,
        active: data.active !== undefined ? data.active : true,
      } as Category;
    });

    if (onlyActive) {
      categories = categories.filter(c => c.active);
    }

    return categories.sort((a, b) => a.order - b.order);
  } catch (error) {
    console.error('Error fetching categories:', error);
    return [];
  }
};
