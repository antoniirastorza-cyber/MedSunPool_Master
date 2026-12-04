import { collection, doc, getDoc, getDocs, query, updateDoc, where } from 'firebase/firestore';
import { FIRESTORE_COLLECTIONS } from '../constants/firestore';
import { UserProfile, UserRole } from '../types';
import { db } from './firebase';

/**
 * Fetches all users from Firestore.
 */
export const getAllUsers = async (): Promise<UserProfile[]> => {
  try {
    const usersRef = collection(db, FIRESTORE_COLLECTIONS.USUARIOS);
    const snapshot = await getDocs(usersRef);

    return snapshot.docs.map(
      doc =>
        ({
          uid: doc.id,
          ...doc.data(),
        }) as UserProfile
    );
  } catch (error) {
    console.error('Error fetching users:', error);
    throw new Error('No se pudieron cargar los usuarios.');
  }
};

/**
 * Fetches a single user by UID.
 */
export const getUserById = async (uid: string): Promise<UserProfile | null> => {
  try {
    const userRef = doc(db, FIRESTORE_COLLECTIONS.USUARIOS, uid);
    const userDoc = await getDoc(userRef);

    if (!userDoc.exists()) return null;

    return {
      uid: userDoc.id,
      ...userDoc.data(),
    } as UserProfile;
  } catch (error) {
    console.error('Error fetching user:', error);
    return null;
  }
};

/**
 * Updates a user's role.
 * Only admins should call this.
 */
export const updateUserRole = async (uid: string, newRole: UserRole): Promise<void> => {
  try {
    const userRef = doc(db, FIRESTORE_COLLECTIONS.USUARIOS, uid);
    await updateDoc(userRef, {
      role: newRole,
      rol: newRole, // Keep both for compatibility
      updatedAt: new Date(),
    });
  } catch (error) {
    console.error('Error updating user role:', error);
    throw new Error('No se pudo actualizar el rol del usuario.');
  }
};

/**
 * Toggles a user's active status.
 */
export const toggleUserStatus = async (uid: string, isActive: boolean): Promise<void> => {
  try {
    const userRef = doc(db, FIRESTORE_COLLECTIONS.USUARIOS, uid);
    await updateDoc(userRef, {
      activo: isActive,
      updatedAt: new Date(),
    });
  } catch (error) {
    console.error('Error toggling user status:', error);
    throw new Error('No se pudo cambiar el estado del usuario.');
  }
};

/**
 * Gets users by role.
 */
export const getUsersByRole = async (role: UserRole): Promise<UserProfile[]> => {
  try {
    const usersRef = collection(db, FIRESTORE_COLLECTIONS.USUARIOS);
    const q = query(usersRef, where('rol', '==', role));
    const snapshot = await getDocs(q);

    return snapshot.docs.map(
      doc =>
        ({
          uid: doc.id,
          ...doc.data(),
        }) as UserProfile
    );
  } catch (error) {
    console.error('Error fetching users by role:', error);
    throw new Error('No se pudieron cargar los usuarios por rol.');
  }
};
