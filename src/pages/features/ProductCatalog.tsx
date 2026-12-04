import {
  ArrowLeft,
  Bot,
  Box,
  ChevronRight,
  Droplets,
  Layers,
  LayoutGrid,
  Lightbulb,
  Package,
  Search,
  Thermometer,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import ClimatizacionConfigurador from '../../components/climatizacion/ClimatizacionConfigurador';
import FiltrationGroupTable from '../../components/filtration/FiltrationGroupTable';
import IluminacionConfigurador from '../../components/iluminacion/IluminacionConfigurador';
import LimpiezaConfigurador from '../../components/limpieza/LimpiezaConfigurador';
import { catalogService } from '../../services/catalogService';
import { getCategories } from '../../services/categoriasProductosService';
import { Category, SearchFilters, UnifiedCatalogItem } from '../../types';

type CatalogView =
  | 'menu'
  | 'filtration'
  | 'iluminacion'
  | 'climatizacion'
  | 'limpieza'
  | 'materials_menu'
  | 'materials_list'
  | 'product_categories'
  | 'product_list';

const ProductCatalog: React.FC = () => {
  // Data State
  const [globalItems, setGlobalItems] = useState<UnifiedCatalogItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  // View Specific Data State
  const [activeItems, setActiveItems] = useState<UnifiedCatalogItem[]>([]);

  // View State
  const [currentView, setCurrentView] = useState<CatalogView>('menu');
  const [pageTitle, setPageTitle] = useState('Catálogo de Productos');
  const [loading, setLoading] = useState(false);

  // Filters & Pagination
  const [filters, setFilters] = useState<SearchFilters>({});
  const PAGE_SIZE = 10;
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    try {
      const [cats, items] = await Promise.all([
        getCategories(),
        catalogService.getUnifiedCatalog(),
      ]);
      // console.log('Loaded Categories:', cats);
      // console.log('Loaded Unified Catalog Items:', items.length);
      setCategories(cats);
      setGlobalItems(items);
    } catch (e) {
      console.error('Error loading initial data', e);
    }
  };

  // --- ACTIONS ---

  const handleNavigate = async (
    view: CatalogView,
    title?: string,
    filterOverride?: Partial<SearchFilters>
  ) => {
    setLoading(true); // Artificial loading just for transition feel or if we were fetching
    setCurrentView(view);
    if (title) setPageTitle(title);
    setCurrentPage(1);
    setFilters({}); // Reset filters

    try {
      if (view === 'menu') {
        setActiveItems([]);
      } else if (view === 'materials_list') {
        const typeTarget = title?.includes('Recubrimientos') ? 'recubrimiento' : 'coronacion';
        const filtered = globalItems.filter(item => item.tipo === typeTarget);
        setActiveItems(filtered);
      } else if (view === 'product_list') {
        // Filter Logic
        let filtered = globalItems;

        if (filterOverride?.categoria_id) {
          const catId = filterOverride.categoria_id;

          if (catId === 'all') {
            // "Ver Todo": show all except pools structure and materials if desired,
            // or just everything. User usually expects "products" (equipment).
            // Let's exclude structure and materials to keep it clean, or show all.
            // Given the new structure, we probably want to show everything NOT 'piscina' Not 'recubrimiento' Not 'coronacion'
            // or just literally everything.
            // Let's show "everything that is a product-like item" (iluminacion, climatizacion, accesorios, etc.)
            filtered = globalItems.filter(
              item =>
                !['piscina', 'recubrimiento', 'coronacion', 'grupo_filtracion'].includes(item.tipo)
            );
          } else {
            // Direct ID match (slug)
            filtered = globalItems.filter(item => item.categoria_id === catId);
          }
        }

        setActiveItems(filtered);

        // We absorbed the category filter into the active list
        const filtersToState = { ...filterOverride };
        delete filtersToState.categoria_id;
        setFilters(prev => ({ ...prev, ...filtersToState }));
      }
    } catch (e) {
      console.error('Error navigating', e);
    } finally {
      setLoading(false);
    }
  };

  // --- FILTERING ---
  const filteredItems = useMemo(() => {
    if (currentView !== 'product_list' && currentView !== 'materials_list') return [];

    return activeItems.filter(item => {
      // Text Filter
      if (filters.texto) {
        const t = filters.texto.toLowerCase();
        const catName = (item.categoria_nombre || '').toLowerCase();

        if (
          !item.nombre.toLowerCase().includes(t) &&
          !catName.includes(t) &&
          !item.descripcion?.toLowerCase().includes(t)
        ) {
          return false;
        }
      }

      // Price Filter
      if (filters.precioMin && item.precio < filters.precioMin) return false;
      if (filters.precioMax && item.precio > filters.precioMax) return false;

      // Active
      if (filters.activo === true && !item.visible) return false;

      return true;
    });
  }, [activeItems, filters, currentView]);

  // --- PAGINATION HELPERS ---
  const totalPages = Math.ceil(filteredItems.length / PAGE_SIZE);
  const paginatedItems = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredItems.slice(start, start + PAGE_SIZE);
  }, [filteredItems, currentPage]);

  const renderMenu = () => (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto mt-10">
      <div
        onClick={() => handleNavigate('filtration', 'Grupos de Filtración')}
        className="bg-white p-8 rounded-2xl shadow-soft hover:shadow-xl transition-all cursor-pointer group border-t-4 border-blue-500"
      >
        <div className="bg-blue-50 w-16 h-16 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
          <Droplets className="text-blue-600" size={32} />
        </div>
        <h3 className="text-xl font-bold text-navy mb-2">Grupos de Filtración</h3>
        <p className="text-gray-500 text-sm">
          Kits completos de depuradora, bomba y filtro premontados.
        </p>
      </div>

      <div
        onClick={() => handleNavigate('iluminacion', 'Iluminación LED')}
        className="bg-white p-8 rounded-2xl shadow-soft hover:shadow-xl transition-all cursor-pointer group border-t-4 border-amber-500"
      >
        <div className="bg-amber-50 w-16 h-16 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
          <Lightbulb className="text-amber-600" size={32} />
        </div>
        <h3 className="text-xl font-bold text-navy mb-2">Iluminación LED</h3>
        <p className="text-gray-500 text-sm">Configura focos LED según el tamaño de tu piscina.</p>
      </div>

      <div
        onClick={() => handleNavigate('climatizacion', 'Climatización')}
        className="bg-white p-8 rounded-2xl shadow-soft hover:shadow-xl transition-all cursor-pointer group border-t-4 border-orange-500"
      >
        <div className="bg-orange-50 w-16 h-16 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
          <Thermometer className="text-orange-600" size={32} />
        </div>
        <h3 className="text-xl font-bold text-navy mb-2">Climatización</h3>
        <p className="text-gray-500 text-sm">Bombas de calor y paneles solares para tu piscina.</p>
      </div>

      <div
        onClick={() => handleNavigate('limpieza', 'Limpieza y Robots')}
        className="bg-white p-8 rounded-2xl shadow-soft hover:shadow-xl transition-all cursor-pointer group border-t-4 border-green-500"
      >
        <div className="bg-green-50 w-16 h-16 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
          <Bot className="text-green-600" size={32} />
        </div>
        <h3 className="text-xl font-bold text-navy mb-2">Limpieza y Robots</h3>
        <p className="text-gray-500 text-sm">Robots automáticos y sistema de limpieza.</p>
      </div>

      <div
        onClick={() => handleNavigate('materials_menu', 'Materiales y Acabados')}
        className="bg-white p-8 rounded-2xl shadow-soft hover:shadow-xl transition-all cursor-pointer group border-t-4 border-purple-500"
      >
        <div className="bg-purple-50 w-16 h-16 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
          <Layers className="text-purple-600" size={32} />
        </div>
        <h3 className="text-xl font-bold text-navy mb-2">Materiales y Acabados</h3>
        <p className="text-gray-500 text-sm">Recubrimientos (Liner, Gresite) y Coronaciones.</p>
      </div>

      <div
        onClick={() => handleNavigate('product_categories', 'Categorías de Productos')}
        className="bg-white p-8 rounded-2xl shadow-soft hover:shadow-xl transition-all cursor-pointer group border-t-4 border-cyan"
      >
        <div className="bg-cyan/10 w-16 h-16 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
          <Package className="text-cyan" size={32} />
        </div>
        <h3 className="text-xl font-bold text-navy mb-2">Productos Individuales</h3>
        <p className="text-gray-500 text-sm">
          Bombas, filtros, focos, material de empotrar y repuestos.
        </p>
      </div>
    </div>
  );

  const renderMaterialsMenu = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl mx-auto mt-10">
      <div
        onClick={() => handleNavigate('materials_list', 'Recubrimientos')}
        className="bg-white p-8 rounded-xl shadow-soft hover:shadow-lg cursor-pointer flex items-center gap-6 group"
      >
        <div className="bg-indigo-50 p-4 rounded-lg group-hover:bg-indigo-100 transition-colors">
          <LayoutGrid className="text-indigo-600" size={32} />
        </div>
        <div>
          <h3 className="text-xl font-bold text-navy">Recubrimientos</h3>
          <p className="text-gray-500">Liner, Lámina armada, Gresite...</p>
        </div>
        <ChevronRight className="ml-auto text-gray-300 group-hover:text-indigo-500" />
      </div>

      <div
        onClick={() => handleNavigate('materials_list', 'Coronaciones y Piedra')}
        className="bg-white p-8 rounded-xl shadow-soft hover:shadow-lg cursor-pointer flex items-center gap-6 group"
      >
        <div className="bg-orange-50 p-4 rounded-lg group-hover:bg-orange-100 transition-colors">
          <Box className="text-orange-600" size={32} />
        </div>
        <div>
          <h3 className="text-xl font-bold text-navy">Coronaciones</h3>
          <p className="text-gray-500">Piedra, Composite, Hormigón...</p>
        </div>
        <ChevronRight className="ml-auto text-gray-300 group-hover:text-orange-500" />
      </div>
    </div>
  );

  const renderCategoryGrid = () => (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
      {categories.map(cat => {
        if (!cat || !cat.name) return null;
        return (
          <button
            key={cat.id || Math.random()}
            // USANDO cat.id COMO SLUG DE CATEGORIA_ID
            onClick={() => handleNavigate('product_list', cat.name, { categoria_id: cat.id })}
            className="bg-white p-6 rounded-xl shadow-sm hover:shadow-md border border-gray-100 flex flex-col items-center justify-center gap-3 transition-all hover:-translate-y-1"
          >
            <div className="w-12 h-12 rounded-full bg-cyan/5 text-cyan flex items-center justify-center font-bold text-lg">
              {/* Intentar renderizar un icono si existe o la inicial */}
              {cat.icon
                ? // Si el icono es un string URL o nombre de clase, renderizarlo apropiadamente.
                  // Por simplicidad, asumimos inicial si es complejo el renderizado dinámico de strings a componentes
                  cat.name.charAt(0).toUpperCase()
                : cat.name.charAt(0).toUpperCase()}
            </div>
            <span className="font-bold text-navy text-center text-sm">{cat.name}</span>
          </button>
        );
      })}
      <button
        onClick={() =>
          handleNavigate('product_list', 'Todos los Productos', { categoria_id: 'all' })
        }
        className="bg-gray-50 p-6 rounded-xl shadow-sm hover:shadow-md border border-gray-100 flex flex-col items-center justify-center gap-3 transition-all hover:-translate-y-1"
      >
        <div className="w-12 h-12 rounded-full bg-gray-200 text-gray-500 flex items-center justify-center">
          <LayoutGrid size={24} />
        </div>
        <span className="font-bold text-gray-600 text-center text-sm">Ver Todo</span>
      </button>
    </div>
  );

  // --- QUANTITY STATE ---
  const [quantities, setQuantities] = useState<Record<string, number>>({});

  const handleQuantityChange = (id: string, val: string) => {
    const num = parseFloat(val);
    if (num >= 0) {
      setQuantities(prev => ({ ...prev, [id]: num }));
    }
  };

  const handleAddToQuote = (item: UnifiedCatalogItem) => {
    const qty = quantities[item.id] || 0;
    if (qty <= 0) {
      alert('Por favor, introduce una cantidad válida.');
      return;
    }
    const total = qty * item.precio;
    // TODO: Connect to a global CartContext or QuoteContext
    alert(
      `[SIMULACIÓN] Añadido al presupuesto:\nItem: ${item.nombre}\nCantidad: ${qty} ${item.unidad || 'uds'}\nTotal: ${total.toFixed(2)}€`
    );
  };

  const renderList = () => (
    <div className="bg-white rounded-xl shadow-soft overflow-hidden animate-fade-in mt-6">
      <div className="p-4 border-b border-gray-100 bg-gray-50 flex justify-between items-center">
        <h3 className="font-bold text-gray-700">Resultados ({filteredItems.length})</h3>

        {/* Simple search in list */}
        <div className="relative w-64">
          <Search size={14} className="absolute left-3 top-2.5 text-gray-400" />
          <input
            className="w-full pl-9 p-2 rounded-lg border border-gray-200 text-sm focus:ring-1 focus:ring-cyan"
            placeholder="Filtrar resultados..."
            value={filters.texto || ''}
            onChange={e => setFilters(prev => ({ ...prev, texto: e.target.value }))}
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-white text-gray-600 text-xs uppercase font-bold border-b border-gray-100">
            <tr>
              <th className="px-6 py-4 text-left">Producto</th>
              <th className="px-6 py-4 text-left">Categoría</th>
              <th className="px-6 py-4 text-center">Unidad/Specs</th>
              {/* Conditional Headers for Materials */}
              {currentView === 'materials_list' ? (
                <>
                  <th className="px-6 py-4 text-right">Precio Unit.</th>
                  <th className="px-6 py-4 text-center">
                    {pageTitle?.includes('Recubrimientos')
                      ? 'Cantidad (m²)'
                      : pageTitle?.includes('Coronaciones')
                        ? 'Cantidad (ml)'
                        : 'Cantidad'}
                  </th>
                  <th className="px-6 py-4 text-right">Total</th>
                  <th className="px-6 py-4 text-right">Acción</th>
                </>
              ) : (
                <th className="px-6 py-4 text-right">Precio Base</th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {loading ? (
              <tr>
                <td
                  colSpan={currentView === 'materials_list' ? 7 : 4}
                  className="p-8 text-center text-gray-500"
                >
                  <div className="animate-spin inline-block w-6 h-6 border-2 border-current border-t-transparent rounded-full text-cyan"></div>{' '}
                  Cargando...
                </td>
              </tr>
            ) : paginatedItems.length === 0 ? (
              <tr>
                <td
                  colSpan={currentView === 'materials_list' ? 7 : 4}
                  className="p-8 text-center text-gray-500"
                >
                  No se encontraron resultados.
                </td>
              </tr>
            ) : (
              paginatedItems.map(item => {
                // Accessing images safely
                const imgUrl =
                  item.imagenes && Array.isArray(item.imagenes) && item.imagenes.length > 0
                    ? item.imagenes[0].url
                    : item.image; // Fallback if singular image exists in data

                const isMaterial = item.tipo === 'recubrimiento' || item.tipo === 'coronacion';
                const qty = quantities[item.id] || 0;
                // Unit logic
                let unitLabel = item.unidad;
                // Force correct unit for managed materials if default is generic or missing
                if (!unitLabel || unitLabel === 'ud') {
                  if (item.tipo === 'recubrimiento') unitLabel = 'm²';
                  else if (item.tipo === 'coronacion') unitLabel = 'ml';
                  else unitLabel = 'ud';
                }

                return (
                  <tr
                    key={item.id || Math.random()}
                    className="hover:bg-blue-50/30 transition-colors group cursor-default"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-4">
                        {imgUrl ? (
                          <img
                            src={imgUrl}
                            alt=""
                            className="w-12 h-12 rounded-lg object-cover border border-gray-100 shadow-sm group-hover:scale-105 transition-transform"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-lg bg-gray-100 flex items-center justify-center text-gray-400">
                            <Package size={20} />
                          </div>
                        )}
                        <div>
                          <div className="font-bold text-navy">{item.nombre}</div>
                          <div className="text-xs text-gray-500 line-clamp-1 max-w-[250px]">
                            {item.descripcion}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-block px-2 py-1 rounded bg-gray-100 text-gray-600 text-xs font-bold border border-gray-200">
                        {item.categoria_nombre || item.categoria_id || item.categoria}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center text-xs text-gray-500 uppercase">
                      {/* Specs or Unit */}
                      {isMaterial ? (
                        <div className="flex flex-col gap-1">
                          <span className="font-bold">{item.calidad}</span>
                          <span>{item.material}</span>
                        </div>
                      ) : (
                        unitLabel
                      )}
                    </td>

                    {isMaterial ? (
                      <>
                        <td className="px-6 py-4 text-right text-navy font-mono">
                          {item.precio?.toFixed(2)} €/{unitLabel}
                        </td>
                        <td className="px-6 py-4 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={quantities[item.id] || ''}
                              placeholder="0"
                              onChange={e => handleQuantityChange(item.id, e.target.value)}
                              className="w-20 p-2 border border-gray-300 rounded text-center text-sm focus:ring-1 focus:ring-cyan"
                            />
                            <span className="text-gray-500 font-bold text-xs bg-gray-100 px-2 py-1.5 rounded border border-gray-200 min-w-[32px]">
                              {unitLabel}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right font-bold text-green-700 font-mono">
                          {((item.precio || 0) * qty).toFixed(2)} €
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button
                            onClick={() => handleAddToQuote(item)}
                            className="px-3 py-1 bg-cyan text-white text-xs font-bold rounded hover:bg-[#138496] shadow-sm active:transform active:scale-95"
                          >
                            Añadir
                          </button>
                        </td>
                      </>
                    ) : (
                      <td className="px-6 py-4 text-right text-navy font-mono font-bold">
                        {item.precio?.toFixed(2)} €
                      </td>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="p-4 border-t border-gray-100 flex items-center justify-between gap-4 bg-gray-50">
          <button
            disabled={currentPage === 1}
            onClick={() => setCurrentPage(p => p - 1)}
            className="px-4 py-2 text-sm font-medium text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-50 shadow-sm"
          >
            Anterior
          </button>

          <span className="text-sm font-medium text-gray-600">
            Página <span className="text-navy font-bold">{currentPage}</span> de {totalPages}
          </span>

          <button
            disabled={currentPage >= totalPages}
            onClick={() => setCurrentPage(p => p + 1)}
            className="px-4 py-2 text-sm font-medium text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-50 shadow-sm"
          >
            Siguiente
          </button>
        </div>
      )}
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto min-h-screen flex flex-col p-4 md:p-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <div>
          <button
            onClick={() => {
              if (currentView === 'materials_list')
                handleNavigate('materials_menu', 'Materiales y Acabados');
              else if (currentView === 'product_list')
                handleNavigate('product_categories', 'Categorías de Productos');
              else if (currentView === 'materials_menu' || currentView === 'product_categories')
                handleNavigate('menu');
              else handleNavigate('menu');
            }}
            disabled={currentView === 'menu'}
            className={`flex items-center gap-2 text-sm mb-2 font-medium transition-colors ${currentView === 'menu' ? 'text-gray-300 cursor-default' : 'text-gray-500 hover:text-navy cursor-pointer'}`}
          >
            <ArrowLeft size={16} /> Volver
          </button>
          <h1 className="text-2xl font-bold text-navy flex items-center gap-2">
            {currentView === 'filtration' && <Droplets className="text-blue-500" />}
            {currentView.includes('materials') && <Layers className="text-purple-500" />}
            {currentView.includes('product') && <Package className="text-cyan" />}
            {currentView === 'menu' && <LayoutGrid className="text-gray-400" />}
            {pageTitle}
          </h1>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1">
        {currentView === 'menu' && renderMenu()}
        {currentView === 'filtration' && <FiltrationGroupTable catalog={globalItems} />}
        {currentView === 'iluminacion' && <IluminacionConfigurador />}
        {currentView === 'climatizacion' && <ClimatizacionConfigurador />}
        {currentView === 'limpieza' && <LimpiezaConfigurador />}
        {currentView === 'materials_menu' && renderMaterialsMenu()}
        {currentView === 'product_categories' && renderCategoryGrid()}
        {(currentView === 'materials_list' || currentView === 'product_list') && renderList()}
      </div>
    </div>
  );
};

export default ProductCatalog;
