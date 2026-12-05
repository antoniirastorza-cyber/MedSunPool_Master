import React, { useCallback, useEffect, useState } from 'react';
import Pool3DUnifiedViewer from '../../../components/visualization/Pool3DUnifiedViewer';
import {
  getImpermeabilizacionesCatalogo,
  sistemaIncluyeMalla,
} from '../../../services/impermeabilizacionesService';
import { getRecubrimientos } from '../../../services/materialesService';
import { ImpermeabilizacionBase, ImpermeabilizacionTipo } from '../../../types';
import { usePresupuestos } from '../context/PresupuestosContext';
import { ImpermeabilizacionSeleccion, Material } from '../types/presupuestos';

const fmt = (n: number) =>
  n.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const SelectorRecubrimientos: React.FC = () => {
  const {
    currentPresupuesto,
    desglose,
    updateImpermeabilizacion,
    updateRecubrimiento,
    nextStep,
    prevStep,
  } = usePresupuestos();

  const selectedImp = currentPresupuesto.impermeabilizacion;
  const selectedRecId = currentPresupuesto.recubrimiento?.id;
  const superficie = currentPresupuesto.piscina?.metrosCuadrados || 0;

  const [sistemas, setSistemas] = useState<ImpermeabilizacionTipo[]>([]);
  const [mallas, setMallas] = useState<ImpermeabilizacionTipo[]>([]);
  const [bases, setBases] = useState<ImpermeabilizacionBase[]>([]);
  const [recubrimientos, setRecubrimientos] = useState<Material[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [impData, recData] = await Promise.all([
        getImpermeabilizacionesCatalogo(),
        getRecubrimientos(true),
      ]);
      setSistemas(impData.sistemas);
      setMallas(impData.mallas);
      setBases(impData.bases);

      const mappedRec: Material[] = recData.map(d => ({
        id: d.id || '',
        nombre: d.nombre,
        tipo: d.material || 'recubrimiento',
        precio: d.precioM2 || 0,
        color: '#e0e0e0',
        imagenUrl: d.imagenes?.[0]?.url,
      }));
      setRecubrimientos(mappedRec);
    } catch (err) {
      console.error('Error cargando impermeabilizaciones/recubrimientos:', err);
      setError('No se pudo cargar el catálogo de impermeabilización y recubrimientos desde Firestore.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  const handleSelectSistemaIntegral = (item: ImpermeabilizacionTipo) => {
    const incluyeMalla = sistemaIncluyeMalla(item);
    const seleccion: ImpermeabilizacionSeleccion = {
      id: item.id,
      origen: 'impermeabilizaciones_tipos',
      nombre: item.descripcion || item.tipo,
      tipo: item.tipo,
      espesor: item.espesor,
      durabilidad: item.durabilidad,
      instalacionDias: item.instalacion_dias,
      precioM2: Number(item.precio_m2 || 0),
      esAcabadoIntegral: true,
      mallaIncluida: incluyeMalla,
      mallaAdicional: incluyeMalla ? undefined : selectedImp?.mallaAdicional,
    };
    updateImpermeabilizacion(seleccion);
  };

  const handleSelectBase = (item: ImpermeabilizacionBase) => {
    const seleccion: ImpermeabilizacionSeleccion = {
      id: item.id,
      origen: 'impermeabilizaciones',
      nombre: item.nombre,
      tipo: item.tipo,
      espesor: item.espesor,
      precioM2: Number(item.precio_m2 || 0),
      esAcabadoIntegral: false,
      mallaIncluida: false,
      mallaAdicional: selectedImp?.mallaAdicional,
    };
    updateImpermeabilizacion(seleccion);
  };

  const handleSelectMalla = (malla?: ImpermeabilizacionTipo) => {
    if (!selectedImp || selectedImp.mallaIncluida) return;
    if (!malla) {
      updateImpermeabilizacion({ ...selectedImp, mallaAdicional: undefined });
      return;
    }
    updateImpermeabilizacion({
      ...selectedImp,
      mallaAdicional: {
        id: malla.id,
        nombre: malla.descripcion || malla.grosor_malla,
        grosorMalla: malla.grosor_malla,
        precioM2: Number(malla.precio_m2 || 0),
      },
    });
  };

  const handleSelectRecubrimiento = (mat: Material) => {
    updateRecubrimiento(mat);
  };

  const canContinue = Boolean(
    selectedImp?.esAcabadoIntegral || selectedRecId
  );

  return (
    <div className="max-w-6xl mx-auto space-y-10">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-gray-800 mb-2">
          Impermeabilización y Acabado Interior
        </h2>
        <p className="text-gray-500">
          Calculado sobre <strong>{superficie.toFixed(2)} m²</strong> de superficie mojada (fondo +
          paredes).
        </p>
      </div>

      {currentPresupuesto.piscina && (
        <div className="h-[260px] rounded-2xl overflow-hidden border border-slate-200 shadow-sm bg-slate-50">
          <Pool3DUnifiedViewer
            shape={currentPresupuesto.piscina.forma}
            dims={currentPresupuesto.piscina.dimensiones}
            recubrimiento={currentPresupuesto.recubrimiento}
            impermeabilizacion={selectedImp}
            coronacion={currentPresupuesto.coronacion}
            escalera={currentPresupuesto.escalera}
            initialShowWater={false}
            compact
          />
        </div>
      )}

      {loading ? (
        <div className="text-center py-12 bg-white rounded-xl border border-gray-100">
          <p className="text-gray-500">Cargando catálogo real de impermeabilizaciones y acabados...</p>
        </div>
      ) : error ? (
        <div className="bg-red-50 border border-red-200 text-red-700 p-6 rounded-xl flex justify-between items-center gap-4">
          <p className="text-sm font-medium">{error}</p>
          <button
            onClick={loadCatalog}
            className="px-4 py-2 bg-red-600 text-white text-sm font-bold rounded-lg hover:bg-red-700"
          >
            Reintentar
          </button>
        </div>
      ) : (
        <>
          {/* BLOQUE 1: Sistemas Integrales (impermeabilizaciones_tipos) */}
          <section className="space-y-4">
            <div className="flex flex-wrap justify-between items-center gap-2">
              <div>
                <h3 className="text-lg font-bold text-gray-800">
                  1. Sistemas de Impermeabilización Integral (Impermeabilización + Acabado)
                </h3>
                <p className="text-xs text-gray-500">
                  Catálogo <code>impermeabilizaciones_tipos</code>. Al elegir un sistema integral,
                  sustituye al recubrimiento separado para evitar doble conteo.
                </p>
              </div>
              {selectedImp && (
                <button
                  type="button"
                  onClick={() => updateImpermeabilizacion(undefined)}
                  className="text-xs text-gray-500 hover:text-red-600 underline"
                >
                  Quitar impermeabilización
                </button>
              )}
            </div>

            {sistemas.length === 0 ? (
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-sm text-amber-800">
                No hay sistemas integrales disponibles en Firestore.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {sistemas.map(item => {
                  const isSelected = selectedImp?.id === item.id;
                  const incluyeMalla = sistemaIncluyeMalla(item);
                  const totalSistema = item.precio_m2 * superficie;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectSistemaIntegral(item)}
                      className={`p-4 rounded-xl border-2 text-left transition-all flex flex-col ${
                        isSelected
                          ? 'border-blue-600 bg-blue-50 shadow-md ring-1 ring-blue-500'
                          : 'border-gray-200 bg-white hover:border-blue-300'
                      }`}
                    >
                      <div className="flex justify-between items-start gap-2 mb-2">
                        <span className="text-xs font-bold uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                          {item.tipo}
                        </span>
                        <span className="font-bold text-blue-900">{item.precio_m2} €/m²</span>
                      </div>
                      <h4 className="font-bold text-gray-800 text-sm mb-1">{item.descripcion}</h4>
                      <p className="text-xs text-gray-500 mb-3">
                        Espesor: {item.espesor} • Durabilidad: {item.durabilidad} •{' '}
                        {item.instalacion_dias} días
                      </p>
                      {incluyeMalla && (
                        <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded w-fit mb-2">
                          ✓ Malla incluida ({item.grosor_malla})
                        </span>
                      )}
                      <div className="mt-auto pt-2 border-t border-gray-100 flex justify-between items-center text-sm">
                        <span className="text-gray-500">Total ({superficie.toFixed(1)} m²)</span>
                        <span className="font-bold text-gray-900">{fmt(totalSistema)} €</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Selector de Malla de Refuerzo */}
            {selectedImp && mallas.length > 0 && (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                <div className="flex flex-wrap justify-between items-center gap-2 mb-3">
                  <div>
                    <h4 className="text-sm font-bold text-slate-800">Malla de Refuerzo</h4>
                    {selectedImp.mallaIncluida ? (
                      <p className="text-xs text-emerald-700 font-medium">
                        El sistema elegido ya incluye malla de refuerzo (regla anti-doble-conteo
                        activa).
                      </p>
                    ) : (
                      <p className="text-xs text-slate-500">
                        Opcional según soporte y acabado elegido.
                      </p>
                    )}
                  </div>
                  {!selectedImp.mallaIncluida && selectedImp.mallaAdicional && (
                    <button
                      type="button"
                      onClick={() => handleSelectMalla(undefined)}
                      className="text-xs text-red-600 underline"
                    >
                      Sin malla adicional
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {mallas.map(m => {
                    const isMallaSelected = selectedImp.mallaAdicional?.id === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        disabled={selectedImp.mallaIncluida}
                        onClick={() => handleSelectMalla(m)}
                        className={`p-3 rounded-lg border text-left transition-all flex justify-between items-center ${
                          selectedImp.mallaIncluida
                            ? 'bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed'
                            : isMallaSelected
                              ? 'bg-blue-50 border-blue-500 text-blue-900 font-semibold'
                              : 'bg-white border-gray-200 hover:border-blue-300'
                        }`}
                      >
                        <div>
                          <div className="text-sm font-semibold">{m.descripcion}</div>
                          <div className="text-xs opacity-75">{m.grosor_malla}</div>
                        </div>
                        <div className="text-right text-sm font-bold">
                          +{m.precio_m2} €/m²
                          <div className="text-xs font-normal">
                            ({fmt(m.precio_m2 * superficie)} €)
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </section>

          {/* BLOQUE 2: Impermeabilización base previa a revestimiento (impermeabilizaciones) */}
          {bases.length > 0 && (
            <section className="space-y-3">
              <h3 className="text-lg font-bold text-gray-800">
                2. Impermeabilización Base (combinable con recubrimiento del catálogo)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {bases.map(base => {
                  const isSelected = selectedImp?.id === base.id;
                  return (
                    <button
                      key={base.id}
                      type="button"
                      onClick={() => handleSelectBase(base)}
                      className={`p-4 rounded-xl border-2 text-left transition-all flex justify-between items-center ${
                        isSelected
                          ? 'border-blue-600 bg-blue-50 ring-1 ring-blue-500'
                          : 'border-gray-200 bg-white hover:border-blue-300'
                      }`}
                    >
                      <div>
                        <div className="font-bold text-gray-800">{base.nombre}</div>
                        <div className="text-xs text-gray-500">
                          {base.descripcion} • Espesor {base.espesor}
                        </div>
                      </div>
                      <div className="text-right font-bold text-blue-900">
                        {base.precio_m2} €/m²
                        <div className="text-xs font-normal text-gray-500">
                          {fmt(base.precio_m2 * superficie)} €
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* BLOQUE 3: Catálogo de Recubrimientos */}
          <section className="space-y-4">
            <div>
              <h3 className="text-lg font-bold text-gray-800">
                3. Catálogo de Recubrimientos del Vaso
              </h3>
              {desglose.recubrimientoIncluidoEnImpermeabilizacion && (
                <div className="mt-2 p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs font-medium">
                  ✓ Has seleccionado un sistema de impermeabilización integral ({selectedImp?.nombre}
                  ). El recubrimiento separado no se sumará para evitar doble cobro sobre los{' '}
                  {superficie.toFixed(2)} m².
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {recubrimientos.map(mat => (
                <button
                  key={mat.id}
                  type="button"
                  onClick={() => handleSelectRecubrimiento(mat)}
                  className={`relative flex flex-col rounded-xl overflow-hidden border-2 transition-all group ${
                    selectedRecId === mat.id
                      ? 'border-blue-500 shadow-lg scale-[1.02]'
                      : 'border-gray-100 hover:border-gray-300 shadow-sm'
                  }`}
                >
                  <div className="h-36 w-full bg-gray-100 relative">
                    {mat.imagenUrl ? (
                      <img
                        src={mat.imagenUrl}
                        alt={mat.nombre}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-300 bg-gray-50">
                        No img
                      </div>
                    )}
                  </div>

                  <div className="p-4 bg-white flex-1 flex flex-col w-full text-left">
                    <h4 className="font-bold text-gray-800 mb-1">{mat.nombre}</h4>
                    <p className="text-xs text-blue-600 font-semibold mb-2 capitalize">
                      {mat.tipo}
                    </p>

                    <div className="mt-auto pt-3 border-t border-gray-100 flex justify-between items-center text-sm">
                      <span className="text-gray-500">{mat.precio} €/m²</span>
                      <span className="font-bold text-gray-900">
                        {desglose.recubrimientoIncluidoEnImpermeabilizacion
                          ? 'Incluido'
                          : `${fmt(mat.precio * superficie)} €`}
                      </span>
                    </div>
                  </div>

                  {selectedRecId === mat.id && (
                    <div className="absolute top-2 right-2 bg-blue-500 text-white rounded-full p-1 shadow-md">
                      ✓
                    </div>
                  )}
                </button>
              ))}
            </div>
          </section>
        </>
      )}

      <div className="flex justify-between mt-8 border-t border-gray-100 pt-6">
        <button
          onClick={prevStep}
          className="px-6 py-2 text-gray-600 hover:text-gray-900 font-medium"
        >
          ← Atrás
        </button>
        <button
          onClick={nextStep}
          disabled={!canContinue}
          className={`px-8 py-2 rounded-lg font-bold shadow-md transition-all ${
            canContinue
              ? 'bg-blue-600 text-white hover:bg-blue-700'
              : 'bg-gray-300 text-gray-500 cursor-not-allowed'
          }`}
        >
          Siguiente Paso →
        </button>
      </div>
    </div>
  );
};

export default SelectorRecubrimientos;
