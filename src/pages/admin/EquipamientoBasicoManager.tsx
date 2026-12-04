import { deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { Edit, Plus, RefreshCw, Trash2 } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import BombaForm from '../../components/admin/equipamiento/BombaForm'; // To be created
import { ToggleSwitch } from '../../components/common/ToggleSwitch';
import { FIRESTORE_COLLECTIONS } from '../../constants/firestore';
import { getComponentesFiltracion } from '../../services/filtracionService';
import { db } from '../../services/firebase';
import { ComponenteFiltracion } from '../../types';

const EquipamientoBasicoManager: React.FC = () => {
  const [items, setItems] = useState<ComponenteFiltracion[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState<string>('Todos');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ComponenteFiltracion | null>(null);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        // Fetch specifically from equipamiento_basico via generic getter
        // Using coleccion: 'equipamiento_basico' to be sure
        const data = await getComponentesFiltracion({
          coleccion: FIRESTORE_COLLECTIONS.EQUIPAMIENTO_BASICO,
        });
        setItems(data);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      // Fetch specifically from equipamiento_basico via generic getter
      // Using coleccion: 'equipamiento_basico' to be sure
      const data = await getComponentesFiltracion({
        coleccion: FIRESTORE_COLLECTIONS.EQUIPAMIENTO_BASICO,
      });
      setItems(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('¿Eliminar este componente?')) return;
    try {
      await deleteDoc(doc(db, FIRESTORE_COLLECTIONS.EQUIPAMIENTO_BASICO, id));
      setItems(prev => prev.filter(i => i.id !== id));
    } catch (e) {
      alert('Error al eliminar');
    }
  };

  const handleToggleActive = async (item: ComponenteFiltracion, val: boolean) => {
    if (!item.id) return;
    const prev = [...items];
    setItems(items.map(i => (i.id === item.id ? { ...i, activo: val } : i)));
    try {
      await updateDoc(doc(db, FIRESTORE_COLLECTIONS.EQUIPAMIENTO_BASICO, item.id), { activo: val });
    } catch (e) {
      alert('Error actualizando estado');
      setItems(prev);
    }
  };

  const handleEdit = (item: ComponenteFiltracion) => {
    setEditingItem(item);
    setIsModalOpen(true);
  };

  const handleNew = () => {
    setEditingItem(null); // Null means new
    setIsModalOpen(true);
  };

  const handleFormSuccess = () => {
    setIsModalOpen(false);
    loadData();
  };

  const filteredItems = items.filter(i => filterType === 'Todos' || i.tipo === filterType);

  return (
    <div className="bg-white rounded-xl shadow p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold text-navy">Listado de Equipamiento</h2>
        <div className="flex gap-2">
          <select
            value={filterType}
            onChange={e => setFilterType(e.target.value)}
            className="border rounded p-2 text-sm bg-gray-50"
          >
            <option value="Todos">Todos los Tipos</option>
            <option value="Bomba">Bombas</option>
            <option value="Filtro">Filtros</option>
            <option value="Skimmer">Skimmers</option>
            <option value="Cuadro">Cuadros</option>
          </select>
          <button onClick={loadData} className="p-2 border rounded hover:bg-gray-50">
            <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
          </button>
          <button
            onClick={handleNew}
            className="bg-navy text-white px-4 py-2 rounded font-bold flex items-center gap-2 hover:bg-[#152e4d]"
          >
            <Plus size={18} /> Nuevo Componente
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-gray-500 uppercase">
            <tr>
              <th className="p-3 text-center">Activo</th>
              <th className="p-3">Imagen</th>
              <th className="p-3">Nombre / Ref</th>
              <th className="p-3">Tipo</th>
              <th className="p-3">Especificaciones</th>
              <th className="p-3 text-right">Precio</th>
              <th className="p-3 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {filteredItems.map(item => (
              <tr key={item.id} className="hover:bg-gray-50 group">
                <td className="p-3 text-center">
                  <ToggleSwitch
                    checked={item.activo}
                    onChange={v => handleToggleActive(item, v)}
                    size="sm"
                  />
                </td>
                <td className="p-3">
                  {item.imagenes && item.imagenes[0] ? (
                    <img
                      src={item.imagenes[0].url}
                      className="w-12 h-12 object-cover rounded border"
                    />
                  ) : (
                    <div className="w-12 h-12 bg-gray-100 rounded border flex items-center justify-center text-xs text-gray-400">
                      N/A
                    </div>
                  )}
                </td>
                <td className="p-3">
                  <div className="font-bold text-navy">{item.nombre}</div>
                  <div className="text-xs text-gray-500">{item.descripcion?.substring(0, 50)}</div>
                </td>
                <td className="p-3">
                  <span className="bg-gray-100 px-2 py-1 rounded text-xs font-bold">
                    {item.tipo}
                  </span>
                </td>
                <td className="p-3 text-xs text-gray-600">
                  {/* Quick specs preview */}
                  {item.especificaciones && (
                    <div className="space-y-0.5">
                      {Object.entries(item.especificaciones)
                        .slice(0, 3)
                        .map(([k, v]) => (
                          <div key={k}>
                            <span className="font-semibold capitalize">
                              {k.replace(/_/g, ' ')}:
                            </span>{' '}
                            {String(v)}
                          </div>
                        ))}
                    </div>
                  )}
                </td>
                <td className="p-3 text-right font-bold font-mono">
                  {item.precio_base.toFixed(2)}€
                </td>
                <td className="p-3 text-right">
                  <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => handleEdit(item)}
                      className="p-2 text-blue-600 hover:bg-blue-50 rounded"
                    >
                      <Edit size={16} />
                    </button>
                    <button
                      onClick={() => handleDelete(item.id!)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {!loading && filteredItems.length === 0 && (
              <tr>
                <td colSpan={7} className="p-8 text-center text-gray-400">
                  No se encontraron componentes.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <BombaForm
            initialData={editingItem}
            onClose={() => setIsModalOpen(false)}
            onSuccess={handleFormSuccess}
          />
        </div>
      )}
    </div>
  );
};

export default EquipamientoBasicoManager;
