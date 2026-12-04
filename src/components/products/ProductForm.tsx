import { Image as ImageIcon, Loader2, Plus, Star, Trash2, Upload, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { getCalculationMethods } from '../../services/calculationMethodService';
import { getCategories } from '../../services/categoriasProductosService';
import { processImages, saveProduct } from '../../services/productosService';
import {
  CalculationMethod,
  CaracteristicaTecnica,
  Category,
  Product,
  UserRole,
  VarianteCalidad,
} from '../../types';

interface ProductFormProps {
  initialData?: Product | null;
  onClose: () => void;
  onSuccess: () => void;
}

const generateId = () => Math.random().toString(36).substring(2, 15);

const ProductForm: React.FC<ProductFormProps> = ({ initialData, onClose, onSuccess }) => {
  const { currentUser } = useAuth();
  const isAdmin = currentUser?.role === UserRole.ADMIN;

  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'info' | 'images' | 'variants' | 'gift'>('info');
  const [categories, setCategories] = useState<Category[]>([]);
  const [calcMethods, setCalcMethods] = useState<CalculationMethod[]>([]);

  // Form State
  const [formData, setFormData] = useState<Partial<Product>>({
    nombre: '',
    descripcion: '',
    categoria: '',
    subcategoria: '',
    metodoCalculo: 'unidad',
    precioBase: 0,
    precioPrioritario: 0,
    precioConIVA: 0,
    visible: true,
    activo: true,
    imagenes: [],
    variantesCalidad: [],
    comentarios: '',
    categoriaRegalo: false,
    condicionRegalo: '',
    descripcionRegalo: '',
    stockActual: 0,
    stockMinimo: 0,
  });

  // Local image state to handle files before upload
  const [localImages, setLocalImages] = useState<
    {
      file?: File;
      url: string;
      tipo: 'foto' | 'url';
      principal: boolean;
    }[]
  >([]);

  useEffect(() => {
    const loadData = async () => {
      const [cats, methods] = await Promise.all([getCategories(), getCalculationMethods()]);
      setCategories(cats);
      setCalcMethods(methods);
    };
    loadData();

    if (initialData) {
      setFormData({ ...initialData });
      if (initialData.imagenes) {
        setLocalImages(
          initialData.imagenes.map(img => ({
            url: img.url,
            tipo: img.tipo,
            principal: img.principal,
          }))
        );
      }
    }
  }, [initialData]);

  // --- Handlers ---

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'number' ? parseFloat(value) : value,
    }));
  };

  const handleToggle = (field: keyof Product) => {
    setFormData(prev => ({ ...prev, [field]: !prev[field] }));
  };

  // Image Handlers
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const previewUrl = URL.createObjectURL(file);
      setLocalImages(prev => [
        ...prev,
        { file, url: previewUrl, tipo: 'foto', principal: prev.length === 0 },
      ]);
    }
  };

  const addUrlImage = () => {
    const url = prompt('Ingrese la URL de la imagen:');
    if (url) {
      setLocalImages(prev => [...prev, { url, tipo: 'url', principal: prev.length === 0 }]);
    }
  };

  const setMainImage = (index: number) => {
    setLocalImages(prev => prev.map((img, i) => ({ ...img, principal: i === index })));
  };

  const removeImage = (index: number) => {
    setLocalImages(prev => prev.filter((_, i) => i !== index));
  };

  // Variant Handlers
  const addVariant = () => {
    const newVariant: VarianteCalidad = {
      id: generateId(),
      calidad: 'Estándar',
      marca: '',
      precioBase: 0,
      caracteristicas: [],
      comentarios: '',
      visible: true,
    };
    setFormData(prev => ({
      ...prev,
      variantesCalidad: [...(prev.variantesCalidad || []), newVariant],
    }));
  };

  const updateVariant = (index: number, field: keyof VarianteCalidad, value: any) => {
    const updated = [...(formData.variantesCalidad || [])];
    updated[index] = { ...updated[index], [field]: value };
    setFormData(prev => ({ ...prev, variantesCalidad: updated }));
  };

  const removeVariant = (index: number) => {
    const updated = [...(formData.variantesCalidad || [])];
    updated.splice(index, 1);
    setFormData(prev => ({ ...prev, variantesCalidad: updated }));
  };

  // Variant Characteristics
  const addCharacteristic = (variantIndex: number) => {
    const updated = [...(formData.variantesCalidad || [])];
    updated[variantIndex].caracteristicas.push({ nombre: '', valor: '', editable: false });
    setFormData(prev => ({ ...prev, variantesCalidad: updated }));
  };

  const updateCharacteristic = (
    vIndex: number,
    cIndex: number,
    field: keyof CaracteristicaTecnica,
    value: any
  ) => {
    const updated = [...(formData.variantesCalidad || [])];
    updated[vIndex].caracteristicas[cIndex] = {
      ...updated[vIndex].caracteristicas[cIndex],
      [field]: value,
    };
    setFormData(prev => ({ ...prev, variantesCalidad: updated }));
  };

  // Submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.nombre || !formData.categoria || !formData.metodoCalculo) {
      alert('Por favor complete los campos obligatorios (*)');
      return;
    }

    setLoading(true);
    try {
      // 1. Process Images (Upload to /productos)
      const processedImages = await processImages(localImages, 'productos');

      // 2. Prepare final object
      const productToSave: Product = {
        ...(formData as Product),
        imagenes: processedImages,
      };

      // 3. Save to Firestore
      await saveProduct(productToSave);
      onSuccess();
    } catch (error) {
      console.error(error);
      alert('Error al guardar el producto.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-4xl rounded-xl shadow-2xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="bg-navy text-white p-6 rounded-t-xl flex justify-between items-center shrink-0">
          <h2 className="text-xl font-bold">
            {initialData ? 'Editar Producto' : 'Nuevo Producto'}
          </h2>
          <button
            onClick={onClose}
            className="hover:bg-white/10 p-2 rounded-full transition-colors"
          >
            <X size={24} />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-200 shrink-0 overflow-x-auto">
          <button
            onClick={() => setActiveTab('info')}
            className={`px-6 py-3 text-sm font-bold border-b-2 whitespace-nowrap ${activeTab === 'info' ? 'border-cyan text-navy' : 'border-transparent text-gray-500 hover:text-navy'}`}
          >
            Información General
          </button>
          <button
            onClick={() => setActiveTab('images')}
            className={`px-6 py-3 text-sm font-bold border-b-2 whitespace-nowrap ${activeTab === 'images' ? 'border-cyan text-navy' : 'border-transparent text-gray-500 hover:text-navy'}`}
          >
            Imágenes ({localImages.length})
          </button>
          <button
            onClick={() => setActiveTab('variants')}
            disabled={!isAdmin}
            className={`px-6 py-3 text-sm font-bold border-b-2 whitespace-nowrap ${activeTab === 'variants' ? 'border-cyan text-navy' : 'border-transparent text-gray-500 hover:text-navy'} ${!isAdmin ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            Variantes de Calidad ({formData.variantesCalidad?.length || 0})
          </button>
          <button
            onClick={() => setActiveTab('gift')}
            className={`px-6 py-3 text-sm font-bold border-b-2 whitespace-nowrap ${activeTab === 'gift' ? 'border-cyan text-navy' : 'border-transparent text-gray-500 hover:text-navy'}`}
          >
            Lógica de Regalo
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto flex-1 bg-bgLight">
          <form id="productForm" onSubmit={handleSubmit}>
            {activeTab === 'info' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="md:col-span-2">
                  <label className="block text-sm font-bold text-navy mb-1">
                    Nombre del Producto *
                  </label>
                  <input
                    required
                    type="text"
                    name="nombre"
                    value={formData.nombre}
                    onChange={handleChange}
                    className="w-full p-2 border border-gray-300 rounded focus:border-cyan focus:ring-1 focus:ring-cyan"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-bold text-navy mb-1">Descripción *</label>
                  <textarea
                    required
                    name="descripcion"
                    rows={3}
                    value={formData.descripcion}
                    onChange={handleChange}
                    className="w-full p-2 border border-gray-300 rounded focus:border-cyan focus:ring-1 focus:ring-cyan"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-navy mb-1">Categoría *</label>
                  <select
                    required
                    name="categoria"
                    value={formData.categoria}
                    onChange={handleChange}
                    className="w-full p-2 border border-gray-300 rounded focus:border-cyan focus:ring-1 focus:ring-cyan"
                  >
                    <option value="">Seleccionar Categoría</option>
                    {categories.map(cat => (
                      <option key={cat.id} value={cat.name}>
                        {cat.name}
                      </option>
                    ))}
                    {categories.length === 0 && <option disabled>Cargando categorías...</option>}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-bold text-navy mb-1">Subcategoría</label>
                  <input
                    type="text"
                    name="subcategoria"
                    value={formData.subcategoria}
                    onChange={handleChange}
                    className="w-full p-2 border border-gray-300 rounded focus:border-cyan focus:ring-1 focus:ring-cyan"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-navy mb-1">
                    Método de Cálculo *
                  </label>
                  <select
                    name="metodoCalculo"
                    value={formData.metodoCalculo}
                    onChange={handleChange}
                    className="w-full p-2 border border-gray-300 rounded focus:border-cyan focus:ring-1 focus:ring-cyan"
                  >
                    {calcMethods.length > 0 ? (
                      calcMethods.map(m => (
                        <option key={m.id} value={m.name}>
                          {m.label}
                        </option>
                      ))
                    ) : (
                      // Fallback if collection is empty or loading
                      <>
                        <option value="unidad">Unidad</option>
                        <option value="m2">Metros Cuadrados (m²)</option>
                        <option value="ml">Metros Lineales (ml)</option>
                        <option value="global">Global</option>
                      </>
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-bold text-navy mb-1">
                    Precio Base (€) *
                  </label>
                  <input
                    required
                    type="number"
                    step="0.01"
                    name="precioBase"
                    value={formData.precioBase}
                    onChange={handleChange}
                    className="w-full p-2 border border-gray-300 rounded focus:border-cyan focus:ring-1 focus:ring-cyan"
                  />
                </div>

                {/* New Stock Fields */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold text-navy mb-1">Stock Actual</label>
                    <input
                      type="number"
                      name="stockActual"
                      value={formData.stockActual}
                      onChange={handleChange}
                      className="w-full p-2 border border-gray-300 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-navy mb-1">Stock Mínimo</label>
                    <input
                      type="number"
                      name="stockMinimo"
                      value={formData.stockMinimo}
                      onChange={handleChange}
                      className="w-full p-2 border border-gray-300 rounded"
                    />
                  </div>
                </div>

                {/* Admin Only Fields */}
                {isAdmin && (
                  <>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-bold text-orange-600 mb-1">
                          Precio Prioritario (€)
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          name="precioPrioritario"
                          value={formData.precioPrioritario}
                          onChange={handleChange}
                          className="w-full p-2 border border-orange-200 bg-orange-50 rounded focus:border-orange-500"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-bold text-gray-600 mb-1">
                          Precio con IVA (Calc)
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          name="precioConIVA"
                          value={formData.precioConIVA || (formData.precioBase || 0) * 1.21}
                          disabled
                          className="w-full p-2 border bg-gray-100 rounded text-gray-500"
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-4 mt-6">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <div
                          className={`w-12 h-6 rounded-full p-1 transition-colors ${formData.visible ? 'bg-green-500' : 'bg-gray-300'}`}
                          onClick={() => handleToggle('visible')}
                        >
                          <div
                            className={`bg-white w-4 h-4 rounded-full shadow-sm transform transition-transform ${formData.visible ? 'translate-x-6' : 'translate-x-0'}`}
                          />
                        </div>
                        <span className="text-sm font-medium text-gray-700">
                          Visible en Catálogo
                        </span>
                      </label>

                      <label className="flex items-center gap-2 cursor-pointer">
                        <div
                          className={`w-12 h-6 rounded-full p-1 transition-colors ${formData.activo ? 'bg-navy' : 'bg-gray-300'}`}
                          onClick={() => handleToggle('activo')}
                        >
                          <div
                            className={`bg-white w-4 h-4 rounded-full shadow-sm transform transition-transform ${formData.activo ? 'translate-x-6' : 'translate-x-0'}`}
                          />
                        </div>
                        <span className="text-sm font-medium text-gray-700">Activo (Sistema)</span>
                      </label>
                    </div>
                  </>
                )}

                <div className="md:col-span-2">
                  <label className="block text-sm font-bold text-navy mb-1">
                    Comentarios Técnicos (Visible en PDF)
                  </label>
                  <textarea
                    name="comentarios"
                    rows={2}
                    value={formData.comentarios}
                    onChange={handleChange}
                    className="w-full p-2 border border-gray-300 rounded bg-white focus:border-cyan"
                    placeholder="Ej. Garantía extendida de 15 años, incluye kit de limpieza..."
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Estos comentarios aparecerán bajo el producto en el presupuesto.
                  </p>
                </div>
              </div>
            )}

            {activeTab === 'images' && (
              <div>
                <div className="flex gap-4 mb-6">
                  <label className="bg-navy text-white px-4 py-2 rounded cursor-pointer hover:bg-opacity-90 flex items-center gap-2">
                    <Upload size={18} /> Subir Foto
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleFileSelect}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={addUrlImage}
                    className="bg-white border border-navy text-navy px-4 py-2 rounded hover:bg-gray-50 flex items-center gap-2"
                  >
                    <ImageIcon size={18} /> Añadir URL
                  </button>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {localImages.map((img, idx) => (
                    <div
                      key={idx}
                      className={`relative group border-2 rounded-lg overflow-hidden aspect-square ${img.principal ? 'border-cyan shadow-md' : 'border-transparent'}`}
                    >
                      <img src={img.url} alt="Preview" className="w-full h-full object-cover" />

                      <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => setMainImage(idx)}
                          className={`p-2 rounded-full ${img.principal ? 'bg-cyan text-white' : 'bg-white text-gray-600 hover:text-cyan'}`}
                          title="Marcar como Principal"
                        >
                          <Star size={20} fill={img.principal ? 'currentColor' : 'none'} />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeImage(idx)}
                          className="p-2 bg-white text-red-500 rounded-full hover:bg-red-50"
                          title="Eliminar"
                        >
                          <Trash2 size={20} />
                        </button>
                      </div>
                      {img.principal && (
                        <span className="absolute top-2 left-2 bg-cyan text-white text-xs font-bold px-2 py-1 rounded shadow">
                          Principal
                        </span>
                      )}
                    </div>
                  ))}
                </div>
                {localImages.length === 0 && (
                  <div className="text-center text-gray-400 py-10">
                    No hay imágenes. Sube una o añade una URL.
                  </div>
                )}
              </div>
            )}

            {activeTab === 'variants' && (
              <div>
                <div className="flex justify-between items-center mb-4">
                  <h3 className="font-bold text-navy">Variantes de Calidad</h3>
                  <button
                    type="button"
                    onClick={addVariant}
                    className="text-cyan font-bold flex items-center gap-1 hover:underline"
                  >
                    <Plus size={18} /> Nueva Variante
                  </button>
                </div>

                <div className="space-y-6">
                  {formData.variantesCalidad?.map((variant, vIndex) => (
                    <div
                      key={vIndex}
                      className="bg-white border border-gray-200 rounded-lg p-4 relative"
                    >
                      <button
                        type="button"
                        onClick={() => removeVariant(vIndex)}
                        className="absolute top-4 right-4 text-red-400 hover:text-red-600"
                      >
                        <Trash2 size={18} />
                      </button>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                        <div>
                          <label className="text-xs font-bold text-gray-500">Calidad</label>
                          <select
                            value={variant.calidad}
                            onChange={e => updateVariant(vIndex, 'calidad', e.target.value)}
                            className="w-full p-2 border border-gray-300 rounded mt-1"
                          >
                            <option value="Premium">Premium</option>
                            <option value="Estándar">Estándar</option>
                            <option value="Económica">Económica</option>
                          </select>
                        </div>
                        <div>
                          <label className="text-xs font-bold text-gray-500">Marca</label>
                          <input
                            type="text"
                            value={variant.marca}
                            onChange={e => updateVariant(vIndex, 'marca', e.target.value)}
                            className="w-full p-2 border border-gray-300 rounded mt-1"
                            placeholder="Ej. AstralPool"
                          />
                        </div>
                        <div>
                          <label className="text-xs font-bold text-gray-500">
                            Precio Base Var. (€)
                          </label>
                          <input
                            type="number"
                            value={variant.precioBase}
                            onChange={e =>
                              updateVariant(vIndex, 'precioBase', parseFloat(e.target.value))
                            }
                            className="w-full p-2 border border-gray-300 rounded mt-1"
                          />
                        </div>
                      </div>

                      <div className="mb-2">
                        <label className="text-xs font-bold text-gray-500">
                          Características Técnicas
                        </label>
                        {variant.caracteristicas.map((char, cIndex) => (
                          <div key={cIndex} className="flex gap-2 mt-1">
                            <input
                              type="text"
                              placeholder="Nombre (ej. Potencia)"
                              value={char.nombre}
                              onChange={e =>
                                updateCharacteristic(vIndex, cIndex, 'nombre', e.target.value)
                              }
                              className="flex-1 p-1 border rounded text-sm"
                            />
                            <input
                              type="text"
                              placeholder="Valor (ej. 1CV)"
                              value={char.valor}
                              onChange={e =>
                                updateCharacteristic(vIndex, cIndex, 'valor', e.target.value)
                              }
                              className="flex-1 p-1 border rounded text-sm"
                            />
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() => addCharacteristic(vIndex)}
                          className="text-xs text-cyan mt-1 hover:underline"
                        >
                          + Añadir característica
                        </button>
                      </div>

                      <div>
                        <label className="text-xs font-bold text-navy block mb-1">
                          Comentarios Técnicos (PDF)
                        </label>
                        <input
                          type="text"
                          value={variant.comentarios}
                          onChange={e => updateVariant(vIndex, 'comentarios', e.target.value)}
                          placeholder="Ej. Gunitado 15cm con doble mallazo (Visible en Presupuesto)"
                          className="w-full p-2 border border-gray-300 rounded text-sm bg-blue-50/30 focus:border-cyan"
                        />
                      </div>
                    </div>
                  ))}
                  {(!formData.variantesCalidad || formData.variantesCalidad.length === 0) && (
                    <p className="text-gray-400 italic text-center">Sin variantes definidas.</p>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'gift' && (
              <div className="max-w-2xl">
                <div className="flex items-center gap-3 mb-6 bg-purple-50 p-4 rounded-lg border border-purple-100">
                  <input
                    type="checkbox"
                    id="isGift"
                    checked={formData.categoriaRegalo || false}
                    onChange={() =>
                      setFormData(prev => ({ ...prev, categoriaRegalo: !prev.categoriaRegalo }))
                    }
                    className="w-5 h-5 text-purple-600 rounded focus:ring-purple-500"
                  />
                  <label htmlFor="isGift" className="font-bold text-purple-900">
                    Habilitar como Producto de Regalo
                  </label>
                </div>

                {formData.categoriaRegalo && (
                  <div className="space-y-4 pl-8 border-l-2 border-purple-200">
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-1">
                        Condición para Regalo
                      </label>
                      <input
                        type="text"
                        name="condicionRegalo"
                        value={formData.condicionRegalo}
                        onChange={handleChange}
                        placeholder="Ej. Presupuestos superiores a 20.000€"
                        className="w-full p-2 border border-gray-300 rounded"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-1">
                        Descripción del Regalo (Marketing)
                      </label>
                      <textarea
                        name="descripcionRegalo"
                        value={formData.descripcionRegalo}
                        onChange={handleChange}
                        rows={3}
                        placeholder="Texto que verá el cliente: '¡Llévate este limpiafondos GRATIS!'"
                        className="w-full p-2 border border-gray-300 rounded"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}
          </form>
        </div>

        {/* Footer Actions */}
        <div className="bg-gray-50 p-6 border-t border-gray-200 flex justify-end gap-3 rounded-b-xl shrink-0">
          <button
            onClick={onClose}
            className="px-6 py-2 rounded text-gray-600 font-medium hover:bg-gray-200 transition-colors"
          >
            Cancelar
          </button>
          <button
            form="productForm"
            type="submit"
            disabled={loading}
            className="px-6 py-2 rounded bg-navy text-white font-medium hover:bg-[#152e4d] disabled:opacity-50 flex items-center gap-2 shadow-lg"
          >
            {loading && <Loader2 className="animate-spin" size={18} />}
            {initialData ? 'Guardar Cambios' : 'Crear Producto'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProductForm;
