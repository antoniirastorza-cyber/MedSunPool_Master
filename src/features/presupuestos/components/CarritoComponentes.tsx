import {
  Bot,
  CheckCircle2,
  Droplets,
  Lightbulb,
  Package,
  Ruler,
  Search,
  Thermometer,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import ClimatizacionConfigurador from '../../../components/climatizacion/ClimatizacionConfigurador';
import IluminacionConfigurador from '../../../components/iluminacion/IluminacionConfigurador';
import LimpiezaConfigurador from '../../../components/limpieza/LimpiezaConfigurador';
import { getTratamientoAguaItems } from '../../../services/tratamientoAguaService';
import { TratamientoAguaItem } from '../../../types/tratamiento';
import { usePresupuestos } from '../context/PresupuestosContext';
import { getCatalogoComponentes } from '../services/presupuestosService';
import { ComponentePresupuesto } from '../types/presupuestos';
import {
  computeExistingPoolMetrics,
  isTratamientoCompatibleConVolumen,
  lineaClimatizacionToPresupuestoItem,
  lineaIluminacionToPresupuestoItem,
  lineaLimpiezaToPresupuestoItem,
  tratamientoItemToPresupuestoItem,
} from '../utils/productoSueltoHelpers';

type ConfiguratorTab = 'climatizacion' | 'iluminacion' | 'limpieza' | 'tratamiento' | 'catalogo';

const CATALOG_CATEGORY_FILTERS: Array<{ id: string; label: string }> = [
  { id: 'all', label: 'Todos' },
  { id: 'tratamiento', label: 'Tratamiento Agua' },
  { id: 'limpieza', label: 'Limpieza' },
  { id: 'climatizacion', label: 'Climatización' },
  { id: 'iluminacion', label: 'Iluminación' },
  { id: 'otro', label: 'Otros / Catálogo' },
];

const fmt = (n: number) =>
  n.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const CarritoComponentes: React.FC = () => {
  const {
    currentPresupuesto,
    desglose,
    addItem,
    removeItem,
    updateItemQuantity,
    nextStep,
    prevStep,
  } = usePresupuestos();
  const cartItems = currentPresupuesto.items || [];
  const isProductoSuelto = currentPresupuesto.modo === 'producto_suelto';

  const [activeTab, setActiveTab] = useState<ConfiguratorTab>(
    isProductoSuelto ? 'climatizacion' : 'catalogo'
  );
  const [poolDims, setPoolDims] = useState(() => ({
    largo: currentPresupuesto.piscina?.dimensiones?.largo || 8,
    ancho: currentPresupuesto.piscina?.dimensiones?.ancho || 4,
    profundidadMedia:
      currentPresupuesto.piscina?.dimensiones?.profundidadMedia ||
      currentPresupuesto.piscina?.dimensiones?.profundidadMax ||
      1.5,
  }));

  const poolMetrics = useMemo(() => computeExistingPoolMetrics(poolDims), [poolDims]);

  const [catalogo, setCatalogo] = useState<ComponentePresupuesto[]>([]);
  const [tratamientos, setTratamientos] = useState<TratamientoAguaItem[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [catalogCategory, setCatalogCategory] = useState<string>('all');
  const [catalogSearch, setCatalogSearch] = useState('');
  const [addedFeedback, setAddedFeedback] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const loadCatalog = async () => {
      setLoadingCatalog(true);
      try {
        const [compData, tratData] = await Promise.all([
          getCatalogoComponentes(),
          getTratamientoAguaItems().catch(() => []),
        ]);
        if (!active) return;
        setCatalogo(compData);
        setTratamientos(tratData.filter(t => t.activo !== false));
      } catch (err) {
        console.error('Error loading catalog components', err);
      } finally {
        if (active) setLoadingCatalog(false);
      }
    };
    loadCatalog();
    return () => {
      active = false;
    };
  }, []);

  const handleAddConfiguredItem = (item: ComponentePresupuesto) => {
    addItem(item);
    setAddedFeedback(`${item.nombre} (${fmt(item.precioUnitario)}€ base) añadido al presupuesto`);
    window.setTimeout(() => {
      setAddedFeedback(prev => (prev?.startsWith(item.nombre) ? null : prev));
    }, 3500);
  };

  const filteredCatalog = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    return catalogo.filter(item => {
      const catMatch = catalogCategory === 'all' || item.categoria === catalogCategory;
      const textMatch =
        !q ||
        item.nombre.toLowerCase().includes(q) ||
        (item.variante || '').toLowerCase().includes(q);
      return catMatch && textMatch;
    });
  }, [catalogo, catalogCategory, catalogSearch]);

  const cartSubtotalNeto = cartItems.reduce(
    (acc, item) => acc + item.precioUnitario * item.cantidad,
    0
  );

  const tabs: Array<{ id: ConfiguratorTab; label: string; icon: React.ReactNode }> = [
    { id: 'climatizacion', label: 'Climatización', icon: <Thermometer size={16} /> },
    { id: 'iluminacion', label: 'Iluminación LED', icon: <Lightbulb size={16} /> },
    { id: 'limpieza', label: 'Limpieza y Robots', icon: <Bot size={16} /> },
    { id: 'tratamiento', label: 'Tratamiento de Agua', icon: <Droplets size={16} /> },
    { id: 'catalogo', label: 'Catálogo Libre / Otros', icon: <Package size={16} /> },
  ];

  return (
    <div className="max-w-7xl mx-auto flex flex-col xl:flex-row gap-6">
      {/* Columna Izq: Configurador Técnico + Catálogo Libre */}
      <div className="flex-1 min-w-0 space-y-5">
        <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-bold text-navy">
                {isProductoSuelto
                  ? 'Configurador Técnico para Piscina Existente'
                  : 'Equipamiento Técnico y Productos Adicionales'}
              </h2>
              <p className="text-xs text-gray-500">
                Calcula climatización, iluminación LED, robot limpiafondos o tratamiento de agua y
                añádelo directamente al presupuesto.
              </p>
            </div>
            <span className="text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200 px-3 py-1 rounded-full">
              {poolMetrics.superficie.toLocaleString('es-ES')} m² ·{' '}
              {poolMetrics.volumen.toLocaleString('es-ES')} m³
            </span>
          </div>

          {/* Bloque rápido medidas piscina existente (editable en producto_suelto) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
            <div>
              <label
                htmlFor="existing-pool-largo"
                className="flex items-center gap-1 text-[11px] font-bold text-slate-600 uppercase mb-1"
              >
                <Ruler size={12} className="text-cyan" /> Largo piscina (m)
              </label>
              <input
                id="existing-pool-largo"
                type="number"
                min={1}
                step={0.5}
                value={poolDims.largo}
                onChange={e =>
                  setPoolDims(prev => ({ ...prev, largo: parseFloat(e.target.value) || 0 }))
                }
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-sm font-bold text-navy bg-white"
              />
            </div>
            <div>
              <label
                htmlFor="existing-pool-ancho"
                className="flex items-center gap-1 text-[11px] font-bold text-slate-600 uppercase mb-1"
              >
                <Ruler size={12} className="text-cyan" /> Ancho piscina (m)
              </label>
              <input
                id="existing-pool-ancho"
                type="number"
                min={1}
                step={0.5}
                value={poolDims.ancho}
                onChange={e =>
                  setPoolDims(prev => ({ ...prev, ancho: parseFloat(e.target.value) || 0 }))
                }
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-sm font-bold text-navy bg-white"
              />
            </div>
            <div>
              <label
                htmlFor="existing-pool-prof"
                className="flex items-center gap-1 text-[11px] font-bold text-slate-600 uppercase mb-1"
              >
                <Droplets size={12} className="text-cyan" /> Prof. media (m)
              </label>
              <input
                id="existing-pool-prof"
                type="number"
                min={0.4}
                step={0.1}
                value={poolDims.profundidadMedia}
                onChange={e =>
                  setPoolDims(prev => ({
                    ...prev,
                    profundidadMedia: parseFloat(e.target.value) || 0,
                  }))
                }
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-sm font-bold text-navy bg-white"
              />
            </div>
          </div>

          {/* Pestañas */}
          <div className="flex flex-wrap gap-2 border-t border-gray-100 pt-3">
            {tabs.map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold border transition-all ${
                  activeTab === tab.id
                    ? 'bg-navy text-white border-navy shadow-sm'
                    : 'bg-white text-gray-600 border-gray-200 hover:border-cyan hover:text-navy'
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {addedFeedback && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2">
            <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
            <span>{addedFeedback}</span>
          </div>
        )}

        {/* Contenido de la pestaña activa */}
        {activeTab === 'climatizacion' && (
          <ClimatizacionConfigurador
            volumenInicialM3={poolMetrics.volumen > 0 ? poolMetrics.volumen : 48}
            onSave={linea => handleAddConfiguredItem(lineaClimatizacionToPresupuestoItem(linea))}
          />
        )}

        {activeTab === 'iluminacion' && (
          <IluminacionConfigurador
            largo={poolMetrics.largo > 0 ? poolMetrics.largo : 8}
            ancho={poolMetrics.ancho > 0 ? poolMetrics.ancho : 4}
            onSave={linea => handleAddConfiguredItem(lineaIluminacionToPresupuestoItem(linea))}
          />
        )}

        {activeTab === 'limpieza' && (
          <LimpiezaConfigurador
            volumenInicialM3={poolMetrics.volumen > 0 ? poolMetrics.volumen : 48}
            onSave={linea => handleAddConfiguredItem(lineaLimpiezaToPresupuestoItem(linea))}
          />
        )}

        {activeTab === 'tratamiento' && (
          <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
              <div>
                <h3 className="text-lg font-bold text-navy flex items-center gap-2">
                  <Droplets size={20} className="text-cyan" />
                  Tratamiento de Agua (Colección Real)
                </h3>
                <p className="text-xs text-gray-500">
                  Sistemas de cloración salina, dosificadores, UV y consumibles compatibles con{' '}
                  <b>{poolMetrics.volumen} m³</b>.
                </p>
              </div>
            </div>

            {loadingCatalog ? (
              <div className="py-10 text-center text-gray-400 text-sm">
                Cargando catálogo de tratamiento de agua...
              </div>
            ) : tratamientos.length === 0 ? (
              <div className="py-10 text-center text-gray-400 text-sm">
                No hay elementos activos en tratamiento_agua.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {tratamientos.map(item => {
                  const compatible = isTratamientoCompatibleConVolumen(item, poolMetrics.volumen);
                  const budgetId = `trat-${item.id}`;
                  const inCart = cartItems.find(c => c.id === budgetId);

                  return (
                    <div
                      key={item.id}
                      className={`p-4 rounded-xl border transition-all flex flex-col justify-between gap-3 ${
                        compatible
                          ? 'bg-white border-gray-200 hover:border-cyan/60'
                          : 'bg-amber-50/30 border-amber-200'
                      }`}
                    >
                      <div>
                        <div className="flex justify-between items-start gap-2 mb-1.5">
                          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-blue-50 text-blue-700">
                            {item.tipo || 'Tratamiento'}
                          </span>
                          <span className="font-bold text-navy text-base">
                            {fmt(Number(item.precio || 0))} €
                          </span>
                        </div>
                        <h4 className="font-bold text-gray-800 text-sm">{item.nombre}</h4>
                        {item.descripcion && (
                          <p className="text-xs text-gray-500 mt-1 line-clamp-2">
                            {item.descripcion}
                          </p>
                        )}
                        <div className="mt-2">
                          {compatible ? (
                            <span className="inline-block text-[10px] font-semibold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded">
                              Compatible con {poolMetrics.volumen} m³
                            </span>
                          ) : (
                            <span className="inline-block text-[10px] font-semibold bg-amber-100 text-amber-800 px-2 py-0.5 rounded">
                              Recomendado para {item.volumenMin ?? 0}-{item.volumenMax ?? '∞'} m³
                            </span>
                          )}
                        </div>
                      </div>

                      {inCart ? (
                        <div className="flex items-center justify-between bg-gray-50 rounded-lg p-2">
                          <button
                            type="button"
                            onClick={() => updateItemQuantity(budgetId, inCart.cantidad - 1)}
                            className="w-8 h-8 flex items-center justify-center bg-white rounded shadow text-gray-600 font-bold hover:bg-gray-100"
                          >
                            -
                          </button>
                          <span className="font-bold text-gray-800">{inCart.cantidad}</span>
                          <button
                            type="button"
                            onClick={() => updateItemQuantity(budgetId, inCart.cantidad + 1)}
                            className="w-8 h-8 flex items-center justify-center bg-white rounded shadow text-blue-600 font-bold hover:bg-blue-50"
                          >
                            +
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            handleAddConfiguredItem(
                              tratamientoItemToPresupuestoItem(item, poolMetrics.volumen)
                            )
                          }
                          className="w-full py-2 bg-cyan text-white font-bold rounded-lg hover:bg-[#138496] transition-colors text-xs"
                        >
                          Añadir al Presupuesto
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'catalogo' && (
          <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h3 className="text-lg font-bold text-navy">Catálogo Libre y Otros Productos</h3>
              <div className="relative w-full sm:w-64">
                <Search size={15} className="absolute left-3 top-2.5 text-gray-400" />
                <input
                  type="text"
                  value={catalogSearch}
                  onChange={e => setCatalogSearch(e.target.value)}
                  placeholder="Buscar producto..."
                  className="w-full pl-9 pr-3 py-1.5 border border-gray-200 rounded-lg text-sm"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {CATALOG_CATEGORY_FILTERS.map(cat => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCatalogCategory(cat.id)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold border transition ${
                    catalogCategory === cat.id
                      ? 'bg-cyan/10 border-cyan text-navy'
                      : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {loadingCatalog ? (
              <div className="py-12 text-center text-gray-500">Cargando catálogo...</div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[560px] overflow-y-auto pr-1">
                {filteredCatalog.length === 0 && (
                  <p className="text-sm text-gray-400 col-span-2 text-center py-8">
                    No hay productos disponibles con el filtro actual.
                  </p>
                )}
                {filteredCatalog.map(item => {
                  const inCart = cartItems.find(i => i.id === item.id);
                  return (
                    <div
                      key={item.id}
                      className="bg-white p-4 rounded-xl border border-gray-100 hover:shadow-md transition-shadow"
                    >
                      <div className="flex justify-between items-start mb-2">
                        <span className="text-xs font-bold text-blue-500 uppercase tracking-wide bg-blue-50 px-2 py-1 rounded">
                          {item.categoria}
                        </span>
                        <span className="font-bold text-gray-900">
                          {item.precioUnitario.toFixed(2)}€
                        </span>
                      </div>
                      <h3 className="font-medium text-gray-800 mb-2">{item.nombre}</h3>
                      {item.variante && <p className="text-xs text-gray-400 mb-3">{item.variante}</p>}

                      {inCart ? (
                        <div className="flex items-center justify-between bg-gray-50 rounded-lg p-2">
                          <button
                            type="button"
                            onClick={() => updateItemQuantity(item.id, inCart.cantidad - 1)}
                            className="w-8 h-8 flex items-center justify-center bg-white rounded shadow text-gray-600 font-bold hover:bg-gray-100"
                          >
                            -
                          </button>
                          <span className="font-bold text-gray-800">{inCart.cantidad}</span>
                          <button
                            type="button"
                            onClick={() => updateItemQuantity(item.id, inCart.cantidad + 1)}
                            className="w-8 h-8 flex items-center justify-center bg-white rounded shadow text-blue-600 font-bold hover:bg-blue-50"
                          >
                            +
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleAddConfiguredItem(item)}
                          className="w-full py-2 bg-white border-2 border-blue-600 text-blue-600 font-bold rounded-lg hover:bg-blue-600 hover:text-white transition-colors text-sm"
                        >
                          Añadir al Presupuesto
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Columna Der: Resumen del Carrito y Totales exactos */}
      <div className="w-full xl:w-96 shrink-0">
        <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-100 sticky top-6">
          <h3 className="text-xl font-bold text-gray-800 mb-4 border-b pb-3">
            {isProductoSuelto ? 'Resumen Presupuesto' : 'Resumen Extras'}
          </h3>

          {cartItems.length === 0 ? (
            <p className="text-gray-400 text-center py-8 italic text-sm">
              No has añadido configuraciones ni productos aún.
            </p>
          ) : (
            <div className="space-y-3 mb-5 max-h-[380px] overflow-y-auto pr-1">
              {cartItems.map(item => (
                <div
                  key={item.id}
                  className="flex justify-between items-start gap-2 text-sm border-b border-gray-50 pb-2.5"
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-800 leading-snug">{item.nombre}</p>
                    {item.variante && (
                      <p className="text-[11px] text-gray-400 truncate" title={item.variante}>
                        {item.variante}
                      </p>
                    )}
                    <div className="flex items-center gap-2 mt-1">
                      <button
                        type="button"
                        onClick={() => updateItemQuantity(item.id, item.cantidad - 1)}
                        className="w-5 h-5 rounded border border-gray-200 text-xs font-bold text-gray-600 hover:bg-gray-100"
                      >
                        -
                      </button>
                      <span className="text-xs font-bold text-gray-700">x{item.cantidad}</span>
                      <button
                        type="button"
                        onClick={() => updateItemQuantity(item.id, item.cantidad + 1)}
                        className="w-5 h-5 rounded border border-gray-200 text-xs font-bold text-blue-600 hover:bg-blue-50"
                      >
                        +
                      </button>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-bold text-gray-900">
                      {fmt(item.precioUnitario * item.cantidad)} €
                    </p>
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      className="text-xs text-red-500 hover:text-red-700 underline"
                    >
                      Quitar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="border-t pt-4 space-y-2 text-sm">
            <div className="flex justify-between text-gray-600">
              <span>Base Imponible ítems</span>
              <span className="font-semibold">{fmt(cartSubtotalNeto)} €</span>
            </div>
            {isProductoSuelto && (
              <>
                <div className="flex justify-between text-gray-500">
                  <span>IVA ({desglose.ivaPorcentaje}%)</span>
                  <span>{fmt(desglose.iva)} €</span>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-gray-200">
                  <span className="font-bold text-navy">Total con IVA</span>
                  <span className="text-2xl font-bold text-blue-600">
                    {fmt(desglose.total)} €
                  </span>
                </div>
              </>
            )}

            <div className="flex justify-between gap-3 pt-4">
              <button
                type="button"
                onClick={prevStep}
                className="flex-1 py-3 text-gray-600 font-medium bg-gray-100 rounded-xl hover:bg-gray-200"
              >
                Atrás
              </button>
              <button
                type="button"
                onClick={nextStep}
                disabled={isProductoSuelto && cartItems.length === 0}
                className="flex-1 py-3 bg-blue-600 text-white font-bold rounded-xl shadow-lg hover:bg-blue-700 hover:shadow-xl transition-all disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Continuar
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CarritoComponentes;
