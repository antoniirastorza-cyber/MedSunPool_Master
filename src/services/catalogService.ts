import { collection, DocumentData, getDocs, query, where } from 'firebase/firestore';
import { FIRESTORE_COLLECTIONS } from '../constants/firestore';
import { CatalogFilters, CatalogItemType, UnifiedCatalogItem } from '../types/catalog';
import { pickPositivePrice } from '../utils/acabadosHelpers';
import { db } from './firebase';

class CatalogService {
  /**
   * Helper genérico para obtener items de una colección maestra.
   */
  private async fetchItemsFromCollection(
    collectionName: string,
    tipo: CatalogItemType,
    categoriaId: string, // El slug de categoria_producto
    categoriaNombreDefault: string
  ): Promise<UnifiedCatalogItem[]> {
    try {
      const q = query(collection(db, collectionName), where('active', '==', true));
      // Nota: Algunas colecciones usan 'visible' y otras 'active'. Intentamos manejar ambos casos en el mapeo,
      // pero para la query asumimos 'active' por defecto si el usuario lo creó así, o quitamos el filtro si falla mucho.
      // Dado el request del usuario: "Cada documento... tiene active: true", asumimos 'active'.
      // Si la colección usa 'visible', habría que ajustar.

      // Hacemos una query sin filtro de active inicialmente para mapear en memoria si los campos varían mucho,
      // o probamos con active. El usuario dijo: "categorías... tiene activa: true", pero las colecciones de productos
      // específicas podrían variar. Asumiremos que fetch all y filtrar en memoria es más seguro por ahora
      // para evitar indices faltantes, salvo que sea muy grande.

      const ref = collection(db, collectionName);
      const snapshot = await getDocs(ref);

      return snapshot.docs
        .map(doc => {
          const data = doc.data() as DocumentData;
          const isActive = data.active ?? data.visible ?? data.activo ?? true;

          // Si solo queremos items activos:
          if (!isActive) return null;

          return {
            ...data,
            id: doc.id,
            tipo,
            nombre: data.nombre || data.name || 'Sin Nombre',
            descripcion: data.descripcion || data.description,
            unidad: data.unidad || 'ud',
            precio: pickPositivePrice(
              data.precio,
              data.precioM2,
              data.precioML,
              data.precio_base,
              data.precioBase,
              data.price,
              data.precio_base_por_kw,
              data.precio_base_por_m2
            ),
            categoria_id: data.categoria_id || categoriaId, // Usar el del doc si existe, sino el default
            categoria_nombre: data.categoria_nombre || categoriaNombreDefault,
            visible: isActive,
            image: data.image || data.imagen || data.images?.[0] || '',
            imagenes: data.imagenes || data.images || [],
          } as UnifiedCatalogItem;
        })
        .filter((item): item is UnifiedCatalogItem => item !== null);
    } catch (error) {
      console.warn(`Error fetching from ${collectionName}:`, error);
      return []; // Devolver array vacío si la colección no existe aún
    }
  }

  // --- Specific Fetchers ---

  async getStandardPools(): Promise<UnifiedCatalogItem[]> {
    return this.fetchItemsFromCollection(
      FIRESTORE_COLLECTIONS.PISCINAS_ESTANDAR,
      'piscina',
      'piscinas_estandar',
      'Piscinas'
    );
  }

  async getCoverings(): Promise<UnifiedCatalogItem[]> {
    return this.fetchItemsFromCollection(
      FIRESTORE_COLLECTIONS.RECUBRIMIENTOS,
      'recubrimiento',
      'recubrimientos',
      'Recubrimientos'
    );
  }

  async getCoronations(): Promise<UnifiedCatalogItem[]> {
    return this.fetchItemsFromCollection(
      FIRESTORE_COLLECTIONS.CORONACIONES,
      'coronacion',
      'coronaciones',
      'Coronaciones'
    );
  }

