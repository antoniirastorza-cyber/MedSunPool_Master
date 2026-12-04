import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from './firebase';

// Using the same generic 'recubrimientos_categorias' or 'coronaciones_categorias' based on type logic inside service,
// but since this service was stubbed in context, let's make it robust or remove if not needed.
// MaterialManager uses materialService.ts which handles both.
// If this file exists, it should probably be removed or redirected.
// For now, let's just make sure it points to valid collections if used.

const COLLECTION_NAME = 'materialCategories'; // Deprecated

export interface MaterialCategory {
  id: string;
  nombre: string;
  tipo: 'recubrimiento' | 'coronacion';
  activo: boolean;
  orden: number;
}

export const materialCategoryService = {
  async getCategoriesByType(tipo: 'recubrimiento' | 'coronacion') {
    try {
      // Map to new collection names
      const collectionName =
        tipo === 'recubrimiento' ? 'recubrimientos_categorias' : 'coronaciones_categorias';

      const q = query(
        collection(db, collectionName)
        // Removed where(tipo) because the collection itself defines the type now
      );

      const snapshot = await getDocs(q);

      // Filter and sort client-side
      const categories = snapshot.docs.map(
        doc => ({ id: doc.id, ...(doc.data() as any) }) as MaterialCategory
      );

      return categories.filter(cat => cat.activo).sort((a, b) => (a.orden || 99) - (b.orden || 99));
    } catch (error) {
      console.error('Error fetching material categories:', error);
      return [];
    }
  },
};
