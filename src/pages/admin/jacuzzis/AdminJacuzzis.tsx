import { Edit, Image, Loader2, Plus, Trash2, Waves, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { ToggleSwitch } from '../../../components/common/ToggleSwitch';
import {
  deleteJacuzzi,
  getJacuzzis,
  saveJacuzzi,
} from '../../../features/jacuzzis/services/jacuzzisService';
import { Jacuzzi } from '../../../types/jacuzzis';

const AdminJacuzzis: React.FC = () => {
  const [jacuzzis, setJacuzzis] = useState<Jacuzzi[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState<Partial<Jacuzzi>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const data = await getJacuzzis();
      setJacuzzis(data);
    } catch (e) {
      console.error(e);
      alert('Error cargando jacuzzis');
    } finally {
      setLoading(false);
    }
  };

  const handleAddNew = () => {
    setFormData({
      nombre: '',
      tipo: 'burbuja',
      descripcion: '',
      personas: 4,
      precio_unidad: 0,
      imagen_url: '',
      activo: true,
    });
    setIsModalOpen(true);
  };

  const handleEdit = (item: Jacuzzi) => {
    setFormData({ ...item });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('¿Borrar este jacuzzi?')) return;
    try {
      await deleteJacuzzi(id);
      setJacuzzis(prev => prev.filter(j => j.id !== id));
    } catch (e) {
      alert('Error al borrar');
    }
  };

  const handleToggleStatus = async (item: Jacuzzi, newStatus: boolean) => {
    const original = [...jacuzzis];
    setJacuzzis(prev => prev.map(j => (j.id === item.id ? { ...j, activo: newStatus } : j)));
    try {
      await saveJacuzzi({ ...item, activo: newStatus });
    } catch (e) {
      setJacuzzis(original);
      alert('Error al cambiar estado');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveJacuzzi(formData as Jacuzzi);
      setIsModalOpen(false);
      loadData();
    } catch (e) {
      alert('Error al guardar');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-navy flex items-center gap-2">
            <Waves className="text-cyan" /> Gestión de Jacuzzis y Spas
          </h1>
          <p className="text-gray-500">Configura modelos de spa, burbujas y zonas de wellness.</p>
        </div>
        <button
          onClick={handleAddNew}
          className="bg-navy text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-navy/90"
        >
          <Plus size={18} /> Nuevo Jacuzzi
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center p-12">
          <Loader2 className="animate-spin text-cyan" size={40} />
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <table className="w-full text-left">
            <thead className="bg-gray-50 text-gray-500 uppercase text-sm">
              <tr>
                <th className="p-4">Estado</th>
                <th className="p-4">Imagen</th>
                <th className="p-4">Modelo / Tipo</th>
                <th className="p-4">Capacidad</th>
                <th className="p-4 text-right">Precio Unidad</th>
                <th className="p-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {jacuzzis.map(item => (
                <tr key={item.id} className="hover:bg-gray-50">
                  <td className="p-4">
                    <ToggleSwitch
                      checked={item.activo}
                      onChange={val => handleToggleStatus(item, val)}
                      size="sm"
                    />
                  </td>
                  <td className="p-4">
                    {item.imagen_url ? (
                      <img
                        src={item.imagen_url}
                        alt={item.nombre}
                        className="w-16 h-12 object-cover rounded bg-gray-100"
                      />
                    ) : (
                      <div className="w-16 h-12 bg-gray-100 rounded flex items-center justify-center text-gray-300">
                        <Image size={20} />
                      </div>
                    )}
                  </td>
                  <td className="p-4">
                    <div className="font-bold text-navy">{item.nombre}</div>
                    <span className="text-xs bg-cyan/10 text-cyan px-2 py-0.5 rounded-full capitalize">
                      {item.tipo}
                    </span>
                    <p className="text-xs text-gray-500 mt-1 max-w-[200px] truncate">
                      {item.descripcion}
                    </p>
                  </td>
                  <td className="p-4 text-sm text-gray-600">
                    <span className="font-bold">{item.personas}</span> personas
                  </td>
                  <td className="p-4 text-right font-mono font-bold">
                    {item.precio_unidad.toFixed(0)}€
                  </td>
                  <td className="p-4 text-right">
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => handleEdit(item)}
                        className="text-blue-600 hover:bg-blue-50 p-2 rounded"
                      >
                        <Edit size={18} />
                      </button>
                      <button
                        onClick={() => handleDelete(item.id!)}
                        className="text-red-500 hover:bg-red-50 p-2 rounded"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {jacuzzis.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-gray-400">
                    No hay jacuzzis configurados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="bg-navy text-white p-4 flex justify-between items-center">
              <h3 className="font-bold">{formData.id ? 'Editar Jacuzzi' : 'Nuevo Jacuzzi'}</h3>
              <button onClick={() => setIsModalOpen(false)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 overflow-y-auto">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-bold mb-1">Nombre Modelo</label>
                  <input
                    required
                    className="w-full border p-2 rounded"
                    value={formData.nombre}
                    onChange={e => setFormData({ ...formData, nombre: e.target.value })}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold mb-1">Tipo</label>
                    <select
                      className="w-full border p-2 rounded"
                      value={formData.tipo}
                      onChange={e => setFormData({ ...formData, tipo: e.target.value as any })}
                    >
                      <option value="burbuja">Burbujas</option>
                      <option value="chorros">Chorros (Hidro)</option>
                      <option value="cascada">Cascada</option>
                      <option value="hidromasaje">Spa Completo</option>
                      <option value="otro">Otro</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-bold mb-1">Precio Unidad (€)</label>
                    <input
                      type="number"
                      required
                      min="0"
                      className="w-full border p-2 rounded"
                      value={formData.precio_unidad}
                      onChange={e =>
                        setFormData({ ...formData, precio_unidad: parseFloat(e.target.value) })
                      }
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-bold mb-1">Capacidad (Personas)</label>
                  <input
                    type="number"
                    required
                    min="1"
                    className="w-full border p-2 rounded"
                    value={formData.personas}
                    onChange={e => setFormData({ ...formData, personas: parseInt(e.target.value) })}
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold mb-1">Descripción</label>
                  <textarea
                    className="w-full border p-2 rounded"
                    rows={3}
                    value={formData.descripcion}
                    onChange={e => setFormData({ ...formData, descripcion: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold mb-1">URL Imagen</label>
                  <input
                    className="w-full border p-2 rounded"
                    placeholder="https://..."
                    value={formData.imagen_url}
                    onChange={e => setFormData({ ...formData, imagen_url: e.target.value })}
                  />
                </div>

                <div className="flex items-center gap-2 mt-4 bg-gray-50 p-3 rounded">
                  <input
                    type="checkbox"
                    className="w-5 h-5 rounded"
                    checked={formData.activo}
                    onChange={e => setFormData({ ...formData, activo: e.target.checked })}
                  />
                  <label className="font-bold text-sm text-navy">Disponible para venta</label>
                </div>
              </div>

              <div className="mt-8 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="bg-navy text-white px-6 py-2 rounded font-bold hover:bg-navy/90 flex items-center gap-2"
                >
                  {saving && <Loader2 className="animate-spin" size={16} />}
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

export default AdminJacuzzis;
