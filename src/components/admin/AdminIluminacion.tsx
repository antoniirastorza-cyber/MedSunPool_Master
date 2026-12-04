import { doc, setDoc } from 'firebase/firestore';
import { Database, Edit, Lightbulb, Plus, Save, Trash2, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { ToggleSwitch } from '../../components/common/ToggleSwitch';
import { db } from '../../services/firebase';
import { iluminacionService } from '../../services/iluminacionService';
import {
  ConfiguracionIluminacion,
  GamaIluminacion,
  SistemaIluminacion,
  TipoIluminacion,
} from '../../types/iluminacion';

const AdminIluminacion: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'sistemas' | 'config'>('sistemas');
  const [config, setConfig] = useState<ConfiguracionIluminacion | null>(null);
  const [sistemas, setSistemas] = useState<SistemaIluminacion[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSystem, setEditingSystem] = useState<SistemaIluminacion | null>(null);

  // Load Data
  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const [cfg, sys] = await Promise.all([
          iluminacionService.getConfiguracion(),
          iluminacionService.getSistemas(),
        ]);
        setConfig(cfg);
        setSistemas(sys);
      } catch (error) {
        console.error('Failed to load data', error);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [cfg, sys] = await Promise.all([
        iluminacionService.getConfiguracion(),
        iluminacionService.getSistemas(),
      ]);
      setConfig(cfg);
      setSistemas(sys);
    } catch (error) {
      console.error('Failed to load data', error);
    } finally {
      setLoading(false);
    }
  };

  // --- HANDLERS SISTEMAS ---

  const handleToggleStatus = async (sys: SistemaIluminacion, newVal: boolean) => {
    const updated = { ...sys, activo: newVal };
    setSistemas(prev => prev.map(s => (s.id === sys.id ? updated : s)));
    try {
      await iluminacionService.saveSistema(updated);
    } catch {
      alert('Error guardando estado');
      loadData();
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('¿Eliminar este sistema?')) {
      await iluminacionService.deleteSistema(id);
      loadData();
    }
  };

  const handleSaveSystem = async (sys: SistemaIluminacion) => {
    try {
      await iluminacionService.saveSistema(sys);
      setIsModalOpen(false);
      setEditingSystem(null);
      loadData();
    } catch {
      alert('Error guardando sistema');
    }
  };

  // --- HANDLERS CONFIG ---

  const handleSaveConfig = async () => {
    if (!config) return;
    try {
      await setDoc(doc(db, 'configuracion_iluminacion', config.id), config);
      alert('Configuración guardada correctamente');
    } catch {
      alert('Error al guardar config');
    }
  };

  const handleSeed = async () => {
    if (
      confirm(
        '¿Estás seguro? Esto sobrescribirá todos los sistemas y configuraciones de iluminación a los valores por defecto.'
      )
    ) {
      setLoading(true);
      await iluminacionService.seedIluminacionData();
      await loadData();
      setLoading(false);
      alert('Base de datos reiniciada/sembrada.');
    }
  };

  if (loading && sistemas.length === 0)
    return <div className="p-8 text-center text-gray-400">Cargando...</div>;

  return (
    <div className="max-w-7xl mx-auto p-6 bg-gray-50 min-h-screen">
      {/* HEADER */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold text-navy flex items-center gap-2">
            <Lightbulb className="text-amber-500" /> Iluminación
          </h1>
          <p className="text-sm text-gray-500">
            Gestión de sistemas de iluminación LED y configuración global.
          </p>
        </div>
        <div className="flex gap-2">
          {activeTab === 'sistemas' && (
            <button
              onClick={() => {
                setEditingSystem(null);
                setIsModalOpen(true);
              }}
              className="bg-navy text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-[#152e4d]"
            >
              <Plus size={18} /> Añadir Sistema
            </button>
          )}
          <button
            onClick={handleSeed}
            className="px-3 py-2 border border-red-200 text-red-600 rounded-lg hover:bg-red-50 text-xs font-bold flex items-center gap-1"
          >
            <Database size={14} /> Reset / Seed DB
          </button>
        </div>
      </div>

      {/* TABS */}
      <div className="flex gap-4 mb-6 border-b border-gray-200">
        <button
          onClick={() => setActiveTab('sistemas')}
          className={`pb-2 px-1 font-bold ${activeTab === 'sistemas' ? 'text-amber-500 border-b-2 border-amber-500' : 'text-gray-400 hover:text-navy'}`}
        >
          Catálogo de Sistemas
        </button>
        <button
          onClick={() => setActiveTab('config')}
          className={`pb-2 px-1 font-bold ${activeTab === 'config' ? 'text-amber-500 border-b-2 border-amber-500' : 'text-gray-400 hover:text-navy'}`}
        >
          Configuración Global
        </button>
      </div>

      {activeTab === 'sistemas' ? (
        <div className="bg-white rounded-[12px] shadow-soft overflow-hidden">
          <table className="w-full text-left border-collapse hidden md:table">
            <thead className="bg-gray-50 text-gray-500 uppercase text-xs font-medium">
              <tr>
                <th className="px-6 py-4 text-center w-24">Visible</th>
                <th className="px-6 py-4">Sistema</th>
                <th className="px-6 py-4">Potencia</th>
                <th className="px-6 py-4 text-right">Precio/Foco</th>
                <th className="px-6 py-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {sistemas.map(sys => (
                <tr key={sys.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-center">
                    <ToggleSwitch
                      checked={sys.activo}
                      onChange={val => handleToggleStatus(sys, val)}
                      size="sm"
                    />
                  </td>
                  <td className="px-6 py-4">
                    <div className="font-bold text-navy">{sys.nombre}</div>
                    <div className="flex gap-2 text-xs mt-1">
                      <span
                        className={`px-2 py-0.5 rounded capitalize ${
                          sys.tipo === 'blanco'
                            ? 'bg-gray-100 text-gray-600'
                            : sys.tipo === 'rgb'
                              ? 'bg-purple-100 text-purple-600'
                              : 'bg-pink-100 text-pink-600'
                        }`}
                      >
                        {sys.tipo}
                      </span>
                      <span className="bg-amber-100 text-amber-600 px-2 py-0.5 rounded capitalize">
                        {sys.gama}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 font-mono text-gray-600">{sys.potencia_w}W</td>
                  <td className="px-6 py-4 text-right font-mono font-bold text-amber-600">
                    {sys.precio_por_foco} €
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => {
                          setEditingSystem(sys);
                          setIsModalOpen(true);
                        }}
                        className="text-blue-600 bg-blue-50 p-2 rounded hover:bg-blue-100"
                      >
                        <Edit size={16} />
                      </button>
                      <button
                        onClick={() => handleDelete(sys.id)}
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
      ) : (
        config && (
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Toggles */}
              <div className="space-y-4">
                <label className="flex items-center gap-3 p-3 border rounded-lg hover:bg-gray-50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.mostrar_personalizacion_presupuestos}
                    onChange={e =>
                      setConfig({
                        ...config,
                        mostrar_personalizacion_presupuestos: e.target.checked,
                      })
                    }
                    className="w-5 h-5 text-amber-500 rounded focus:ring-amber-500"
                  />
                  <div>
                    <span className="font-bold text-gray-700 block">
                      Mostrar Personalización en Presupuesto
                    </span>
                    <span className="text-xs text-gray-500">
                      Permite al usuario cambiar cantidad de focos manualmente
                    </span>
                  </div>
                </label>
              </div>

              {/* Parámetros */}
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase mb-1">
                    m² por foco
                  </label>
                  <input
                    type="number"
                    value={config.cantidad_focos_por_superficie_m2}
                    onChange={e =>
                      setConfig({
                        ...config,
                        cantidad_focos_por_superficie_m2: parseFloat(e.target.value),
                      })
                    }
                    className="w-full p-2 border rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase mb-1">
                    Metros cable promedio
                  </label>
                  <input
                    type="number"
                    value={config.metros_cable_promedio}
                    onChange={e =>
                      setConfig({ ...config, metros_cable_promedio: parseFloat(e.target.value) })
                    }
                    className="w-full p-2 border rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase mb-1">
                    Margen Instalación (%)
                  </label>
                  <input
                    type="number"
                    value={config.margen_instalacion_porcentaje}
                    onChange={e =>
                      setConfig({
                        ...config,
                        margen_instalacion_porcentaje: parseFloat(e.target.value),
                      })
                    }
                    className="w-full p-2 border rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase mb-1">
                    IVA (%)
                  </label>
                  <input
                    type="number"
                    value={config.iva_porcentaje}
                    onChange={e =>
                      setConfig({ ...config, iva_porcentaje: parseFloat(e.target.value) })
                    }
                    className="w-full p-2 border rounded-lg font-mono"
                  />
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                onClick={handleSaveConfig}
                className="flex items-center gap-2 px-6 py-2 bg-navy text-white rounded-lg font-bold hover:bg-navy/90"
              >
                <Save size={18} />
                Guardar Configuración
              </button>
            </div>
          </div>
        )
      )}

      {/* MODAL EDIT/NEW */}
      {isModalOpen && (
        <SistemaFormModal
          initialData={editingSystem}
          onClose={() => setIsModalOpen(false)}
          onSave={handleSaveSystem}
        />
      )}
    </div>
  );
};

