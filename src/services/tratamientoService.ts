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
import { TratamientoAguaItem } from '../types/tratamiento';
import { db } from './firebase';

const COLLECTION = FIRESTORE_COLLECTIONS.TRATAMIENTO_AGUA || 'tratamiento_agua';

export async function getTratamientoAgua(): Promise<TratamientoAguaItem[]> {
  try {
    const snapshot = await getDocs(collection(db, COLLECTION));
    return snapshot.docs.map(doc => ({
      ...doc.data(),
      id: doc.id,
    })) as TratamientoAguaItem[];
  } catch (err) {
    console.error('Error fetching tratamiento agua:', err);
    return [];
  }
}

export async function getTratamientoAguaPorTipo(tipo: string): Promise<TratamientoAguaItem[]> {
  try {
    const q = query(collection(db, COLLECTION), where('tipo', '==', tipo));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({
      ...doc.data(),
      id: doc.id,
    })) as TratamientoAguaItem[];
  } catch (err) {
    console.error(`Error fetching tratamiento agua por tipo ${tipo}:`, err);
    return [];
  }
}

export async function createTratamientoAgua(
  data: Omit<TratamientoAguaItem, 'id'>
): Promise<string> {
  try {
    const docRef = await addDoc(collection(db, COLLECTION), {
      ...data,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (err) {
    console.error('Error creating tratamiento agua:', err);
    throw err;
  }
}

export async function updateTratamientoAgua(
  id: string,
  data: Partial<TratamientoAguaItem>
): Promise<void> {
  try {
    await updateDoc(doc(db, COLLECTION, id), {
      ...data,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    console.error('Error updating tratamiento agua:', err);
    throw err;
  }
}

export async function deleteTratamientoAgua(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, COLLECTION, id));
  } catch (err) {
    console.error('Error deleting tratamiento agua:', err);
    throw err;
  }
}