  async getFilterationGroups(): Promise<UnifiedCatalogItem[]> {
    return this.fetchItemsFromCollection(
      FIRESTORE_COLLECTIONS.GRUPOS_FILTRACION,
      'grupo_filtracion',
      'sistemas_filtracion',
      'Filtración'
    );
  }

  async getLighting(): Promise<UnifiedCatalogItem[]> {
    return this.fetchItemsFromCollection(
      FIRESTORE_COLLECTIONS.ILUMINACION,
      'iluminacion',
      'iluminacion',
      'Iluminación'
    );
  }

  async getClimatization(): Promise<UnifiedCatalogItem[]> {
    return this.fetchItemsFromCollection(
      FIRESTORE_COLLECTIONS.CLIMATIZACION,
      'climatizacion',
      'climatizacion',
      'Climatización'
    );
  }

  async getCovers(): Promise<UnifiedCatalogItem[]> {
    return this.fetchItemsFromCollection(
      FIRESTORE_COLLECTIONS.CUBIERTAS,
      'cubierta',
      'cubiertas',
      'Cubiertas'
    );
  }

  async getStairs(): Promise<UnifiedCatalogItem[]> {
    return this.fetchItemsFromCollection(
      FIRESTORE_COLLECTIONS.ESCALERAS,
      'escalera',
      'escaleras',
      'Escaleras'
    );
  }

  async getCleaningSystems(): Promise<UnifiedCatalogItem[]> {
    return this.fetchItemsFromCollection(
      FIRESTORE_COLLECTIONS.SISTEMAS_LIMPIEZA,
      'sistema_limpieza',
      'sistemas_limpieza',
      'Limpieza'
    );
  }

  async getAccessories(): Promise<UnifiedCatalogItem[]> {
    return this.fetchItemsFromCollection(
      FIRESTORE_COLLECTIONS.ACCESORIOS,
      'accesorio',
      'accesorios',
      'Accesorios'
    );
  }

  async getBasicEquipment(): Promise<UnifiedCatalogItem[]> {
    return this.fetchItemsFromCollection(
      FIRESTORE_COLLECTIONS.EQUIPAMIENTO_BASICO,
      'equipamiento_basico',
      'equipamiento_basico',
      'Equipamiento Básico'
    );
  }

  async getExtraEquipment(): Promise<UnifiedCatalogItem[]> {
    return this.fetchItemsFromCollection(
      FIRESTORE_COLLECTIONS.EQUIPAMIENTO_EXTRA,
      'equipamiento_extra',
      'equipamiento_extra',
      'Equipamiento Extra'
    );
  }

  async getOthers(): Promise<UnifiedCatalogItem[]> {
    return this.fetchItemsFromCollection(FIRESTORE_COLLECTIONS.OTROS, 'otro', 'otros', 'Otros');
  }

  /**
   * Catálogo unificado: mezcla todas las colecciones.
   */
  async getUnifiedCatalog(): Promise<UnifiedCatalogItem[]> {
    const results = await Promise.all([
      this.getStandardPools(),
      this.getCoverings(),
      this.getCoronations(),
      this.getFilterationGroups(),
      this.getLighting(),
      this.getClimatization(),
      this.getCovers(),
      this.getStairs(),
      this.getCleaningSystems(),
      this.getAccessories(),
      this.getBasicEquipment(),
      this.getExtraEquipment(),
      this.getOthers(),
    ]);

    const items = results.flat();
    items.sort((a, b) => (a.nombre || '').localeCompare(b.nombre || ''));
    return items;
  }

