import { Edit, Package, Plus, Save, Trash2, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { ToggleSwitch } from '../../components/common/ToggleSwitch';
import { adminCatalogService } from '../../services/adminCatalogService';
import { processImages } from '../../services/productosService';
import { UnifiedCatalogItem } from '../../types';

interface Props {
  collectionName: string; // Firestore collection name (e.g. 'iluminacion')
  categoryId: string; // Slug for catalog items (e.g. 'iluminacion')
  title: string; // Display title (e.g. 'Gestión de Iluminación')
  subtitle?: string;
}

const UniversalCatalogManager: React.FC<Props> = ({
  collectionName,
  categoryId,
  title,
  subtitle,
}) => {
  const [items, setItems] = useState<UnifiedCatalogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  // Form State
  const [editingItem, setEditingItem] = useState<Partial<UnifiedCatalogItem>>({});
  const [localImages, setLocalImages] = useState<
    { file?: File; url: string; tipo: 'foto' | 'url'; principal: boolean }[]
  >([]);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const data = await adminCatalogService.getItems(collectionName);
        setItems(data);
      } catch (e) {
        console.error(e);
        alert('Error cargando datos');
      } finally {
        setLoading(false);
      }
    };
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [collectionName]);

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await adminCatalogService.getItems(collectionName);
      setItems(data);
    } catch (e) {
      console.error(e);
      alert('Error cargando datos');
    } finally {
      setLoading(false);
    }
  };

  const handleAddNew = () => {
    setEditingItem({
      nombre: '',
      descripcion: '',
      precio: 0,
      categoria_id: categoryId,
      categoria_nombre: title.replace('Gestión de ', ''), // Simple fallback name
      tipo: 'producto', // Default type
      visible: true,
      active: true,
      imagenes: [],
    });
    setLocalImages([]);
    setIsModalOpen(true);
  };

  const handleEdit = (item: UnifiedCatalogItem) => {
    setEditingItem({ ...item });
    if (item.imagenes) {
      setLocalImages(
        item.imagenes.map(img => ({
          url: img.url,
          tipo: 'foto',
          principal: img.principal || false,
        }))
      );
    } else {
      setLocalImages([]);
    }
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('¿Eliminar elemento?')) return;
    try {
      await adminCatalogService.deleteItem(collectionName, id);
      setItems(prev => prev.filter(i => i.id !== id));
    } catch (e) {
      alert('Error eliminando');
    }
  };

  const handleToggleActive = async (item: UnifiedCatalogItem, val: boolean) => {
    // Optimistic update
    setItems(prev => prev.map(i => (i.id === item.id ? { ...i, active: val } : i)));
    try {
      await adminCatalogService.toggleField(collectionName, item.id, 'active', val);
    } catch (e) {
      alert('Error actualizando estado');
      loadData(); // Revert
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const processedImages = await processImages(localImages, `catalog/${collectionName}`);

      const itemToSave = {
        ...editingItem,
        imagenes: processedImages,
        categoria_id: categoryId, // Enforce current category
      } as UnifiedCatalogItem;

      if (editingItem.id) {
        await adminCatalogService.updateItem(collectionName, editingItem.id, itemToSave);
      } else {
        await adminCatalogService.addItem(collectionName, itemToSave);
      }
      setIsModalOpen(false);
      loadData();
    } catch (e) {
      console.error(e);
      alert('Error guardando');
    } finally {
      setSaving(false);
    }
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

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy flex items-center gap-2">
            <Package className="text-cyan" /> {title}
          </h1>
          <p className="text-sm text-gray-500">
            {subtitle || `Administración de ${collectionName}`}
          </p>
        </div>
        <button
          onClick={handleAddNew}
          className="bg-navy text-white px-4 py-2 rounded-lg hover:bg-[#152e4d] flex items-center gap-2 shadow-md"
        >
          <Plus size={18} /> Añadir Elemento
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-soft overflow-hidden">
        {loading ? (
          <div className="p-10 text-center">Cargando...</div>
        ) : items.length === 0 ? (
          <div className="p-10 text-center text-gray-500">No hay elementos en esta categoría.</div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-gray-500 uppercase text-xs">
              <tr>
                <th className="p-3 text-center">Activo</th>
                <th className="p-3 w-16">Img</th>
                <th className="p-3">Nombre</th>
                <th className="p-3">Descripción</th>
                <th className="p-3 text-right">Precio</th>
                <th className="p-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {items.map(item => (
                <tr key={item.id} className="hover:bg-gray-50">
                  <td className="p-3 text-center">
                    <ToggleSwitch
                      checked={item.active !== false} // Default to true if undefined
                      onChange={val => handleToggleActive(item, val)}
                      size="sm"
                    />
                  </td>
                  <td className="p-3">
                    <div className="w-10 h-10 bg-gray-100 rounded overflow-hidden border">
                      {item.imagenes?.[0] && (
                        <img
                          src={item.imagenes[0].url}
                          className="w-full h-full object-cover"
                          alt=""
                        />
                      )}
                    </div>
                  </td>
                  <td className="p-3 font-bold text-navy">{item.nombre}</td>
                  <td className="p-3 text-gray-500 truncate max-w-[200px]">{item.descripcion}</td>
                  <td className="p-3 text-right font-mono font-bold">{item.precio?.toFixed(2)}€</td>
                  <td className="p-3 text-right flex justify-end gap-2">
                    <button
                      onClick={() => handleEdit(item)}
                      className="text-blue-600 hover:bg-blue-50 p-2 rounded"
                    >
                      <Edit size={16} />
                    </button>
                    <button
                      onClick={() => handleDelete(item.id)}
                      className="text-red-600 hover:bg-red-50 p-2 rounded"
                    >
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-2xl rounded-xl shadow-xl flex flex-col max-h-[90vh]">
            <div className="bg-navy text-white p-4 rounded-t-xl flex justify-between items-center">
              <h3 className="font-bold">{editingItem.id ? 'Editar' : 'Nuevo'} Elemento</h3>
              <button onClick={() => setIsModalOpen(false)}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 overflow-y-auto flex-1 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-sm font-bold mb-1">Nombre</label>
                  <input
                    required
                    value={editingItem.nombre || ''}
                    onChange={e => setEditingItem({ ...editingItem, nombre: e.target.value })}
                    className="w-full p-2 border rounded"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-bold mb-1">Descripción</label>
                  <textarea
                    value={editingItem.descripcion || ''}
                    onChange={e => setEditingItem({ ...editingItem, descripcion: e.target.value })}
                    className="w-full p-2 border rounded"
                    rows={3}
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold mb-1">Precio (€)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={editingItem.precio || 0}
                    onChange={e =>
                      setEditingItem({
                        ...editingItem,
                        precio: parseFloat(e.target.value),
                      })
                    }
                    className="w-full p-2 border rounded"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold mb-1">Unidad</label>
                  <input
                    placeholder="unidad, ml, m2, etc"
                    value={editingItem.unidad || 'unidad'}
                    onChange={e => setEditingItem({ ...editingItem, unidad: e.target.value })}
                    className="w-full p-2 border rounded"
                  />
                </div>
              </div>

              <div className="border-t pt-4">
                <label className="block text-sm font-bold mb-2">Imágenes</label>
                <div className="flex flex-wrap gap-4">
                  {localImages.map((img, i) => (
                    <div key={i} className="w-20 h-20 relative border rounded overflow-hidden">
                      <img src={img.url} className="w-full h-full object-cover" alt="" />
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
            <div className="p-4 border-t bg-gray-50 flex justify-end gap-2 rounded-b-xl">
              <button
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 rounded hover:bg-gray-200"
              >
                Cancelar
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="bg-navy text-white px-4 py-2 rounded flex items-center gap-2 disabled:opacity-50"
              >
                {saving ? (
                  'Guardando...'
                ) : (
                  <>
                    <Save size={16} /> Guardar
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UniversalCatalogManager;
