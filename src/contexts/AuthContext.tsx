import {
  signOut as firebaseSignOut,
  User as FirebaseUser,
  onAuthStateChanged,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { FIRESTORE_COLLECTIONS } from '../constants/firestore';
import { auth, db } from '../services/firebase';
import { AuthState, UserProfile, UserRole } from '../types';

interface AuthContextType extends AuthState {
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};

// Correos que SIEMPRE deben ser Admin (Seguridad ante fallos de DB)
const ADMIN_WHITELIST = [
  'superadmin@medsunpool.com',
  'admin@test.com',
  'info@medsunpool.com',
  'antoni.irastorza@gmail.com',
];

// Helper to remove undefined values which cause Firestore errors
const cleanUndefined = (obj: any) => {
  const newObj: any = {};
  Object.keys(obj).forEach(key => {
    if (obj[key] !== undefined) {
      newObj[key] = obj[key];
    }
  });
  return newObj;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchUserProfile = async (firebaseUser: FirebaseUser) => {
    try {
      const uid = firebaseUser.uid;
      const email = firebaseUser.email || '';

      // 1. Intentar buscar en colección USUARIOS (Admin, Vendedores, etc.)
      const docRef = doc(db, FIRESTORE_COLLECTIONS.USUARIOS, uid);
      let userDoc = await getDoc(docRef);

      let foundInCollection: string = FIRESTORE_COLLECTIONS.USUARIOS;

      // 2. Si no existe, intentar buscar en colección CLIENTES
      if (!userDoc.exists()) {
        const clientRef = doc(db, FIRESTORE_COLLECTIONS.CLIENTES, uid);
        const clientDoc = await getDoc(clientRef);
        if (clientDoc.exists()) {
          userDoc = clientDoc;
          foundInCollection = FIRESTORE_COLLECTIONS.CLIENTES;
        }
      }

      // 1. Casos de Recuperación de Admin (Whitelist) - SOLO si es email whitelist
      if (ADMIN_WHITELIST.includes(email.toLowerCase())) {
        const adminProfile: UserProfile = {
          uid,
          email,
          nombreMostrado: firebaseUser.displayName || 'Super Admin',
          role: UserRole.ADMIN,
          photoURL: (firebaseUser.photoURL || null) as any,
          activo: true,
          fechaRegistro: userDoc.exists()
            ? (userDoc.data() as any).fechaRegistro
            : serverTimestamp(),
          empresa: 'MedSunPool HQ',
        };

        // Si el documento no existe o tiene el rol mal en USUARIOS, lo reparamos
        if (!userDoc.exists() || (userDoc.data() as any).rol !== UserRole.ADMIN) {
          console.warn(`Reparando perfil de Admin para ${email}...`);
          const { nombreMostrado, role, ...rest } = adminProfile;
          try {
            await setDoc(
              doc(db, FIRESTORE_COLLECTIONS.USUARIOS, uid),
              cleanUndefined({
                ...rest,
                nombreMostrado,
                rol: role,
                fechaRegistro: serverTimestamp(),
              }),
              { merge: true }
            );
          } catch (repairError) {
            console.warn('Could not auto-repair admin profile:', repairError);
          }
        }
        return adminProfile;
      }

      // 2. Flujo Normal (Usuario o Cliente Encontrado)
      if (userDoc.exists()) {
        const userData = userDoc.data() as any;
        return {
          uid,
          email: userData.email,
          nombreMostrado: userData.nombreMostrado || userData.displayName || userData.nombre,
          role:
            userData.rol ||
            userData.role ||
            (foundInCollection === FIRESTORE_COLLECTIONS.CLIENTES
              ? UserRole.CLIENTE
              : UserRole.VENDEDOR),
          photoURL: userData.photoURL,
          empresa: userData.empresa,
          telefono: userData.telefono,
          vendedorAsignado: userData.vendedorAsignado,
          activo: userData.activo !== undefined ? userData.activo : true,
          fechaRegistro: userData.fechaRegistro,
          permisos: userData.permisos,
        } as UserProfile;
      } else {
        // 3. Usuario Autenticado pero sin Perfil en DB (Fallback)
        console.warn(
          'Usuario autenticado sin perfil en Firestore/Clientes. Creando perfil por defecto en Usuarios...'
        );

        const newProfile: UserProfile = {
          uid,
          email,
          nombreMostrado: firebaseUser.displayName || email.split('@')[0],
          role: UserRole.CLIENTE,
          activo: true,
          fechaRegistro: serverTimestamp(),
          photoURL: (firebaseUser.photoURL || null) as any,
        };

        // Crear el documento en USUARIOS
        const { nombreMostrado, role, ...rest } = newProfile;
        await setDoc(
          doc(db, FIRESTORE_COLLECTIONS.USUARIOS, uid),
          cleanUndefined({
            ...rest,
            nombreMostrado,
            rol: role,
          })
        );

        return newProfile;
      }
    } catch (err: any) {
      console.error('Error fetching user profile:', err);
      return null;
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser: FirebaseUser | null) => {
      try {
        if (firebaseUser) {
          const profile = await fetchUserProfile(firebaseUser);

          if (profile) {
            if (profile.activo === false) {
              await firebaseSignOut(auth);
              setError('Su cuenta ha sido desactivada. Contacte con administración.');
              setCurrentUser(null);
            } else {
              setCurrentUser(profile);
              setError(null);
            }
          } else {
            // Fallback extremo si todo falla
            setCurrentUser({
              uid: firebaseUser.uid,
              email: firebaseUser.email || '',
              nombreMostrado: firebaseUser.displayName || 'Usuario',
              role: UserRole.CLIENTE,
              activo: true,
              fechaRegistro: new Date(),
            });
          }
        } else {
          setCurrentUser(null);
        }
      } catch (err: any) {
        console.error('Auth State Error:', err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const logout = async () => {
    await firebaseSignOut(auth);
    setCurrentUser(null);
  };

  const refreshUser = async () => {
    if (auth.currentUser) {
      const profile = await fetchUserProfile(auth.currentUser);
      setCurrentUser(profile);
    }
  };

  return (
    <AuthContext.Provider value={{ currentUser, loading, error, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
};
