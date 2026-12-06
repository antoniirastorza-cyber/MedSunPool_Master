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
import { FIRESTORE_COLLECTIONS } from '../constants/firestore';
import { ComponenteFiltracion, GrupoFiltracion } from '../types';
import { db } from './firebase';

export const getGruposFiltracion = async (
  onlyVisible: boolean = false
): Promise<GrupoFiltracion[]> => {
  try {
    console.log('[getGruposFiltracion] Starting fetch, onlyVisible:', onlyVisible);
    let q = query(collection(db, FIRESTORE_COLLECTIONS.GRUPOS_FILTRACION));

    if (onlyVisible) {
      q = query(
        collection(db, FIRESTORE_COLLECTIONS.GRUPOS_FILTRACION),
        where('activo', '==', true)
      );
    }

    const snapshot = await getDocs(q);
    console.log('[getGruposFiltracion] Snapshot size:', snapshot.size, 'docs');

    const groups = snapshot.docs.map(doc => {
      const data = doc.data() as any;
      // Support both new 'componentes_vinculados' and legacy 'componentes'
      const rawComponents = data.componentes_vinculados || data.componentes || [];

      return {
        id: doc.id,
        nombre: data.nombre || 'Grupo Sin Nombre',
        numero: data.referencia || data.numero || '',
        descripcion: data.descripcion || '',
        precio: typeof data.precio_base === 'number' ? data.precio_base : data.precio || 0,
        volumenMin: data.rango_volumen?.minimo ?? data.volumenMin ?? 0,
        volumenMax: data.rango_volumen?.maximo ?? data.volumenMax ?? 0,
        visible: data.activo !== undefined ? data.activo : true,
        recomendado: data.recomendado || false,
        componentes: Array.isArray(rawComponents)
          ? rawComponents.map((c: any) => {
              const rawTipo = c.tipo || 'Otro';
              // Capitalize first letter (e.g. 'bomba' -> 'Bomba')
              const tipo = rawTipo.charAt(0).toUpperCase() + rawTipo.slice(1).toLowerCase();
              return {
                tipo: tipo,
                cantidad: c.cantidad || 1,
                componente_id: c.componente_id || c.componenteId || c.productoId || '',
                coleccion: c.coleccion || 'equipamiento_basico',
                obligatorio: c.obligatorio !== undefined ? c.obligatorio : true,
              };
            })
          : [],
      } as GrupoFiltracion;
    });

    return groups.sort((a, b) => a.volumenMin - b.volumenMin);
  } catch (error) {
    console.error('[getGruposFiltracion] Error fetching filtration groups:', error);
    return [];
  }
};

export const getRecommendedGroup = (
  groups: GrupoFiltracion[],
  volume: number
): GrupoFiltracion | null => {
  return groups.find(g => volume >= g.volumenMin && volume <= g.volumenMax) || null;
};

/**
 * Obtiene el grupo de filtración adecuado para un volumen específico
 * Prioriza grupos marcados como "recomendado" y filtra solo grupos activos
 * @param volumenM3 - Volumen de la piscina en m³
 * @returns Grupo de filtración o null si no hay ninguno adecuado
 */
export const getGrupoFiltracionParaVolumen = async (
  volumenM3: number
): Promise<GrupoFiltracion | null> => {
  try {
    console.log(`[getGrupoFiltracionParaVolumen] Buscando grupo para volumen: ${volumenM3}m³`);

    // 1. Obtener solo grupos activos
    const grupos = await getGruposFiltracion(true);

    if (grupos.length === 0) {
      console.warn('[getGrupoFiltracionParaVolumen] No hay grupos activos disponibles');
      return null;
    }

    // 2. Filtrar grupos que contengan el volumen en su rango
    const gruposValidos = grupos.filter(
      g => volumenM3 >= g.volumenMin && volumenM3 <= g.volumenMax
    );

    if (gruposValidos.length === 0) {
      console.warn(
        `[getGrupoFiltracionParaVolumen] No hay grupo para volumen ${volumenM3}m³. ` +
          `Rangos disponibles: ${grupos.map(g => `${g.nombre}(${g.volumenMin}-${g.volumenMax})`).join(', ')}`
      );
      return null;
    }

    // 3. Priorizar grupos marcados como recomendados
    const recomendado = gruposValidos.find(g => g.recomendado);
    if (recomendado) {
      console.log(
        `[getGrupoFiltracionParaVolumen] Grupo recomendado seleccionado: ${recomendado.nombre} ` +
          `(${recomendado.volumenMin}-${recomendado.volumenMax}m³) - ${recomendado.precio}€`
      );
      return recomendado;
    }

    // 4. Si no hay recomendado, devolver el primero (ya ordenados por volumenMin)
    const seleccionado = gruposValidos[0];
    console.log(
      `[getGrupoFiltracionParaVolumen] Grupo seleccionado: ${seleccionado.nombre} ` +
        `(${seleccionado.volumenMin}-${seleccionado.volumenMax}m³) - ${seleccionado.precio}€`
    );
    return seleccionado;
  } catch (error) {
    console.error('[getGrupoFiltracionParaVolumen] Error:', error);
    return null;
  }
};

