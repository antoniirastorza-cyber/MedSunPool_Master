import {
  collection,
  addDoc,
  updateDoc,
  doc,
  getDocs,
  query,
  orderBy,
  serverTimestamp,
  limit,
} from 'firebase/firestore';
import { db } from './firebase';
import { AnalisisTerreno } from '../types';
import { FIRESTORE_COLLECTIONS } from '../constants/firestore';

export const saveAnalysis = async (analysis: AnalisisTerreno): Promise<string> => {
  try {
    const data = {
      ...analysis,
      fecha: serverTimestamp(),
    };

    if (analysis.id) {
      const ref = doc(db, FIRESTORE_COLLECTIONS.ANALISIS_TERRENO, analysis.id);
      const { id, ...updateData } = data;
      await updateDoc(ref, updateData);
      return analysis.id;
    } else {
      const docRef = await addDoc(collection(db, FIRESTORE_COLLECTIONS.ANALISIS_TERRENO), data);
      return docRef.id;
    }
  } catch (error) {
    console.error('Error saving terrain analysis:', error);
    throw error;
  }
};

export const getAnalysisHistory = async (limitResults: number = 10): Promise<AnalisisTerreno[]> => {
  try {
    const q = query(
      collection(db, FIRESTORE_COLLECTIONS.ANALISIS_TERRENO),
      orderBy('fecha', 'desc'),
      limit(limitResults)
    );

    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => {
      const data = doc.data() as any;
      return {
        id: doc.id,
        ...data,
        advertencias: data.advertencias || [],
        barreras: data.barreras || [],
        sugerenciaCostesExtra: data.sugerenciaCostesExtra || [],
      } as AnalisisTerreno;
    });
  } catch (error) {
    console.error('Error fetching history:', error);
    return [];
  }
};

export const updateAnalysisVisibility = async (id: string, visible: boolean): Promise<void> => {
  const ref = doc(db, FIRESTORE_COLLECTIONS.ANALISIS_TERRENO, id);
  await updateDoc(ref, { visibleEnPresupuesto: visible });
};