  /**
   * Buscar un item por ID en todas las colecciones.
   */
  async getItemById(id: string): Promise<UnifiedCatalogItem | null> {
    // Lista de colecciones donde buscar
    const collectionsToCheck: { name: string; tipo: CatalogItemType; catId: string }[] = [
      {
        name: FIRESTORE_COLLECTIONS.PISCINAS_ESTANDAR,
        tipo: 'piscina',
        catId: 'piscinas_estandar',
      },
      {
        name: FIRESTORE_COLLECTIONS.RECUBRIMIENTOS,
        tipo: 'recubrimiento',
        catId: 'recubrimientos',
      },
      { name: FIRESTORE_COLLECTIONS.CORONACIONES, tipo: 'coronacion', catId: 'coronaciones' },
      {
        name: FIRESTORE_COLLECTIONS.GRUPOS_FILTRACION,
        tipo: 'grupo_filtracion',
        catId: 'sistemas_filtracion',
      },
      { name: FIRESTORE_COLLECTIONS.ILUMINACION, tipo: 'iluminacion', catId: 'iluminacion' },
      { name: FIRESTORE_COLLECTIONS.CLIMATIZACION, tipo: 'climatizacion', catId: 'climatizacion' },
      { name: FIRESTORE_COLLECTIONS.CUBIERTAS, tipo: 'cubierta', catId: 'cubiertas' },
      { name: FIRESTORE_COLLECTIONS.ESCALERAS, tipo: 'escalera', catId: 'escaleras' },
      {
        name: FIRESTORE_COLLECTIONS.SISTEMAS_LIMPIEZA,
        tipo: 'sistema_limpieza',
        catId: 'sistemas_limpieza',
      },
      { name: FIRESTORE_COLLECTIONS.ACCESORIOS, tipo: 'accesorio', catId: 'accesorios' },
      {
        name: FIRESTORE_COLLECTIONS.EQUIPAMIENTO_BASICO,
        tipo: 'equipamiento_basico',
        catId: 'equipamiento_basico',
      },
      {
        name: FIRESTORE_COLLECTIONS.EQUIPAMIENTO_EXTRA,
        tipo: 'equipamiento_extra',
        catId: 'equipamiento_extra',
      },
      { name: FIRESTORE_COLLECTIONS.OTROS, tipo: 'otro', catId: 'otros' },
    ];

    for (const col of collectionsToCheck) {
      try {
        const ref = collection(db, col.name);
        // Usamos query por ID documento (__name__)
        const q = query(ref, where('__name__', '==', id));
        const snapshot = await getDocs(q);

        if (!snapshot.empty) {
          const doc = snapshot.docs[0];
          const data = doc.data() as DocumentData;
          return {
            ...data,
            id: doc.id,
            tipo: col.tipo,
            nombre: data.nombre || data.name,
            precio: data.precio ?? 0,
            categoria_id: data.categoria_id || col.catId,
            visible: data.active ?? data.visible ?? true,
          } as UnifiedCatalogItem;
        }
      } catch (e) {
        // Ignorar error si colección no existe
        continue;
      }
    }

    return null;
  }

  /**
   * Búsqueda en memoria.
   */
  async searchCatalog(queryText: string, filters?: CatalogFilters): Promise<UnifiedCatalogItem[]> {
    const catalog = await this.getUnifiedCatalog();
    const q = (queryText || '').toLowerCase().trim();

    return catalog.filter(item => {
      const matchesText =
        !q ||
        (item.nombre && item.nombre.toLowerCase().includes(q)) ||
        (item.descripcion && item.descripcion.toLowerCase().includes(q));

      const matchesTipo = !filters?.tipo || item.tipo === filters.tipo;

      // Filtro por slug de categoría (categoria_id) o nombre
      const matchesCategoriaId =
        !filters?.categoria_id || item.categoria_id === filters.categoria_id;
      const matchesCategoriaNombre =
        !filters?.categoria_nombre || item.categoria_nombre === filters.categoria_nombre;

      const matchesVisible = filters?.visible === undefined || item.visible === filters.visible;
      const matchesPrecioMin =
        filters?.precio_min === undefined || (item.precio ?? 0) >= filters.precio_min;
      const matchesPrecioMax =
        filters?.precio_max === undefined || (item.precio ?? 0) <= filters.precio_max;

      return (
        matchesText &&
        matchesTipo &&
        matchesCategoriaId &&
        matchesCategoriaNombre &&
        matchesVisible &&
        matchesPrecioMin &&
        matchesPrecioMax
      );
    });
  }
}

export const catalogService = new CatalogService();