export const saveGrupoFiltracion = async (group: GrupoFiltracion): Promise<void> => {
  const componentsClean =
    group.componentes?.map(c => ({
      tipo: c.tipo,
      cantidad: Number(c.cantidad) || 1,
      componente_id: c.componente_id || c.componenteId || '',
      coleccion: c.coleccion || 'equipamiento_basico',
      obligatorio: c.obligatorio !== undefined ? c.obligatorio : true,
    })) || [];

  const data = {
    referencia: group.numero || '',
    nombre: group.nombre,
    descripcion: group.descripcion || '',

    rango_volumen: {
      minimo: Number(group.volumenMin) || 0,
      maximo: Number(group.volumenMax) || 0,
    },

    precio_base: Number(group.precio) || 0,

    activo: group.visible,
    recomendado: group.recomendado || false,

    componentes_vinculados: componentsClean, // New standard field
    componentes: componentsClean, // Keep for legacy compatibility if needed

    updatedAt: serverTimestamp(),
  };

  if (group.id) {
    const ref = doc(db, FIRESTORE_COLLECTIONS.GRUPOS_FILTRACION, group.id);
    await updateDoc(ref, data);
  } else {
    await addDoc(collection(db, FIRESTORE_COLLECTIONS.GRUPOS_FILTRACION), {
      ...data,
      createdAt: serverTimestamp(),
    });
  }
};

export const deleteGrupoFiltracion = async (id: string): Promise<void> => {
  await deleteDoc(doc(db, FIRESTORE_COLLECTIONS.GRUPOS_FILTRACION, id));
};

// --- Componentes de Filtración ---

export interface GetComponentesOptions {
  soloActivos?: boolean;
  tipo?: string; // Filtrar por tipo: 'Filtro', 'Bomba', 'Robot' etc.
  categoria?: string; // Filtrar por categoría
  coleccion?: string; // Opcional: forzar colección
}

