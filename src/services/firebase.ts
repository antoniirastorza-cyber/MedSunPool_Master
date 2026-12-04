import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

// Helper to get env vars reliably across different build tools (Vite vs others)
const getEnv = (key: string) => {
  // Check import.meta.env (Vite standard)
  const meta = import.meta as any;
  if (typeof meta !== 'undefined' && meta.env && meta.env[key]) {
    return meta.env[key];
  }
  // Check process.env (Legacy/Webpack/Node)
  if (typeof process !== 'undefined' && process.env && process.env[key]) {
    return process.env[key];
  }
  return undefined;
};

// Configuration with explicit fallbacks to ensure functionality
const firebaseConfig = {
  apiKey: getEnv('VITE_FIREBASE_API_KEY') || 'AIzaSyCRnB3pfevh_xCf7cfeUhcYkHcwbuL8nKU',
  authDomain: getEnv('VITE_FIREBASE_AUTH_DOMAIN') || 'medsunpool-app.firebaseapp.com',
  projectId: getEnv('VITE_FIREBASE_PROJECT_ID') || 'medsunpool-app',
  storageBucket: getEnv('VITE_FIREBASE_STORAGE_BUCKET') || 'medsunpool-app.firebasestorage.app',
  messagingSenderId: getEnv('VITE_FIREBASE_MESSAGING_SENDER_ID') || '830769934267',
  appId: getEnv('VITE_FIREBASE_APP_ID') || '1:830769934267:web:ff6424a212c3685ea45e9e',
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

export default app;
