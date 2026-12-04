import { Droplets, Edit, Plus, Trash2, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import {
  createTratamientoAgua,
  deleteTratamientoAgua,
  getTratamientoAgua,
  updateTratamientoAgua,
} from '../../services/tratamientoService';
import { TratamientoAguaItem } from '../../types/tratamiento';
import { ToggleSwitch } from '../common/ToggleSwitch';

const AdminTratamientoAgua: React.FC = () => {
  const [items, setItems] = useState<TratamientoAguaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<TratamientoAguaItem | null>(null);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      const data = await getTratamientoAgua();
      setItems(data);
      setLoading(false);
    };
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    const data = await getTratamientoAgua();
    setItems(data);
    setLoading(false);
  };

  const handleToggleStatus = async (item: TratamientoAguaItem, newVal: boolean) => {
    try {
      await updateTratamientoAgua(item.id, { activo: newVal });
      setItems(prev => prev.map(i => (i.id === item.id ? { ...i, activo: newVal } : i)));
    } catch (err) {
      alert('Error al actualizar estado');
      loadData();
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('¿Eliminar este elemento de tratamiento?')) {
      try {
        await deleteTratamientoAgua(id);
        setItems(prev => prev.filter(i => i.id !== id));
      } catch (err) {
        alert('Error al eliminar');
      }
    }
  };

  const handleSave = async (data: any) => {
    try {
      if (editingItem) {
        await updateTratamientoAgua(editingItem.id, data);
      } else {
        await createTratamientoAgua(data);
      }
      setIsModalOpen(false);
      loadData();
    } catch (err) {
      alert('Error al guardar');
    }
  };

  if (loading && items.length === 0)
    return <div className="p-8 text-center text-gray-400">Cargando tratamiento de agua...</div>;

  return (
    <div className="max-w-7xl mx-auto p-4">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-xl font-bold text-navy flex items-center gap-2">
            <Droplets size={24} className="text-cyan" /> Tratamiento de Agua
          </h2>
          <p className="text-sm text-gray-500">Gestión de sistemas de desinfección y control.</p>
        </div>
        <button
          onClick={() => {
            setEditingItem(null);
            setIsModalOpen(true);
          }}
          className="bg-navy text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-[#152e4d]"
        >
          <Plus size={18} /> Añadir Elemento
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-soft overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-gray-50 text-gray-500 uppercase text-xs">
            <tr>
              <th className="px-6 py-4 text-center w-24">Activo</th>
              <th className="px-6 py-4">Nombre / Tipo</th>
              <th className="px-6 py-4">Especificaciones Clave</th>
              <th className="px-6 py-4 text-right">Precio</th>
              <th className="px-6 py-4 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 text-sm">
            {items.map(item => (
              <tr key={item.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 text-center">
                  <ToggleSwitch
                    checked={item.activo}
                    onChange={val => handleToggleStatus(item, val)}
                    size="sm"
                  />
                </td>
                <td className="px-6 py-4">
                  <div className="font-bold text-navy">{item.nombre}</div>
                  <div className="text-xs text-cyan font-semibold uppercase">{item.tipo}</div>
                </td>
                <td className="px-6 py-4 text-gray-600">
                  {item.tipo === 'electrolisis' && (
                    <span>
                      {item.especificaciones.produccion_cloro_gh}g/h |{' '}
                      {item.especificaciones.consumo_sal_kg_mes}kg/mes
                    </span>
                  )}
                  {item.tipo === 'uv' && (
                    <span>
                      {item.especificaciones.potencia_w}W | {item.especificaciones.caudal_maximo_lh}
                      L/h
                    </span>
                  )}
                  {item.tipo === 'regulador_ph' && (
                    <span>
                      pH: {item.especificaciones.rango_ph_control} |{' '}
                      {item.especificaciones.tipo_controlador}
                    </span>
                  )}
                  {['flotador', 'regulador_nivel', 'testador'].includes(item.tipo) && (
                    <span>
                      Pool: {item.especificaciones.volumen_piscina_minimo || 0}-
                      {item.especificaciones.volumen_piscina_maximo || '∞'} m³
                    </span>
                  )}
                </td>
                <td className="px-6 py-4 text-right font-bold text-navy">
                  {item.precio.toLocaleString()}€
                </td>
                <td className="px-6 py-4 text-right">
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => {
                        setEditingItem(item);
                        setIsModalOpen(true);
                      }}
                      className="text-blue-600 bg-blue-50 p-2 rounded hover:bg-blue-100"
                    >
                      <Edit size={16} />
                    </button>
                    <button
                      onClick={() => handleDelete(item.id)}
                      className="text-red-600 bg-red-50 p-2 rounded hover:bg-red-100"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {isModalOpen && (
        <TratamientoFormModal
          initialData={editingItem}
          onClose={() => setIsModalOpen(false)}
          onSave={handleSave}
        />
      )}
    </div>
  );
};

interface ModalProps {
  initialData: TratamientoAguaItem | null;
  onClose: () => void;
  onSave: (data: any) => void;
}

const TratamientoFormModal: React.FC<ModalProps> = ({ initialData, onClose, onSave }) => {
  const [formData, setFormData] = useState<Partial<TratamientoAguaItem>>(
    initialData || {
      nombre: '',
      tipo: 'electrolisis',
      descripcion: '',
      precio: 0,
      activo: true,
      especificaciones: {
        volumen_piscina_minimo: 0,
        volumen_piscina_maximo: null,
      },
    }
  );

  const handleSpecChange = (field: string, value: any) => {
    setFormData({
      ...formData,
      especificaciones: {
        ...formData.especificaciones,
        [field]: value,
      },
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b flex justify-between items-center text-navy">
          <h2 className="text-xl font-bold">{initialData ? 'Editar' : 'Nuevo'} Tratamiento</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-sm font-bold mb-1">Nombre</label>
              <input
                required
                className="w-full p-2 border rounded-lg"
                value={formData.nombre}
                onChange={e => setFormData({ ...formData, nombre: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-bold mb-1">Tipo</label>
              <select
                className="w-full p-2 border rounded-lg"
                value={formData.tipo}
                onChange={e => setFormData({ ...formData, tipo: e.target.value as any })}
              >
                <option value="electrolisis">Electrolisis Salina</option>
                <option value="regulador_ph">Regulador pH</option>
                <option value="regulador_nivel">Regulador Nivel</option>
                <option value="flotador">Flotador Mecánico</option>
                <option value="testador">Testador Digital</option>
                <option value="uv">Esterilizador UV</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-bold mb-1">Precio (€)</label>
              <input
                type="number"
                required
                className="w-full p-2 border rounded-lg"
                value={formData.precio}
                onChange={e => setFormData({ ...formData, precio: parseFloat(e.target.value) })}
              />
            </div>
          </div>

          <div className="bg-gray-50 p-4 rounded-lg space-y-4">
            <h3 className="text-sm font-bold text-gray-500 uppercase">
              Especificaciones Dinámicas
            </h3>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold mb-1">Volumen Mín (m³)</label>
                <input
                  type="number"
                  className="w-full p-2 border rounded bg-white"
                  value={formData.especificaciones?.volumen_piscina_minimo || 0}
                  onChange={e =>
                    handleSpecChange('volumen_piscina_minimo', parseFloat(e.target.value))
                  }
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Volumen Máx (m³)</label>
                <input
                  type="number"
                  className="w-full p-2 border rounded bg-white"
                  value={formData.especificaciones?.volumen_piscina_maximo || ''}
                  placeholder="Sin límite"
                  onChange={e =>
                    handleSpecChange(
                      'volumen_piscina_maximo',
                      e.target.value ? parseFloat(e.target.value) : null
                    )
                  }
                />
              </div>

              {formData.tipo === 'electrolisis' && (
                <>
                  <div>
                    <label className="block text-xs font-bold mb-1">Producción (g/h)</label>
                    <input
                      type="number"
                      className="w-full p-2 border rounded bg-white"
                      value={formData.especificaciones?.produccion_cloro_gh || 0}
                      onChange={e =>
                        handleSpecChange('produccion_cloro_gh', parseFloat(e.target.value))
                      }
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">Consumo Sal (kg/mes)</label>
                    <input
                      type="number"
                      step="0.1"
                      className="w-full p-2 border rounded bg-white"
                      value={formData.especificaciones?.consumo_sal_kg_mes || 0}
                      onChange={e =>
                        handleSpecChange('consumo_sal_kg_mes', parseFloat(e.target.value))
                      }
                    />
                  </div>
                </>
              )}

              {formData.tipo === 'regulador_ph' && (
                <>
                  <div>
                    <label className="block text-xs font-bold mb-1">Rango Control</label>
                    <input
                      className="w-full p-2 border rounded bg-white"
                      value={formData.especificaciones?.rango_ph_control || ''}
                      placeholder="6.8-7.6"
                      onChange={e => handleSpecChange('rango_ph_control', e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">Tipo Controlador</label>
                    <input
                      className="w-full p-2 border rounded bg-white"
                      value={formData.especificaciones?.tipo_controlador || ''}
                      placeholder="digital / analog"
                      onChange={e => handleSpecChange('tipo_controlador', e.target.value)}
                    />
                  </div>
                </>
              )}

              {formData.tipo === 'uv' && (
                <>
                  <div>
                    <label className="block text-xs font-bold mb-1">Potencia (W)</label>
                    <input
                      type="number"
                      className="w-full p-2 border rounded bg-white"
                      value={formData.especificaciones?.potencia_w || 0}
                      onChange={e => handleSpecChange('potencia_w', parseFloat(e.target.value))}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">Caudal Máx (L/h)</label>
                    <input
                      type="number"
                      className="w-full p-2 border rounded bg-white"
                      value={formData.especificaciones?.caudal_maximo_lh || 0}
                      onChange={e =>
                        handleSpecChange('caudal_maximo_lh', parseFloat(e.target.value))
                      }
                    />
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-500 hover:bg-gray-100 rounded-lg"
            >
              Cancelar
            </button>
            <button type="submit" className="px-6 py-2 bg-navy text-white rounded-lg font-bold">
              Guardar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AdminTratamientoAgua;