export const getComponentesFiltracion = async (
  opciones: GetComponentesOptions = {}
): Promise<ComponenteFiltracion[]> => {
  try {
    console.log('[getComponentesFiltracion] Fetch options:', opciones);

    // Determine target collection(s) based on type or explicit collection
    const targetCollections: string[] = [];

    if (opciones.coleccion) {
      targetCollections.push(opciones.coleccion);
    } else if (opciones.tipo) {
      // Heuristic mapping from Type to Collection
      const typeLower = opciones.tipo.toLowerCase();

      if (['robot', 'limpiafondos'].some(t => typeLower.includes(t))) {
        targetCollections.push(FIRESTORE_COLLECTIONS.ROBOTS_LIMPIADORES);
      } else if (['led', 'foco', 'iluminacion', 'lampara'].some(t => typeLower.includes(t))) {
        targetCollections.push(FIRESTORE_COLLECTIONS.ILUMINACION);
      } else if (['klimatizacion', 'bomba_calor'].some(t => typeLower.includes(t))) {
        targetCollections.push(FIRESTORE_COLLECTIONS.CLIMATIZACION);
      } else if (typeLower === 'accesorio') {
        targetCollections.push(FIRESTORE_COLLECTIONS.ACCESORIOS);
      } else if (typeLower === 'otro') {
        targetCollections.push(FIRESTORE_COLLECTIONS.OTROS);
      } else {
        // Default: Equipamiento Básico (Pumps, Filters, etc.)
        targetCollections.push(FIRESTORE_COLLECTIONS.EQUIPAMIENTO_BASICO);
      }
    } else {
      // Si no hay opciones, cargamos el "universo" de componentes para el manager
      targetCollections.push(
        FIRESTORE_COLLECTIONS.EQUIPAMIENTO_BASICO,
        FIRESTORE_COLLECTIONS.ILUMINACION,
        FIRESTORE_COLLECTIONS.ACCESORIOS,
        FIRESTORE_COLLECTIONS.OTROS
      );
    }

    let allDocs: any[] = [];

    for (const colName of targetCollections) {
      let q = query(collection(db, colName));
      const filters = [];

      if (opciones.soloActivos) {
        filters.push(where('activo', '==', true));
      }
      if (opciones.tipo) {
        // Note: 'tipo' field might create issues if different collections use different casing or naming.
        // Usually, we filter by type within the collection.
        // For robots, type might be 'con_cable_hidraulico'.
        // If query is 'Robot', we might not want to filter by equality if the field is different.
        // BUT, the UI usually passes the EXACT type string if it wants filtering.
        // If generic 'Robot' is passed but DB has specific types, this `where` might return empty.
        // We will assume UI passes correct types or we rely on client-side filtering if needed.
        // For basic equipment, types are 'bomba', 'filtro'.
        filters.push(where('tipo', '==', opciones.tipo));
      }

      // Add filters
      if (filters.length > 0) {
        q = query(collection(db, colName), ...filters);
      }

      const snapshot = await getDocs(q);
      const docs = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id, _collection: colName }));
      allDocs = [...allDocs, ...docs];
    }

    // Transform to standard ComponenteFiltracion
    const componentes = allDocs
      .map((data: any) => {
        return {
          id: data.id,
          nombre: data.nombre || 'Sin Nombre',
          tipo: data.tipo || 'otro', // Fallback for missing type
          categoria: data.categoria || data.gama || '',
          coleccion: data._collection,
          precio_base:
            typeof data.precio_base === 'number'
              ? data.precio_base
              : data.precios?.precio || data.precios?.precio_base || data.precio || 0,
          activo: data.activo !== undefined ? data.activo : true,
          especificaciones: data.especificaciones || data.caracteristicas || {},
          descripcion: data.descripcion,
          imagenes: data.imagenes || [],
        } as ComponenteFiltracion;
      })
      .filter(c => c.id !== '_plantilla');

    return componentes;
  } catch (error) {
    console.error('[getComponentesFiltracion] Error:', error);
    return [];
  }
};

export interface SkimmerCatalogOption {
  id: string;
  nombre: string;
  precio: number;
}

export const extractSkimmerCatalogOptions = (
  sources: Array<{
    id?: string;
    nombre?: string;
    tipo?: string;
    categoria?: string;
    categoria_nombre?: string;
    precio?: number;
    precio_base?: number;
    precioBase?: number;
  }>
): SkimmerCatalogOption[] => {
  const seen = new Map<string, SkimmerCatalogOption>();
  for (const item of sources || []) {
    const label = `${item.nombre || ''} ${item.tipo || ''} ${item.categoria || ''} ${item.categoria_nombre || ''}`;
    if (!/skimmer/i.test(label)) continue;
    const id = item.id || item.nombre || 'skimmer';
    const rawPrice =
      typeof item.precio_base === 'number'
        ? item.precio_base
        : typeof item.precioBase === 'number'
          ? item.precioBase
          : typeof item.precio === 'number'
            ? item.precio
            : 0;
    const prev = seen.get(id);
    if (!prev || (prev.precio <= 0 && rawPrice > 0)) {
      seen.set(id, {
        id,
        nombre: item.nombre || 'Skimmer',
        precio: Math.max(0, rawPrice),
      });
    }
  }
  return Array.from(seen.values()).sort((a, b) => a.precio - b.precio);
};

export const calculateExtraSkimmersCost = (
  extraSkimmersCount: number,
  unitPrice: number
): number => {
  const safeCount = Number.isFinite(extraSkimmersCount)
    ? Math.max(0, Math.floor(extraSkimmersCount))
    : 0;
  const safePrice = Number.isFinite(unitPrice) ? Math.max(0, unitPrice) : 0;
  return Number((safeCount * safePrice).toFixed(2));
};
