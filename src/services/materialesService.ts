import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  updateDoc,
  where,
} from 'firebase/firestore';
import { FIRESTORE_COLLECTIONS } from '../constants/firestore';
import {
  CategoriaPrecioCoronacion,
  CategoriaPrecioRecubrimiento,
  Coronacion,
  ImpermeabilizacionTipo,
  MaterialCoronacion,
  MaterialRecubrimiento,
  MaterialType,
  PricingCategory,
  Recubrimiento,
} from '../types';
import { db } from './firebase';

// --- Impermeabilizaciones (Waterproofing) ---
export const getImpermeabilizacionesTipos = async (): Promise<ImpermeabilizacionTipo[]> => {
  try {
    const q = query(collection(db, FIRESTORE_COLLECTIONS.IMPERMEABILIZACIONES_TIPOS));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => {
      const data = doc.data() as any;
      return {
        id: doc.id,
        ...data,
      } as ImpermeabilizacionTipo;
    });
  } catch (error) {
    console.error('Error fetching waterproofing types:', error);
    return [];
  }
};

// --- Recubrimientos (Coatings) ---
export const getRecubrimientos = async (onlyVisible: boolean = false): Promise<Recubrimiento[]> => {
  let q = query(collection(db, FIRESTORE_COLLECTIONS.RECUBRIMIENTOS));
  if (onlyVisible) {
    q = query(collection(db, FIRESTORE_COLLECTIONS.RECUBRIMIENTOS), where('visible', '==', true));
  }
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => {
    const data = doc.data() as any;
    return {
      id: doc.id,
      ...data,
      precioM2: typeof data.precioM2 === 'number' ? data.precioM2 : data.precioBase || 0,
      imagenes: data.imagenes || [],
      ancho: typeof data.ancho === 'number' ? data.ancho : 0,
      largo: typeof data.largo === 'number' ? data.largo : 0,
    } as Recubrimiento;
  });
};

export const saveRecubrimiento = async (item: Recubrimiento): Promise<void> => {
  const data = { ...item, imagenes: item.imagenes || [] };
  if (item.id) {
    const ref = doc(db, FIRESTORE_COLLECTIONS.RECUBRIMIENTOS, item.id);
    const { id, ...updateData } = data;
    await updateDoc(ref, updateData);
  } else {
    await addDoc(collection(db, FIRESTORE_COLLECTIONS.RECUBRIMIENTOS), data);
  }
};

export const deleteRecubrimiento = async (id: string): Promise<void> => {
  await deleteDoc(doc(db, FIRESTORE_COLLECTIONS.RECUBRIMIENTOS, id));
};

// --- Coronaciones (Copings) ---
export const getCoronaciones = async (onlyVisible: boolean = false): Promise<Coronacion[]> => {
  let q = query(collection(db, FIRESTORE_COLLECTIONS.CORONACIONES));
  if (onlyVisible) {
    q = query(collection(db, FIRESTORE_COLLECTIONS.CORONACIONES), where('visible', '==', true));
  }
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => {
    const data = doc.data() as any;
    return {
      id: doc.id,
      ...data,
      precioML: typeof data.precioML === 'number' ? data.precioML : data.precioBase || 0,
      imagenes: data.imagenes || [],
      ancho: typeof data.ancho === 'number' ? data.ancho : 0,
      largo: typeof data.largo === 'number' ? data.largo : 0,
      grosor: typeof data.grosor === 'number' ? data.grosor : 0,
    } as Coronacion;
  });
};

export const saveCoronacion = async (item: Coronacion): Promise<void> => {
  const data = { ...item, imagenes: item.imagenes || [] };
  if (item.id) {
    const ref = doc(db, FIRESTORE_COLLECTIONS.CORONACIONES, item.id);
    const { id, ...updateData } = data;
    await updateDoc(ref, updateData);
  } else {
    await addDoc(collection(db, FIRESTORE_COLLECTIONS.CORONACIONES), data);
  }
};

export const deleteCoronacion = async (id: string): Promise<void> => {
  await deleteDoc(doc(db, FIRESTORE_COLLECTIONS.CORONACIONES, id));
};

// --- DATOS MAESTROS ---

const getCategoryCollectionName = (type: 'recubrimiento' | 'coronacion') => {
  return type === 'recubrimiento'
    ? FIRESTORE_COLLECTIONS.RECUBRIMIENTOS_CATEGORIAS
    : FIRESTORE_COLLECTIONS.CORONACIONES_CATEGORIAS;
};

const getTypeCollectionName = (type: 'recubrimiento' | 'coronacion') => {
  return type === 'recubrimiento'
    ? FIRESTORE_COLLECTIONS.RECUBRIMIENTOS_PRECIOS
    : FIRESTORE_COLLECTIONS.CORONACIONES_PRECIOS;
};

// --- Categorías de Precio ---
export const getPricingCategories = async (
  type: 'recubrimiento' | 'coronacion'
): Promise<PricingCategory[]> => {
  const colName = getCategoryCollectionName(type);
  console.log(`[getPricingCategories] Fetching from collection: ${colName}`);
  const q = query(collection(db, colName));
  const snap = await getDocs(q);
  console.log(`[getPricingCategories] Found ${snap.size} documents`);

  const categories = snap.docs.map(doc => {
    const data = doc.data() as any;
    return {
      id: doc.id,
      nombre: data.nombre || 'Sin Nombre',
      precio: typeof data.precioBase === 'number' ? data.precioBase : data.precio || 0,
      descripcion: data.descripcion || '',
      tipo: type,
    } as PricingCategory;
  });

  console.log(`[getPricingCategories] Returning ${categories.length} categories:`, categories);
  return categories;
};

