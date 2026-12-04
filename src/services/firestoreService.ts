import {
  collection,
  getDocs,
  getDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  query,
  where,
  orderBy,
  limit,
  Timestamp,
} from 'firebase/firestore';
import { db } from './firebase';

export const FirestoreService = {
  // ========== PISCINAS ESTÁNDAR (piscinas_estandar) ==========
  async getStandardPools(activo = true) {
    const q = activo
      ? query(collection(db, 'piscinas_estandar'), where('active', '==', true))
      : query(collection(db, 'piscinas_estandar'));

    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => {
      const data = doc.data() as any;
      return {
        id: doc.id,
        ...data,
        activo: data.active !== undefined ? data.active : data.activo,
      };
    });
  },

  async getStandardPoolById(id: string) {
    const docRef = doc(db, 'piscinas_estandar', id);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      const data = docSnap.data() as any;
      return {
        id: docSnap.id,
        ...data,
        activo: data.active !== undefined ? data.active : data.activo,
      };
    }
    return null;
  },

  // ========== RECUBRIMIENTOS (recubrimientos) ==========
  async getRecubrimientos(activo = true) {
    const collectionName = 'recubrimientos';
    const q = activo
      ? query(
          collection(db, collectionName),
          where('visible', '==', true),
          orderBy('ordenVisualizacion', 'asc')
        )
      : query(collection(db, collectionName), orderBy('nombre', 'asc'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...(doc.data() as any) }));
  },

  async getRecubrimientosByCategoria(categoria: string) {
    const q = query(
      collection(db, 'recubrimientos'),
      where('categoria', '==', categoria),
      where('visible', '==', true)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...(doc.data() as any) }));
  },

  // ========== CORONACIONES (coronaciones) ==========
  async getCoronaciones(activo = true) {
    const q = activo
      ? query(
          collection(db, 'coronaciones'),
          where('visible', '==', true),
          orderBy('ordenVisualizacion', 'asc')
        )
      : query(collection(db, 'coronaciones'), orderBy('nombre', 'asc'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...(doc.data() as any) }));
  },

  // ========== GRUPOS DE FILTRACIÓN (grupos_filtracion) ==========
  async getFiltrationGroups() {
    const q = query(collection(db, 'grupos_filtracion'));
    const snapshot = await getDocs(q);
    const groups = snapshot.docs.map(doc => {
      const data = doc.data() as any;
      return {
        id: doc.id,
        ...data,
        nombre: data.name || data.nombre,
        precio: data.price || data.precio,
        volumenMin: data.volumeMin || data.volumenMin,
        volumenMax: data.volumeMax || data.volumenMax,
        visible: data.active !== undefined ? data.active : data.visible,
      };
    });
    // Ordenar en cliente
    return groups.sort((a: any, b: any) => (a.volumenMax || 0) - (b.volumenMax || 0));
  },

  async getFiltrationGroupByVolume(volumen: number) {
    const groups: any[] = await this.getFiltrationGroups();
    return groups.find(g => volumen >= g.volumenMin && volumen <= g.volumenMax) || null;
  },

  // ========== PRODUCTOS (productos) ==========
  async getProducts(categoria?: string) {
    let q;
    if (categoria) {
      q = query(
        collection(db, 'productos'),
        where('categoria', '==', categoria),
        where('activo', '==', true),
        orderBy('nombre', 'asc')
      );
    } else {
      q = query(collection(db, 'productos'), where('activo', '==', true), orderBy('nombre', 'asc'));
    }
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...(doc.data() as any) }));
  },

  async getProductById(id: string) {
    const docRef = doc(db, 'productos', id);
    const docSnap = await getDoc(docRef);
    return docSnap.exists() ? { id: docSnap.id, ...(docSnap.data() as any) } : null;
  },

  // ========== PRESUPUESTOS (presupuestos) ==========
  async getQuotes(limitCount?: number) {
    // Removing server-side orderBy to prevent index errors
    const q = limitCount
      ? query(collection(db, 'presupuestos'), limit(limitCount))
      : query(collection(db, 'presupuestos'));

    const snapshot = await getDocs(q);
    const quotes = snapshot.docs.map(doc => {
      const data = doc.data() as any;
      return {
        id: doc.id,
        ...data,
        // Preserve timestamp structure
        fecha: data.fecha || { seconds: Date.now() / 1000, nanoseconds: 0 },
      };
    });

    // Client-side sort
    return quotes.sort((a: any, b: any) => (b.fecha?.seconds || 0) - (a.fecha?.seconds || 0));
  },

  async getQuotesByEstado(estado: string) {
    const q = query(collection(db, 'presupuestos'), where('estado', '==', estado));
    const snapshot = await getDocs(q);
    const quotes = snapshot.docs.map(doc => ({ id: doc.id, ...(doc.data() as any) }));
    // Client-side sort
    return quotes.sort((a: any, b: any) => (b.fecha?.seconds || 0) - (a.fecha?.seconds || 0));
  },

  async createQuote(quoteData: any) {
    const docRef = await addDoc(collection(db, 'presupuestos'), {
      ...quoteData,
      fecha: Timestamp.now(),
    });
    return docRef.id;
  },

  async updateQuote(id: string, updates: any) {
    const docRef = doc(db, 'presupuestos', id);
    await updateDoc(docRef, updates);
  },

  // ========== USUARIOS (usuarios) ==========
  async getUsers() {
    const snapshot = await getDocs(collection(db, 'usuarios'));
    return snapshot.docs.map(doc => ({ id: doc.id, ...(doc.data() as any) }));
  },

  async getUserById(id: string) {
    const docRef = doc(db, 'usuarios', id);
    const docSnap = await getDoc(docRef);
    return docSnap.exists() ? { id: docSnap.id, ...(docSnap.data() as any) } : null;
  },

  async getUserByEmail(email: string) {
    const q = query(collection(db, 'usuarios'), where('email', '==', email));
    const snapshot = await getDocs(q);
    return snapshot.empty ? null : { id: snapshot.docs[0].id, ...(snapshot.docs[0].data() as any) };
  },

  // ========== CONFIGURACIÓN GENERAL (configuracion_general) ==========
  async getGeneralConfig() {
    const docRef = doc(db, 'configuracion_general', 'general');
    const docSnap = await getDoc(docRef);
    return docSnap.exists() ? { id: docSnap.id, ...(docSnap.data() as any) } : null;
  },

  async updateGeneralConfig(updates: any) {
    const docRef = doc(db, 'configuracion_general', 'general');
    await updateDoc(docRef, updates);
  },

  // ========== DATOS DE LA EMPRESA (configuracion_general) ==========
  async getCompanyData() {
    const docRef = doc(db, 'configuracion_general', 'general');
    const docSnap = await getDoc(docRef);
    return docSnap.exists() ? (docSnap.data() as any)?.datosEmpresa || null : null;
  },

  async updateCompanyData(updates: any) {
    const docRef = doc(db, 'configuracion_general', 'general');
    await updateDoc(docRef, { datosEmpresa: updates });
  },

  // ========== GARANTÍAS (garantias) ==========
  async getWarranties(activo = true) {
    const q = activo
      ? query(collection(db, 'garantias'), where('activa', '==', true))
      : query(collection(db, 'garantias'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...(doc.data() as any) }));
  },
};
