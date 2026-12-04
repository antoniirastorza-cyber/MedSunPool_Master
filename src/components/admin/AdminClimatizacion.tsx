import { doc, setDoc } from 'firebase/firestore';
import { Edit, Plus, Save, Thermometer, Trash2, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { ToggleSwitch } from '../../components/common/ToggleSwitch';
import { climatizacionService } from '../../services/climatizacionService';
import { db } from '../../services/firebase';
import {
  ConfiguracionClimatizacion,
  GamaClimatizacion,
  SistemaClimatizacion,
  TipoSistemaClimatizacion,
} from '../../types/climatizacion';

const AdminClimatizacion: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'sistemas' | 'config'>('sistemas');
  const [config, setConfig] = useState<ConfiguracionClimatizacion | null>(null);
  const [sistemas, setSistemas] = useState<SistemaClimatizacion[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSystem, setEditingSystem] = useState<SistemaClimatizacion | null>(null);

  // Load Data
  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const cfg = await climatizacionService.getConfiguracion();
        const sys = await climatizacionService.getSistemas();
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
      const cfg = await climatizacionService.getConfiguracion();
      const sys = await climatizacionService.getSistemas();
      setConfig(cfg);
      setSistemas(sys);
    } catch (error) {
      console.error('Failed to load data', error);
    } finally {
      setLoading(false);
    }
  };

  // --- HANDLERS SISTEMAS ---

  const handleToggleStatus = async (sys: SistemaClimatizacion, newVal: boolean) => {
    const updated = { ...sys, activo: newVal };
    // Optimistic
    setSistemas(prev => prev.map(s => (s.id === sys.id ? updated : s)));
    try {
      await climatizacionService.saveSistema(updated);
    } catch (e) {
      alert('Error guardando estado');
      loadData();
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('¿Eliminar este sistema?')) {
      await climatizacionService.deleteSistema(id);
      loadData();
    }
  };

  const handleSaveSystem = async (sys: SistemaClimatizacion) => {
    try {
      await climatizacionService.saveSistema(sys);
      setIsModalOpen(false);
      setEditingSystem(null);
      loadData();
    } catch (e) {
      console.error(e);
      alert('Error guardando sistema');
    }
  };

  // --- HANDLERS CONFIG ---

  const handleSaveConfig = async () => {
    if (!config) return;
    try {
      await setDoc(doc(db, 'configuracion_climatizacion', config.id), config);
      alert('Configuración guardada correctamente');
    } catch (e) {
      alert('Error al guardar config');
    }
  };

  const handleSeed = async () => {
    if (
      confirm(
        '¿Estás seguro? Esto sobrescribirá todos los sistemas y configuraciones de climatización a los valores por defecto.'
      )
    ) {
      setLoading(true);
      await climatizacionService.seedClimatizacionData();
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
            <Thermometer className="text-cyan" /> Climatización
          </h1>
          <p className="text-sm text-gray-500">
            Gestión de sistemas de climatización, rangos y configuración global.
          </p>
        </div>
        <div className="flex gap-2">
          {activeTab === 'sistemas' && (
            <button
              onClick={() => {
                setEditingSystem(null); // New mode
                setIsModalOpen(true);
              }}
              className="bg-navy text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-[#152e4d]"
            >
              <Plus size={18} /> Añadir Elemento
            </button>
          )}
          <button
            onClick={handleSeed}
            className="px-3 py-2 border border-red-200 text-red-600 rounded-lg hover:bg-red-50 text-xs font-bold"
          >
            Reset / Seed DB
          </button>
        </div>
      </div>

      {/* TABS */}
      <div className="flex gap-4 mb-6 border-b border-gray-200">
        <button
          onClick={() => setActiveTab('sistemas')}
          className={`pb-2 px-1 font-bold ${activeTab === 'sistemas' ? 'text-cyan border-b-2 border-cyan' : 'text-gray-400 hover:text-navy'}`}
        >
          Catálogo de Sistemas
        </button>
        <button
          onClick={() => setActiveTab('config')}
          className={`pb-2 px-1 font-bold ${activeTab === 'config' ? 'text-cyan border-b-2 border-cyan' : 'text-gray-400 hover:text-navy'}`}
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
                <th className="px-6 py-4">Volumen Recomendado</th>
                <th className="px-6 py-4">Potencia / Rendimiento</th>
                <th className="px-6 py-4 text-right">Precio Base</th>
                <th className="px-6 py-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {sistemas.map(sys => (
                <tr key={sys.id} className="hover:bg-gray-50">
                  {/* Toggle */}
                  <td className="px-6 py-4 text-center">
                    <ToggleSwitch
                      checked={sys.activo}
                      onChange={val => handleToggleStatus(sys, val)}
                      size="sm"
                    />
                  </td>
                  {/* Sistema Info */}
                  <td className="px-6 py-4">
                    <div className="font-bold text-navy">{sys.nombre}</div>
                    <div className="flex gap-2 text-xs mt-1">
                      <span
                        className={`px-2 py-0.5 rounded capitalize ${
                          sys.tipo === 'bomba_calor'
                            ? 'bg-orange-100 text-orange-600'
                            : sys.tipo === 'paneles_solares'
                              ? 'bg-yellow-100 text-yellow-600'
                              : 'bg-green-100 text-green-600'
                        }`}
                      >
                        {sys.tipo.replace('_', ' ')}
                      </span>
                      <span className="bg-gray-100 text-gray-500 px-2 py-0.5 rounded capitalize">
                        {sys.gama}
                      </span>
                    </div>
                  </td>
                  {/* Volumen */}
                  <td className="px-6 py-4">
                    <div className="font-mono text-blue-600 font-bold">
                      {sys.volumenes_recomendados_m3.minimo} -{' '}
                      {sys.volumenes_recomendados_m3.maximo} m³
                    </div>
                  </td>
                  {/* Specs */}
                  <td className="px-6 py-4 text-sm text-gray-600">
                    {sys.rango_potencia_kw && (
                      <div>
                        Potencia: {sys.rango_potencia_kw.minimo}-{sys.rango_potencia_kw.maximo} kW
                      </div>
                    )}
                    {sys.cop_promedio && <div>COP: {sys.cop_promedio}</div>}
                  </td>
                  {/* Precio */}
                  <td className="px-6 py-4 text-right font-mono">
                    {sys.precio_base_por_kw ? (
                      <div>{sys.precio_base_por_kw} €/kW</div>
                    ) : sys.precio_base_por_m2 ? (
                      <div>{sys.precio_base_por_m2} €/m²</div>
                    ) : (
                      '-'
                    )}
                  </td>
                  {/* Acciones */}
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
        /* CONFIG TAB (Previous Content) */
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
                    className="w-5 h-5 text-cyan rounded focus:ring-cyan"
                  />
                  <div>
                    <span className="font-bold text-gray-700 block">
                      Mostrar Personalización en Presupuesto
                    </span>
                    <span className="text-xs text-gray-500">
                      Permite al usuario cambiar gama y parámetros manualmente
                    </span>
                  </div>
                </label>

                <label className="flex items-center gap-3 p-3 border rounded-lg hover:bg-gray-50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.incluir_mantenimiento_opcional}
                    onChange={e =>
                      setConfig({ ...config, incluir_mantenimiento_opcional: e.target.checked })
                    }
                    className="w-5 h-5 text-cyan rounded focus:ring-cyan"
                  />
                  <div>
                    <span className="font-bold text-gray-700 block">
                      Incluir Opción Mantenimiento
                    </span>
                    <span className="text-xs text-gray-500">Sugerir contrato mantenimiento</span>
                  </div>
                </label>
              </div>

              {/* Precios y Márgenes */}
              <div className="space-y-4">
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
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase mb-1">
                    Precio Electricidad (€/kWh)
                  </label>
                  <input
                    type="number"
                    value={config.precio_electricidad_kwh}
                    onChange={e =>
                      setConfig({ ...config, precio_electricidad_kwh: parseFloat(e.target.value) })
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
  initialData: SistemaClimatizacion | null;
  onClose: () => void;
  onSave: (data: SistemaClimatizacion) => void;
}

const SistemaFormModal: React.FC<SistemaFormModalProps> = ({ initialData, onClose, onSave }) => {
  // Estado inicial
  const [formData, setFormData] = useState<SistemaClimatizacion>(
    () =>
      initialData || {
        id: `sys_${Date.now()}`,
        tipo: 'bomba_calor',
        gama: 'media',
        nombre: '',
        descripcion: '',
        activo: true,
        volumenes_recomendados_m3: { minimo: 0, maximo: 50 },
        precio_base_por_kw: 0,
        precio_base_por_m2: 0,
        rango_potencia_kw: { minimo: 0, maximo: 0 },
        cop_promedio: 5,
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
                  setFormData({ ...formData, tipo: e.target.value as TipoSistemaClimatizacion })
                }
              >
                <option value="bomba_calor">Bomba de Calor</option>
                <option value="paneles_solares">Paneles Solares</option>
                <option value="hibrido">Híbrido</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">Gama</label>
              <select
                className="w-full p-2 border rounded-lg"
                value={formData.gama}
                onChange={e =>
                  setFormData({ ...formData, gama: e.target.value as GamaClimatizacion })
                }
              >
                <option value="economica">Económica</option>
                <option value="media">Media</option>
                <option value="premium">Premium</option>
              </select>
            </div>
          </div>

          <div className="border-t pt-4">
            <h3 className="text-sm font-bold text-gray-400 uppercase mb-3">
              Volumen Recomendado (m³)
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-gray-500">Mínimo</label>
                <input
                  type="number"
                  className="w-full p-2 border rounded-lg"
                  value={formData.volumenes_recomendados_m3.minimo}
                  onChange={e =>
                    setFormData({
                      ...formData,
                      volumenes_recomendados_m3: {
                        ...formData.volumenes_recomendados_m3,
                        minimo: parseFloat(e.target.value),
                      },
                    })
                  }
                />
              </div>
              <div>
                <label className="text-xs text-gray-500">Máximo</label>
                <input
                  type="number"
                  className="w-full p-2 border rounded-lg"
                  value={formData.volumenes_recomendados_m3.maximo}
                  onChange={e =>
                    setFormData({
                      ...formData,
                      volumenes_recomendados_m3: {
                        ...formData.volumenes_recomendados_m3,
                        maximo: parseFloat(e.target.value),
                      },
                    })
                  }
                />
              </div>
            </div>
          </div>

          <div className="border-t pt-4">
            <h3 className="text-sm font-bold text-gray-400 uppercase mb-3">Precios y Specs</h3>
            <div className="grid grid-cols-2 gap-4">
              {formData.tipo === 'bomba_calor' && (
                <>
                  <div>
                    <label className="text-xs text-gray-500">Precio Base (€/kW)</label>
                    <input
                      type="number"
                      className="w-full p-2 border rounded-lg"
                      value={formData.precio_base_por_kw || 0}
                      onChange={e =>
                        setFormData({ ...formData, precio_base_por_kw: parseFloat(e.target.value) })
                      }
                    />
                  </div>
                  <div>
                    <label className="text-xs text-gray-500">COP Promedio</label>
                    <input
                      type="number"
                      step="0.1"
                      className="w-full p-2 border rounded-lg"
                      value={formData.cop_promedio || 0}
                      onChange={e =>
                        setFormData({ ...formData, cop_promedio: parseFloat(e.target.value) })
                      }
                    />
                  </div>
                </>
              )}

              {formData.tipo === 'paneles_solares' && (
                <div>
                  <label className="text-xs text-gray-500">Precio Base (€/m²)</label>
                  <input
                    type="number"
                    className="w-full p-2 border rounded-lg"
                    value={formData.precio_base_por_m2 || 0}
                    onChange={e =>
                      setFormData({ ...formData, precio_base_por_m2: parseFloat(e.target.value) })
                    }
                  />
                </div>
              )}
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

export default AdminClimatizacion;
