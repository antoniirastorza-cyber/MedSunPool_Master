import { Bot, Database, Edit, Plus, Settings, Trash2, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { limpiezaService } from '../../services/limpiezaService';
import {
  ComponenteAuxiliarLimpieza,
  ConfiguracionLimpieza,
  GamaLimpieza,
  RobotLimpiador,
  TipoRobot,
} from '../../types/limpieza';
import { ToggleSwitch } from '../common/ToggleSwitch';

type TabType = 'robots' | 'componentes' | 'configuracion';

// Default values for new robot
const defaultRobot: Partial<RobotLimpiador> = {
  nombre: '',
  tipo: 'con_cable_hidraulico',
  gama: 'media',
  volumen_maximo_m3: 50,
  tiempo_ciclo_horas: 2.5,
  limpia: ['fondo', 'paredes'],
  acceso_filtro: 'superior',
  caracteristicas: {
    con_cable: true,
    cable_hidraulico: true,
    wifi: false,
    app: false,
    cepillo_doble: false,
    filtro_ultrafino: false,
  },
  precio: 1000,
  mantenimiento_anual_estimado: 150,
  consumo_electrico_w: 180,
  activo: true,
};

// Default values for new component
const defaultComponente: Partial<ComponenteAuxiliarLimpieza> = {
  nombre: '',
  tipo: 'herramienta_manual',
  precio: 50,
  aplicable_a: ['limpieza_tradicional', 'robot'],
  opcional: true,
  seleccionado_por_defecto: false,
  activo: true,
};

const AdminLimpieza: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabType>('robots');
  const [robots, setRobots] = useState<RobotLimpiador[]>([]);
  const [componentes, setComponentes] = useState<ComponenteAuxiliarLimpieza[]>([]);
  const [config, setConfig] = useState<ConfiguracionLimpieza | null>(null);
  const [loading, setLoading] = useState(true);

  // Robot modal state
  const [isRobotModalOpen, setIsRobotModalOpen] = useState(false);
  const [editingRobot, setEditingRobot] = useState<Partial<RobotLimpiador>>(defaultRobot);

  // Component modal state
  const [isComponentModalOpen, setIsComponentModalOpen] = useState(false);
  const [editingComponente, setEditingComponente] =
    useState<Partial<ComponenteAuxiliarLimpieza>>(defaultComponente);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      const [robs, comps, cfg] = await Promise.all([
        limpiezaService.getRobots(),
        limpiezaService.getComponentes(),
        limpiezaService.getConfiguracion(),
      ]);
      setRobots(robs);
      setComponentes(comps);
      setConfig(cfg);
      setLoading(false);
    };
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    const [robs, comps, cfg] = await Promise.all([
      limpiezaService.getRobots(),
      limpiezaService.getComponentes(),
      limpiezaService.getConfiguracion(),
    ]);
    setRobots(robs);
    setComponentes(comps);
    setConfig(cfg);
    setLoading(false);
  };

  const handleSeed = async () => {
    if (confirm('¿Resetear y cargar datos de ejemplo? Esto sobrescribirá los datos actuales.')) {
      await limpiezaService.seedLimpiezaData();
      await loadData();
      alert('Datos cargados correctamente: 9 robots + 7 componentes');
    }
  };

  const handleToggleRobot = async (robot: RobotLimpiador, activo: boolean) => {
    await limpiezaService.saveRobot({ ...robot, activo });
    setRobots(prev => prev.map(r => (r.id === robot.id ? { ...r, activo } : r)));
  };

  const handleDeleteRobot = async (id: string) => {
    if (confirm('¿Eliminar este robot?')) {
      await limpiezaService.deleteRobot(id);
      setRobots(prev => prev.filter(r => r.id !== id));
    }
  };

  const handleSaveRobot = async () => {
    if (!editingRobot.nombre) {
      alert('El nombre es obligatorio');
      return;
    }
    await limpiezaService.saveRobot(editingRobot);
    await loadData();
    setIsRobotModalOpen(false);
    setEditingRobot(defaultRobot);
  };

  const handleToggleComponente = async (comp: ComponenteAuxiliarLimpieza, activo: boolean) => {
    await limpiezaService.saveComponente({ ...comp, activo });
    setComponentes(prev => prev.map(c => (c.id === comp.id ? { ...c, activo } : c)));
  };

  const handleDeleteComponente = async (id: string) => {
    if (confirm('¿Eliminar este componente?')) {
      await limpiezaService.deleteComponente(id);
      setComponentes(prev => prev.filter(c => c.id !== id));
    }
  };

  const handleSaveComponente = async () => {
    if (!editingComponente.nombre) {
      alert('El nombre es obligatorio');
      return;
    }
    await limpiezaService.saveComponente(editingComponente);
    await loadData();
    setIsComponentModalOpen(false);
    setEditingComponente(defaultComponente);
  };

  const handleSaveConfig = async (newConfig: Partial<ConfiguracionLimpieza>) => {
    await limpiezaService.saveConfiguracion(newConfig);
    setConfig(prev => (prev ? { ...prev, ...newConfig } : null));
  };

  if (loading) return <div className="p-8">Cargando admin limpieza...</div>;

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* HEADER */}
        <div className="flex justify-between items-center bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <div>
            <h1 className="text-2xl font-bold text-navy flex items-center gap-2">
              <Bot className="text-green-500" />
              Admin Limpieza y Robots
            </h1>
            <p className="text-gray-500">Gestión de robots limpiadores y configuración</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleSeed}
              className="flex items-center gap-2 px-4 py-2 border border-red-200 text-red-600 rounded-lg hover:bg-red-50 text-sm font-bold"
            >
              <Database size={16} />
              Reset / Seed DB
            </button>
          </div>
        </div>

        {/* TABS */}
        <div className="flex gap-2 bg-white p-2 rounded-xl shadow-sm">
          {[
            { id: 'robots', label: 'Robots Limpiadores', icon: Bot },
            { id: 'componentes', label: 'Componentes', icon: Settings },
            { id: 'configuracion', label: 'Configuración', icon: Settings },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as TabType)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all ${
                activeTab === tab.id ? 'bg-navy text-white' : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              <tab.icon size={16} />
              {tab.label}
            </button>
          ))}
        </div>

        {/* TAB CONTENT */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          {/* ROBOTS TAB */}
          {activeTab === 'robots' && (
            <div>
              <div className="p-4 border-b flex justify-between items-center">
                <h3 className="font-bold text-navy">Robots Limpiadores ({robots.length})</h3>
                <button
                  onClick={() => {
                    setEditingRobot(defaultRobot);
                    setIsRobotModalOpen(true);
                  }}
                  className="flex items-center gap-2 px-3 py-2 bg-cyan text-white rounded-lg text-sm font-bold hover:bg-[#138496]"
                >
                  <Plus size={16} />
                  Añadir Robot
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
                    <tr>
                      <th className="px-4 py-3 text-left">Nombre</th>
                      <th className="px-4 py-3 text-center">Gama</th>
                      <th className="px-4 py-3 text-center">Tipo</th>
                      <th className="px-4 py-3 text-center">Vol. Máx</th>
                      <th className="px-4 py-3 text-center">Precio</th>
                      <th className="px-4 py-3 text-center">Activo</th>
                      <th className="px-4 py-3 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {robots.map(robot => (
                      <tr key={robot.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3">
                          <div className="font-bold text-navy">{robot.nombre}</div>
                          <div className="text-xs text-gray-400">{robot.id}</div>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span
                            className={`px-2 py-1 rounded text-xs font-bold ${
                              robot.gama === 'economica'
                                ? 'bg-green-100 text-green-700'
                                : robot.gama === 'media'
                                  ? 'bg-blue-100 text-blue-700'
                                  : 'bg-purple-100 text-purple-700'
                            }`}
                          >
                            {robot.gama}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center text-sm">
                          {robot.tipo === 'bateria' && '🔋 Batería'}
                          {robot.tipo === 'con_cable_hidraulico' && '💧 Cable Hidr.'}
                          {robot.tipo === 'con_cable_electrico' && '⚡ Cable Elec.'}
                        </td>
                        <td className="px-4 py-3 text-center font-bold">
                          {robot.volumen_maximo_m3}m³
                        </td>
                        <td className="px-4 py-3 text-center font-bold text-cyan">
                          {robot.precio}€
                        </td>
                        <td className="px-4 py-3 text-center">
                          <ToggleSwitch
                            checked={robot.activo}
                            onChange={val => handleToggleRobot(robot, val)}
                            size="sm"
                          />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex justify-end gap-2">
                            <button
                              onClick={() => {
                                setEditingRobot(robot);
                                setIsRobotModalOpen(true);
                              }}
                              className="text-blue-600 bg-blue-50 p-2 rounded hover:bg-blue-100"
                            >
                              <Edit size={16} />
                            </button>
                            <button
                              onClick={() => handleDeleteRobot(robot.id)}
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
            </div>
          )}

          {/* COMPONENTES TAB */}
          {activeTab === 'componentes' && (
            <div>
              <div className="p-4 border-b flex justify-between items-center">
                <h3 className="font-bold text-navy">
                  Componentes Auxiliares ({componentes.length})
                </h3>
                <button
                  onClick={() => {
                    setEditingComponente(defaultComponente);
                    setIsComponentModalOpen(true);
                  }}
                  className="flex items-center gap-2 px-3 py-2 bg-cyan text-white rounded-lg text-sm font-bold hover:bg-[#138496]"
                >
                  <Plus size={16} />
                  Añadir Componente
                </button>
              </div>
              <div className="divide-y">
                {componentes.map(comp => (
                  <div
                    key={comp.id}
                    className="p-4 flex items-center justify-between hover:bg-gray-50"
                  >
                    <div>
                      <div className="font-bold text-navy">{comp.nombre}</div>
                      <div className="text-xs text-gray-400">
                        {comp.tipo} • {comp.opcional ? 'Opcional' : 'Obligatorio'}
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="font-bold text-cyan">{comp.precio}€</span>
                      <ToggleSwitch
                        checked={comp.activo}
                        onChange={val => handleToggleComponente(comp, val)}
                        size="sm"
                      />
                      <button
                        onClick={() => {
                          setEditingComponente(comp);
                          setIsComponentModalOpen(true);
                        }}
                        className="text-blue-600 bg-blue-50 p-2 rounded hover:bg-blue-100"
                      >
                        <Edit size={16} />
                      </button>
                      <button
                        onClick={() => handleDeleteComponente(comp.id)}
                        className="text-red-600 bg-red-50 p-2 rounded hover:bg-red-100"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* CONFIGURACIÓN TAB */}
          {activeTab === 'configuracion' && config && (
            <div className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h3 className="font-bold text-navy border-b pb-2">Opciones de Presupuesto</h3>

                  <div className="flex items-center justify-between">
                    <span className="text-sm">Mostrar personalización</span>
                    <ToggleSwitch
                      checked={config.mostrar_personalizacion_presupuestos}
                      onChange={val =>
                        handleSaveConfig({ mostrar_personalizacion_presupuestos: val })
                      }
                      size="sm"
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-sm">Mostrar robots opcionales</span>
                    <ToggleSwitch
                      checked={config.mostrar_robots_opcionales}
                      onChange={val => handleSaveConfig({ mostrar_robots_opcionales: val })}
                      size="sm"
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-sm">Recomendación automática</span>
                    <ToggleSwitch
                      checked={config.recomendacion_automatica_habilitada}
                      onChange={val =>
                        handleSaveConfig({ recomendacion_automatica_habilitada: val })
                      }
                      size="sm"
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="font-bold text-navy border-b pb-2">Parámetros Económicos</h3>

                  <div className="flex items-center justify-between">
                    <span className="text-sm">Margen instalación robot (%)</span>
                    <input
                      type="number"
                      value={config.margen_instalacion_robot_porcentaje}
                      onChange={e =>
                        handleSaveConfig({
                          margen_instalacion_robot_porcentaje: Number(e.target.value),
                        })
                      }
                      className="w-20 p-2 border rounded text-center font-bold"
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-sm">IVA (%)</span>
                    <input
                      type="number"
                      value={config.iva_porcentaje}
                      onChange={e => handleSaveConfig({ iva_porcentaje: Number(e.target.value) })}
                      className="w-20 p-2 border rounded text-center font-bold"
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-sm">Coste químicos anual (€)</span>
                    <input
                      type="number"
                      value={config.coste_quimicos_anual_estimado}
                      onChange={e =>
                        handleSaveConfig({ coste_quimicos_anual_estimado: Number(e.target.value) })
                      }
                      className="w-20 p-2 border rounded text-center font-bold"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ROBOT MODAL */}
      {isRobotModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center p-6 border-b">
              <h2 className="text-xl font-bold text-navy">
                {editingRobot.id ? 'Editar Robot' : 'Nuevo Robot'}
              </h2>
              <button
                onClick={() => setIsRobotModalOpen(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={24} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-sm font-bold text-gray-600 mb-1">Nombre *</label>
                  <input
                    type="text"
                    value={editingRobot.nombre || ''}
                    onChange={e => setEditingRobot(prev => ({ ...prev, nombre: e.target.value }))}
                    className="w-full p-3 border rounded-lg"
                    placeholder="Ej: Dolphin Formula 30"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-600 mb-1">Gama</label>
                  <select
                    value={editingRobot.gama || 'media'}
                    onChange={e =>
                      setEditingRobot(prev => ({ ...prev, gama: e.target.value as GamaLimpieza }))
                    }
                    className="w-full p-3 border rounded-lg"
                  >
                    <option value="economica">Económica</option>
                    <option value="media">Media</option>
                    <option value="premium">Premium</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-600 mb-1">Tipo</label>
                  <select
                    value={editingRobot.tipo || 'con_cable_hidraulico'}
                    onChange={e =>
                      setEditingRobot(prev => ({ ...prev, tipo: e.target.value as TipoRobot }))
                    }
                    className="w-full p-3 border rounded-lg"
                  >
                    <option value="bateria">🔋 Batería</option>
                    <option value="con_cable_hidraulico">💧 Cable Hidráulico</option>
                    <option value="con_cable_electrico">⚡ Cable Eléctrico</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-600 mb-1">
                    Volumen Máximo (m³)
                  </label>
                  <input
                    type="number"
                    value={editingRobot.volumen_maximo_m3 || 50}
                    onChange={e =>
                      setEditingRobot(prev => ({
                        ...prev,
                        volumen_maximo_m3: Number(e.target.value),
                      }))
                    }
                    className="w-full p-3 border rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-600 mb-1">
                    Tiempo Ciclo (horas)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={editingRobot.tiempo_ciclo_horas || 2.5}
                    onChange={e =>
                      setEditingRobot(prev => ({
                        ...prev,
                        tiempo_ciclo_horas: Number(e.target.value),
                      }))
                    }
                    className="w-full p-3 border rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-600 mb-1">Precio (€)</label>
                  <input
                    type="number"
                    value={editingRobot.precio || 1000}
                    onChange={e =>
                      setEditingRobot(prev => ({ ...prev, precio: Number(e.target.value) }))
                    }
                    className="w-full p-3 border rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-600 mb-1">
                    Mantenimiento Anual (€)
                  </label>
                  <input
                    type="number"
                    value={editingRobot.mantenimiento_anual_estimado || 150}
                    onChange={e =>
                      setEditingRobot(prev => ({
                        ...prev,
                        mantenimiento_anual_estimado: Number(e.target.value),
                      }))
                    }
                    className="w-full p-3 border rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-600 mb-1">
                    Consumo Eléctrico (W)
                  </label>
                  <input
                    type="number"
                    value={editingRobot.consumo_electrico_w || 180}
                    onChange={e =>
                      setEditingRobot(prev => ({
                        ...prev,
                        consumo_electrico_w: Number(e.target.value),
                      }))
                    }
                    className="w-full p-3 border rounded-lg"
                  />
                </div>

                <div className="col-span-2">
                  <label className="block text-sm font-bold text-gray-600 mb-2">
                    Características
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {['wifi', 'app', 'cepillo_doble', 'filtro_ultrafino'].map(feat => (
                      <label key={feat} className="flex items-center gap-2 p-2 bg-gray-50 rounded">
                        <input
                          type="checkbox"
                          checked={
                            editingRobot.caracteristicas?.[
                              feat as keyof typeof editingRobot.caracteristicas
                            ] || false
                          }
                          onChange={e =>
                            setEditingRobot(prev => ({
                              ...prev,
                              caracteristicas: {
                                ...prev.caracteristicas!,
                                [feat]: e.target.checked,
                              },
                            }))
                          }
                          className="w-4 h-4"
                        />
                        <span className="text-sm capitalize">{feat.replace('_', ' ')}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 p-6 border-t bg-gray-50">
              <button
                onClick={() => setIsRobotModalOpen(false)}
                className="px-6 py-2 text-gray-600 hover:bg-gray-100 rounded-lg font-bold"
              >
                Cancelar
              </button>
              <button
                onClick={handleSaveRobot}
                className="px-6 py-2 bg-cyan text-white rounded-lg font-bold hover:bg-[#138496]"
              >
                {editingRobot.id ? 'Guardar Cambios' : 'Crear Robot'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* COMPONENT MODAL */}
      {isComponentModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full">
            <div className="flex justify-between items-center p-6 border-b">
              <h2 className="text-xl font-bold text-navy">
                {editingComponente.id ? 'Editar Componente' : 'Nuevo Componente'}
              </h2>
              <button
                onClick={() => setIsComponentModalOpen(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={24} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-bold text-gray-600 mb-1">Nombre *</label>
                <input
                  type="text"
                  value={editingComponente.nombre || ''}
                  onChange={e =>
                    setEditingComponente(prev => ({ ...prev, nombre: e.target.value }))
                  }
                  className="w-full p-3 border rounded-lg"
                  placeholder="Ej: Red de barrido manual"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-600 mb-1">Tipo</label>
                <select
                  value={editingComponente.tipo || 'herramienta_manual'}
                  onChange={e =>
                    setEditingComponente(prev => ({
                      ...prev,
                      tipo: e.target.value as ComponenteAuxiliarLimpieza['tipo'],
                    }))
                  }
                  className="w-full p-3 border rounded-lg"
                >
                  <option value="herramienta_manual">Herramienta Manual</option>
                  <option value="quimico">Químico</option>
                  <option value="dosificador">Dosificador</option>
                  <option value="test">Test/Kit</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-600 mb-1">Precio (€)</label>
                <input
                  type="number"
                  value={editingComponente.precio || 50}
                  onChange={e =>
                    setEditingComponente(prev => ({ ...prev, precio: Number(e.target.value) }))
                  }
                  className="w-full p-3 border rounded-lg"
                />
              </div>

              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={editingComponente.opcional ?? true}
                    onChange={e =>
                      setEditingComponente(prev => ({ ...prev, opcional: e.target.checked }))
                    }
                    className="w-4 h-4"
                  />
                  <span className="text-sm">Opcional</span>
                </label>

                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={editingComponente.seleccionado_por_defecto ?? false}
                    onChange={e =>
                      setEditingComponente(prev => ({
                        ...prev,
                        seleccionado_por_defecto: e.target.checked,
                      }))
                    }
                    className="w-4 h-4"
                  />
                  <span className="text-sm">Seleccionado por defecto</span>
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-3 p-6 border-t bg-gray-50">
              <button
                onClick={() => setIsComponentModalOpen(false)}
                className="px-6 py-2 text-gray-600 hover:bg-gray-100 rounded-lg font-bold"
              >
                Cancelar
              </button>
              <button
                onClick={handleSaveComponente}
                className="px-6 py-2 bg-cyan text-white rounded-lg font-bold hover:bg-[#138496]"
              >
                {editingComponente.id ? 'Guardar Cambios' : 'Crear Componente'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminLimpieza;
