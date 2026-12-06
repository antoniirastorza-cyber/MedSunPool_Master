import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { FIRESTORE_COLLECTIONS } from '../constants/firestore';
import {
  CORONACIONES_CATALOGO_BASE,
  CORONACION_FAMILIAS_META,
  CORONACION_GAMAS_BASE,
  GamaAcabado,
  RECUBRIMIENTOS_CATALOGO_BASE,
  RECUBRIMIENTO_FAMILIAS_META,
  RECUBRIMIENTO_GAMAS_BASE,
} from '../data/acabadosCatalogoBase';
import { stripUndefinedDeep } from '../features/presupuestos/utils/presupuestoAdapter';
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
import {
  getBasePriceForFamiliaGama,
  getFamiliaLabel,
  normalizeFamiliaKey,
  normalizeGama,
  pickPositivePrice,
} from '../utils/acabadosHelpers';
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
  return snapshot.docs.map(docSnap => {
    const data = docSnap.data() as any;
    const precioM2 = pickPositivePrice(data.precioM2, data.precio, data.precioBase, data.precio_base);
    return {
      id: docSnap.id,
      ...data,
      precio: precioM2,
      precioM2,
      imagenes: data.imagenes || [],
      ancho: typeof data.ancho === 'number' ? data.ancho : 0,
      largo: typeof data.largo === 'number' ? data.largo : 0,
    } as Recubrimiento;
  });
};

