import {
  collection,
  addDoc,
  getDocs,
  query,
  orderBy,
  where,
  serverTimestamp,
  limit,
} from 'firebase/firestore';
import { db } from './firebase';
import { AuditLog } from '../types';
import { FIRESTORE_COLLECTIONS } from '../constants/firestore';

export const logAction = async (
  userId: string,
  userEmail: string,
  accion: string,
  entidad: string,
  detalles: any,
  entidadId?: string
): Promise<void> => {
  try {
    const sanitizedDetalles = detalles ? JSON.parse(JSON.stringify(detalles)) : {};

    await addDoc(collection(db, FIRESTORE_COLLECTIONS.AUDITORIAS), {
      userId: userId || 'unknown',
      userEmail: userEmail || 'unknown',
      accion: accion || 'Unknown Action',
      entidad: entidad || 'System',
      entidadId: entidadId || null,
      detalles: sanitizedDetalles,
      fecha: serverTimestamp(),
    });
  } catch (error) {
    console.error('Error logging action:', error);
  }
};

export const getAuditLogs = async (
  limitCount: number = 50,
  filterUser?: string
): Promise<AuditLog[]> => {
  try {
    let q = query(
      collection(db, FIRESTORE_COLLECTIONS.AUDITORIAS),
      orderBy('fecha', 'desc'),
      limit(limitCount)
    );

    if (filterUser) {
      q = query(
        collection(db, FIRESTORE_COLLECTIONS.AUDITORIAS),
        where('userId', '==', filterUser),
        orderBy('fecha', 'desc'),
        limit(limitCount)
      );
    }

    const snapshot = await getDocs(q);
    return snapshot.docs.map(
      doc =>
        ({
          id: doc.id,
          ...(doc.data() as any),
        }) as AuditLog
    );
  } catch (error) {
    console.error('Error fetching audit logs:', error);
    return [];
  }
};
