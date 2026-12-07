import React, { useCallback, useEffect, useMemo, useState } from 'react';
import AcabadoCatalogSelector from '../../../components/materials/AcabadoCatalogSelector';
import Pool3DUnifiedViewer from '../../../components/visualization/Pool3DUnifiedViewer';
import {
  getImpermeabilizacionesCatalogo,
  sistemaIncluyeMalla,
} from '../../../services/impermeabilizacionesService';
import { getRecubrimientos } from '../../../services/materialesService';
import { ImpermeabilizacionBase, ImpermeabilizacionTipo } from '../../../types';
import {
  AcabadoSelectableItem,
  buildIsolatedAcabadoSelection,
  getFamiliaLabel,
  normalizeAcabadosCatalog,
  toPresupuestoMaterial,
} from '../../../utils/acabadosHelpers';
import { usePresupuestos } from '../context/PresupuestosContext';
import { ImpermeabilizacionSeleccion } from '../types/presupuestos';

const fmt = (n: number) =>
  n.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const isPinturaSystem = (item: ImpermeabilizacionTipo): boolean => {
  const key = `${item.tipo || ''} ${item.descripcion || ''}`.toLowerCase();
  return key.includes('cloro') || key.includes('pintura') || key.includes('epox');
};

const toPinturaSelectableItems = (sistemas: ImpermeabilizacionTipo[]): AcabadoSelectableItem[] =>
  sistemas.filter(isPinturaSystem).map((item, idx) => {
    const key = `${item.tipo || ''} ${item.descripcion || ''}`.toLowerCase();
    const isEpoxi = key.includes('epox');
    const includesMalla = sistemaIncluyeMalla(item);
    return {
      id: `pintura_${item.id}`,
      tipo: 'recubrimiento',
      nombre: item.descripcion || (isEpoxi ? 'Pintura Epoxi Piscinas' : 'Pintura Clorocaucho'),
      familia: 'pintura',
      familiaLabel: getFamiliaLabel('pintura', 'recubrimiento'),
      gama: isEpoxi || includesMalla ? 'Medio' : 'Básico',
      precio: Number(item.precio_m2 || 28),
      unidad: 'm2',
      colorHex: isEpoxi ? '#0284c7' : '#38bdf8',
      colorSecundarioHex: isEpoxi ? '#0369a1' : '#0ea5e9',
      colorJuntaHex: isEpoxi ? '#075985' : '#0284c7',
      aguaTinteHex: isEpoxi ? '#06b6d4' : '#38bdf8',
      texturaTipo: 'pintura',
      fabricante: item.espesor ? `Espesor ${item.espesor}` : 'Acabado continuo',
      serie: item.durabilidad ? `Durabilidad ${item.durabilidad}` : 'Impermeabilizante',
      orden: 900 + idx,
    };
  });

