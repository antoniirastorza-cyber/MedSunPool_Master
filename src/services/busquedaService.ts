import { collection, getDocs, limit, query } from 'firebase/firestore';
import { FIRESTORE_COLLECTIONS } from '../constants/firestore';
import {
  PiscinaPersonalizadaPayload,
  Product,
  SearchFilters,
  SearchResult,
  UserProfile,
  UserRole,
} from '../types';
import { db } from './firebase';

export const globalSearch = async (term: string): Promise<SearchResult[]> => {
  if (!term || term.length < 2) return [];
  const lowerTerm = term.toLowerCase();
  const results: SearchResult[] = [];

  try {
    // 1. Search Quotes
    const quotesQ = query(collection(db, FIRESTORE_COLLECTIONS.PRESUPUESTOS), limit(50));
    const quotesSnap = await getDocs(quotesQ);

    quotesSnap.forEach(doc => {
      const data = doc.data() as PiscinaPersonalizadaPayload;
      if (
        data.clienteNombre?.toLowerCase().includes(lowerTerm) ||
        doc.id.toLowerCase().includes(lowerTerm)
      ) {
        results.push({
          id: doc.id,
          tipo: 'Presupuesto',
          titulo: data.clienteNombre || 'Sin nombre',
          descripcion: `ID: ${doc.id.substring(0, 6)}... | ${data.tipo}`,
          valor: `${data.costes.total.toLocaleString()}€`,
          estado: data.estado,
          fecha: data.fecha,
          link: `/quotes`,
        });
      }
    });

    // 2. Search Products
    const productsQ = query(collection(db, FIRESTORE_COLLECTIONS.PRODUCTOS), limit(50));
    const productsSnap = await getDocs(productsQ);

    productsSnap.forEach(doc => {
      const data = doc.data() as Product;
      if (
        data.nombre.toLowerCase().includes(lowerTerm) ||
        data.categoria.toLowerCase().includes(lowerTerm)
      ) {
        results.push({
          id: doc.id,
          tipo: 'Producto',
          titulo: data.nombre,
          descripcion: `${data.categoria} - ${data.subcategoria || ''}`,
          valor: `${data.precioBase}€`,
          estado: data.activo ? 'Activo' : 'Inactivo',
          link: `/catalog`,
        });
      }
    });

    // 3. Search Users
    const usersQ = query(collection(db, FIRESTORE_COLLECTIONS.USUARIOS));
    const usersSnap = await getDocs(usersQ);

    usersSnap.forEach(doc => {
      const data = doc.data() as any;
      const name = data.nombreMostrado || data.displayName;
      if (
        name?.toLowerCase().includes(lowerTerm) ||
        data.email.toLowerCase().includes(lowerTerm) ||
        data.empresa?.toLowerCase().includes(lowerTerm)
      ) {
        results.push({
          id: doc.id,
          tipo: data.rol === 'cliente' || data.role === 'Cliente' ? 'Cliente' : 'Usuario',
          titulo: name || data.email,
          descripcion: `${data.rol || data.role} - ${data.empresa || 'Sin empresa'}`,
          link:
            data.rol === 'cliente' || data.role === 'Cliente' ? `/admin/clients` : `/admin/users`,
        });
      }
    });
  } catch (e) {
    console.error('Global search error:', e);
  }

  return results;
};

// --- Local Storage Persistence ---

const STORAGE_KEY = 'medsun_saved_searches';

export const saveSearchFilter = (
  name: string,
  context: 'quotes' | 'products' | 'clients',
  filters: SearchFilters
) => {
  const saved = getSavedSearches();
  const newSearch = { id: Date.now().toString(), name, context, filters };
  saved.push(newSearch);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
};

export const getSavedSearches = (): any[] => {
  const str = localStorage.getItem(STORAGE_KEY);
  return str ? JSON.parse(str) : [];
};

export const deleteSavedSearch = (id: string) => {
  const saved = getSavedSearches().filter(s => s.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
};

// --- Filter Logic Helpers ---

export const filterQuotes = (quotes: PiscinaPersonalizadaPayload[], filters: SearchFilters) => {
  return quotes
    .filter(q => {
      if (
        filters.texto &&
        !q.clienteNombre?.toLowerCase().includes(filters.texto.toLowerCase()) &&
        !q.id?.includes(filters.texto)
      )
        return false;
      if (filters.estado && filters.estado !== 'all' && q.estado !== filters.estado) return false;

      if (filters.fechaInicio && q.fecha) {
        const start = new Date(filters.fechaInicio);
        const qDate = new Date(q.fecha.seconds * 1000);
        if (qDate < start) return false;
      }
      if (filters.fechaFin && q.fecha) {
        const end = new Date(filters.fechaFin);
        end.setHours(23, 59, 59);
        const qDate = new Date(q.fecha.seconds * 1000);
        if (qDate > end) return false;
      }

      if (filters.precioMin && q.costes.total < filters.precioMin) return false;
      if (filters.precioMax && q.costes.total > filters.precioMax) return false;
      if (filters.vendedorId && q.usuarioId !== filters.vendedorId) return false;

      return true;
    })
    .sort((a, b) => {
      const dateA = a.fecha?.seconds || 0;
      const dateB = b.fecha?.seconds || 0;
      return dateB - dateA;
    });
};

export const filterProducts = (products: Product[], filters: SearchFilters) => {
  return products.filter(p => {
    if (filters.texto && !p.nombre.toLowerCase().includes(filters.texto.toLowerCase()))
      return false;
    if (filters.categoria && filters.categoria !== 'all' && p.categoria !== filters.categoria)
      return false;
    // Only filter by activo if it's explicitly set to true or false (not undefined)
    if (typeof filters.activo === 'boolean' && p.activo !== filters.activo) return false;
    if (filters.precioMin && p.precioBase < filters.precioMin) return false;
    if (filters.precioMax && p.precioBase > filters.precioMax) return false;
    return true;
  });
};

export const filterClients = (users: UserProfile[], filters: SearchFilters) => {
  return users.filter(u => {
    if (u.role !== UserRole.CLIENTE) return false;
    if (
      filters.texto &&
      !u.nombreMostrado?.toLowerCase().includes(filters.texto.toLowerCase()) &&
      !u.email.toLowerCase().includes(filters.texto.toLowerCase())
    )
      return false;
    if (filters.conEmail && !u.email) return false;
    if (filters.conTelefono && !u.telefono) return false;
    if (filters.vendedorAsignado && u.vendedorAsignado !== filters.vendedorAsignado) return false;
    return true;
  });
};
