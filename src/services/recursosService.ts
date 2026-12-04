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
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from './firebase';
import { Manual, Catalogo } from '../types';
import { FIRESTORE_COLLECTIONS } from '../constants/firestore';

// --- Manuals ---
export const getManuals = async (onlyActive: boolean = false) => {
  let q = query(collection(db, FIRESTORE_COLLECTIONS.MANUALES));
  if (onlyActive)
    q = query(collection(db, FIRESTORE_COLLECTIONS.MANUALES), where('activo', '==', true));
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...(d.data() as any) }) as Manual);
};

export const saveManual = async (manual: Manual) => {
  const { id, ...data } = manual;
  if (id) await updateDoc(doc(db, FIRESTORE_COLLECTIONS.MANUALES, id), data);
  else await addDoc(collection(db, FIRESTORE_COLLECTIONS.MANUALES), data);
};

export const deleteManual = async (id: string) =>
  await deleteDoc(doc(db, FIRESTORE_COLLECTIONS.MANUALES, id));

// --- Catalogs ---
export const getCatalogs = async (onlyPublic: boolean = false) => {
  let q = query(collection(db, FIRESTORE_COLLECTIONS.CATALOGOS));
  if (onlyPublic)
    q = query(
      collection(db, FIRESTORE_COLLECTIONS.CATALOGOS),
      where('visibleParaClientes', '==', true)
    );
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...(d.data() as any) }) as Catalogo);
};

export const saveCatalog = async (cat: Catalogo) => {
  const { id, ...data } = cat;
  if (id) await updateDoc(doc(db, FIRESTORE_COLLECTIONS.CATALOGOS, id), data);
  else await addDoc(collection(db, FIRESTORE_COLLECTIONS.CATALOGOS), data);
};

export const deleteCatalog = async (id: string) =>
  await deleteDoc(doc(db, FIRESTORE_COLLECTIONS.CATALOGOS, id));

// --- Upload PDF ---
export const uploadPDF = async (file: File, type: 'manuals' | 'catalogs'): Promise<string> => {
  const folder = type === 'manuals' ? 'manuals' : 'catalogs';
  const storageRef = ref(storage, `${folder}/${Date.now()}_${file.name}`);
  const snapshot = await uploadBytes(storageRef, file);
  return await getDownloadURL(snapshot.ref);
};
