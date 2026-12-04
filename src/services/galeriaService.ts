import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  getDocs,
  query,
  where,
} from 'firebase/firestore';
import { db } from './firebase';
import { GaleriaInstalacion } from '../types';
import { FIRESTORE_COLLECTIONS } from '../constants/firestore';

export const getGalerias = async (onlyVisible: boolean = false): Promise<GaleriaInstalacion[]> => {
  try {
    const q = query(collection(db, FIRESTORE_COLLECTIONS.GALERIA_INSTALACIONES));

    const snapshot = await getDocs(q);
    let galleries = snapshot.docs.map(doc => {
      const data = doc.data() as any;
      return {
        id: doc.id,
        ...data,
        imagenes: data.imagenes || [],
      } as GaleriaInstalacion;
    });

    if (onlyVisible) {
      galleries = galleries.filter(g => g.visible);
    }

    return galleries.sort((a, b) => a.orden - b.orden);
  } catch (e) {
    console.error('Error fetching galleries', e);
    return [];
  }
};

export const saveGaleria = async (galeria: GaleriaInstalacion): Promise<void> => {
  const data = { ...galeria, imagenes: galeria.imagenes || [] };
  if (galeria.id) {
    const ref = doc(db, FIRESTORE_COLLECTIONS.GALERIA_INSTALACIONES, galeria.id);
    const { id, ...updateData } = data;
    await updateDoc(ref, updateData);
  } else {
    await addDoc(collection(db, FIRESTORE_COLLECTIONS.GALERIA_INSTALACIONES), data);
  }
};

export const deleteGaleria = async (id: string): Promise<void> => {
  await deleteDoc(doc(db, FIRESTORE_COLLECTIONS.GALERIA_INSTALACIONES, id));
};