// --- SUBCOMPONENT: MODAL FORM ---

interface SistemaFormModalProps {
  initialData: SistemaIluminacion | null;
  onClose: () => void;
  onSave: (data: SistemaIluminacion) => void;
}

const SistemaFormModal: React.FC<SistemaFormModalProps> = ({ initialData, onClose, onSave }) => {
  const [formData, setFormData] = useState<SistemaIluminacion>(
    () =>
      initialData || {
        id: `sys_${Date.now()}`,
        tipo: 'blanco',
        gama: 'media',
        nombre: '',
        descripcion: '',
        activo: true,
        potencia_w: 18,
        ip_rating: 'IP68',
        voltaje: '12V/AC',
        precio_por_foco: 100,
        caracteristicas: {
          tipo_luz: 'blanco_frio',
          control: 'simple_onoff',
          wifi: false,
          app: false,
          memoria_color: false,
        },
      }
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b flex justify-between items-center">
          <h2 className="text-xl font-bold text-navy">
            {initialData ? 'Editar Sistema' : 'Nuevo Sistema'}
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-sm font-bold text-gray-700 mb-1">Nombre</label>
              <input
                type="text"
                required
                className="w-full p-2 border rounded-lg"
                value={formData.nombre}
                onChange={e => setFormData({ ...formData, nombre: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">Tipo</label>
              <select
                className="w-full p-2 border rounded-lg"
                value={formData.tipo}
                onChange={e =>
                  setFormData({ ...formData, tipo: e.target.value as TipoIluminacion })
                }
              >
                <option value="blanco">Blanco</option>
                <option value="rgb">RGB</option>
                <option value="flotante">Flotante</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">Gama</label>
              <select
                className="w-full p-2 border rounded-lg"
                value={formData.gama}
                onChange={e =>
                  setFormData({ ...formData, gama: e.target.value as GamaIluminacion })
                }
              >
                <option value="economica">Económica</option>
                <option value="media">Media</option>
                <option value="premium">Premium</option>
              </select>
            </div>
          </div>

          <div className="border-t pt-4">
            <h3 className="text-sm font-bold text-gray-400 uppercase mb-3">Especificaciones</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-gray-500">Potencia (W)</label>
                <input
                  type="number"
                  className="w-full p-2 border rounded-lg"
                  value={formData.potencia_w}
                  onChange={e =>
                    setFormData({ ...formData, potencia_w: parseFloat(e.target.value) })
                  }
                />
              </div>
              <div>
                <label className="text-xs text-gray-500">Precio por foco (€)</label>
                <input
                  type="number"
                  className="w-full p-2 border rounded-lg"
                  value={formData.precio_por_foco}
                  onChange={e =>
                    setFormData({ ...formData, precio_por_foco: parseFloat(e.target.value) })
                  }
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-6 py-2 bg-navy text-white rounded-lg font-bold hover:bg-navy/90"
            >
              Guardar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AdminIluminacion;
