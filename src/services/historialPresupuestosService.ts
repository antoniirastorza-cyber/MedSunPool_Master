import { arrayUnion, doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { FIRESTORE_COLLECTIONS } from '../constants/firestore';
import { HistorialEvento, TipoEventoPresupuesto } from '../types';
import { db } from './firebase';

export interface HistorialEventoInput {
  tipo: TipoEventoPresupuesto;
  descripcion: string;
  metadata?: HistorialEvento['metadata'];
}

/**
 * Crea un objeto de evento de historial formateado.
 */
export const crearEventoHistorial = (
  input: HistorialEventoInput,
  usuarioId: string,
  usuarioNombre: string
): HistorialEvento => {
  return {
    id: crypto.randomUUID(),
    tipo: input.tipo,
    fecha: serverTimestamp(), // Se usará serverTimestamp en el write, pero para el modelo local manejamos la interfaz
    usuarioId,
    usuarioNombre,
    descripcion: input.descripcion,
    metadata: input.metadata || {},
  };
};

/**
 * Registra un evento de historial directamente en el documento del presupuesto en Firestore.
 */
export const registrarEventoHistorial = async (
  presupuestoId: string,
  evento: HistorialEvento
): Promise<void> => {
  try {
    const quoteRef = doc(db, FIRESTORE_COLLECTIONS.PRESUPUESTOS, presupuestoId);

    // Usamos arrayUnion para añadir el evento al array historial existente
    await updateDoc(quoteRef, {
      historial: arrayUnion(evento),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    console.error('Error al registrar evento de historial:', error);
    throw error;
  }
};
