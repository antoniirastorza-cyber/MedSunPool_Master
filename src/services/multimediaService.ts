import { collection, addDoc, updateDoc, doc, getDocs, query, where } from 'firebase/firestore';
import { db } from './firebase';
import { ProyectoMultimedia } from '../types';
import { FIRESTORE_COLLECTIONS } from '../constants/firestore';

export const getProjectMedia = async (
  presupuestoId: string
): Promise<ProyectoMultimedia | null> => {
  try {
    const q = query(
      collection(db, FIRESTORE_COLLECTIONS.MULTIMEDIA_PROYECTOS),
      where('presupuestoId', '==', presupuestoId)
    );
    const snapshot = await getDocs(q);

    if (!snapshot.empty) {
      const docData = snapshot.docs[0].data() as any;
      return {
        id: snapshot.docs[0].id,
        ...docData,
        imagenes: docData.imagenes || [],
        videos: docData.videos || [],
      } as ProyectoMultimedia;
    }
    return null;
  } catch (error) {
    console.error('Error fetching project media:', error);
    return null;
  }
};

export const saveProjectMedia = async (media: ProyectoMultimedia): Promise<void> => {
  try {
    const data = {
      ...media,
      imagenes: media.imagenes || [],
      videos: media.videos || [],
    };

    if (media.id) {
      const ref = doc(db, FIRESTORE_COLLECTIONS.MULTIMEDIA_PROYECTOS, media.id);
      const { id, ...updateData } = data;
      await updateDoc(ref, updateData);
    } else {
      await addDoc(collection(db, FIRESTORE_COLLECTIONS.MULTIMEDIA_PROYECTOS), data);
    }
  } catch (error) {
    console.error('Error saving project media:', error);
    throw error;
  }
};

export const initProjectMedia = async (presupuestoId: string): Promise<ProyectoMultimedia> => {
  const newMedia: ProyectoMultimedia = {
    presupuestoId,
    imagenes: [],
    videos: [],
  };
  const docRef = await addDoc(collection(db, FIRESTORE_COLLECTIONS.MULTIMEDIA_PROYECTOS), newMedia);
  return { ...newMedia, id: docRef.id };
};
