import {
  collection,
  getDocs,
  query,
  where,
  addDoc,
  doc,
  deleteDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from './firebase';
import { getProducts } from './productosService';
import { getConfig, getGarantias } from './configuracionService';
import { KnowledgeEntry } from '../types';
import { FIRESTORE_COLLECTIONS } from '../constants/firestore';

export const buildSystemContext = async (): Promise<string> => {
  try {
    const config = await getConfig();
    const garantias = await getGarantias();
    const products = await getProducts(true);
    const productSummary = products
      .map(
        p =>
          `- ${p.nombre} (${p.categoria}): ${p.precioBase}€ (${p.metodoCalculo}). ${p.stockActual > 0 ? 'En stock' : 'Consultar stock'}.`
      )
      .join('\n');

    let kbEntries = '';
    try {
      const q = query(
        collection(db, FIRESTORE_COLLECTIONS.BASE_CONOCIMIENTO),
        where('activo', '==', true)
      );
      const kbSnap = await getDocs(q);
      kbEntries = kbSnap.docs
        .map(doc => {
          const data = doc.data() as any;
          return `P: ${data.pregunta}\nR: ${data.respuesta}`;
        })
        .join('\n\n');
    } catch (e) {
      console.warn('KB fetch failed', e);
    }

    return `
      Eres el asistente virtual experto de MedSunPool.
      DATOS EMPRESA: ${config?.datosEmpresa?.nombre} (${config?.datosEmpresa?.email}).
      GARANTÍAS:
      ${garantias.map(g => `- ${g.nombre}: ${g.duracion.cantidad} ${g.duracion.unidad}`).join('\n')}
      CATÁLOGO:
      ${productSummary}
      FAQ:
      ${kbEntries}
    `;
  } catch (error) {
    console.error('Error building context:', error);
    return 'Eres un asistente de piscinas. Consulta con un humano.';
  }
};

export const getKnowledgeEntries = async (): Promise<KnowledgeEntry[]> => {
  try {
    const snapshot = await getDocs(collection(db, FIRESTORE_COLLECTIONS.BASE_CONOCIMIENTO));
    return snapshot.docs.map(doc => ({ id: doc.id, ...(doc.data() as any) }) as KnowledgeEntry);
  } catch (e) {
    console.error('Error fetching KB', e);
    return [];
  }
};

export const saveKnowledgeEntry = async (entry: KnowledgeEntry): Promise<void> => {
  const data = { ...entry, fecha: serverTimestamp() };
  await addDoc(collection(db, FIRESTORE_COLLECTIONS.BASE_CONOCIMIENTO), data);
};

export const deleteKnowledgeEntry = async (id: string): Promise<void> => {
  await deleteDoc(doc(db, FIRESTORE_COLLECTIONS.BASE_CONOCIMIENTO, id));
};