export const saveRecubrimiento = async (item: Recubrimiento): Promise<void> => {
  const precioNum = pickPositivePrice(item.precio, item.precioM2);
  const familia = item.familia || normalizeFamiliaKey(item.material || item.nombre, 'recubrimiento');
  const gama = item.gama || normalizeGama(item.categoria || item.calidad);
  const data = stripUndefinedDeep({
    ...item,
    imagenes: item.imagenes || [],
    familia,
    material: item.material || getFamiliaLabel(familia, 'recubrimiento'),
    gama,
    categoria: item.categoria || gama,
    precio: precioNum,
    precioM2: precioNum,
    precioBase: precioNum,
    unidad: item.unidad || 'm2',
    unidadMedida: item.unidadMedida || 'm²',
    visible: item.visible !== false,
    activo: item.activo !== false,
    active: item.visible !== false,
  });

  if (item.id) {
    const ref = doc(db, FIRESTORE_COLLECTIONS.RECUBRIMIENTOS, item.id);
    const { id: _id, ...updateData } = data;
    await setDoc(ref, updateData, { merge: true });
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
  return snapshot.docs.map(docSnap => {
    const data = docSnap.data() as any;
    const precioML = pickPositivePrice(data.precioML, data.precio, data.precioBase, data.precio_base);
    return {
      id: docSnap.id,
      ...data,
      precio: precioML,
      precioML,
      imagenes: data.imagenes || [],
      ancho: typeof data.ancho === 'number' ? data.ancho : 0,
      largo: typeof data.largo === 'number' ? data.largo : 0,
      grosor: typeof data.grosor === 'number' ? data.grosor : 0,
    } as Coronacion;
  });
};

export const saveCoronacion = async (item: Coronacion): Promise<void> => {
  const precioNum = pickPositivePrice(item.precio, item.precioML);
  const familia = item.familia || normalizeFamiliaKey(item.material || item.nombre, 'coronacion');
  const gama = item.gama || normalizeGama(item.categoria || item.calidad);
  const data = stripUndefinedDeep({
    ...item,
    imagenes: item.imagenes || [],
    familia,
    material: item.material || getFamiliaLabel(familia, 'coronacion'),
    gama,
    categoria: item.categoria || gama,
    precio: precioNum,
    precioML: precioNum,
    precioBase: precioNum,
    unidad: item.unidad || 'ml',
    unidadMedida: item.unidadMedida || 'ml',
    visible: item.visible !== false,
    activo: item.activo !== false,
    active: item.visible !== false,
  });

  if (item.id) {
    const ref = doc(db, FIRESTORE_COLLECTIONS.CORONACIONES, item.id);
    const { id: _id, ...updateData } = data;
    await setDoc(ref, updateData, { merge: true });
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
    ? FIRESTORE_COLLECTIONS.RECUBRIMIENTOS_MATERIALES
    : FIRESTORE_COLLECTIONS.CORONACIONES_MATERIALES;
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

export interface SyncAcabadosResult {
  recubrimientosSynced: number;
  coronacionesSynced: number;
  categoriasEnsured: number;
  familiasEnsured: number;
  legacyRepaired: number;
}

const syncGamasCollection = async (
  collectionName: string,
  tipo: 'recubrimiento' | 'coronacion'
): Promise<number> => {
  const gamasBase = tipo === 'recubrimiento' ? RECUBRIMIENTO_GAMAS_BASE : CORONACION_GAMAS_BASE;
  const existingSnap = await getDocs(collection(db, collectionName));
  const existingByName = new Map<string, string>();
  existingSnap.docs.forEach(d => {
    const nombre = String(d.data()?.nombre || '').trim();
    if (nombre) {
      existingByName.set(normalizeGama(nombre), d.id);
    }
  });

  let count = 0;
  for (const gama of gamasBase) {
    const existingId = existingByName.get(gama.nombre);
    const targetId = existingId || gama.id;
    const precioRef =
      tipo === 'recubrimiento' ? gama.precioRefRecubrimiento : gama.precioRefCoronacion;
    await setDoc(
      doc(db, collectionName, targetId),
      stripUndefinedDeep({
        nombre: gama.nombre,
        precio: precioRef,
        precioBase: precioRef,
        ...(tipo === 'recubrimiento' ? { precio_ref_m2: precioRef } : { precio_ref_ml: precioRef }),
        descripcion: gama.descripcion,
        orden: gama.orden,
        activo: true,
        active: true,
      }),
      { merge: true }
    );
    count += 1;
  }
  return count;
};

const syncFamiliasCollection = async (
  collectionName: string,
  tipo: 'recubrimiento' | 'coronacion'
): Promise<number> => {
  const metas = tipo === 'recubrimiento' ? RECUBRIMIENTO_FAMILIAS_META : CORONACION_FAMILIAS_META;
  const existingSnap = await getDocs(collection(db, collectionName));
  const existingDocsByFamilia = new Map<string, { id: string; precio: number }[]>();

  existingSnap.docs.forEach(d => {
    const data = d.data() as any;
    const key = normalizeFamiliaKey(data.familia || data.nombre || d.id, tipo);
    const precio = pickPositivePrice(data.precio, data.precioBase, data.precio_base);
    const arr = existingDocsByFamilia.get(key) || [];
    arr.push({ id: d.id, precio });
    existingDocsByFamilia.set(key, arr);
  });

  let count = 0;
  for (const meta of metas) {
    const precioBasico = meta.preciosGama['Básico'];
    const payload = stripUndefinedDeep({
      nombre: meta.label,
      familia: meta.id,
      descripcion: meta.descripcion,
      texturaTipo: meta.texturaTipo,
      unidad: meta.unidad,
      precio: precioBasico,
      precioBase: precioBasico,
      precio_base: precioBasico,
      preciosGama: meta.preciosGama,
      activo: true,
      active: true,
    });

    await setDoc(doc(db, collectionName, meta.id), payload, { merge: true });
    count += 1;

    // Si existía otro doc previo de la misma familia con precio 0 o placeholder 10 €, lo saneamos sin borrarlo
    const matches = existingDocsByFamilia.get(meta.id) || [];
    for (const match of matches) {
      if (match.id !== meta.id && (match.precio <= 0 || match.precio === 10)) {
        await setDoc(
          doc(db, collectionName, match.id),
          {
            familia: meta.id,
            precio: precioBasico,
            precioBase: precioBasico,
            precio_base: precioBasico,
            activo: true,
          },
          { merge: true }
        );
      }
    }
  }

  return count;
};

const repairLegacyItemsInCollection = async (
  collectionName: string,
  tipo: 'recubrimiento' | 'coronacion',
  baseIds: Set<string>
): Promise<number> => {
  const snap = await getDocs(collection(db, collectionName));
  let repaired = 0;
  for (const d of snap.docs) {
    if (baseIds.has(d.id)) continue;
    const data = d.data() as any;
    const currentPrice = pickPositivePrice(
      tipo === 'recubrimiento' ? data.precioM2 : data.precioML,
      data.precio,
      data.precioBase,
      data.precio_base
    );
    if (currentPrice <= 0 || currentPrice === 10) {
      const familia = normalizeFamiliaKey(
        data.familia || data.material || data.tipo || data.nombre,
        tipo
      );
      const gama = normalizeGama(data.gama || data.categoria || data.calidad);
      const precioReal = getBasePriceForFamiliaGama(familia, gama, tipo);
      await setDoc(
        doc(db, collectionName, d.id),
        {
          familia,
          gama,
          precio: precioReal,
          ...(tipo === 'recubrimiento' ? { precioM2: precioReal } : { precioML: precioReal }),
          precioBase: precioReal,
        },
        { merge: true }
      );
      repaired += 1;
    }
  }
  return repaired;
};

/**
 * Sincroniza de forma idempotente y no destructiva el catálogo maestro de 59 acabados
 * (34 recubrimientos + 25 coronaciones), 3 gamas y 8 familias en Firestore usando `setDoc(..., { merge: true })`.
 */
export const sincronizarCatalogoAcabadosBase = async (): Promise<SyncAcabadosResult> => {
  const [catRec, catCor, famRec, famCor] = await Promise.all([
    syncGamasCollection(FIRESTORE_COLLECTIONS.RECUBRIMIENTOS_CATEGORIAS, 'recubrimiento'),
    syncGamasCollection(FIRESTORE_COLLECTIONS.CORONACIONES_CATEGORIAS, 'coronacion'),
    syncFamiliasCollection(FIRESTORE_COLLECTIONS.RECUBRIMIENTOS_MATERIALES, 'recubrimiento'),
    syncFamiliasCollection(FIRESTORE_COLLECTIONS.CORONACIONES_MATERIALES, 'coronacion'),
  ]);

  const recIds = new Set(RECUBRIMIENTOS_CATALOGO_BASE.map(i => i.id));
  const corIds = new Set(CORONACIONES_CATALOGO_BASE.map(i => i.id));

  await Promise.all([
    ...RECUBRIMIENTOS_CATALOGO_BASE.map(item =>
      setDoc(
        doc(db, FIRESTORE_COLLECTIONS.RECUBRIMIENTOS, item.id),
        stripUndefinedDeep({
          nombre: item.nombre,
          familia: item.familia,
          material: item.familiaLabel,
          material_id: item.familia,
          gama: item.gama,
          categoria: item.gama,
          categoria_id: `gama_${item.gama.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')}`,
          calidad: item.gama,
          precio: item.precio,
          precioM2: item.precio,
          precioBase: item.precio,
          unidad: item.unidad,
          unidadMedida: 'm²',
          colorHex: item.colorHex,
          colorSecundarioHex: item.colorSecundarioHex,
          colorJuntaHex: item.colorJuntaHex,
          aguaTinteHex: item.aguaTinteHex,
          texturaTipo: item.texturaTipo,
          fabricante: item.fabricante,
          serie: item.serie,
          urlFabricante: item.urlFabricante,
          tipoSuperficie: 'superficie_mojada',
          visible: true,
          activo: true,
          active: true,
          ordenVisualizacion: item.orden,
          imagenes: [],
        }),
        { merge: true }
      )
    ),
    ...CORONACIONES_CATALOGO_BASE.map(item =>
      setDoc(
        doc(db, FIRESTORE_COLLECTIONS.CORONACIONES, item.id),
        stripUndefinedDeep({
          nombre: item.nombre,
          familia: item.familia,
          material: item.familiaLabel,
          material_id: item.familia,
          gama: item.gama,
          categoria: item.gama,
          categoria_id: `gama_${item.gama.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')}`,
          calidad: item.gama,
          precio: item.precio,
          precioML: item.precio,
          precioBase: item.precio,
          unidad: item.unidad,
          unidadMedida: 'ml',
          colorHex: item.colorHex,
          colorSecundarioHex: item.colorSecundarioHex,
          colorJuntaHex: item.colorJuntaHex,
          texturaTipo: item.texturaTipo,
          fabricante: item.fabricante,
          serie: item.serie,
          urlFabricante: item.urlFabricante,
          tipoPerimetro: 'perimetro_coronacion',
          visible: true,
          activo: true,
          active: true,
          ordenVisualizacion: item.orden,
          imagenes: [],
        }),
        { merge: true }
      )
    ),
  ]);

  const [repRec, repCor] = await Promise.all([
    repairLegacyItemsInCollection(FIRESTORE_COLLECTIONS.RECUBRIMIENTOS, 'recubrimiento', recIds),
    repairLegacyItemsInCollection(FIRESTORE_COLLECTIONS.CORONACIONES, 'coronacion', corIds),
  ]);

  return {
    recubrimientosSynced: RECUBRIMIENTOS_CATALOGO_BASE.length,
    coronacionesSynced: CORONACIONES_CATALOGO_BASE.length,
    categoriasEnsured: catRec + catCor,
    familiasEnsured: famRec + famCor,
    legacyRepaired: repRec + repCor,
  };
};

/**
 * Actualiza el precio en bloque de todos los modelos de una gama (y opcionalmente una familia)
 * en Firestore sin alterar colores ni descripciones.
 */
export const actualizarPrecioPorGama = async (
  tipo: 'recubrimiento' | 'coronacion',
  familia: string | 'todas',
  gama: GamaAcabado,
  nuevoPrecio: number
): Promise<number> => {
  const precioValido = Math.round((Number(nuevoPrecio) + Number.EPSILON) * 100) / 100;
  if (!Number.isFinite(precioValido) || precioValido <= 0) {
    throw new Error('El precio debe ser mayor que 0 €.');
  }

  const colName =
    tipo === 'recubrimiento'
      ? FIRESTORE_COLLECTIONS.RECUBRIMIENTOS
      : FIRESTORE_COLLECTIONS.CORONACIONES;
  const snap = await getDocs(collection(db, colName));

  const updates: Promise<void>[] = [];
  snap.docs.forEach(d => {
    const data = d.data() as any;
    const itemGama = normalizeGama(data.gama || data.categoria || data.calidad);
    const itemFamilia = normalizeFamiliaKey(
      data.familia || data.material || data.tipo || data.nombre,
      tipo
    );
    const matchesFamilia = familia === 'todas' || itemFamilia === familia;
    if (itemGama === gama && matchesFamilia) {
      updates.push(
        setDoc(
          doc(db, colName, d.id),
          {
            precio: precioValido,
            ...(tipo === 'recubrimiento'
              ? { precioM2: precioValido }
              : { precioML: precioValido }),
            precioBase: precioValido,
          },
          { merge: true }
        )
      );
    }
  });

  if (familia !== 'todas' && gama === 'Básico') {
    const matCol =
      tipo === 'recubrimiento'
        ? FIRESTORE_COLLECTIONS.RECUBRIMIENTOS_MATERIALES
        : FIRESTORE_COLLECTIONS.CORONACIONES_MATERIALES;
    updates.push(
      setDoc(
        doc(db, matCol, familia),
        {
          precio: precioValido,
          precioBase: precioValido,
          precio_base: precioValido,
        },
        { merge: true }
      )
    );
  }

  await Promise.all(updates);
  return updates.length - (familia !== 'todas' && gama === 'Básico' ? 1 : 0);
};
