import {
  Box,
  Database,
  Droplets,
  Edit,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { ToggleSwitch } from '../../components/common/ToggleSwitch';
import { validarComponenteParaVolumen } from '../../services/componentesService';
import {
  deleteGrupoFiltracion,
  getComponentesFiltracion,
  getGruposFiltracion,
  saveGrupoFiltracion,
} from '../../services/filtracionService';
import { seedFiltrationSystem } from '../../services/seedService';
import { ComponenteFiltracion, ComponenteGrupo, GrupoFiltracion } from '../../types';

const FiltrationManager: React.FC = () => {
  const [groups, setGroups] = useState<GrupoFiltracion[]>([]);
  const [componentesFiltracion, setComponentesFiltracion] = useState<ComponenteFiltracion[]>([]);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState<Partial<GrupoFiltracion>>({});

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      setStatusMessage('Cargando datos...');
      try {
        const [groupsData, componentesData] = await Promise.all([
          getGruposFiltracion(),
          getComponentesFiltracion(),
        ]);

        setGroups(groupsData);
        setComponentesFiltracion(componentesData);
      } catch (e) {
        console.error('Error cargando datos:', e);
      } finally {
        setLoading(false);
        setStatusMessage('');
      }
    };
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    setStatusMessage('Cargando datos...');
    try {
      const [groupsData, componentesData] = await Promise.all([
        getGruposFiltracion(),
        getComponentesFiltracion(),
      ]);

      setGroups(groupsData);
      setComponentesFiltracion(componentesData);
    } catch (e) {
      console.error('Error cargando datos:', e);
    } finally {
      setLoading(false);
      setStatusMessage('');
    }
  };

  const handleSeedFiltration = async () => {
    if (
      !window.confirm(
        '¿Restaurar Configuración de Ingeniería?\n\nEsto sobrescribirá los grupos GF-25 a GF-150 y asegurará que los componentes técnicos (bombas, filtros, etc.) existan en la base de datos.'
      )
    )
      return;

    setSeeding(true);
    setStatusMessage('Iniciando restauración...');

    try {
      setStatusMessage('Escribiendo componentes y grupos en base de datos...');
      await seedFiltrationSystem();

      setStatusMessage('Verificando cambios...');
      await new Promise(resolve => setTimeout(resolve, 1500));

      setStatusMessage('Recargando listados...');
      await loadData();

      alert('¡Restauración Completada! Los grupos de ingeniería deberían aparecer ahora.');
    } catch (e: any) {
      console.error(e);
      alert('Error durante la restauración: ' + (e.message || 'Error desconocido'));
    } finally {
      setSeeding(false);
      setStatusMessage('');
    }
  };

  const handleAddNew = () => {
    setFormData({
      nombre: '',
      numero: '',
      descripcion: '',
      volumenMin: 0,
      volumenMax: 0,
      precio: 0,
      visible: true,
      recomendado: false,
      componentes: [
        { tipo: 'Bomba', cantidad: 1, componente_id: '', componenteId: '' },
        { tipo: 'Filtro', cantidad: 1, componente_id: '', componenteId: '' },
      ],
    });
    setIsModalOpen(true);
  };

  const handleEdit = (group: GrupoFiltracion) => {
    setFormData({ ...group });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('¿Borrar grupo?')) {
      const prevGroups = [...groups];
      setGroups(prev => prev.filter(g => g.id !== id));

      try {
        await deleteGrupoFiltracion(id);
      } catch (e) {
        alert('Error al borrar.');
        setGroups(prevGroups);
      }
    }
  };

  const handleToggleStatus = async (group: GrupoFiltracion, newStatus: boolean) => {
    const prevGroups = [...groups];
    setGroups(prev => prev.map(g => (g.id === group.id ? { ...g, visible: newStatus } : g)));

    try {
      await saveGrupoFiltracion({ ...group, visible: newStatus });
    } catch (e) {
      alert('Error cambiando estado');
      setGroups(prevGroups);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await saveGrupoFiltracion(formData as GrupoFiltracion);
      setIsModalOpen(false);
      loadData();
    } catch (e) {
      alert('Error al guardar');
    }
  };

  const updateComponent = (
    idx: number,
    field: keyof ComponenteGrupo,
    value: ComponenteGrupo[keyof ComponenteGrupo]
  ) => {
    const comps = [...(formData.componentes || [])];
    comps[idx] = { ...comps[idx], [field]: value };
    setFormData({ ...formData, componentes: comps });
  };

  const addComponent = () => {
    setFormData({
      ...formData,
      componentes: [
        ...(formData.componentes || []),
        { tipo: 'Accesorio', cantidad: 1, componente_id: '', componenteId: '' },
      ],
    });
  };

  const removeComponent = (idx: number) => {
    const comps = [...(formData.componentes || [])];
    comps.splice(idx, 1);
    setFormData({ ...formData, componentes: comps });
  };

  const getComponentName = (id?: string) => {
    if (!id) return '';
    const c = componentesFiltracion.find(comp => comp.id === id);
    return c ? c.nombre : id;
  };

  // Mapeo explícito: tipo de fila (UI) → tipo de componente (Firestore)
  const mapTipoGrupoAComponente = (tipoGrupo: string): ComponenteFiltracion['tipo'] | null => {
    if (!tipoGrupo) return null;
    const tg = tipoGrupo.toLowerCase().trim();

    if (tg.includes('filtro')) return 'Filtro';
    if (tg.includes('bomba')) return 'Bomba';
    if (tg.includes('skimmer')) return 'Skimmer';
    if (tg.includes('boquilla')) return 'Boquilla';
    if (tg.includes('desagüe') || tg.includes('desague')) return 'Desagüe';
    if (tg.includes('iluminacion') || tg.includes('iluminación')) return 'Iluminación';
    if (tg.includes('cuadro')) return 'Cuadro';
    if (tg.includes('accesorio')) return 'Accesorio';
    if (tg.includes('otro')) return 'Otro';

    return 'Otro'; // Default to Otro instead of null to avoid "Show All" fallback
  };

  // Normalizar tipo para comparación case-insensitive
  const normalizeTipo = (tipo: any): string => {
    if (!tipo) return '';
    const s = String(tipo).toLowerCase().trim();
    if (s === 'desague') return 'desagüe'; // Canonical normalization
    return s;
  };

  // Filtrar componentes por tipo de fila y volumen
  const getComponentesPorTipo = (
    tipoGrupo: string,
    volumenRef: number = 0
  ): ComponenteFiltracion[] => {
    const tgNorm = normalizeTipo(tipoGrupo);
    let filtered = componentesFiltracion;

    // 1. Filtrado por Tipo
    if (tgNorm && tgNorm !== 'otro') {
      const tipoTarget = mapTipoGrupoAComponente(tipoGrupo);
      if (tipoTarget) {
        const tipoNormalizado = normalizeTipo(tipoTarget);
        filtered = filtered.filter(c => normalizeTipo(c.tipo) === tipoNormalizado);
      }
    }

    // 2. Filtrado por Volumen (Doble Validación)
    if (volumenRef > 0) {
      filtered = filtered.filter(c => {
        // Si no tiene especificaciones de volumen (null), se muestra siempre
        // Validamos volumen_piscina_minimo porque es el campo base para el rango
        if (
          c.especificaciones?.volumen_piscina_minimo === undefined ||
          c.especificaciones?.volumen_piscina_minimo === null
        ) {
          return true;
        }

        const v = validarComponenteParaVolumen(c, volumenRef);
        return v.valido;
      });
    }

    return filtered;
  };

  // Helper para validar un ID de componente específico contra un volumen
  const isComponentValidForVolume = (
    compId: string,
    volume: number
  ): { valido: boolean; mensaje: string } => {
    if (!compId || volume <= 0) return { valido: true, mensaje: 'OK' };
    const comp = componentesFiltracion.find(c => c.id === compId);
    if (!comp) return { valido: true, mensaje: 'OK' }; // No encontrado, no podemos validar
    return validarComponenteParaVolumen(comp, volume);
  };

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy flex items-center gap-2">
            <Droplets className="text-cyan" /> Grupos de Filtración Inteligente
          </h1>
          <p className="text-sm text-gray-500">
            Configura los kits automáticos según el volumen de la piscina.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={loadData}
            disabled={loading || seeding}
            className="bg-white text-gray-600 px-3 py-2 rounded hover:bg-gray-50 border border-gray-200 shadow-sm"
            title="Recargar datos"
          >
            <RefreshCw size={18} className={`${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={handleSeedFiltration}
            disabled={seeding}
            className={`bg-purple-100 text-purple-700 px-4 py-2 rounded hover:bg-purple-200 flex items-center gap-2 text-sm font-bold border border-purple-200 shadow-sm transition-all ${seeding ? 'opacity-70 cursor-wait' : 'active:scale-95'}`}
          >
            {seeding ? <Loader2 className="animate-spin" size={16} /> : <Database size={16} />}
            {seeding ? 'Procesando...' : 'Restaurar Config. Ingeniería'}
          </button>
          <button
            onClick={handleAddNew}
            className="bg-navy text-white px-4 py-2 rounded hover:bg-[#152e4d] flex items-center gap-2 text-sm font-bold shadow-md"
          >
            <Plus size={18} /> Nuevo Grupo
          </button>
        </div>
      </div>

      {statusMessage && (
        <div className="bg-blue-50 border border-blue-100 text-blue-700 px-4 py-2 rounded-lg mb-4 text-sm flex items-center gap-2 animate-pulse">
          <Loader2 size={14} className="animate-spin" /> {statusMessage}
        </div>
      )}

      <div className="bg-white rounded-xl shadow-soft overflow-hidden min-h-[200px]">
        {loading && !groups.length ? (
          <div className="p-10 text-center text-gray-500 flex flex-col items-center">
            <Loader2 className="animate-spin mb-2" size={32} /> Cargando listado...
          </div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-gray-500 uppercase">
              <tr>
                <th className="p-4 text-center">Estado</th>
                <th className="p-4">Ref / Nombre</th>
                <th className="p-4">Rango Volumen</th>
                <th className="p-4">Componentes Clave</th>
                <th className="p-4 text-right">Precio Kit</th>
                <th className="p-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {groups.map(g => (
                <tr key={g.id} className="hover:bg-gray-50">
                  <td className="p-4 text-center">
                    <ToggleSwitch
                      checked={g.visible}
                      onChange={val => handleToggleStatus(g, val)}
                      size="sm"
                    />
                  </td>
                  <td className="p-4">
                    <div className="font-bold text-navy">{g.nombre}</div>
                    <div className="text-xs text-gray-500 font-mono">{g.numero}</div>
                    {g.recomendado && (
                      <span className="text-[10px] bg-yellow-100 text-yellow-700 px-1 rounded border border-yellow-200">
                        Recomendado
                      </span>
                    )}
                  </td>
                  <td className="p-4">
                    <span className="bg-cyan/10 text-cyan px-2 py-1 rounded font-mono font-bold">
                      {g.volumenMin} - {g.volumenMax} m³
                    </span>
                  </td>
                  <td className="p-4 text-xs text-gray-600">
                    {g.componentes.slice(0, 3).map((c, i) => (
                      <div key={i} className="flex items-center gap-1">
                        <span className="font-bold">{c.cantidad}x</span>
                        <span>{c.tipo}</span>
                      </div>
                    ))}
                    {g.componentes.length > 3 && (
                      <div className="text-xs text-gray-400 italic">
                        +{g.componentes.length - 3} más...
                      </div>
                    )}
                  </td>
                  <td className="p-4 text-right font-bold text-navy">{g.precio.toFixed(0)}€</td>
                  <td className="p-4 text-right">
                    <div className="flex justify-end gap-1">
                      <button
                        onClick={() => handleEdit(g)}
                        className="text-blue-600 hover:bg-blue-50 p-2 rounded"
                      >
                        <Edit size={16} />
                      </button>
                      <button
                        onClick={() => handleDelete(g.id!)}
                        className="text-red-600 hover:bg-red-50 p-2 rounded"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {groups.length === 0 && !loading && (
                <tr>
                  <td colSpan={6} className="p-12 text-center text-gray-400">
                    <Box size={48} className="mx-auto mb-2 opacity-20" />
                    <p>No hay grupos configurados.</p>
                    <p className="text-sm mt-2">
                      Pulsa <b>"Restaurar Config. Ingeniería"</b> para inyectar los datos por
                      defecto.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-3xl rounded-xl shadow-2xl flex flex-col max-h-[90vh]">
            <div className="bg-navy text-white p-4 rounded-t-xl flex justify-between items-center">
              <h3 className="font-bold">Configurar Grupo Filtración</h3>
              <button onClick={() => setIsModalOpen(false)}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 overflow-y-auto flex-1">
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div>
                  <label className="block font-bold text-sm mb-1">Referencia (GF-XX)</label>
                  <input
                    value={formData.numero || ''}
                    onChange={e => setFormData({ ...formData, numero: e.target.value })}
                    className="w-full p-2 border rounded"
                    placeholder="GF-50"
                  />
                </div>
                <div>
                  <label className="block font-bold text-sm mb-1">Precio Base Kit (€)</label>
                  <input
                    type="number"
                    required
                    value={formData.precio}
                    onChange={e => setFormData({ ...formData, precio: parseFloat(e.target.value) })}
                    className="w-full p-2 border rounded"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block font-bold text-sm mb-1">Nombre del Grupo</label>
                  <input
                    required
                    value={formData.nombre}
                    onChange={e => setFormData({ ...formData, nombre: e.target.value })}
                    className="w-full p-2 border rounded"
                    placeholder="Ej. Kit Estándar 40-60m3"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block font-bold text-sm mb-1">Descripción</label>
                  <input
                    value={formData.descripcion || ''}
                    onChange={e => setFormData({ ...formData, descripcion: e.target.value })}
                    className="w-full p-2 border rounded"
                    placeholder="Descripción para el presupuesto..."
                  />
                </div>
                <div>
                  <label className="block font-bold text-sm mb-1">Volumen Mínimo (m³)</label>
                  <input
                    type="number"
                    required
                    value={formData.volumenMin}
                    onChange={e =>
                      setFormData({ ...formData, volumenMin: parseFloat(e.target.value) })
                    }
                    className="w-full p-2 border rounded"
                  />
                </div>
                <div>
                  <label className="block font-bold text-sm mb-1">Volumen Máximo (m³)</label>
                  <input
                    type="number"
                    required
                    value={formData.volumenMax}
                    onChange={e =>
                      setFormData({ ...formData, volumenMax: parseFloat(e.target.value) })
                    }
                    className="w-full p-2 border rounded"
                  />
                </div>

                <div className="col-span-2 flex gap-6 mt-2 bg-gray-50 p-3 rounded">
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      checked={formData.visible}
                      onChange={e => setFormData({ ...formData, visible: e.target.checked })}
                      className="w-5 h-5 rounded"
                    />
                    <label className="ml-2 font-bold text-sm">Grupo Activo</label>
                  </div>
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      checked={formData.recomendado}
                      onChange={e => setFormData({ ...formData, recomendado: e.target.checked })}
                      className="w-5 h-5 rounded text-yellow-500"
                    />
                    <label className="ml-2 font-bold text-sm flex items-center gap-1">
                      <Star size={14} className="text-yellow-500" /> Recomendado
                    </label>
                  </div>
                </div>
              </div>

              <div className="border-t pt-4">
                <div className="flex justify-between items-center mb-2">
                  <h4 className="font-bold text-navy">Componentes Vinculados</h4>
                  <button
                    type="button"
                    onClick={addComponent}
                    className="text-cyan text-sm font-bold flex items-center gap-1"
                  >
                    <Plus size={14} /> Añadir Componente
                  </button>
                </div>
                <div className="space-y-2 bg-gray-50 p-4 rounded-lg">
                  {formData.componentes?.map((comp, idx) => (
                    <div key={idx} className="flex gap-2 items-center">
                      <input
                        type="number"
                        value={comp.cantidad}
                        onChange={e => updateComponent(idx, 'cantidad', parseFloat(e.target.value))}
                        className="w-16 p-2 border rounded text-center"
                        min="1"
                      />
                      <select
                        value={comp.tipo}
                        onChange={e => updateComponent(idx, 'tipo', e.target.value)}
                        className="w-32 p-2 border rounded bg-white"
                      >
                        <option>Bomba</option>
                        <option>Filtro</option>
                        <option>Skimmer</option>
                        <option>Boquilla</option>
                        <option>Cuadro</option>
                        <option>Iluminación</option>
                        <option>Desagüe</option>
                        <option>Accesorio</option>
                      </select>

                      <div className="flex-1 relative">
                        <select
                          value={comp.componente_id || comp.componenteId || comp.productoId || ''}
                          onChange={e => updateComponent(idx, 'componente_id', e.target.value)}
                          className={`w-full p-2 border rounded bg-white text-sm ${
                            !isComponentValidForVolume(
                              comp.componente_id || comp.componenteId || comp.productoId || '',
                              formData.volumenMax || 0
                            ).valido
                              ? 'border-red-500 bg-red-50 text-red-700'
                              : ''
                          }`}
                        >
                          <option value="">-- Seleccionar Componente --</option>
                          {getComponentesPorTipo(comp.tipo, formData.volumenMax || 0).map(c => (
                            <option key={c.id} value={c.id}>
                              {c.nombre} - {c.precio_base}€
                            </option>
                          ))}
                          {/* Asegurar que el componente seleccionado SIEMPRE aparezca aunque sea inválido */}
                          {(() => {
                            const curId =
                              comp.componente_id || comp.componenteId || comp.productoId || '';
                            if (
                              curId &&
                              !getComponentesPorTipo(comp.tipo, formData.volumenMax || 0).find(
                                c => c.id === curId
                              )
                            ) {
                              const c = componentesFiltracion.find(x => x.id === curId);
                              if (c) {
                                return (
                                  <option
                                    key={c.id}
                                    value={c.id}
                                    className="text-red-600 font-bold"
                                  >
                                    [INVÁLIDO] {c.nombre}
                                  </option>
                                );
                              }
                            }
                            return null;
                          })()}
                        </select>
                        {!isComponentValidForVolume(
                          comp.componente_id || comp.componenteId || comp.productoId || '',
                          formData.volumenMax || 0
                        ).valido && (
                          <div className="absolute -top-6 left-0 text-[10px] bg-red-600 text-white px-2 py-0.5 rounded shadow-sm z-10 whitespace-nowrap">
                            {
                              isComponentValidForVolume(
                                comp.componente_id || comp.componenteId || comp.productoId || '',
                                formData.volumenMax || 0
                              ).mensaje
                            }
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => removeComponent(idx)}
                        className="text-red-500 p-2 hover:bg-red-100 rounded"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </form>
            <div className="p-4 border-t flex justify-end gap-2">
              <button
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 rounded hover:bg-gray-100"
              >
                Cancelar
              </button>
              <button
                onClick={handleSave}
                className="bg-navy text-white px-4 py-2 rounded flex items-center gap-2"
              >
                <Save size={16} /> Guardar Grupo
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FiltrationManager;
