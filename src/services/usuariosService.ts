import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { FIRESTORE_COLLECTIONS } from '../constants/firestore';
import { UserProfile, UserRole } from '../types';
import { db } from './firebase';

// Helper to remove undefined values which cause Firestore errors
export const cleanUndefined = (obj: any) => {
  const newObj: any = {};
  Object.keys(obj).forEach(key => {
    if (obj[key] !== undefined) {
      newObj[key] = obj[key];
    }
  });
  return newObj;
};

export const getAllUsers = async (): Promise<UserProfile[]> => {
  try {
    const q = query(collection(db, FIRESTORE_COLLECTIONS.USUARIOS));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => {
      const data = doc.data() as any;
      return {
        uid: doc.id,
        ...data,
        nombreMostrado: data.nombreMostrado || data.displayName, // Mapping
        role: data.rol || data.role, // Mapping
        activo: data.activo !== undefined ? data.activo : true,
      } as UserProfile;
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    return [];
  }
};

export const getAllClients = async (): Promise<UserProfile[]> => {
  try {
    const q = query(collection(db, FIRESTORE_COLLECTIONS.CLIENTES));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => {
      const data = doc.data() as any;
      return {
        uid: doc.id,
        ...data,
        nombreMostrado: data.nombreMostrado || data.displayName || data.nombre || 'Cliente',
        role: data.rol || data.role || UserRole.CLIENTE,
        activo: data.activo !== undefined ? data.activo : true,
      } as UserProfile;
    });
  } catch (error) {
    console.error('Error fetching clients:', error);
    return [];
  }
};

export const getUserById = async (uid: string): Promise<UserProfile | null> => {
  try {
    const docRef = doc(db, FIRESTORE_COLLECTIONS.USUARIOS, uid);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      const data = docSnap.data() as any;
      return {
        uid: docSnap.id,
        ...data,
        nombreMostrado: data.nombreMostrado || data.displayName,
        role: data.rol || data.role,
      } as UserProfile;
    }
    return null;
  } catch (e) {
    console.error('Error getting user', e);
    return null;
  }
};

export const getSalesReps = async (): Promise<UserProfile[]> => {
  const q = query(collection(db, FIRESTORE_COLLECTIONS.USUARIOS), where('rol', '==', 'vendedor'));

  const snapshot = await getDocs(q);
  return snapshot.docs.map(d => {
    const data = d.data() as any;
    return {
      uid: d.id,
      ...data,
      nombreMostrado: data.nombreMostrado || data.displayName,
      role: data.rol || data.role,
    } as UserProfile;
  });
};

export const updateUserProfile = async (
  uid: string,
  data: Partial<UserProfile>,
  collectionName: string = FIRESTORE_COLLECTIONS.USUARIOS
): Promise<void> => {
  const docRef = doc(db, collectionName, uid);
  const { nombreMostrado, role, ...rest } = data;

  const updates: any = { ...rest };
  if (nombreMostrado) updates.nombreMostrado = nombreMostrado;
  if (role) updates.rol = role;

  await updateDoc(docRef, cleanUndefined(updates));
};

export const createUserDoc = async (
  uid: string,
  data: Partial<UserProfile>,
  collectionName: string = FIRESTORE_COLLECTIONS.USUARIOS
): Promise<void> => {
  const { nombreMostrado, role, email, ...rest } = data;

  const docData = {
    ...cleanUndefined(rest),
    nombreMostrado: nombreMostrado || 'Usuario Nuevo',
    email: email || null,
    rol: role || 'cliente',
    fechaRegistro: serverTimestamp(),
    activo: true,
  };

  await setDoc(doc(db, collectionName, uid), docData);
};

export const updateUserStatus = async (
  uid: string,
  status: boolean,
  collectionName: string = FIRESTORE_COLLECTIONS.USUARIOS
): Promise<void> => {
  const docRef = doc(db, collectionName, uid);
  await updateDoc(docRef, { activo: status });
};

export const deleteUser = async (
  uid: string,
  collectionName: string = FIRESTORE_COLLECTIONS.USUARIOS
): Promise<void> => {
  try {
    await deleteDoc(doc(db, collectionName, uid));
  } catch (error) {
    console.error('Error deleting user:', error);
    throw error;
  }
};
