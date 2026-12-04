import { Package, Plus, Search } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { catalogService } from '../../services/catalogService';
import { getCategories } from '../../services/categoriasProductosService';
import { Category, UnifiedCatalogItem } from '../../types';

interface Props {
  onSelectProduct: (item: UnifiedCatalogItem) => void;
  selectedProducts?: string[]; // IDs ya seleccionados
}

const ProductSelector: React.FC<Props> = ({ onSelectProduct, selectedProducts = [] }) => {
  const [items, setItems] = useState<UnifiedCatalogItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  // Filtros locales
  const [searchText, setSearchText] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 10;

  const loadData = async () => {
    setLoading(true);
    try {
      const [catalogItems, cats] = await Promise.all([
        catalogService.getUnifiedCatalog(),
        getCategories(),
      ]);
      // Filtramos solo productos para este selector
      // Filtramos productos (excluyendo estructura y materiales base)
      const productsOnly = catalogItems.filter(
        i => !['piscina', 'recubrimiento', 'coronacion', 'grupo_filtracion'].includes(i.tipo)
      );
      setItems(productsOnly);
      setCategories(cats);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Filtrado local
  const filteredItems = items.filter(item => {
    const matchText = !searchText || item.nombre.toLowerCase().includes(searchText.toLowerCase());

    // Match Category by slug (categoria_id)
    const matchCategory = selectedCategory === 'all' || item.categoria_id === selectedCategory;

    return matchText && matchCategory;
  });

  // Paginación
  const totalPages = Math.ceil(filteredItems.length / ITEMS_PER_PAGE);
  const paginatedItems = filteredItems.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  return (
    <div className="bg-white rounded-lg shadow-soft p-6">
      <h3 className="text-lg font-bold text-navy mb-4">Seleccionar Productos</h3>

      {/* Filtros */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <div className="relative">
          <Search
            className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
            size={18}
          />
          <input
            type="text"
            placeholder="Buscar producto..."
            value={searchText}
            onChange={e => {
              setSearchText(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full pl-10 pr-4 py-2 border rounded-lg"
          />
        </div>
        <select
          value={selectedCategory}
          onChange={e => {
            setSelectedCategory(e.target.value);
            setCurrentPage(1);
          }}
          className="w-full p-2 border rounded-lg"
        >
          <option value="all">Todas las categorías</option>
          {categories.map(c => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Lista de productos */}
      {loading ? (
        <div className="text-center py-8">Cargando...</div>
      ) : (
        <>
          <div className="space-y-2 mb-4">
            {paginatedItems.map(item => {
              const isSelected = selectedProducts.includes(item.id);
              return (
                <div
                  key={item.id}
                  className={`flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50 ${isSelected ? 'bg-blue-50 border-blue-300' : ''}`}
                >
                  <div className="flex items-center gap-3">
                    <Package size={20} className="text-gray-400" />
                    <div>
                      <div className="font-bold text-navy">{item.nombre}</div>
                      <div className="text-xs text-gray-500">
                        {item.categoria_nombre || item.categoria} • {item.precio.toFixed(2)}€
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => onSelectProduct(item)}
                    disabled={isSelected}
                    className={`px-4 py-2 rounded-lg font-bold text-sm flex items-center gap-2 ${
                      isSelected
                        ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
                        : 'bg-cyan text-white hover:bg-[#138496]'
                    }`}
                  >
                    <Plus size={16} /> {isSelected ? 'Añadido' : 'Añadir'}
                  </button>
                </div>
              );
            })}
          </div>

          {/* Paginación */}
          {totalPages > 1 && (
            <div className="flex justify-center gap-2">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                <button
                  key={page}
                  onClick={() => setCurrentPage(page)}
                  className={`px-3 py-1 rounded ${
                    page === currentPage
                      ? 'bg-navy text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {page}
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default ProductSelector;