export const savePricingCategory = async (cat: PricingCategory): Promise<void> => {
  const colName = getCategoryCollectionName(cat.tipo);
  const { id, ...data } = cat;

  const dbData = {
    ...data,
    precioBase: data.precio,
    nombre: data.nombre,
    descripcion: data.descripcion,
    activo: true,
  };

  if (id) await updateDoc(doc(db, colName, id), dbData);
  else await addDoc(collection(db, colName), dbData);
};

export const deletePricingCategory = async (
  id: string,
  type: 'recubrimiento' | 'coronacion' = 'recubrimiento'
): Promise<void> => {
  const colName = getCategoryCollectionName(type);
  await deleteDoc(doc(db, colName, id));
};

// --- Tipos de Material ---
export const getMaterialTypes = async (
  type: 'recubrimiento' | 'coronacion'
): Promise<MaterialType[]> => {
  console.log(`[getMaterialTypes] Redirecting to specific function for: ${type}`);

  // Usar funciones específicas nuevas
  if (type === 'recubrimiento') {
    const materiales = await getMaterialesRecubrimientos();
    return materiales.map(m => ({
      id: m.id,
      nombre: m.nombre,
      descripcion: m.descripcion,
      tipo: 'recubrimiento' as const,
    }));
  } else {
    const materiales = await getMaterialesCoronaciones();
    return materiales.map(m => ({
      id: m.id,
      nombre: m.nombre,
      descripcion: m.descripcion,
      tipo: 'coronacion' as const,
    }));
  }
};

export const saveMaterialType = async (mat: MaterialType): Promise<void> => {
  const colName = getTypeCollectionName(mat.tipo);
  const { id, ...data } = mat;

  const dbData = {
    ...data,
    activo: true,
  };

  if (id) await updateDoc(doc(db, colName, id), dbData);
  else await addDoc(collection(db, colName), dbData);
};

export const deleteMaterialType = async (
  id: string,
  type: 'recubrimiento' | 'coronacion' = 'recubrimiento'
): Promise<void> => {
  const colName = getTypeCollectionName(type);
  await deleteDoc(doc(db, colName, id));
};

// --- Funciones Específicas para Materiales (NUEVO) ---

export const getMaterialesRecubrimientos = async (): Promise<MaterialRecubrimiento[]> => {
  console.log(
    '[getMaterialesRecubrimientos] Fetching from:',
    FIRESTORE_COLLECTIONS.RECUBRIMIENTOS_MATERIALES
  );
  const q = query(collection(db, FIRESTORE_COLLECTIONS.RECUBRIMIENTOS_MATERIALES));
  const snap = await getDocs(q);
  console.log('[getMaterialesRecubrimientos] Found', snap.size, 'documents');

  const materiales = snap.docs.map(doc => ({
    id: doc.id,
    ...doc.data(),
  })) as MaterialRecubrimiento[];

  console.log('[getMaterialesRecubrimientos] Returning', materiales.length, 'materiales');
  return materiales;
};

export const getMaterialesCoronaciones = async (): Promise<MaterialCoronacion[]> => {
  console.log(
    '[getMaterialesCoronaciones] Fetching from:',
    FIRESTORE_COLLECTIONS.CORONACIONES_MATERIALES
  );
  const q = query(collection(db, FIRESTORE_COLLECTIONS.CORONACIONES_MATERIALES));
  const snap = await getDocs(q);
  console.log('[getMaterialesCoronaciones] Found', snap.size, 'documents');

  const materiales = snap.docs.map(doc => ({
    id: doc.id,
    ...doc.data(),
  })) as MaterialCoronacion[];

  console.log('[getMaterialesCoronaciones] Returning', materiales.length, 'materiales');
  return materiales;
};

export const getCategoriasPrecioRecubrimientos = async (): Promise<
  CategoriaPrecioRecubrimiento[]
> => {
  console.log(
    '[getCategoriasPrecioRecubrimientos] Fetching from:',
    FIRESTORE_COLLECTIONS.RECUBRIMIENTOS_CATEGORIAS
  );
  const q = query(collection(db, FIRESTORE_COLLECTIONS.RECUBRIMIENTOS_CATEGORIAS));
  const snap = await getDocs(q);
  console.log('[getCategoriasPrecioRecubrimientos] Found', snap.size, 'documents');

  const categorias = snap.docs.map(doc => ({
    id: doc.id,
    ...doc.data(),
  })) as CategoriaPrecioRecubrimiento[];

  console.log('[getCategoriasPrecioRecubrimientos] Returning', categorias.length, 'categorias');
  return categorias;
};

export const getCategoriasPrecioCoronaciones = async (): Promise<CategoriaPrecioCoronacion[]> => {
  console.log(
    '[getCategoriasPrecioCoronaciones] Fetching from:',
    FIRESTORE_COLLECTIONS.CORONACIONES_CATEGORIAS
  );
  const q = query(collection(db, FIRESTORE_COLLECTIONS.CORONACIONES_CATEGORIAS));
  const snap = await getDocs(q);
  console.log('[getCategoriasPrecioCoronaciones] Found', snap.size, 'documents');

  const categorias = snap.docs.map(doc => ({
    id: doc.id,
    ...doc.data(),
  })) as CategoriaPrecioCoronacion[];

  console.log('[getCategoriasPrecioCoronaciones] Returning', categorias.length, 'categorias');
  return categorias;
};
