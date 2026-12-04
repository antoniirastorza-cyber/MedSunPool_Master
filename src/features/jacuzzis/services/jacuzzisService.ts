import { addDoc, collection, deleteDoc, doc, getDocs, updateDoc } from 'firebase/firestore';
import { FIRESTORE_COLLECTIONS } from '../../../constants/firestore';
import { db } from '../../../services/firebase';
import { Jacuzzi } from '../../../types/jacuzzis';

const COLLECTION_NAME = FIRESTORE_COLLECTIONS.JACUZZIS;

export const getJacuzzis = async (): Promise<Jacuzzi[]> => {
  try {
    const querySnapshot = await getDocs(collection(db, COLLECTION_NAME));
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
    })) as Jacuzzi[];
  } catch (error) {
    console.error('Error fetching jacuzzis:', error);
    throw error;
  }
};

export const saveJacuzzi = async (jacuzzi: Jacuzzi): Promise<void> => {
  try {
    if (jacuzzi.id) {
      const docRef = doc(db, COLLECTION_NAME, jacuzzi.id);
      const { id, ...data } = jacuzzi;
      await updateDoc(docRef, data);
    } else {
      await addDoc(collection(db, COLLECTION_NAME), jacuzzi);
    }
  } catch (error) {
    console.error('Error saving jacuzzi:', error);
    throw error;
  }
};

export const deleteJacuzzi = async (id: string): Promise<void> => {
  try {
    await deleteDoc(doc(db, COLLECTION_NAME, id));
  } catch (error) {
    console.error('Error deleting jacuzzi:', error);
    throw error;
  }
};
