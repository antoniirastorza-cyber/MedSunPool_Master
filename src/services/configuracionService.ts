import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { FIRESTORE_COLLECTIONS } from '../constants/firestore';
import { ConfiguracionGeneral, Garantia, MetodoPago } from '../types';
import { db } from './firebase';

const GENERAL_DOC = 'general';

export const getConfig = async (): Promise<ConfiguracionGeneral> => {
  const defaultConfig: ConfiguracionGeneral = {
    iva: 21,
    precioBaseM2: 0,
    precioBaseM3: 0,
    maxDescuento: 5,
    datosEmpresa: {
      nombre: 'MedSunPool S.L.',
      cif: '',
      direccion: '',
      telefono: '',
      email: '',
      web: '',
    },
  };

  try {
    const docRef = doc(db, FIRESTORE_COLLECTIONS.CONFIGURACION_GENERAL, GENERAL_DOC);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      const data = docSnap.data() as any;
      return {
        ...defaultConfig,
        ...data,
        datosEmpresa: {
          ...defaultConfig.datosEmpresa,
          ...(data.datosEmpresa || {}),
        },
      } as ConfiguracionGeneral;
    } else {
      // Documento no existe, intentar crearlo
      console.warn("Config document doesn't exist, creating default configuration...");
      try {
        await setDoc(docRef, defaultConfig);
        console.log('Default configuration created successfully');
        return defaultConfig;
      } catch (createError: any) {
        // Si falla al crear (por permisos u otro motivo), devolver default sin romper
        console.warn(
          'Could not create default config, using in-memory defaults:',
          createError.message
        );
        return defaultConfig;
      }
    }
  } catch (error: any) {
    console.error('Error fetching config:', error);

    // Manejo específico de errores de permisos
    if (error.code === 'permission-denied') {
      console.warn('Permission denied when fetching config, using default configuration');
    }

    return defaultConfig;
  }
};

export const subscribeToConfig = (
  onUpdate: (config: ConfiguracionGeneral) => void,
  onError?: (error: any) => void
) => {
  const docRef = doc(db, FIRESTORE_COLLECTIONS.CONFIGURACION_GENERAL, GENERAL_DOC);

  return onSnapshot(
    docRef,
    docSnap => {
      const defaultConfig: ConfiguracionGeneral = {
        iva: 21,
        precioBaseM2: 0,
        precioBaseM3: 0,
        maxDescuento: 5,
        datosEmpresa: {
          nombre: 'MedSunPool S.L.',
          cif: '',
          direccion: '',
          telefono: '',
          email: '',
          web: '',
        },
      };

      if (docSnap.exists()) {
        const data = docSnap.data() as any;
        const fullConfig = {
          ...defaultConfig,
          ...data,
          datosEmpresa: {
            ...defaultConfig.datosEmpresa,
            ...(data.datosEmpresa || {}),
          },
        } as ConfiguracionGeneral;
        onUpdate(fullConfig);
      } else {
        // Fallback or empty, usually handled by initial create in getConfig
        // But for subscription we might just return default if missing
        onUpdate(defaultConfig);
      }
    },
    error => {
      console.error('Error in config subscription:', error);
      if (onError) onError(error);
    }
  );
};

export const saveConfig = async (config: Partial<ConfiguracionGeneral>) => {
  try {
    const docRef = doc(db, FIRESTORE_COLLECTIONS.CONFIGURACION_GENERAL, GENERAL_DOC);
    await setDoc(docRef, config, { merge: true });
  } catch (error) {
    console.error('Error saving config:', error);
    throw error;
  }
};

// --- Warranties CRUD ---

export const getGarantias = async (): Promise<Garantia[]> => {
  try {
    const snapshot = await getDocs(collection(db, FIRESTORE_COLLECTIONS.GARANTIAS));
    return snapshot.docs.map(doc => {
      const data = doc.data() as any;
      return {
        id: doc.id,
        ...data,
        duracion: data.duracion || { cantidad: data.duracionMeses || 12, unidad: 'meses' },
      } as Garantia;
    });
  } catch (e) {
    console.error('Error fetching warranties', e);
    return [];
  }
};