const SELF_WATERPROOF_FAMILIES = new Set(['liner', 'microcemento', 'pintura']);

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
  const [recubrimientos, setRecubrimientos] = useState<AcabadoSelectableItem[]>([]);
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

      const normalized = normalizeAcabadosCatalog(recData, 'recubrimiento');
      setRecubrimientos(normalized);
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

  const pinturaItems = useMemo(() => toPinturaSelectableItems(sistemas), [sistemas]);
  const allCoatings = useMemo(
    () => [...recubrimientos, ...pinturaItems],
    [recubrimientos, pinturaItems]
  );

  // Preseleccionar primer recubrimiento si aún no hay ninguno (coherente con tarjeta activa)
  useEffect(() => {
    if (loading || error) return;
    if (!currentPresupuesto.recubrimiento && !selectedImp?.esAcabadoIntegral && allCoatings.length > 0) {
      const first = buildIsolatedAcabadoSelection(allCoatings[0]);
      updateRecubrimiento(toPresupuestoMaterial(first, first.formatoPiezaCm));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, error]);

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

  const handleSelectRecubrimiento = (item: AcabadoSelectableItem) => {
    updateRecubrimiento(toPresupuestoMaterial(item, item.formatoPiezaCm));

    if (item.familia === 'pintura') {
      const sysId = item.id.replace(/^pintura_/, '');
      const sys = sistemas.find(s => s.id === sysId);
      if (sys) {
        const incluyeMalla = sistemaIncluyeMalla(sys);
        updateImpermeabilizacion({
          id: sys.id,
          origen: 'impermeabilizaciones_tipos',
          nombre: sys.descripcion || sys.tipo,
          tipo: sys.tipo,
          espesor: sys.espesor,
          durabilidad: sys.durabilidad,
          instalacionDias: sys.instalacion_dias,
          precioM2: Number(sys.precio_m2 || 0),
          esAcabadoIntegral: true,
          mallaIncluida: incluyeMalla,
          mallaAdicional: incluyeMalla ? undefined : selectedImp?.mallaAdicional,
        });
      }
      return;
    }

    if (SELF_WATERPROOF_FAMILIES.has(item.familia)) {
      // Liner o Microcemento: ya impermeabilizan por sí mismos al precio del acabado
      if (selectedImp) {
        updateImpermeabilizacion(undefined);
      }
      return;
    }

    // Gresite o Porcelánico: si antes había una impermeabilización integral, limpiarla para usar el acabado cerámico
    if (selectedImp?.esAcabadoIntegral) {
      updateImpermeabilizacion(undefined);
    }
  };

  const activeFamilia = currentPresupuesto.recubrimiento?.familia || '';
  const isSelfWaterproof =
    SELF_WATERPROOF_FAMILIES.has(activeFamilia) || Boolean(selectedImp?.esAcabadoIntegral);
  const canContinue = Boolean(selectedImp?.esAcabadoIntegral || selectedRecId);

  return (
    <div className="max-w-6xl mx-auto space-y-8">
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
            hidraulica={desglose.hidraulicaCalculo}
            initialShowWater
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
        <div className="space-y-8">
          {/* BLOQUE 1: Selector único visual de acabados (sin repetición de familias) */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-lg font-bold text-gray-800">
                  1. Elige el acabado y color del vaso
                </h3>
                <p className="text-xs text-gray-500">
                  Selecciona la familia, gama y color real que verás aplicado en la piscina 3D.
                </p>
              </div>
              {currentPresupuesto.recubrimiento && (
                <span className="text-xs font-bold text-navy bg-slate-100 px-3 py-1 rounded-full">
                  {currentPresupuesto.recubrimiento.nombre} ·{' '}
                  {fmt(
                    selectedImp?.esAcabadoIntegral
                      ? selectedImp.precioM2
                      : currentPresupuesto.recubrimiento.precio
                  )}{' '}
                  €/m²
                </span>
              )}
            </div>

            <AcabadoCatalogSelector
              tipo="recubrimiento"
              items={allCoatings}
              selectedId={selectedRecId}
              selectedFormato={currentPresupuesto.recubrimiento?.formatoPiezaCm}
              onFormatoChange={formato => {
                if (currentPresupuesto.recubrimiento) {
                  updateRecubrimiento({
                    ...currentPresupuesto.recubrimiento,
                    formatoPiezaCm: formato,
                  });
                }
              }}
              onSelect={handleSelectRecubrimiento}
              medida={superficie}
              incluidoEnImpermeabilizacion={desglose.recubrimientoIncluidoEnImpermeabilizacion}
            />
          </section>

          {/* BLOQUE 2: Impermeabilización estructural inteligente según el acabado elegido */}
          <section className="space-y-4">
            <h3 className="text-lg font-bold text-gray-800">
              2. Impermeabilización estructural del vaso
            </h3>

            {isSelfWaterproof ? (
              <div className="space-y-4">
                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-emerald-900">
                      ✓ Impermeabilización integral incluida en este acabado (sin doble coste)
                    </div>
                    <p className="text-xs text-emerald-700 mt-1">
                      Al tratarse de un sistema continuo impermeable (
                      {activeFamilia
                        ? getFamiliaLabel(activeFamilia, 'recubrimiento')
                        : selectedImp?.nombre || 'Impermeabilización integral'}
                      ), no requiere lámina adicional ni se duplica en el presupuesto.
                    </p>
                  </div>
                  {selectedImp?.mallaIncluida && (
                    <span className="text-[11px] font-bold text-emerald-800 bg-white border border-emerald-200 px-2.5 py-1 rounded-lg whitespace-nowrap">
                      ✓ Malla incluida
                    </span>
                  )}
                </div>

                {selectedImp && !selectedImp.mallaIncluida && mallas.length > 0 && (
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h4 className="text-sm font-bold text-slate-800">
                          Malla de refuerzo opcional
                        </h4>
                        <p className="text-xs text-slate-500">
                          Recomendada si el soporte presenta microfisuras.
                        </p>
                      </div>
                      {selectedImp.mallaAdicional && (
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
                            onClick={() => handleSelectMalla(m)}
                            className={`p-3 rounded-lg border text-left transition-all flex justify-between items-center ${
                              isMallaSelected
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
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-gray-500">
                  Los acabados cerámicos (Gresite y Porcelánico) permiten añadir una capa previa de
                  impermeabilización estructural sobre el vaso.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() => updateImpermeabilizacion(undefined)}
                    className={`p-4 rounded-xl border-2 text-left transition-all flex flex-col justify-between ${
                      !selectedImp
                        ? 'border-blue-600 bg-blue-50 ring-1 ring-blue-500'
                        : 'border-gray-200 bg-white hover:border-blue-300'
                    }`}
                  >
                    <div>
                      <div className="font-bold text-gray-800 text-sm">
                        Sin impermeabilización adicional
                      </div>
                      <div className="text-xs text-gray-500 mt-1">
                        Vaso gunitado estándar con acabado cerámico directo.
                      </div>
                    </div>
                    <div className="mt-3 text-right font-bold text-slate-700 text-sm">
                      0,00 €/m²
                    </div>
                  </button>

                  {bases.map(base => {
                    const isSelected = selectedImp?.id === base.id;
                    return (
                      <button
                        key={base.id}
                        type="button"
                        onClick={() => handleSelectBase(base)}
                        className={`p-4 rounded-xl border-2 text-left transition-all flex flex-col justify-between ${
                          isSelected
                            ? 'border-blue-600 bg-blue-50 ring-1 ring-blue-500'
                            : 'border-gray-200 bg-white hover:border-blue-300'
                        }`}
                      >
                        <div>
                          <div className="font-bold text-gray-800 text-sm">{base.nombre}</div>
                          <div className="text-xs text-gray-500 mt-1">
                            {base.descripcion}
                            {base.espesor ? ` • Espesor ${base.espesor}` : ''}
                          </div>
                        </div>
                        <div className="mt-3 flex items-baseline justify-between pt-2 border-t border-slate-100">
                          <span className="text-xs text-gray-500">
                            {fmt(base.precio_m2 * superficie)} €
                          </span>
                          <span className="font-bold text-blue-900 text-sm">
                            {base.precio_m2} €/m²
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        </div>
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
