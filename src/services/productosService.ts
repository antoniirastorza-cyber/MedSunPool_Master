import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { FIRESTORE_COLLECTIONS } from '../constants/firestore';
import { Product, ProductImage } from '../types';
import { db, storage } from './firebase';

const generateId = () => Math.random().toString(36).substring(2, 15);

export const getProducts = async (onlyVisible: boolean = false): Promise<Product[]> => {
  try {
    console.log('[getProducts] Starting fetch, onlyVisible:', onlyVisible);
    let q = query(collection(db, FIRESTORE_COLLECTIONS.PRODUCTOS));

    if (onlyVisible) {
      q = query(collection(db, FIRESTORE_COLLECTIONS.PRODUCTOS), where('visible', '==', true));
    }

    const snapshot = await getDocs(q);
    console.log('[getProducts] Snapshot size:', snapshot.size, 'docs');

    const products = snapshot.docs.map(doc => {
      const data = doc.data() as any;
      return {
        id: doc.id,
        ...data,
        // Mapeo flexible para soportar ambos esquemas
        categoria: data.categoria || data.categoria_nombre || 'Sin categoría',
        precioBase:
          typeof data.precioBase === 'number'
            ? data.precioBase
            : typeof data.precio === 'number'
              ? data.precio
              : 0,
        visible: data.visible !== undefined ? data.visible : (data.disponible ?? true),
        activo: data.activo !== undefined ? data.activo : (data.disponible ?? true),
        // Campos que se mantienen igual
        imagenes: data.imagenes || [],
        variantesCalidad: data.variantesCalidad || [],
        precioPrioritario: typeof data.precioPrioritario === 'number' ? data.precioPrioritario : 0,
        precioConIVA: data.precioConIVA,
        stockActual: data.stockActual !== undefined ? data.stockActual : data.stock || 0,
        stockMinimo: data.stockMinimo || 0,
      } as Product;
    });

    console.log('[getProducts] Returning', products.length, 'products');
    return products;
  } catch (error) {
    console.error('[getProducts] Error fetching products:', error);
    throw error;
  }
};

export const saveProduct = async (product: Product): Promise<void> => {
  try {
    const data = {
      ...product,
      imagenes: product.imagenes || [],
      variantesCalidad: product.variantesCalidad || [],
      actualizadoEn: serverTimestamp(),
    };

    if (product.id) {
      const productRef = doc(db, FIRESTORE_COLLECTIONS.PRODUCTOS, product.id);
      const { id, ...updateData } = data;
      await updateDoc(productRef, updateData);
    } else {
      data.creadoEn = serverTimestamp();
      await addDoc(collection(db, FIRESTORE_COLLECTIONS.PRODUCTOS), data);
    }
  } catch (error) {
    console.error('Error saving product:', error);
    throw error;
  }
};

export const deleteProduct = async (productId: string): Promise<void> => {
  try {
    await deleteDoc(doc(db, FIRESTORE_COLLECTIONS.PRODUCTOS, productId));
  } catch (error) {
    console.error('Error deleting product:', error);
    throw error;
  }
};

export const uploadFileToStorage = async (
  file: File,
  folder: string = 'productos'
): Promise<string> => {
  try {
    const storageRef = ref(storage, `${folder}/${Date.now()}_${file.name}`);
    const snapshot = await uploadBytes(storageRef, file);
    const url = await getDownloadURL(snapshot.ref);
    return url;
  } catch (error: any) {
    console.error('Error uploading image:', error);
    if (error.code === 'storage/unauthorized') {
      throw new Error('Permiso denegado en Firebase Storage. Verifique las reglas de seguridad.');
    }
    throw error;
  }
};

export const processImages = async (
  localImages: { file?: File; url: string; tipo: 'foto' | 'url'; principal: boolean }[],
  folder: string = 'productos'
): Promise<ProductImage[]> => {
  const processed: ProductImage[] = [];

  for (const img of localImages) {
    let finalUrl = img.url;

    if (img.tipo === 'foto' && img.file) {
      finalUrl = await uploadFileToStorage(img.file, folder);
    }

    processed.push({
      id: generateId(),
      url: finalUrl,
      tipo: img.tipo,
      principal: img.principal,
    });
  }

  return processed;
};
