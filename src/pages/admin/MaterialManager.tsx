import { Database, Edit, Layers, Loader2, Plus, Save, Shield, Trash2, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { ToggleSwitch } from '../../components/common/ToggleSwitch';
import {
  deleteCoronacion,
  deleteMaterialType,
  deletePricingCategory,
  deleteRecubrimiento,
  getCoronaciones,
  getMaterialTypes,
  getPricingCategories,
  getRecubrimientos,
  saveCoronacion,
  saveMaterialType,
  savePricingCategory,
  saveRecubrimiento,
} from '../../services/materialesService';
import { processImages } from '../../services/productosService';
import { seedDatabase } from '../../services/seedService';
import { Coronacion, MaterialType, PricingCategory, Recubrimiento } from '../../types';

const MaterialManager: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'recubrimiento' | 'coronacion'>('recubrimiento');
  const [activeSubTab, setActiveSubTab] = useState<'listado' | 'categorias' | 'materiales'>(
    'listado'
  );

  // Data Lists
  const [items, setItems] = useState<(Recubrimiento | Coronacion)[]>([]);
  const [pricingCategories, setPricingCategories] = useState<PricingCategory[]>([]);
  const [materialTypes, setMaterialTypes] = useState<MaterialType[]>([]);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);

  // Modal & Forms
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<any>({});
  const [localImages, setLocalImages] = useState<
    { file?: File; url: string; tipo: 'foto' | 'url'; principal: boolean }[]
  >([]);

  // Data Master Forms
  const [pricingForm, setPricingForm] = useState<Partial<PricingCategory>>({});
  const [materialForm, setMaterialForm] = useState<Partial<MaterialType>>({});
  const [isDataModalOpen, setIsDataModalOpen] = useState(false);
  const [dataModalType, setDataModalType] = useState<'pricing' | 'material'>('pricing');

  useEffect(() => {
    const loadAllData = async () => {
      setLoading(true);
      try {
        // Load each independently to avoid full block if one fails
        const itemsPromise =
          activeTab === 'recubrimiento' ? getRecubrimientos() : getCoronaciones();
        itemsPromise.then(setItems).catch(() => {});

        const pcPromise = getPricingCategories(activeTab);
        pcPromise.then(setPricingCategories).catch(() => {});

        const mtPromise = getMaterialTypes(activeTab);
        mtPromise.then(setMaterialTypes).catch(() => {});

        await Promise.allSettled([itemsPromise, pcPromise, mtPromise]);
      } catch (e) {
        console.error('Critical error loading data:', e);
      } finally {
        setLoading(false);
      }
    };
    loadAllData();
  }, [activeTab]);

  const loadAllData = async () => {
    setLoading(true);
    try {
      // Load each independently to avoid full block if one fails
      const itemsPromise = activeTab === 'recubrimiento' ? getRecubrimientos() : getCoronaciones();
      itemsPromise.then(setItems).catch(() => {});

      const pcPromise = getPricingCategories(activeTab);
      pcPromise.then(setPricingCategories).catch(() => {});

      const mtPromise = getMaterialTypes(activeTab);
      mtPromise.then(setMaterialTypes).catch(() => {});

      await Promise.allSettled([itemsPromise, pcPromise, mtPromise]);
    } catch (e) {
      console.error('Critical error loading data:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleSeed = async () => {
    if (
      !window.confirm(
        '¿Restaurar datos maestros?\n\nEsto creará las categorías (Básico, Extra, Premium) y materiales (Gresite, Liner, etc.) en la base de datos si no existen.'
      )
    )
      return;
    setSeeding(true);
    try {
      await seedDatabase();
      // Esperar un momento a que Firestore propague (aunque con await seedDatabase debería bastar)
      await loadAllData();
      alert('¡Datos restaurados con éxito! Las listas se han actualizado.');
    } catch (e: any) {
      console.error(e);
      alert('Error al restaurar datos: ' + (e.message || 'Consulte la consola.'));
    } finally {
      setSeeding(false);
    }
  };

  // --- ITEM MANAGEMENT (Product) ---

  const handleAddNewItem = () => {
    const firstCat = pricingCategories[0]?.nombre || '';
    const firstMat = materialTypes[0]?.nombre || '';

    const baseData =
      activeTab === 'recubrimiento'
        ? {
            nombre: '',
            categoria: firstCat,
            material: firstMat,
            visible: true,
            imagenes: [],
            unidadMedida: 'm²',
            ancho: 0,
            largo: 0,
            tipoSuperficie: 'superficie_mojada',
          }
        : {
            nombre: '',
            categoria: firstCat,
            material: firstMat,
            visible: true,
            imagenes: [],
            unidadMedida: 'ml',
            ancho: 0,
            largo: 0,
            grosor: 0,
          };

    setEditingItem(baseData);
    setLocalImages([]);
    setIsModalOpen(true);
  };

  const handleEditItem = (item: any) => {
    setEditingItem({ ...item });
    if (item.imagenes) {
      setLocalImages(
        item.imagenes.map((img: any) => ({
          url: img.url,
          tipo: img.tipo,
          principal: img.principal,
        }))
      );
    } else {
      setLocalImages([]);
    }
    setIsModalOpen(true);
  };

  const handleDeleteItem = async (id: string) => {
    if (!window.confirm('¿Eliminar este item?')) return;
    try {
      if (activeTab === 'recubrimiento') await deleteRecubrimiento(id);
      else await deleteCoronacion(id);
      loadAllData();
    } catch (e) {
      alert('Error eliminando');
    }
  };

  const handleToggleVisibility = async (item: any, val: boolean) => {
    try {
      if (activeTab === 'recubrimiento') await saveRecubrimiento({ ...item, visible: val });
      else await saveCoronacion({ ...item, visible: val });
      setItems(prev => prev.map(i => (i.id === item.id ? { ...i, visible: val } : i)));
    } catch (e) {
      alert('Error');
    }
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const processedImages = await processImages(localImages, 'materiales');

      // Find price from category
      const selectedCat = pricingCategories.find(c => c.nombre === editingItem.categoria);
      const precioSnapshot = selectedCat ? selectedCat.precio : 0;

      const dataToSave = {
        ...editingItem,
        imagenes: processedImages,
        // Assign price based on category automatically
        ...(activeTab === 'recubrimiento'
          ? { precioM2: precioSnapshot }
          : { precioML: precioSnapshot }),
      };

      if (activeTab === 'recubrimiento') await saveRecubrimiento(dataToSave);
      else await saveCoronacion(dataToSave);

      setIsModalOpen(false);
      loadAllData();
    } catch (e) {
      alert('Error al guardar');
    } finally {
      setSaving(false);
    }
  };

  // --- DATA MASTER MANAGEMENT ---

  const openDataModal = (type: 'pricing' | 'material', data?: any) => {
    setDataModalType(type);
    if (type === 'pricing')
      setPricingForm(data || { nombre: '', precio: 0, descripcion: '', tipo: activeTab });
    else setMaterialForm(data || { nombre: '', descripcion: '', tipo: activeTab });
    setIsDataModalOpen(true);
  };

  const handleSaveDataMaster = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      // Ensure type is set correctly based on active tab
      if (dataModalType === 'pricing') {
        await savePricingCategory({ ...pricingForm, tipo: activeTab } as PricingCategory);
      } else {
        await saveMaterialType({ ...materialForm, tipo: activeTab } as MaterialType);
      }
      setIsDataModalOpen(false);
      loadAllData();
    } catch (e) {
      alert('Error guardando dato maestro');
    }
  };

  const handleDeleteDataMaster = async (type: 'pricing' | 'material', id: string) => {
    if (!window.confirm('¿Eliminar?')) return;
    if (type === 'pricing') await deletePricingCategory(id, activeTab);
    else await deleteMaterialType(id, activeTab);
    loadAllData();
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setLocalImages(prev => [
        ...prev,
        { file, url: URL.createObjectURL(file), tipo: 'foto', principal: prev.length === 0 },
      ]);
    }
  };

  const getCategoryPrice = (catName: string) => {
    const cat = pricingCategories.find(c => c.nombre === catName);
    return cat ? cat.precio : 0;
  };

  return (
    <div className="max-w-6xl mx-auto min-h-screen pb-12">
      <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
        <h1 className="text-2xl font-bold text-navy flex items-center gap-2">
          {activeTab === 'recubrimiento' ? (
            <Layers className="text-cyan" />
          ) : (
            <Shield className="text-cyan" />
          )}
          Gestión de {activeTab === 'recubrimiento' ? 'Recubrimientos' : 'Coronaciones'}
        </h1>

        <div className="flex gap-2">
          <button
            onClick={handleSeed}
            disabled={seeding}
            className="text-xs bg-purple-100 text-purple-700 px-3 py-1 rounded border border-purple-200 flex items-center gap-1 hover:bg-purple-200 shadow-sm"
          >
            {seeding ? <Loader2 className="animate-spin" size={14} /> : <Database size={14} />}{' '}
            Restaurar Datos
          </button>
          <div className="flex bg-white rounded-lg shadow-sm p-1">
            <button
              onClick={() => {
                setActiveTab('recubrimiento');
                setActiveSubTab('listado');
              }}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === 'recubrimiento' ? 'bg-navy text-white' : 'text-gray-600 hover:bg-gray-50'}`}
            >
              Recubrimientos
            </button>
            <button
              onClick={() => {
                setActiveTab('coronacion');
                setActiveSubTab('listado');
              }}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === 'coronacion' ? 'bg-navy text-white' : 'text-gray-600 hover:bg-gray-50'}`}
            >
              Coronaciones
            </button>
          </div>
        </div>
      </div>

      <div className="mb-6 border-b border-gray-200">
        <nav className="flex gap-6">
          <button
            onClick={() => setActiveSubTab('listado')}
            className={`pb-3 text-sm font-bold border-b-2 ${activeSubTab === 'listado' ? 'border-cyan text-navy' : 'border-transparent text-gray-500'}`}
          >
            Listado
          </button>
          <button
            onClick={() => setActiveSubTab('categorias')}
            className={`pb-3 text-sm font-bold border-b-2 ${activeSubTab === 'categorias' ? 'border-cyan text-navy' : 'border-transparent text-gray-500'}`}
          >
            Categorías de Precio
          </button>
          <button
            onClick={() => setActiveSubTab('materiales')}
            className={`pb-3 text-sm font-bold border-b-2 ${activeSubTab === 'materiales' ? 'border-cyan text-navy' : 'border-transparent text-gray-500'}`}
          >
            Tipos de Material
          </button>
        </nav>
      </div>

      <div className="bg-white rounded-xl shadow-soft p-6">
        {loading ? (
          <div className="py-20 text-center">
            <Loader2 className="animate-spin mx-auto" />
          </div>
        ) : (
          <>
            {/* --- LISTADO TAB --- */}
            {activeSubTab === 'listado' && (
              <>
                <div className="flex justify-end mb-4">
                  <button
                    onClick={handleAddNewItem}
                    className="bg-cyan text-white px-4 py-2 rounded flex items-center gap-2 hover:bg-[#138496]"
                  >
                    <Plus size={18} /> Añadir{' '}
                    {activeTab === 'recubrimiento' ? 'Recubrimiento' : 'Coronación'}
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-gray-50 text-gray-500 uppercase text-xs">
                      <tr>
                        <th className="p-3 text-center w-16">Estado</th>
                        <th className="p-3 w-20">Imagen</th>
                        <th className="p-3">Calidad</th>
                        <th className="p-3">Categoría</th>
                        <th className="p-3">Material</th>
                        <th className="p-3">Nombre</th>
                        <th className="p-3">Detalles (cm)</th>
                        <th className="p-3 text-right">
                          {activeTab === 'recubrimiento' ? 'Precio (€/m²)' : 'Precio (€/ml)'}
                        </th>
                        <th className="p-3 text-right">Acción</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {items.map((item: any) => (
                        <tr key={item.id} className="hover:bg-gray-50">
                          <td className="p-3 text-center">
                            <ToggleSwitch
                              checked={item.visible}
                              onChange={val => handleToggleVisibility(item, val)}
                              size="sm"
                            />
                          </td>
                          <td className="p-3">
                            <div className="w-12 h-12 bg-gray-100 rounded overflow-hidden border">
                              {item.imagenes?.[0] && (
                                <img
                                  src={item.imagenes[0].url}
                                  className="w-full h-full object-cover"
                                />
                              )}
                            </div>
                          </td>
                          <td className="p-3">
                            <span className="bg-blue-50 text-blue-700 px-2 py-1 rounded text-xs font-bold">
                              {item.calidad || 'Estándar'}
                            </span>
                          </td>
                          <td className="p-3 text-gray-600">{item.categoria}</td>
                          <td className="p-3 font-medium">{item.material}</td>
                          <td className="p-3 font-bold text-navy">{item.nombre}</td>
                          <td className="p-3 text-xs text-gray-500">
                            {activeTab === 'recubrimiento'
                              ? `${item.ancho || '-'} x ${item.largo || '-'}`
                              : `${item.largo || '-'} x ${item.ancho || '-'} x ${item.grosor || '-'}`}
                          </td>
                          <td className="p-3 text-right font-mono font-bold text-green-700">
                            {item.precioM2 || item.precioML} €
                          </td>
                          <td className="p-3 text-right flex justify-end gap-2">
                            <button
                              onClick={() => handleEditItem(item)}
                              className="p-2 bg-blue-50 text-blue-600 rounded hover:bg-blue-100"
                            >
                              <Edit size={16} />
                            </button>
                            <button
                              onClick={() => handleDeleteItem(item.id)}
                              className="p-2 bg-red-50 text-red-600 rounded hover:bg-red-100"
                            >
                              <Trash2 size={16} />
                            </button>
                          </td>
                        </tr>
                      ))}
                      {items.length === 0 && (
                        <tr>
                          <td colSpan={9} className="text-center py-8 text-gray-400">
                            No hay items registrados.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {/* --- CATEGORIAS TAB --- */}
            {activeSubTab === 'categorias' && (
              <>
                <div className="flex justify-between items-center mb-4">
                  <h3 className="font-bold text-navy">Categorías de Precio ({activeTab})</h3>
                  <button
                    onClick={() => openDataModal('pricing')}
                    className="bg-navy text-white px-4 py-2 rounded text-sm flex items-center gap-2"
                  >
                    <Plus size={16} /> Nueva Categoría
                  </button>
                </div>
                <table className="w-full text-left text-sm border rounded-lg overflow-hidden">
                  <thead className="bg-gray-100 text-gray-600 uppercase text-xs">
                    <tr>
                      <th className="p-3">Nombre</th>
                      <th className="p-3">
                        Precio Ref ({activeTab === 'recubrimiento' ? '€/m²' : '€/ml'})
                      </th>
                      <th className="p-3">Descripción</th>
                      <th className="p-3 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {pricingCategories.map(cat => (
                      <tr key={cat.id} className="hover:bg-gray-50">
                        <td className="p-3 font-bold">{cat.nombre}</td>
                        <td className="p-3 font-mono text-green-600 font-bold">{cat.precio} €</td>
                        <td className="p-3 text-gray-500">{cat.descripcion}</td>
                        <td className="p-3 text-right flex justify-end gap-2">
                          <button
                            onClick={() => openDataModal('pricing', cat)}
                            className="text-blue-600 hover:underline"
                          >
                            <Edit size={16} />
                          </button>
                          <button
                            onClick={() => handleDeleteDataMaster('pricing', cat.id!)}
                            className="text-red-600 hover:underline"
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                    {pricingCategories.length === 0 && (
                      <tr>
                        <td colSpan={4} className="p-4 text-center text-gray-400">
                          Lista vacía. Pulsa "Restaurar Datos" arriba.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </>
            )}

            {/* --- MATERIALES TAB --- */}
            {activeSubTab === 'materiales' && (
              <>
                <div className="flex justify-between items-center mb-4">
                  <h3 className="font-bold text-navy">Tipos de Material ({activeTab})</h3>
                  <button
                    onClick={() => openDataModal('material')}
                    className="bg-navy text-white px-4 py-2 rounded text-sm flex items-center gap-2"
                  >
                    <Plus size={16} /> Nuevo Material
                  </button>
                </div>
                <table className="w-full text-left text-sm border rounded-lg overflow-hidden">
                  <thead className="bg-gray-100 text-gray-600 uppercase text-xs">
                    <tr>
                      <th className="p-3">Nombre</th>
                      <th className="p-3">Descripción</th>
                      <th className="p-3 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {materialTypes.map(mat => (
                      <tr key={mat.id} className="hover:bg-gray-50">
                        <td className="p-3 font-bold">{mat.nombre}</td>
                        <td className="p-3 text-gray-500">{mat.descripcion}</td>
                        <td className="p-3 text-right flex justify-end gap-2">
                          <button
                            onClick={() => openDataModal('material', mat)}
                            className="text-blue-600 hover:underline"
                          >
                            <Edit size={16} />
                          </button>
                          <button
                            onClick={() => handleDeleteDataMaster('material', mat.id!)}
                            className="text-red-600 hover:underline"
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                    {materialTypes.length === 0 && (
                      <tr>
                        <td colSpan={3} className="p-4 text-center text-gray-400">
                          Lista vacía. Pulsa "Restaurar Datos" arriba.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </>
            )}
          </>
        )}
      </div>

      {/* MAIN ITEM MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-2xl rounded-xl shadow-xl flex flex-col max-h-[90vh]">
            <div className="bg-navy text-white p-4 rounded-t-xl flex justify-between items-center">
              <h3 className="font-bold">
                {editingItem.id ? 'Editar' : 'Añadir'}{' '}
                {activeTab === 'recubrimiento' ? 'Recubrimiento' : 'Coronación'}
              </h3>
              <button onClick={() => setIsModalOpen(false)}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSaveItem} className="p-6 overflow-y-auto flex-1 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-sm font-bold mb-1">Nombre</label>
                  <input
                    required
                    value={editingItem.nombre}
                    onChange={e => setEditingItem({ ...editingItem, nombre: e.target.value })}
                    className="w-full p-2 border rounded"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold mb-1">Calidad / Gama</label>
                  <select
                    value={editingItem.calidad || 'Estándar'}
                    onChange={e => setEditingItem({ ...editingItem, calidad: e.target.value })}
                    className="w-full p-2 border rounded"
                  >
                    <option>Estándar</option>
                    <option>Premium</option>
                    <option>Económica</option>
                  </select>
                </div>

                {/* CATEGORY & PRICE DISPLAY */}
                <div>
                  <label className="block text-sm font-bold mb-1">Categoría</label>
                  <select
                    required
                    value={editingItem.categoria}
                    onChange={e => setEditingItem({ ...editingItem, categoria: e.target.value })}
                    className="w-full p-2 border rounded focus:border-cyan"
                  >
                    <option value="">Seleccionar...</option>
                    {pricingCategories.map(c => (
                      <option key={c.id} value={c.nombre}>
                        {c.nombre}
                      </option>
                    ))}
                  </select>
                  {editingItem.categoria && (
                    <p className="text-xs text-green-600 font-bold mt-1">
                      Precio Base: {getCategoryPrice(editingItem.categoria)} €/
                      {activeTab === 'recubrimiento' ? 'm²' : 'ml'}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-bold mb-1">Material</label>
                  <select
                    required
                    value={editingItem.material}
                    onChange={e => setEditingItem({ ...editingItem, material: e.target.value })}
                    className="w-full p-2 border rounded"
                  >
                    <option value="">Seleccionar...</option>
                    {materialTypes.map(m => (
                      <option key={m.id} value={m.nombre}>
                        {m.nombre}
                      </option>
                    ))}
                  </select>
                </div>

                {activeTab === 'recubrimiento' ? (
                  <>
                    <div>
                      <label className="block text-sm font-bold mb-1">Tipo Superficie</label>
                      <select
                        value={editingItem.tipoSuperficie}
                        onChange={e =>
                          setEditingItem({ ...editingItem, tipoSuperficie: e.target.value })
                        }
                        className="w-full p-2 border rounded"
                      >
                        <option value="superficie_mojada">Mojada</option>
                        <option value="playa">Playa</option>
                      </select>
                    </div>
                    <div className="col-span-2 grid grid-cols-2 gap-4 bg-gray-50 p-3 rounded">
                      <div>
                        <label className="text-xs font-bold">Ancho (cm)</label>
                        <input
                          type="number"
                          value={editingItem.ancho}
                          onChange={e =>
                            setEditingItem({ ...editingItem, ancho: parseFloat(e.target.value) })
                          }
                          className="w-full p-2 border rounded"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold">Largo (cm)</label>
                        <input
                          type="number"
                          value={editingItem.largo}
                          onChange={e =>
                            setEditingItem({ ...editingItem, largo: parseFloat(e.target.value) })
                          }
                          className="w-full p-2 border rounded"
                        />
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="col-span-2 grid grid-cols-3 gap-4 bg-gray-50 p-3 rounded">
                      <div>
                        <label className="text-xs font-bold">Largo (cm)</label>
                        <input
                          type="number"
                          value={editingItem.largo}
                          onChange={e =>
                            setEditingItem({ ...editingItem, largo: parseFloat(e.target.value) })
                          }
                          className="w-full p-2 border rounded"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold">Ancho (cm)</label>
                        <input
                          type="number"
                          value={editingItem.ancho}
                          onChange={e =>
                            setEditingItem({ ...editingItem, ancho: parseFloat(e.target.value) })
                          }
                          className="w-full p-2 border rounded"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold">Grueso (cm)</label>
                        <input
                          type="number"
                          value={editingItem.grosor}
                          onChange={e =>
                            setEditingItem({ ...editingItem, grosor: parseFloat(e.target.value) })
                          }
                          className="w-full p-2 border rounded"
                        />
                      </div>
                    </div>
                  </>
                )}

                <div className="flex items-center mt-4">
                  <input
                    type="checkbox"
                    checked={editingItem.visible}
                    onChange={e => setEditingItem({ ...editingItem, visible: e.target.checked })}
                    className="w-5 h-5 rounded"
                  />
                  <label className="ml-2 font-bold text-sm">Visible en Catálogo</label>
                </div>
              </div>

              <div className="border-t pt-4">
                <label className="block text-sm font-bold mb-2">Imágenes</label>
                <div className="flex flex-wrap gap-4">
                  {localImages.map((img, i) => (
                    <div key={i} className="w-20 h-20 relative border rounded overflow-hidden">
                      <img src={img.url} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setLocalImages(prev => prev.filter((_, idx) => idx !== i))}
                        className="absolute top-0 right-0 bg-red-500 text-white p-0.5"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  ))}
                  <label className="w-20 h-20 border-2 border-dashed border-gray-300 rounded flex items-center justify-center cursor-pointer hover:bg-gray-50">
                    <Plus className="text-gray-400" />
                    <input
                      type="file"
                      className="hidden"
                      onChange={handleFileSelect}
                      accept="image/*"
                    />
                  </label>
                </div>
              </div>
            </form>
            <div className="p-4 border-t bg-gray-50 rounded-b-xl flex justify-end gap-2">
              <button
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 rounded hover:bg-gray-200"
              >
                Cancelar
              </button>
              <button
                onClick={handleSaveItem}
                disabled={saving}
                className="px-4 py-2 bg-navy text-white rounded flex items-center gap-2 disabled:opacity-50"
              >
                {saving ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />}{' '}
                Guardar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DATA MASTER MODAL */}
      {isDataModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-xl shadow-xl p-6">
            <h3 className="font-bold text-navy mb-4">
              {dataModalType === 'pricing' ? 'Categoría de Precios' : 'Tipo de Material'}
            </h3>
            <form onSubmit={handleSaveDataMaster} className="space-y-4">
              <div>
                <label className="block text-sm font-bold mb-1">Nombre</label>
                <input
                  required
                  value={dataModalType === 'pricing' ? pricingForm.nombre : materialForm.nombre}
                  onChange={e =>
                    dataModalType === 'pricing'
                      ? setPricingForm({ ...pricingForm, nombre: e.target.value })
                      : setMaterialForm({ ...materialForm, nombre: e.target.value })
                  }
                  className="w-full p-2 border rounded"
                />
              </div>
              {dataModalType === 'pricing' && (
                <div>
                  <label className="block text-sm font-bold mb-1">
                    Precio Base ({activeTab === 'recubrimiento' ? '€/m²' : '€/ml'})
                  </label>
                  <input
                    type="number"
                    required
                    value={pricingForm.precio}
                    onChange={e =>
                      setPricingForm({ ...pricingForm, precio: parseFloat(e.target.value) })
                    }
                    className="w-full p-2 border rounded"
                  />
                </div>
              )}
              <div>
                <label className="block text-sm font-bold mb-1">Descripción</label>
                <input
                  value={
                    dataModalType === 'pricing' ? pricingForm.descripcion : materialForm.descripcion
                  }
                  onChange={e =>
                    dataModalType === 'pricing'
                      ? setPricingForm({ ...pricingForm, descripcion: e.target.value })
                      : setMaterialForm({ ...materialForm, descripcion: e.target.value })
                  }
                  className="w-full p-2 border rounded"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsDataModalOpen(false)}
                  className="px-4 py-2 rounded hover:bg-gray-100"
                >
                  Cancelar
                </button>
                <button type="submit" className="bg-navy text-white px-4 py-2 rounded">
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default MaterialManager;
