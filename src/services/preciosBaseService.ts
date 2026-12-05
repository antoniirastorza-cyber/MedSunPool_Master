import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  updateDoc,
} from 'firebase/firestore';
import { FIRESTORE_COLLECTIONS } from '../constants/firestore';
import { PrecioBaseVaso } from '../types';
import { db } from './firebase';

const COLLECTION_NAME = FIRESTORE_COLLECTIONS.PRECIOS_BASE_VASO;

export const getPreciosBase = async (): Promise<PrecioBaseVaso[]> => {
  try {
    const q = query(collection(db, COLLECTION_NAME), orderBy('rangoMinM3', 'asc'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(docSnap => {
      const data = docSnap.data() as Record<string, any>;
      return {
        id: docSnap.id,
        rangoMinM3: Number(data.rangoMinM3 ?? 0),
        rangoMaxM3: Number(data.rangoMaxM3 ?? 0),
        precioGunite: Number(data.precioGunite ?? 0),
        grosorMuro: data.grosorMuro !== undefined ? Number(data.grosorMuro) : undefined,
        mallas: data.mallas !== undefined ? Number(data.mallas) : undefined,
        descripcion: data.descripcion ? String(data.descripcion) : undefined,
      };
    });
  } catch (error) {
    console.error('Error fetching precios base:', error);
    return [];
  }
};

export const savePrecioBase = async (precio: Partial<PrecioBaseVaso>): Promise<void> => {
  try {
    if (precio.id) {
      const docRef = doc(db, COLLECTION_NAME, precio.id);
      const { id, ...data } = precio;
      await updateDoc(docRef, data);
    } else {
      await addDoc(collection(db, COLLECTION_NAME), precio);
    }
  } catch (error) {
    console.error('Error saving precio base:', error);
    throw error;
  }
};

export const deletePrecioBase = async (id: string): Promise<void> => {
  try {
    await deleteDoc(doc(db, COLLECTION_NAME, id));
  } catch (error) {
    console.error('Error deleting precio base:', error);
    throw error;
  }
};
