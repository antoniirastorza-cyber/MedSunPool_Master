import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { FIRESTORE_COLLECTIONS } from '../constants/firestore';
import { PiscinaEstandar } from '../types';
import { db } from './firebase';

export const getPiscinas = async (onlyActive: boolean = false): Promise<PiscinaEstandar[]> => {
  try {
    console.log('[getPiscinas] Fetching from:', FIRESTORE_COLLECTIONS.PISCINAS_ESTANDAR);
    console.log('[getPiscinas] onlyActive:', onlyActive);

    let q;
    if (onlyActive) {
      // CORRECCIÓN: Firestore tiene el campo 'active', no 'activo'.
      // Filtramos por 'active' == true para que coincida con los datos reales.
      q = query(
        collection(db, FIRESTORE_COLLECTIONS.PISCINAS_ESTANDAR),
        where('active', '==', true)
      );
    } else {
      q = query(collection(db, FIRESTORE_COLLECTIONS.PISCINAS_ESTANDAR));
    }

    const snapshot = await getDocs(q);
    console.log('[getPiscinas] Found', snapshot.size, 'documents');

    const piscinas = snapshot.docs.map(doc => {
      const data = doc.data() as any;

      // Normalización de datos (inglés/español)
      const isActive =
        data.activo !== undefined ? data.activo : data.active !== undefined ? data.active : true;

      return {
        id: doc.id,
        ...data,
        // Unificamos en la propiedad 'activo' para el frontend
        activo: isActive,
        // Mantenemos propiedad 'active' por si se guarda de vuelta tal cual
        active: isActive,

        nombre: data.nombre || data.name || 'Piscina Estándar',
        forma: data.forma || 'rectangular',

        volumen: Number(data.volumen) || 0,
        superficie: Number(data.superficie) || 0,

        largo: Number(data.largo) || 0,
        ancho: Number(data.ancho) || 0,
        largo2: Number(data.largo2) || 0,
        ancho2: Number(data.ancho2) || 0,

        precioBase: Number(data.precioBase) || 0,
        precioPrioritario: Number(data.precioPrioritario) || 0,

        imagenes: data.imagenes || [],
        variantesCalidad: data.variantesCalidad || [],
        garantiasIncluidas: data.garantiasIncluidas || [],
      } as PiscinaEstandar;
    });

    console.log('[getPiscinas] Returning', piscinas.length, 'piscinas');
    return piscinas;
  } catch (error) {
    console.error('[getPiscinas] Error fetching pools:', error);
    throw error;
  }
};

export const savePiscina = async (piscina: PiscinaEstandar): Promise<void> => {
  try {
    // Al guardar, aseguramos que se guarden ambos campos o estandarizamos
    const data = {
      ...piscina,
      activo: piscina.activo,
      active: piscina.activo, // Guardamos también en inglés para mantener consistencia con datos viejos

      forma: piscina.forma || 'rectangular',

      largo: Number(piscina.largo) || 0,
      ancho: Number(piscina.ancho) || 0,
      largo2: Number(piscina.largo2) || 0,
      ancho2: Number(piscina.ancho2) || 0,

      volumen: Number(piscina.volumen) || 0,
      superficie: Number(piscina.superficie) || 0,

      precioBase: Number(piscina.precioBase) || 0,
      precioPrioritario: Number(piscina.precioPrioritario) || 0,

      updatedAt: serverTimestamp(),
    };

    if (piscina.id) {
      const ref = doc(db, FIRESTORE_COLLECTIONS.PISCINAS_ESTANDAR, piscina.id);
      const { id, ...updateData } = data;
      await updateDoc(ref, updateData);
    } else {
      const docData = {
        ...data,
        createdAt: serverTimestamp(),
      };
      await addDoc(collection(db, FIRESTORE_COLLECTIONS.PISCINAS_ESTANDAR), docData);
    }
  } catch (error) {
    console.error('Error saving pool:', error);
    throw error;
  }
};

export const deletePiscina = async (id: string): Promise<void> => {
  try {
    await deleteDoc(doc(db, FIRESTORE_COLLECTIONS.PISCINAS_ESTANDAR, id));
  } catch (error) {
    console.error('Error deleting pool:', error);
    throw error;
  }
};
