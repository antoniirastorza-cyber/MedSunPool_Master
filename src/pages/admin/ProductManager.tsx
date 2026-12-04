import { Edit, Package, Plus, Search, Trash2 } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { ToggleSwitch } from '../../components/common/ToggleSwitch';
import ProductForm from '../../components/products/ProductForm';
import { useAuth } from '../../contexts/AuthContext';
import { getCategories } from '../../services/categoriasProductosService';
import { deleteProduct, getProducts, saveProduct } from '../../services/productosService';
import { Category, Product, UserRole } from '../../types';

const ProductManager: React.FC = () => {
  const { currentUser } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState<Category[]>([]);

  // Search/Filter State
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Pagination (Optional for Admin, but good practice)
  const PAGE_SIZE = 10;
  const [currentPage, setCurrentPage] = useState(1);

  const isAdmin = currentUser?.role === UserRole.ADMIN;
  const isManager = currentUser?.role === UserRole.MANAGER;

  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true);
      try {
        // Admin sees ALL products (included inactive)
        const prodData = await getProducts(false); // onlyActive = false
        setProducts(prodData);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };

    const fetchCategories = async () => {
      const cats = await getCategories();
      setCategories(cats);
    };

    fetchProducts();
    fetchCategories();
  }, []);

  useEffect(() => {
    // Client-side filtering
    let result = products;

    if (searchTerm) {
      const lower = searchTerm.toLowerCase();
      result = result.filter(
        p => p.nombre.toLowerCase().includes(lower) || p.descripcion.toLowerCase().includes(lower)
      );
    }

    if (selectedCategory && selectedCategory !== 'all') {
      result = result.filter(p => p.categoria === selectedCategory);
    }

    setFilteredProducts(result);
    setCurrentPage(1); // Reset to page 1 on filter change
  }, [searchTerm, selectedCategory, products]);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      // Admin sees ALL products (included inactive)
      const prodData = await getProducts(false); // onlyActive = false
      setProducts(prodData);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('¿Estás seguro de eliminar este producto?')) {
      const prevProducts = [...products];
      setProducts(prev => prev.filter(p => p.id !== id));
      try {
        await deleteProduct(id);
      } catch (e) {
        alert('Error al eliminar');
        setProducts(prevProducts);
      }
    }
  };

  const handleToggleActive = async (product: Product, newActive: boolean) => {
    const prevProducts = [...products];
    setProducts(prev => prev.map(p => (p.id === product.id ? { ...p, activo: newActive } : p)));
    try {
      await saveProduct({ ...product, activo: newActive });
    } catch (e) {
      alert('Error al actualizar estado activo');
      setProducts(prevProducts);
    }
  };

  // Pagination Logic
  const totalPages = Math.ceil(filteredProducts.length / PAGE_SIZE);
  const paginatedProducts = filteredProducts.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  if (!isAdmin && !isManager) {
    return <div className="p-6">No tienes permisos para acceder a esta sección.</div>;
  }

  return (
    <div className="max-w-7xl mx-auto min-h-screen flex flex-col p-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-navy flex items-center gap-2">
            <Package className="text-cyan" /> Gestión de Productos
          </h1>
          <p className="text-sm text-gray-500">
            Administración completa del catálogo de productos.
          </p>
        </div>

        <button
          onClick={() => {
            setEditingProduct(null);
            setIsModalOpen(true);
          }}
          className="bg-navy text-white px-4 py-2 rounded-lg hover:bg-[#152e4d] flex items-center gap-2 shadow-md transition-transform hover:scale-105"
        >
          <Plus size={18} /> Añadir Producto
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-xl shadow-sm mb-6 grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-bold text-gray-500 mb-1">Buscar</label>
          <div className="relative">
            <Search size={16} className="absolute left-3 top-3 text-gray-400" />
            <input
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder="Nombre, descripción..."
              className="w-full pl-9 p-2 border rounded-lg bg-gray-50 focus:ring-1 focus:ring-cyan focus:border-cyan"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-bold text-gray-500 mb-1">Categoría</label>
          <select
            value={selectedCategory}
            onChange={e => setSelectedCategory(e.target.value)}
            className="w-full p-2 border rounded-lg bg-gray-50 focus:ring-1 focus:ring-cyan focus:border-cyan"
          >
            <option value="all">Todas las categorías</option>
            {categories.map(c => (
              <option key={c.id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-soft overflow-hidden flex-1">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 text-gray-600 text-xs uppercase font-bold">
              <tr>
                <th className="px-6 py-4 text-center">Activo</th>
                <th className="px-6 py-4 text-left">Producto</th>
                <th className="px-6 py-4 text-left">Categoría</th>
                <th className="px-6 py-4 text-center">Método</th>
                <th className="px-6 py-4 text-right">Precio Base</th>
                <th className="px-6 py-4 text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-gray-500">
                    Cargando productos...
                  </td>
                </tr>
              ) : paginatedProducts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-gray-500">
                    No se encontraron productos.
                  </td>
                </tr>
              ) : (
                paginatedProducts.map(product => (
                  <tr
                    key={product.id || Math.random()}
                    className="hover:bg-gray-50/50 transition-colors"
                  >
                    <td className="px-6 py-4 text-center">
                      <ToggleSwitch
                        checked={product.activo}
                        onChange={val => handleToggleActive(product, val)}
                      />
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        {product.imagenes && product.imagenes.length > 0 ? (
                          <img
                            src={
                              product.imagenes.find(isValid => isValid.principal)?.url ||
                              product.imagenes[0].url
                            }
                            alt=""
                            className="w-10 h-10 rounded-lg object-cover border border-gray-200"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center text-gray-400">
                            <Package size={20} />
                          </div>
                        )}
                        <div>
                          <div className="font-bold text-navy text-sm">{product.nombre}</div>
                          <div className="text-xs text-gray-400 truncate max-w-[200px]">
                            {product.descripcion}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-block px-2 py-1 rounded bg-blue-50 text-blue-700 text-xs font-bold">
                        {product.categoria}
                      </span>
                      {product.subcategoria && (
                        <div className="text-xs text-gray-400 mt-1">{product.subcategoria}</div>
                      )}
                    </td>
                    <td className="px-6 py-4 text-center text-xs text-gray-500">
                      {product.metodoCalculo}
                    </td>
                    <td className="px-6 py-4 text-right font-mono font-medium text-navy">
                      {product.precioBase?.toFixed(2)} €
                    </td>
                    <td className="px-6 py-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => {
                            setEditingProduct(product);
                            setIsModalOpen(true);
                          }}
                          className="p-1.5 hover:bg-blue-50 text-blue-600 rounded-lg transition-colors"
                          title="Editar"
                        >
                          <Edit size={16} />
                        </button>
                        <button
                          onClick={() => handleDelete(product.id!)}
                          className="p-1.5 hover:bg-red-50 text-red-600 rounded-lg transition-colors"
                          title="Eliminar"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        <div className="p-4 border-t border-gray-100 flex items-center justify-between">
          <button
            disabled={currentPage === 1}
            onClick={() => setCurrentPage(p => p - 1)}
            className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg disabled:opacity-50"
          >
            Anterior
          </button>
          <span className="text-sm text-gray-500">
            Página {currentPage} de {totalPages || 1}
          </span>
          <button
            disabled={currentPage >= totalPages}
            onClick={() => setCurrentPage(p => p + 1)}
            className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg disabled:opacity-50"
          >
            Siguiente
          </button>
        </div>
      </div>

      {isModalOpen && (
        <ProductForm
          initialData={editingProduct}
          onClose={() => {
            setIsModalOpen(false);
            setEditingProduct(null);
          }}
          onSuccess={() => {
            setIsModalOpen(false);
            setEditingProduct(null);
            fetchProducts();
          }}
        />
      )}
    </div>
  );
};

export default ProductManager;
