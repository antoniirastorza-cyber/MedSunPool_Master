import {
  ArrowDown,
  ArrowUp,
  Building,
  CreditCard,
  Database,
  Edit,
  Globe,
  Loader2,
  Percent,
  Plus,
  Save,
  Settings,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { ToggleSwitch } from '../../components/common/ToggleSwitch';
import {
  deleteGarantia,
  deleteMetodoPago,
  getGarantias,
  getMetodosPago,
  saveConfig,
  saveGarantia,
  saveMetodoPago,
  subscribeToConfig,
  updateMetodosPagoOrder,
} from '../../services/configuracionService';
import {
  deletePrecioBase,
  getPreciosBase,
  savePrecioBase,
} from '../../services/preciosBaseService';
import { seedDatabase } from '../../services/seedService';
import { ConfiguracionGeneral, Garantia, MetodoPago, PrecioBaseVaso } from '../../types';

const defaultConfig: ConfiguracionGeneral = {
  iva: 21,
  maxDescuento: 5,
  precioBaseM2: 0,
  precioBaseM3: 0,
  moneda: 'EUR',
  idioma: 'es',
  proximoNumeroPresupuesto: 1001,
  datosEmpresa: {
    nombre: '',
    email: '',
    telefono: '',
    direccion: '',
    ciudad: '',
    codigoPostal: '',
    cif: '',
    web: '',
    logoUrl: '',
    informacionAdicional: '',
  },
};

const ConfigGeneral: React.FC = () => {
  /* =========================================
     STATE & HELPERS
     ========================================= */

  const [config, setConfig] = useState<ConfiguracionGeneral | null>(null);
  const [garantias, setGarantias] = useState<Garantia[]>([]);
  const [metodosPago, setMetodosPago] = useState<MetodoPago[]>([]);
  const [preciosBase, setPreciosBase] = useState<PrecioBaseVaso[]>([]);

  const [loading, setLoading] = useState(true);
  const [savingSection, setSavingSection] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);

  // Logo State
  const [logoState, setLogoState] = useState({
    isLoading: false,
    error: null as string | null,
    preview: null as string | null,
    url: '',
  });
  const logoAbortController = useRef<AbortController | null>(null);

  // Garantia State
  const [editingGarantia, setEditingGarantia] = useState<Partial<Garantia> | null>(null);
  const emptyGarantia: Partial<Garantia> = {
    nombre: '',
    descripcion: '',
    duracion: { cantidad: 12, unidad: 'meses' },
    tipo: 'Otro',
    activa: true,
    precio: 0,
    porDefecto: false,
  };
  const [newGarantia, setNewGarantia] = useState<Partial<Garantia>>(emptyGarantia);

  // MetodoPago State
  const [editingPago, setEditingPago] = useState<Partial<MetodoPago> | null>(null);
  const emptyPago: Partial<MetodoPago> = {
    nombre: '',
    descripcion: '',
    activo: true,
    porDefecto: false,
  };
  const [newPago, setNewPago] = useState<Partial<MetodoPago>>(emptyPago);

  // PrecioBase State
  const [editingPrecioBase, setEditingPrecioBase] = useState<Partial<PrecioBaseVaso> | null>(null);
  const emptyPrecioBase: Partial<PrecioBaseVaso> = {
    rangoMinM3: 0,
    rangoMaxM3: 50,
    precioGunite: 0,
    grosorMuro: 20,
    mallas: 2,
    descripcion: 'Piscina estándar',
  };
  const [newPrecioBase, setNewPrecioBase] = useState<Partial<PrecioBaseVaso>>(emptyPrecioBase);

  /* =========================================
     HELPER: Safe Config Access
     ========================================= */
  const getConfigValue = (path: string, defaultValue: any = '') => {
    if (!config) return defaultValue;
    const keys = path.split('.');
    let value: any = config;
    for (const key of keys) {
      value = value?.[key];
      if (value === undefined) return defaultValue;
    }
    return value ?? defaultValue;
  };

  const updateConfigValue = (path: string, value: any) => {
    if (!config) return;
    const keys = path.split('.');
    const newConfig = { ...config };
    let current: any = newConfig;

    for (let i = 0; i < keys.length - 1; i++) {
      if (!current[keys[i]]) current[keys[i]] = {};
      current = current[keys[i]];
    }
    current[keys[keys.length - 1]] = value;
    setConfig(newConfig);
  };

  /* =========================================
     EFFECTS & DATA LOADING
     ========================================= */
  const loadAuxiliaryData = async () => {
    try {
      const [gars, methods, precios] = await Promise.all([
        getGarantias(),
        getMetodosPago(),
        getPreciosBase(),
      ]);
      setGarantias(gars);
      setMetodosPago(methods);
      setPreciosBase(precios);
    } catch (error) {
      console.error('Error loading auxiliary data:', error);
    }
  };

  useEffect(() => {
    setLoading(true);
    loadAuxiliaryData();

    const unsubscribe = subscribeToConfig(
      newConfig => {
        // Merge with default config
        const mergedConfig = { ...defaultConfig, ...(newConfig || {}) };
        if (newConfig?.datosEmpresa) {
          mergedConfig.datosEmpresa = { ...defaultConfig.datosEmpresa, ...newConfig.datosEmpresa };
        }

        setConfig(mergedConfig);

        // Sync Logo State
        const existingUrl = mergedConfig.datosEmpresa?.logoUrl || '';
        if (existingUrl) {
          setLogoState(prev => ({ ...prev, url: existingUrl, preview: existingUrl }));
        }

        setLoading(false);
      },
      error => {
        console.error('Config subscription error:', error);
        setLoading(false);
      }
    );

    return () => {
      unsubscribe();
      logoAbortController.current?.abort();
    };
  }, []);

  /* =========================================
     SAVE HANDLERS (MODULAR)
     ========================================= */

  const handleSaveEmpresa = async () => {
    if (!config) return;
    setSavingSection('empresa');
    try {
      const configToSave = {
        ...config,
        datosEmpresa: {
          ...config.datosEmpresa,
          logoUrl: logoState.url,
        },
      };
      await saveConfig(configToSave);
      alert('Datos de empresa guardados correctamente.');
    } catch (e) {
      console.error(e);
      alert('Error al guardar datos de empresa.');
    } finally {
      setSavingSection(null);
    }
  };

  const handleSaveFiscal = async () => {
    if (!config) return;
    setSavingSection('fiscal');
    try {
      await saveConfig(config);
      alert('Configuración fiscal y precios base por defecto guardados.');
    } catch (e) {
      console.error(e);
      alert('Error al guardar configuración fiscal.');
    } finally {
      setSavingSection(null);
    }
  };

  const handleSaveLocalizacion = async () => {
    if (!config) return;
    setSavingSection('localizacion');
    try {
      await saveConfig(config);
      alert('Configuración de localización guardada.');
    } catch (e) {
      console.error(e);
      alert('Error al guardar localización.');
    } finally {
      setSavingSection(null);
    }
  };

  /* =========================================
     LOGO HANDLING
     ========================================= */
  const handleLogoUrlChange = async (url: string) => {
    setLogoState(prev => ({ ...prev, url, error: null }));

    if (!url.trim()) {
      setLogoState({ isLoading: false, error: null, preview: null, url: '' });
      return;
    }

    if (logoAbortController.current) {
      logoAbortController.current.abort();
    }
    logoAbortController.current = new AbortController();

    setLogoState(prev => ({
      ...prev,
      isLoading: true,
      error: null,
      preview: null,
    }));

    const timeoutId = setTimeout(() => {
      logoAbortController.current?.abort();
      setLogoState(prev => ({
        ...prev,
        isLoading: false,
        error: 'Timeout: la imagen tardó demasiado (10s)',
        preview: null,
      }));
    }, 10000);

    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';

      img.onload = () => {
        clearTimeout(timeoutId);
        setLogoState(prev => ({
          ...prev,
          isLoading: false,
          error: null,
          preview: url,
        }));
      };

      img.onerror = () => {
        clearTimeout(timeoutId);
        setLogoState(prev => ({
          ...prev,
          isLoading: false,
          error:
            'La imagen no se pudo cargar (CORS o URL inválida). Se guardará la URL igualmente.',
          preview: null,
        }));
      };

      img.src = url;
    } catch {
      clearTimeout(timeoutId);
      setLogoState(prev => ({
        ...prev,
        isLoading: false,
        error: 'Error al procesar la URL',
      }));
    }
  };

  const cancelLogoLoad = () => {
    if (logoAbortController.current) {
      logoAbortController.current.abort();
      logoAbortController.current = null;
    }
    setLogoState(prev => ({ ...prev, isLoading: false, error: 'Carga cancelada' }));
  };

  /* =========================================
     CRUD HANDLERS (GARANTIAS / PAGOS / PRECIOS)
     ========================================= */

  // Garantías
  const handleToggleGarantia = async (garantia: Garantia, newVal: boolean) => {
    const updatedList = garantias.map(g => (g.id === garantia.id ? { ...g, activa: newVal } : g));
    setGarantias(updatedList);
    try {
      await saveGarantia({ ...garantia, activa: newVal });
    } catch (e) {
      console.error(e);
      alert('Error actualizando estado.');
      loadAuxiliaryData();
    }
  };

  const handleSaveGarantiaAction = async (garantia: Partial<Garantia>) => {
    if (!garantia.nombre) return alert('El nombre es obligatorio');
    try {
      await saveGarantia(garantia);
      setNewGarantia(emptyGarantia);
      setEditingGarantia(null);
      const grt = await getGarantias();
      setGarantias(grt);
    } catch (e) {
      alert('Error guardando garantía');
    }
  };

  const handleDeleteGarantia = async (id: string) => {
    if (!id) return;
    if (window.confirm('¿Eliminar garantía?')) {
      try {
        await deleteGarantia(id);
        const grt = await getGarantias();
        setGarantias(grt);
      } catch (e) {
        alert('Error al eliminar.');
      }
    }
  };

  // Métodos Pago
  const handleSavePagoAction = async (pago: Partial<MetodoPago>) => {
    if (!pago.nombre) return alert('El nombre es obligatorio');
    try {
      const payload: Partial<MetodoPago> = {
        ...pago,
        orden:
          typeof pago.orden === 'number' && Number.isFinite(pago.orden)
            ? pago.orden
            : pago.id
              ? undefined
              : metodosPago.length + 1,
      };
      // @ts-expect-error Partial type
      await saveMetodoPago(payload);
      setNewPago(emptyPago);
      setEditingPago(null);
      const mp = await getMetodosPago();
      setMetodosPago(mp);
    } catch (e) {
      alert('Error guardando método de pago');
    }
  };

  const handleMovePago = async (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= metodosPago.length) return;

    const reordered = [...metodosPago];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);

    const normalized = reordered.map((item, idx) => ({ ...item, orden: idx + 1 }));
    setMetodosPago(normalized);

    try {
      await updateMetodosPagoOrder(normalized);
      const fresh = await getMetodosPago();
      setMetodosPago(fresh);
    } catch (e) {
      console.error('Error updating payment method order:', e);
      alert('Error guardando el orden de los métodos de pago');
      const rollback = await getMetodosPago();
      setMetodosPago(rollback);
    }
  };

  const handleDeletePago = async (id?: string) => {
    if (!id) return;
    if (window.confirm('¿Eliminar método de pago?')) {
      try {
        await deleteMetodoPago(id);
        const mp = await getMetodosPago();
        setMetodosPago(mp);
      } catch (e) {
        alert('Error al eliminar.');
      }
    }
  };

  // Precios Base Vaso
  const handleSavePrecioBaseAction = async (pb: Partial<PrecioBaseVaso>) => {
    if (pb.rangoMinM3 === undefined || pb.rangoMaxM3 === undefined)
      return alert('Defina el rango de volumen');
    try {
      await savePrecioBase(pb);
      setNewPrecioBase(emptyPrecioBase);
      setEditingPrecioBase(null);
      const pbs = await getPreciosBase();
      setPreciosBase(pbs);
    } catch (e) {
      alert('Error guardando precio base');
    }
  };

  const handleDeletePrecioBase = async (id?: string) => {
    if (!id) return;
    if (window.confirm('¿Eliminar este rango de precios?')) {
      try {
        await deletePrecioBase(id);
        setPreciosBase(prev => prev.filter(p => p.id !== id));
      } catch (e) {
        alert('Error al eliminar precio base');
      }
    }
  };

  // Seed
  const handleSeedDB = async () => {
    if (!window.confirm('¡ATENCIÓN! Esto creará datos de ejemplo. ¿Continuar?')) return;
    setSeeding(true);
    try {
      await seedDatabase();
      alert('Base de datos inicializada.');
      loadAuxiliaryData();
    } catch (error) {
      alert('Error al inicializar datos.');
    } finally {
      setSeeding(false);
    }
  };

  if (loading || !config)
    return (
      <div className="p-12 text-center">
        <Loader2 className="animate-spin mx-auto" />
      </div>
    );
  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-navy flex items-center gap-2">
            <Settings className="text-cyan" /> Configuración General
          </h1>
          <p className="text-sm text-gray-500">
            Parámetros globales del sistema, facturación y garantías.
          </p>
        </div>
        <button
          onClick={handleSeedDB}
          disabled={seeding}
          className="bg-purple-600 text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 hover:bg-purple-700 disabled:opacity-50"
        >
          {seeding ? <Loader2 className="animate-spin" size={16} /> : <Database size={16} />}
          Inicializar DB
        </button>
      </div>

      {/* GRID LAYOUT: 1 Col Mobile, 2 Col Tablet, 3 Col Desktop */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 auto-rows-fr">
        {/* CARD 1: Facturación y Precios Base */}
        <div className="bg-white p-6 rounded-[12px] shadow-soft border-t-4 border-cyan flex flex-col h-full lg:col-span-2">
          <div className="flex justify-between items-start mb-4">
            <h3 className="text-lg font-bold text-navy flex items-center gap-2">
              <Percent size={20} /> Facturación y Precios Base
            </h3>
            <button
              onClick={handleSaveFiscal}
              disabled={savingSection === 'fiscal'}
              className="text-xs bg-cyan text-white px-3 py-1 rounded hover:bg-cyan-700 flex items-center gap-1"
            >
              {savingSection === 'fiscal' ? (
                <Loader2 className="animate-spin" size={12} />
              ) : (
                <Save size={12} />
              )}
              Guardar Config.
            </button>
          </div>

          <div className="space-y-6 flex-1">
            {/* General Params */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-500">IVA General (%)</label>
                <input
                  type="number"
                  value={getConfigValue('iva', 21)}
                  onChange={e => updateConfigValue('iva', parseFloat(e.target.value) || 0)}
                  className="w-full p-2 border rounded mt-1 focus:border-cyan"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500">Descuento máx (%)</label>
                <input
                  type="number"
                  value={getConfigValue('maxDescuento', 5)}
                  onChange={e => updateConfigValue('maxDescuento', parseFloat(e.target.value) || 0)}
                  className="w-full p-2 border rounded mt-1 focus:border-cyan"
                />
              </div>
            </div>

            {/* Fallbacks */}
            <div className="p-3 bg-gray-50 rounded border border-gray-200">
              <p className="text-xs font-bold text-gray-400 mb-2 uppercase">
                Precios Fallback (Sin Rango)
              </p>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-navy">Base Vaso (€/m²)</label>
                  <input
                    type="number"
                    value={getConfigValue('precioBaseM2', 0)}
                    onChange={e =>
                      updateConfigValue('precioBaseM2', parseFloat(e.target.value) || 0)
                    }
                    className="w-full p-2 border rounded mt-1 bg-white"
                  />
                  <span className="text-[10px] text-gray-500">Sup. Mojada</span>
                </div>
                <div>
                  <label className="block text-xs font-bold text-navy">
                    Base Excavación (€/m³)
                  </label>
                  <input
                    type="number"
                    value={getConfigValue('precioBaseM3', 0)}
                    onChange={e =>
                      updateConfigValue('precioBaseM3', parseFloat(e.target.value) || 0)
                    }
                    className="w-full p-2 border rounded mt-1 bg-white"
                  />
                </div>
              </div>
            </div>

            {/* New Table: Precios Base por Rango */}
            <div>
              <h4 className="text-sm font-bold text-navy mb-2 border-b pb-1">
                Tabla de Precios por Volumen
              </h4>
              <div className="overflow-x-auto border rounded-lg">
                <table className="w-full text-xs text-left">
                  <thead className="bg-gray-100 text-gray-600 font-semibold">
                    <tr>
                      <th className="p-2">Rango (m³)</th>
                      <th className="p-2">Precio Base (€)</th>
                      <th className="p-2">Detalles (cm/mallas)</th>
                      <th className="p-2 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {preciosBase.map(pb => (
                      <tr key={pb.id}>
                        <td className="p-2 text-navy font-bold">
                          {pb.rangoMinM3} - {pb.rangoMaxM3} m³
                        </td>
                        <td className="p-2">{pb.precioGunite} €</td>
                        <td className="p-2 text-gray-500">
                          {pb.grosorMuro}cm / {pb.mallas} mallas
                        </td>
                        <td className="p-2 text-right">
                          <button
                            onClick={() => setEditingPrecioBase(pb)}
                            className="text-blue-600 mr-2"
                          >
                            <Edit size={14} />
                          </button>
                          <button
                            onClick={() => handleDeletePrecioBase(pb.id)}
                            className="text-red-500"
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                    {/* Add/Edit Row */}
                    <tr className="bg-blue-50">
                      <td className="p-2 flex gap-1 items-center">
                        <input
                          type="number"
                          className="w-12 p-1 border rounded text-xs"
                          placeholder="Min"
                          value={
                            editingPrecioBase
                              ? editingPrecioBase.rangoMinM3
                              : newPrecioBase.rangoMinM3
                          }
                          onChange={e => {
                            const val = parseFloat(e.target.value);
                            editingPrecioBase
                              ? setEditingPrecioBase({ ...editingPrecioBase, rangoMinM3: val })
                              : setNewPrecioBase({ ...newPrecioBase, rangoMinM3: val });
                          }}
                        />
                        <span>-</span>
                        <input
                          type="number"
                          className="w-12 p-1 border rounded text-xs"
                          placeholder="Max"
                          value={
                            editingPrecioBase
                              ? editingPrecioBase.rangoMaxM3
                              : newPrecioBase.rangoMaxM3
                          }
                          onChange={e => {
                            const val = parseFloat(e.target.value);
                            editingPrecioBase
                              ? setEditingPrecioBase({ ...editingPrecioBase, rangoMaxM3: val })
                              : setNewPrecioBase({ ...newPrecioBase, rangoMaxM3: val });
                          }}
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="number"
                          className="w-20 p-1 border rounded text-xs"
                          placeholder="Precio"
                          value={
                            editingPrecioBase
                              ? editingPrecioBase.precioGunite
                              : newPrecioBase.precioGunite
                          }
                          onChange={e => {
                            const val = parseFloat(e.target.value);
                            editingPrecioBase
                              ? setEditingPrecioBase({ ...editingPrecioBase, precioGunite: val })
                              : setNewPrecioBase({ ...newPrecioBase, precioGunite: val });
                          }}
                        />
                      </td>
                      <td className="p-2 flex gap-1">
                        <input
                          type="number"
                          className="w-12 p-1 border rounded text-xs"
                          placeholder="cm"
                          value={
                            editingPrecioBase
                              ? editingPrecioBase.grosorMuro
                              : newPrecioBase.grosorMuro
                          }
                          onChange={e => {
                            const val = parseFloat(e.target.value);
                            editingPrecioBase
                              ? setEditingPrecioBase({ ...editingPrecioBase, grosorMuro: val })
                              : setNewPrecioBase({ ...newPrecioBase, grosorMuro: val });
                          }}
                        />
                        <input
                          type="number"
                          className="w-12 p-1 border rounded text-xs"
                          placeholder="#"
                          value={
                            editingPrecioBase ? editingPrecioBase.mallas : newPrecioBase.mallas
                          }
                          onChange={e => {
                            const val = parseFloat(e.target.value);
                            editingPrecioBase
                              ? setEditingPrecioBase({ ...editingPrecioBase, mallas: val })
                              : setNewPrecioBase({ ...newPrecioBase, mallas: val });
                          }}
                        />
                      </td>
                      <td className="p-2 text-right">
                        <div className="flex justify-end gap-1">
                          {editingPrecioBase && (
                            <button
                              onClick={() => setEditingPrecioBase(null)}
                              className="text-gray-500 text-xs underline"
                            >
                              Cancelar
                            </button>
                          )}
                          <button
                            onClick={() =>
                              handleSavePrecioBaseAction(editingPrecioBase || newPrecioBase)
                            }
                            className="bg-blue-600 text-white p-1 rounded hover:bg-blue-700"
                          >
                            <Plus size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        {/* CARD 2: Localización y Sistema */}
        <div className="bg-white p-6 rounded-[12px] shadow-soft border-t-4 border-gray-400 flex flex-col h-full">
          <div className="flex justify-between items-start mb-4">
            <h3 className="text-lg font-bold text-navy flex items-center gap-2">
              <Globe size={20} /> Localización
            </h3>
            <button
              onClick={handleSaveLocalizacion}
              disabled={savingSection === 'localizacion'}
              className="text-xs bg-navy text-white px-3 py-1 rounded hover:bg-navy-light flex items-center gap-1"
            >
              {savingSection === 'localizacion' ? (
                <Loader2 className="animate-spin" size={12} />
              ) : (
                <Save size={12} />
              )}
              Guardar
            </button>
          </div>
          <div className="space-y-4 flex-1">
            <div>
              <label className="block text-xs font-bold text-gray-500">
                Próximo Nº Presupuesto
              </label>
              <input
                type="number"
                value={getConfigValue('proximoNumeroPresupuesto', 1001)}
                onChange={e =>
                  updateConfigValue('proximoNumeroPresupuesto', parseInt(e.target.value) || 1001)
                }
                className="w-full p-2 border rounded mt-1 bg-gray-50"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-500">Moneda</label>
                <select
                  value={getConfigValue('moneda', 'EUR')}
                  onChange={e => updateConfigValue('moneda', e.target.value)}
                  className="w-full p-2 border rounded mt-1"
                >
                  <option value="EUR">EUR (€)</option>
                  <option value="USD">USD ($)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500">Idioma</label>
                <select
                  value={getConfigValue('idioma', 'es')}
                  onChange={e => updateConfigValue('idioma', e.target.value)}
                  className="w-full p-2 border rounded mt-1"
                >
                  <option value="es">Español</option>
                  <option value="en">English</option>
                  <option value="fr">Français</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* CARD 3: Datos de la Empresa (Full Width on Mobile/Tablet, but flow in Grid) 
            Changed to span full width on bottom row or consistent sizing. 
            User wanted "Igualar tamaños". Let's put this in the flow.
        */}
        <div className="bg-white p-6 rounded-[12px] shadow-soft border-t-4 border-navy flex flex-col h-full lg:col-span-3">
          <div className="flex justify-between items-start mb-4">
            <h3 className="text-lg font-bold text-navy flex items-center gap-2">
              <Building size={20} /> Datos de la Empresa
            </h3>
            <button
              onClick={handleSaveEmpresa}
              disabled={savingSection === 'empresa' || logoState.isLoading}
              className="text-xs bg-navy text-white px-3 py-1 rounded hover:bg-navy-light flex items-center gap-1"
            >
              {savingSection === 'empresa' ? (
                <Loader2 className="animate-spin" size={12} />
              ) : (
                <Save size={12} />
              )}
              Guardar Datos Empresa
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 flex-1">
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-500">Nombre</label>
                <input
                  value={getConfigValue('datosEmpresa.nombre')}
                  onChange={e => updateConfigValue('datosEmpresa.nombre', e.target.value)}
                  className="w-full p-2 border rounded mt-1"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500">CIF</label>
                <input
                  value={getConfigValue('datosEmpresa.cif')}
                  onChange={e => updateConfigValue('datosEmpresa.cif', e.target.value)}
                  className="w-full p-2 border rounded mt-1"
                />
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-500">Email</label>
                <input
                  value={getConfigValue('datosEmpresa.email')}
                  onChange={e => updateConfigValue('datosEmpresa.email', e.target.value)}
                  className="w-full p-2 border rounded mt-1"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500">Teléfono</label>
                <input
                  value={getConfigValue('datosEmpresa.telefono')}
                  onChange={e => updateConfigValue('datosEmpresa.telefono', e.target.value)}
                  className="w-full p-2 border rounded mt-1"
                />
              </div>
            </div>

            {/* Logo Section */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-gray-500">Logo URL</label>
              <div className="flex gap-2">
                <input
                  value={logoState.url}
                  onChange={e => handleLogoUrlChange(e.target.value)}
                  className={`w-full p-2 border rounded text-xs ${logoState.error ? 'border-red-300 bg-red-50' : ''}`}
                  placeholder="https://..."
                />
                {logoState.isLoading && (
                  <button onClick={cancelLogoLoad} className="text-xs text-red-500 underline">
                    X
                  </button>
                )}
              </div>
              <div className="h-16 border border-dashed rounded flex items-center justify-center bg-gray-50">
                {logoState.preview ? (
                  <img src={logoState.preview} className="h-12 object-contain" alt="Preview" />
                ) : (
                  <span className="text-xs text-gray-300">Vista previa (auto-carga)</span>
                )}
              </div>
            </div>

            <div className="md:col-span-3 grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-gray-500">Dirección</label>
                <input
                  value={getConfigValue('datosEmpresa.direccion')}
                  onChange={e => updateConfigValue('datosEmpresa.direccion', e.target.value)}
                  className="w-full p-2 border rounded mt-1"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-gray-500">Ciudad</label>
                  <input
                    value={getConfigValue('datosEmpresa.ciudad')}
                    onChange={e => updateConfigValue('datosEmpresa.ciudad', e.target.value)}
                    className="w-full p-2 border rounded mt-1"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500">CP</label>
                  <input
                    value={getConfigValue('datosEmpresa.codigoPostal')}
                    onChange={e => updateConfigValue('datosEmpresa.codigoPostal', e.target.value)}
                    className="w-full p-2 border rounded mt-1"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* CARD 4: Métodos de Pago */}
        <div className="bg-white p-6 rounded-[12px] shadow-soft border-t-4 border-green-500 flex flex-col h-full lg:col-span-2">
          <h3 className="text-lg font-bold text-navy mb-4 flex items-center gap-2">
            <CreditCard size={20} /> Métodos de Pago
          </h3>
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-gray-500 font-medium">
                <tr>
                  <th className="p-2">Orden</th>
                  <th className="p-2">Estado</th>
                  <th className="p-2">Nombre</th>
                  <th className="p-2">Descripción</th>
                  <th className="p-2 text-center">%</th>
                  <th className="p-2 text-center">Defecto</th>
                  <th className="p-2 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {metodosPago.map((mp, idx) => (
                  <tr key={mp.id}>
                    <td className="p-2 whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <span className="text-[11px] font-bold text-gray-500 w-5 text-center">
                          #{idx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleMovePago(idx, 'up')}
                          disabled={idx === 0}
                          title="Subir orden"
                          className="p-1 rounded border border-gray-200 text-gray-600 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed"
                        >
                          <ArrowUp size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMovePago(idx, 'down')}
                          disabled={idx === metodosPago.length - 1}
                          title="Bajar orden"
                          className="p-1 rounded border border-gray-200 text-gray-600 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed"
                        >
                          <ArrowDown size={13} />
                        </button>
                      </div>
                    </td>
                    <td className="p-2">
                      <ToggleSwitch
                        checked={mp.activo}
                        onChange={() => handleSavePagoAction({ ...mp, activo: !mp.activo })}
                        size="sm"
                      />
                    </td>
                    <td className="p-2 font-bold text-navy">{mp.nombre}</td>
                    <td
                      className="p-2 text-gray-500 text-xs truncate max-w-[150px]"
                      title={mp.descripcion}
                    >
                      {mp.descripcion}
                    </td>
                    <td className="p-2 text-center text-xs">{mp.porcentaje || 0}%</td>
                    <td className="p-2 text-center">
                      <input
                        type="checkbox"
                        checked={mp.porDefecto || false}
                        onChange={() => handleSavePagoAction({ ...mp, porDefecto: !mp.porDefecto })}
                        className="rounded text-cyan focus:ring-cyan cursor-pointer"
                      />
                    </td>
                    <td className="p-2 text-right">
                      <button onClick={() => handleDeletePago(mp.id)} className="text-red-500 ml-2">
                        <Trash2 size={16} />
                      </button>
                      <button onClick={() => setEditingPago(mp)} className="text-blue-500 ml-2">
                        <Edit size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Add/Edit Pago Form */}
          <div className="mt-4 bg-gray-50 p-4 rounded-lg border border-gray-100">
            <div className="flex justify-between items-center mb-2">
              <span className="text-xs font-bold text-gray-500 uppercase">
                {editingPago ? 'Editar Método' : 'Nuevo Método'}
              </span>
              {editingPago && (
                <button
                  onClick={() => setEditingPago(null)}
                  className="text-xs text-red-500 hover:underline"
                >
                  Cancelar Edición
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-2 items-end">
              {/* Nombre */}
              <div className="md:col-span-3">
                <label className="block text-[10px] uppercase text-gray-400 font-bold mb-1">
                  Nombre
                </label>
                <input
                  className="w-full p-2 border rounded text-xs"
                  placeholder="Ej. Transferencia"
                  value={editingPago ? editingPago.nombre : newPago.nombre}
                  onChange={e =>
                    editingPago
                      ? setEditingPago({ ...editingPago, nombre: e.target.value })
                      : setNewPago({ ...newPago, nombre: e.target.value })
                  }
                />
              </div>

              {/* Descripcion */}
              <div className="md:col-span-5">
                <label className="block text-[10px] uppercase text-gray-400 font-bold mb-1">
                  Descripción
                </label>
                <input
                  className="w-full p-2 border rounded text-xs"
                  placeholder="Ej. 50% al inicio..."
                  value={(editingPago ? editingPago.descripcion : newPago.descripcion) || ''}
                  onChange={e =>
                    editingPago
                      ? setEditingPago({ ...editingPago, descripcion: e.target.value })
                      : setNewPago({ ...newPago, descripcion: e.target.value })
                  }
                />
              </div>

              {/* Porcentaje */}
              <div className="md:col-span-2">
                <label className="block text-[10px] uppercase text-gray-400 font-bold mb-1">
                  Porcentaje
                </label>
                <div className="relative">
                  <input
                    type="number"
                    className="w-full p-2 border rounded text-xs pr-4"
                    placeholder="0"
                    value={(editingPago ? editingPago.porcentaje : newPago.porcentaje) || 0}
                    onChange={e => {
                      const val = parseFloat(e.target.value);
                      editingPago
                        ? setEditingPago({ ...editingPago, porcentaje: val })
                        : setNewPago({ ...newPago, porcentaje: val });
                    }}
                  />
                  <span className="absolute right-1 top-1.5 text-xs text-gray-400">%</span>
                </div>
              </div>

              <div className="md:col-span-2">
                <button
                  onClick={() => handleSavePagoAction(editingPago || newPago)}
                  className="w-full bg-green-600 text-white px-3 py-2 rounded text-xs font-bold hover:bg-green-700 transition"
                >
                  {editingPago ? 'Guardar' : 'Añadir'}
                </button>
              </div>
            </div>

            {/* Switches Row */}
            <div className="flex gap-4 mt-3">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingPago ? (editingPago.activo ?? true) : (newPago.activo ?? true)}
                  onChange={e =>
                    editingPago
                      ? setEditingPago({ ...editingPago, activo: e.target.checked })
                      : setNewPago({ ...newPago, activo: e.target.checked })
                  }
                  className="rounded text-green-600 focus:ring-green-500"
                />
                <span className="text-xs text-gray-600">Activo</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={
                    editingPago ? (editingPago.porDefecto ?? false) : (newPago.porDefecto ?? false)
                  }
                  onChange={e =>
                    editingPago
                      ? setEditingPago({ ...editingPago, porDefecto: e.target.checked })
                      : setNewPago({ ...newPago, porDefecto: e.target.checked })
                  }
                  className="rounded text-blue-600 focus:ring-blue-500"
                />
                <span className="text-xs text-gray-600">Seleccionado por defecto</span>
              </label>
            </div>
          </div>
        </div>

        {/* CARD 5: Garantías */}
        <div className="bg-white p-6 rounded-[12px] shadow-soft flex flex-col h-full lg:col-span-3">
          <h3 className="text-lg font-bold text-navy mb-4 flex items-center gap-2">
            <ShieldCheck size={20} /> Garantías
          </h3>
          {/* Reuse similar table logic for brevity or keep strict structure. 
               Since the file is huge, I will try to condense the guarantees section logic 
               into the existing pattern but cleaned up.
           */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-gray-500 font-medium">
                <tr>
                  <th className="p-2">Activa</th>
                  <th className="p-2">Tipo</th>
                  <th className="p-2">Nombre</th>
                  <th className="p-2">Duración</th>
                  <th className="p-2">Precio</th>
                  <th className="p-2 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {garantias.map(g => (
                  <tr key={g.id}>
                    <td className="p-2">
                      <ToggleSwitch
                        checked={g.activa}
                        onChange={val => handleToggleGarantia(g, val)}
                        size="sm"
                      />
                    </td>
                    <td className="p-2 text-xs">{g.tipo}</td>
                    <td className="p-2">
                      <div className="font-bold text-navy">{g.nombre}</div>
                      <div className="text-[10px] text-gray-500">{g.descripcion}</div>
                    </td>
                    <td className="p-2 text-xs">
                      {g.duracion.cantidad} {g.duracion.unidad}
                    </td>
                    <td className="p-2 text-xs">{g.precio ? `${g.precio}€` : '-'}</td>
                    <td className="p-2 text-right">
                      <button
                        onClick={() => handleDeleteGarantia(g.id)}
                        className="text-red-500 ml-2"
                      >
                        <Trash2 size={16} />
                      </button>
                      <button onClick={() => setEditingGarantia(g)} className="text-blue-500 ml-2">
                        <Edit size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {/* Add Garantia Form */}
          <div className="mt-4 bg-gray-50 p-4 rounded grid grid-cols-1 md:grid-cols-5 gap-2 items-end">
            <select
              className="p-2 border rounded text-xs"
              value={editingGarantia ? editingGarantia.tipo : newGarantia.tipo}
              onChange={e => {
                const val = e.target.value as any;
                editingGarantia
                  ? setEditingGarantia({ ...editingGarantia, tipo: val })
                  : setNewGarantia({ ...newGarantia, tipo: val });
              }}
            >
              <option>Estructura</option>
              <option>Estanqueidad</option>
              <option>Equipamiento</option>
              <option>Otro</option>
            </select>
            <input
              className="p-2 border rounded text-xs md:col-span-2"
              placeholder="Nombre (ej. 10 años vaso)"
              value={editingGarantia ? editingGarantia.nombre : newGarantia.nombre}
              onChange={e =>
                editingGarantia
                  ? setEditingGarantia({ ...editingGarantia, nombre: e.target.value })
                  : setNewGarantia({ ...newGarantia, nombre: e.target.value })
              }
            />
            <div className="flex gap-1">
              <input
                className="w-12 p-2 border rounded text-xs"
                placeholder="Dur"
                type="number"
                value={
                  editingGarantia
                    ? editingGarantia.duracion!.cantidad
                    : newGarantia.duracion!.cantidad
                }
                onChange={e => {
                  const val = parseInt(e.target.value) || 0;
                  editingGarantia
                    ? setEditingGarantia({
                        ...editingGarantia,
                        duracion: { ...editingGarantia.duracion!, cantidad: val },
                      })
                    : setNewGarantia({
                        ...newGarantia,
                        duracion: { ...newGarantia.duracion!, cantidad: val },
                      });
                }}
              />
              <select
                className="flex-1 p-2 border rounded text-xs"
                value={
                  editingGarantia ? editingGarantia.duracion!.unidad : newGarantia.duracion!.unidad
                }
                onChange={e => {
                  const val = e.target.value as any;
                  editingGarantia
                    ? setEditingGarantia({
                        ...editingGarantia,
                        duracion: { ...editingGarantia.duracion!, unidad: val },
                      })
                    : setNewGarantia({
                        ...newGarantia,
                        duracion: { ...newGarantia.duracion!, unidad: val },
                      });
                }}
              >
                <option value="meses">Meses</option>
                <option value="años">Años</option>
              </select>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => handleSaveGarantiaAction(editingGarantia || newGarantia)}
                className="flex-1 bg-cyan text-white p-2 rounded text-xs font-bold"
              >
                {editingGarantia ? 'Guardar' : 'Añadir'}
              </button>
              {editingGarantia && (
                <button
                  onClick={() => setEditingGarantia(null)}
                  className="text-xs underline text-gray-500"
                >
                  Cancel
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConfigGeneral;
