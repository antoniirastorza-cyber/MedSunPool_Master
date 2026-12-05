import { collection, getDocs } from 'firebase/firestore';
import { FIRESTORE_COLLECTIONS } from '../constants/firestore';
import { ImpermeabilizacionBase, ImpermeabilizacionTipo } from '../types';
import { db } from './firebase';

export interface ImpermeabilizacionesCatalogo {
  bases: ImpermeabilizacionBase[];
  sistemas: ImpermeabilizacionTipo[];
  mallas: ImpermeabilizacionTipo[];
}

export const getImpermeabilizacionesBase = async (
  onlyActive: boolean = true
): Promise<ImpermeabilizacionBase[]> => {
  try {
    const snapshot = await getDocs(collection(db, FIRESTORE_COLLECTIONS.IMPERMEABILIZACIONES));
    const items = snapshot.docs.map(docSnap => {
      const data = docSnap.data() as Record<string, any>;
      return {
        id: data.id || docSnap.id,
        nombre: String(data.nombre || 'Impermeabilización'),
        tipo: String(data.tipo || 'pvc'),
        descripcion: String(data.descripcion || ''),
        espesor: String(data.espesor || ''),
        precio_m2: Number(data.precio_m2 ?? 0),
        orden: data.orden !== undefined ? Number(data.orden) : 999,
        visible: data.visible !== undefined ? Boolean(data.visible) : true,
        activo: data.activo !== undefined ? Boolean(data.activo) : true,
      };
    });

    const filtered = onlyActive
      ? items.filter(item => item.activo !== false && item.visible !== false)
      : items;

    return filtered.sort((a, b) => (a.orden ?? 999) - (b.orden ?? 999));
  } catch (error) {
    console.error('Error fetching impermeabilizaciones base:', error);
    throw error;
  }
};

export const getImpermeabilizacionesTipos = async (): Promise<ImpermeabilizacionTipo[]> => {
  try {
    const snapshot = await getDocs(
      collection(db, FIRESTORE_COLLECTIONS.IMPERMEABILIZACIONES_TIPOS)
    );
    return snapshot.docs.map(docSnap => {
      const data = docSnap.data() as Record<string, any>;
      return {
        id: data.id || docSnap.id,
        tipo: String(data.tipo || ''),
        espesor: String(data.espesor || ''),
        grosor_malla: String(data.grosor_malla || 'N/A'),
        descripcion: String(data.descripcion || ''),
        precio_m2: Number(data.precio_m2 ?? 0),
        durabilidad: String(data.durabilidad || ''),
        instalacion_dias: Number(data.instalacion_dias ?? 0),
        createdAt: data.createdAt,
        updatedAt: data.updatedAt,
      };
    });
  } catch (error) {
    console.error('Error fetching impermeabilizaciones_tipos:', error);
    throw error;
  }
};

export const sistemaIncluyeMalla = (item: ImpermeabilizacionTipo): boolean => {
  const val = (item.grosor_malla || '').trim().toLowerCase();
  if (!val || val === 'n/a' || val === 'ninguna' || val === 'no' || val === '-') {
    return false;
  }
  return val.includes('con ') || val.includes('malla') || val.includes('fibra');
};

export const getImpermeabilizacionesCatalogo = async (): Promise<ImpermeabilizacionesCatalogo> => {
  const [bases, tipos] = await Promise.all([
    getImpermeabilizacionesBase(true),
    getImpermeabilizacionesTipos(),
  ]);

  return {
    bases,
    sistemas: tipos.filter(t => t.tipo !== 'malla'),
    mallas: tipos.filter(t => t.tipo === 'malla'),
  };
};
