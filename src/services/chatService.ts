import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { FIRESTORE_COLLECTIONS } from '../constants/firestore';
import { KnowledgeEntry } from '../types';
import { getConfig, getGarantias } from './configuracionService';
import { db } from './firebase';
import { getProducts } from './productosService';

const KB_COLLECTION = FIRESTORE_COLLECTIONS.BASE_CONOCIMIENTO;

/**
 * Builds a context string for the AI by fetching relevant data from Firestore.
 */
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
      const q = query(collection(db, KB_COLLECTION), where('activo', '==', true));
      const kbSnap = await getDocs(q);
      kbEntries = kbSnap.docs
        .map(doc => {
          const data = doc.data() as any;
          return `P: ${data.pregunta}\nR: ${data.respuesta}`;
        })
        .join('\n\n');
    } catch (e) {
      console.warn('KB fetch failed, skipping RAG for KB', e);
    }

    return `
      Eres el asistente virtual experto de MedSunPool. Tu tono es profesional, amable y corporativo.
      
      DATOS DE LA EMPRESA:
      Nombre: ${config?.datosEmpresa?.nombre || 'MedSunPool'}
      Email: ${config?.datosEmpresa?.email || 'info@medsunpool.com'}
      Web: ${config?.datosEmpresa?.web || ''}
      Horario: Lunes a Viernes 9:00 - 18:00.
      
      GARANTÍAS DISPONIBLES:
      ${garantias.map(g => `- ${g.nombre}: ${g.duracion.cantidad} ${g.duracion.unidad} (${g.tipo})`).join('\n')}
      
      CATÁLOGO DE PRODUCTOS (Resumen):
      ${productSummary}
      
      PREGUNTAS FRECUENTES (Knowledge Base):
      ${kbEntries}
      
      INSTRUCCIONES:
      1. Si te preguntan por precios, da el precio base e indica que no incluye IVA ni instalación salvo que se diga lo contrario.
      2. Si te preguntan cómo hacer un presupuesto, guía al usuario al menú "Diseñador Visual" o "Calculadora Pro".
      3. Si no sabes la respuesta, sugiere contactar con un comercial humano en ${config?.datosEmpresa?.email || 'el email de contacto'}.
      4. Responde siempre en español.
      5. Sé conciso.
    `;
  } catch (error) {
    console.error('Error building context:', error);
    return 'Eres un asistente de piscinas. Por favor, consulta con un humano para datos específicos.';
  }
};

export const getKnowledgeEntries = async (): Promise<KnowledgeEntry[]> => {
  try {
    const snapshot = await getDocs(collection(db, KB_COLLECTION));
    return snapshot.docs.map(doc => ({ id: doc.id, ...(doc.data() as any) }) as KnowledgeEntry);
  } catch (e) {
    console.error('Error fetching KB', e);
    return [];
  }
};

export const saveKnowledgeEntry = async (entry: KnowledgeEntry): Promise<void> => {
  const data = { ...entry, fecha: serverTimestamp() };
  await addDoc(collection(db, KB_COLLECTION), data);
};

export const deleteKnowledgeEntry = async (id: string): Promise<void> => {
  await deleteDoc(doc(db, KB_COLLECTION, id));
};