export const saveGarantia = async (garantia: Partial<Garantia>) => {
  try {
    const { id, ...data } = garantia;

    // Validar que tenga los campos mínimos
    if (!data.nombre) {
      throw new Error('El nombre es obligatorio');
    }

    // Normalizar precio: nunca debe ser undefined
    let precioFinal = 0;
    if (data.precio !== undefined && data.precio !== null) {
      const n = typeof data.precio === 'number' ? data.precio : parseFloat(String(data.precio));
      precioFinal = Number.isNaN(n) ? 0 : n;
    }

    // Asegurar valores por defecto
    const garantiaData = {
      nombre: data.nombre,
      descripcion: data.descripcion || '',
      tipo: data.tipo || 'Otro',
      activa: data.activa !== undefined ? data.activa : true,
      duracion: data.duracion || { cantidad: 12, unidad: 'meses' as const },
      precio: precioFinal, // Siempre un número válido, nunca undefined
      porDefecto: data.porDefecto || false,
    };

    if (id && id.trim() !== '') {
      // Actualizar existente
      await updateDoc(doc(db, FIRESTORE_COLLECTIONS.GARANTIAS, id), garantiaData);
    } else {
      // Crear nuevo
      await addDoc(collection(db, FIRESTORE_COLLECTIONS.GARANTIAS), garantiaData);
    }
  } catch (error: any) {
    console.error('Error saving garantia:', error);
    throw new Error(`Error al guardar garantía: ${error.message}`);
  }
};

export const deleteGarantia = async (id: string) => {
  if (!id) return;
  await deleteDoc(doc(db, FIRESTORE_COLLECTIONS.GARANTIAS, id));
};

// --- Payment Methods CRUD ---

export const sortMetodosPago = (metodos: MetodoPago[]): MetodoPago[] => {
  return [...metodos].sort((a, b) => {
    const orderA = typeof a.orden === 'number' && Number.isFinite(a.orden) ? a.orden : Number.MAX_SAFE_INTEGER;
    const orderB = typeof b.orden === 'number' && Number.isFinite(b.orden) ? b.orden : Number.MAX_SAFE_INTEGER;
    if (orderA !== orderB) {
      return orderA - orderB;
    }
    return (a.nombre || '').localeCompare(b.nombre || '', 'es', { sensitivity: 'base' });
  });
};

export const getMetodosPago = async (): Promise<MetodoPago[]> => {
  try {
    const snapshot = await getDocs(collection(db, FIRESTORE_COLLECTIONS.METODOS_PAGO));
    const list = snapshot.docs.map(doc => ({ id: doc.id, ...(doc.data() as any) }) as MetodoPago);
    return sortMetodosPago(list);
  } catch (e) {
    console.error('Error fetching payment methods', e);
    return [];
  }
};

export const saveMetodoPago = async (metodo: MetodoPago) => {
  const { id, ...data } = metodo;
  const payload: Record<string, any> = { ...data };
  if (typeof metodo.orden === 'number' && Number.isFinite(metodo.orden)) {
    payload.orden = metodo.orden;
  } else {
    delete payload.orden;
  }
  if (id) {
    await updateDoc(doc(db, FIRESTORE_COLLECTIONS.METODOS_PAGO, id), payload);
  } else {
    await addDoc(collection(db, FIRESTORE_COLLECTIONS.METODOS_PAGO), payload);
  }
};

export const updateMetodosPagoOrder = async (orderedMetodos: MetodoPago[]): Promise<void> => {
  const withIds = orderedMetodos
    .map((m, idx) => ({ id: m.id, orden: idx + 1 }))
    .filter((entry): entry is { id: string; orden: number } => Boolean(entry.id));

  if (withIds.length === 0) return;

  const batch = writeBatch(db);
  withIds.forEach(entry => {
    batch.update(doc(db, FIRESTORE_COLLECTIONS.METODOS_PAGO, entry.id), { orden: entry.orden });
  });
  await batch.commit();
};

export const deleteMetodoPago = async (id: string) => {
  if (!id) return;
  await deleteDoc(doc(db, FIRESTORE_COLLECTIONS.METODOS_PAGO, id));
};
