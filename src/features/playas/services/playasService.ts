import { addDoc, collection, deleteDoc, doc, getDocs, updateDoc } from 'firebase/firestore';
import { FIRESTORE_COLLECTIONS } from '../../../constants/firestore';
import { db } from '../../../services/firebase';
import { Playa } from '../../../types/playas';

const COLLECTION_NAME = FIRESTORE_COLLECTIONS.PLAYAS;

export const getPlayas = async (): Promise<Playa[]> => {
  try {
    const querySnapshot = await getDocs(collection(db, COLLECTION_NAME));
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
    })) as Playa[];
  } catch (error) {
    console.error('Error fetching playas:', error);
    throw error;
  }
};

export const savePlaya = async (playa: Playa): Promise<void> => {
  try {
    if (playa.id) {
      const docRef = doc(db, COLLECTION_NAME, playa.id);
      const { id, ...data } = playa;
      await updateDoc(docRef, data);
    } else {
      await addDoc(collection(db, COLLECTION_NAME), playa);
    }
  } catch (error) {
    console.error('Error saving playa:', error);
    throw error;
  }
};

export const deletePlaya = async (id: string): Promise<void> => {
  try {
    await deleteDoc(doc(db, COLLECTION_NAME, id));
  } catch (error) {
    console.error('Error deleting playa:', error);
    throw error;
  }
};
