import { Edit, Image, Loader2, Plus, Trash2, Umbrella, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { ToggleSwitch } from '../../../components/common/ToggleSwitch';
import { deletePlaya, getPlayas, savePlaya } from '../../../features/playas/services/playasService';
import { Playa } from '../../../types/playas';

const AdminPlayas: React.FC = () => {
  const [playas, setPlayas] = useState<Playa[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState<Partial<Playa>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const data = await getPlayas();
      setPlayas(data);
    } catch (e) {
      console.error(e);
      alert('Error cargando playas');
    } finally {
      setLoading(false);
    }
  };

  const handleAddNew = () => {
    setFormData({
      nombre: '',
      tipo: 'progresiva',
      descripcion: '',
      precio_m2: 0,
      imagen_url: '',
      activo: true,
    });
    setIsModalOpen(true);
  };

  const handleEdit = (playa: Playa) => {
    setFormData({ ...playa });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('¿Borrar esta playa?')) return;
    try {
      await deletePlaya(id);
      setPlayas(prev => prev.filter(p => p.id !== id));
    } catch (e) {
      alert('Error al borrar');
    }
  };

  const handleToggleStatus = async (playa: Playa, newStatus: boolean) => {
    const original = [...playas];
    setPlayas(prev => prev.map(p => (p.id === playa.id ? { ...p, activo: newStatus } : p)));
    try {
      await savePlaya({ ...playa, activo: newStatus });
    } catch (e) {
      setPlayas(original);
      alert('Error al cambiar estado');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await savePlaya(formData as Playa);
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
            <Umbrella className="text-cyan" /> Gestión de Playas
          </h1>
          <p className="text-gray-500">Configura zonas de playa y entornos de piscina.</p>
        </div>
        <button
          onClick={handleAddNew}
          className="bg-navy text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-navy/90"
        >
          <Plus size={18} /> Nueva Playa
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
                <th className="p-4">Nombre / Tipo</th>
                <th className="p-4">Descripción</th>
                <th className="p-4 text-right">Precio / m²</th>
                <th className="p-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {playas.map(playa => (
                <tr key={playa.id} className="hover:bg-gray-50">
                  <td className="p-4">
                    <ToggleSwitch
                      checked={playa.activo}
                      onChange={val => handleToggleStatus(playa, val)}
                      size="sm"
                    />
                  </td>
                  <td className="p-4">
                    {playa.imagen_url ? (
                      <img
                        src={playa.imagen_url}
                        alt={playa.nombre}
                        className="w-16 h-12 object-cover rounded bg-gray-100"
                      />
                    ) : (
                      <div className="w-16 h-12 bg-gray-100 rounded flex items-center justify-center text-gray-300">
                        <Image size={20} />
                      </div>
                    )}
                  </td>
                  <td className="p-4">
                    <div className="font-bold text-navy">{playa.nombre}</div>
                    <span className="text-xs bg-cyan/10 text-cyan px-2 py-0.5 rounded-full capitalize">
                      {playa.tipo}
                    </span>
                  </td>
                  <td className="p-4 text-sm text-gray-600 max-w-xs truncate">
                    {playa.descripcion}
                  </td>
                  <td className="p-4 text-right font-mono font-bold">
                    {playa.precio_m2.toFixed(2)}€
                  </td>
                  <td className="p-4 text-right">
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => handleEdit(playa)}
                        className="text-blue-600 hover:bg-blue-50 p-2 rounded"
                      >
                        <Edit size={18} />
                      </button>
                      <button
                        onClick={() => handleDelete(playa.id!)}
                        className="text-red-500 hover:bg-red-50 p-2 rounded"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {playas.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-gray-400">
                    No hay playas configuradas.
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
              <h3 className="font-bold">{formData.id ? 'Editar Playa' : 'Nueva Playa'}</h3>
              <button onClick={() => setIsModalOpen(false)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 overflow-y-auto">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-bold mb-1">Nombre</label>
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
                      <option value="progresiva">Progresiva</option>
                      <option value="solarium">Solarium</option>
                      <option value="tumbonas">Tumbonas</option>
                      <option value="interactiva">Interactiva</option>
                      <option value="otro">Otro</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-bold mb-1">Precio (€/m²)</label>
                    <input
                      type="number"
                      required
                      min="0"
                      step="0.01"
                      className="w-full border p-2 rounded"
                      value={formData.precio_m2}
                      onChange={e =>
                        setFormData({ ...formData, precio_m2: parseFloat(e.target.value) })
                      }
                    />
                  </div>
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
                  <label className="font-bold text-sm text-navy">Playa Activa / Disponible</label>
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

export default AdminPlayas;
