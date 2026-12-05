import React from 'react';
import { usePresupuestos } from '../context/PresupuestosContext';
import { TipoTerrenoExcavacion } from '../types/presupuestos';
import { FACTORES_TERRENO } from '../utils/obraCivilCalculator';
import { normalizePoolDimensions } from '../utils/presupuestoAdapter';

const fmt = (n: number) =>
  n.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const CalculosResumen: React.FC = () => {
  const { currentPresupuesto, desglose, updateObraCivil, nextStep, prevStep } = usePresupuestos();
  const { piscina, escalera, cubierta, obraCivil } = currentPresupuesto;

  if (!piscina) return null;

  const dims = normalizePoolDimensions(piscina.dimensiones);
  const superficiePlanta =
    piscina.superficieEspejo !== undefined && piscina.superficieEspejo > 0
      ? piscina.superficieEspejo
      : Number((dims.largo * dims.ancho).toFixed(2));
  const tipoObra = obraCivil?.tipoObra || 'nueva';
  const incluirExcavacion = obraCivil?.incluirExcavacion ?? true;
  const incluirVaso = obraCivil?.incluirVasoEstructura ?? true;
  const tipoTerreno = obraCivil?.tipoTerreno || 'normal';

  return (
    <div className="max-w-5xl mx-auto">
      <h2 className="text-2xl font-bold text-gray-800 mb-6 text-center">
        Resumen Técnico y Obra Civil
      </h2>

      <div className="bg-white rounded-2xl shadow-lg overflow-hidden border border-gray-100">
        {/* Encabezado Piscina */}
        <div className="bg-blue-600 p-6 text-white flex flex-wrap justify-between items-center gap-4">
          <div>
            <h3 className="text-xl font-bold flex items-center">
              🏊‍♂️ Piscina {piscina.tipo === 'estandar' ? 'Estándar' : 'Personalizada'}
            </h3>
            <p className="opacity-90 mt-1">
              {dims.largo}m × {dims.ancho}m • Profundidad {dims.profundidadMin}m –{' '}
              {dims.profundidadMax}m (Media: {dims.profundidadMedia}m)
            </p>
          </div>
          <div className="text-right bg-blue-700/60 px-4 py-2 rounded-xl">
            <span className="text-xs uppercase opacity-80 block">Obra Civil Estimada</span>
            <span className="text-xl font-bold">
              {fmt(desglose.excavacion + desglose.vaso)} €
            </span>
          </div>
        </div>

        <div className="p-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Magnitudes Geométricas Separadas */}
          <div className="space-y-4">
            <h4 className="text-sm font-bold text-gray-400 uppercase tracking-wider">
              Magnitudes Geométricas
            </h4>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="text-gray-500 text-xs">Superficie en Planta</p>
                <p className="text-xl font-bold text-gray-800">{superficiePlanta.toFixed(2)} m²</p>
              </div>
              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="text-gray-500 text-xs">Superficie Mojada (Vaso)</p>
                <p className="text-xl font-bold text-gray-800">{piscina.metrosCuadrados} m²</p>
              </div>
              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="text-gray-500 text-xs">Perímetro (Coronación)</p>
                <p className="text-xl font-bold text-gray-800">{piscina.metrosLineales} ml</p>
              </div>
              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="text-gray-500 text-xs">Volumen de Agua</p>
                <p className="text-xl font-bold text-gray-800">{piscina.volumen} m³</p>
              </div>
            </div>

            <div className="p-4 bg-blue-50/70 rounded-xl border border-blue-100 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Forma:</span>
                <span className="font-semibold capitalize text-gray-800">{piscina.forma}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Escalera:</span>
                <span className="font-semibold text-gray-800">
                  {escalera?.nombre || escalera?.tipo.replace('_', ' ').toUpperCase() || 'NO SELECCIONADA'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Cubierta:</span>
                <span className="font-semibold capitalize text-gray-800">
                  {cubierta?.nombre || cubierta?.tipo || 'Ninguna'}
                </span>
              </div>
            </div>
          </div>

          {/* Panel Obra Civil: Excavación y Gunita/Armadura */}
          <div className="space-y-5">
            <h4 className="text-sm font-bold text-gray-400 uppercase tracking-wider">
              Obra Civil: Excavación y Gunita
            </h4>

            {/* Tipo de obra */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => updateObraCivil({ tipoObra: 'nueva' })}
                className={`py-2.5 px-3 rounded-lg border-2 text-sm font-bold transition-all ${
                  tipoObra === 'nueva'
                    ? 'border-blue-600 bg-blue-50 text-blue-800'
                    : 'border-gray-200 text-gray-600 hover:border-gray-300'
                }`}
              >
                🏗️ Piscina Nueva
              </button>
              <button
                type="button"
                onClick={() => updateObraCivil({ tipoObra: 'reforma' })}
                className={`py-2.5 px-3 rounded-lg border-2 text-sm font-bold transition-all ${
                  tipoObra === 'reforma'
                    ? 'border-blue-600 bg-blue-50 text-blue-800'
                    : 'border-gray-200 text-gray-600 hover:border-gray-300'
                }`}
              >
                🔧 Reforma (Vaso existente)
              </button>
            </div>

            {/* Toggles excavación / vaso */}
            <div className="space-y-2 bg-gray-50 p-4 rounded-xl border border-gray-200">
              <label className="flex items-center justify-between cursor-pointer">
                <span className="text-sm font-medium text-gray-700">
                  Incluir excavación y movimiento de tierras
                </span>
                <input
                  type="checkbox"
                  checked={incluirExcavacion}
                  onChange={e => updateObraCivil({ incluirExcavacion: e.target.checked })}
                  className="w-4 h-4 accent-blue-600"
                />
              </label>

              <label className="flex items-center justify-between cursor-pointer pt-2 border-t border-gray-200">
                <span className="text-sm font-medium text-gray-700">
                  Incluir vaso estructural (Gunita + doble malla)
                </span>
                <input
                  type="checkbox"
                  checked={incluirVaso}
                  onChange={e => updateObraCivil({ incluirVasoEstructura: e.target.checked })}
                  className="w-4 h-4 accent-blue-600"
                />
              </label>
            </div>

            {/* Opciones de Excavación */}
            {incluirExcavacion && (
              <div className="p-4 bg-amber-50/60 border border-amber-200 rounded-xl space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-amber-900 uppercase">
                    Excavación ({desglose.excavacionDetalle?.volumenBancoM3 ?? 0} m³ banco →{' '}
                    {desglose.excavacionDetalle?.volumenEsponjadoM3 ?? 0} m³ esponjados)
                  </span>
                  <span className="font-bold text-amber-900">{fmt(desglose.excavacion)} €</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">Tipo de terreno</label>
                    <select
                      value={tipoTerreno}
                      onChange={e =>
                        updateObraCivil({ tipoTerreno: e.target.value as TipoTerrenoExcavacion })
                      }
                      className="w-full p-2 border border-gray-300 rounded-lg bg-white text-sm"
                    >
                      {(Object.keys(FACTORES_TERRENO) as TipoTerrenoExcavacion[]).map(key => {
                        const info = FACTORES_TERRENO[key];
                        const pct = Math.round((info.factorEsponjamiento - 1) * 100);
                        return (
                          <option key={key} value={key}>
                            {info.label} (+{pct}%)
                          </option>
                        );
                      })}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">
                      Tarifa base (€/m³ opcional)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      placeholder={
                        desglose.excavacionDetalle?.fuenteTarifa === 'config_general'
                          ? 'Tarifa Config General'
                          : 'Por defecto 25 €/m³'
                      }
                      value={obraCivil?.precioExcavacionM3 || ''}
                      onChange={e => {
                        const val = parseFloat(e.target.value);
                        updateObraCivil({
                          precioExcavacionM3: Number.isFinite(val) && val > 0 ? val : undefined,
                        });
                      }}
                      className="w-full p-2 border border-gray-300 rounded-lg bg-white text-sm"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Especificación Vaso Gunita */}
            {incluirVaso && (
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5 text-xs text-slate-700">
                <div className="flex justify-between items-center text-sm font-bold text-slate-900">
                  <span>Estructura Vaso Gunita ({desglose.vasoFuente})</span>
                  <span>{fmt(desglose.vaso)} €</span>
                </div>
                {desglose.vasoEspecificacion && (
                  <p>
                    Gunita paredes {desglose.vasoEspecificacion.grosorParedesCm}cm / solera{' '}
                    {desglose.vasoEspecificacion.grosorSueloCm}cm •{' '}
                    {desglose.vasoEspecificacion.capasMalla} capas malla 20×20×6 •{' '}
                    {desglose.vasoEspecificacion.zunchosPerimetrales} zunchos 8×11×8
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="bg-gray-50 p-6 flex justify-between border-t border-gray-100">
          <button
            onClick={prevStep}
            className="px-6 py-2 text-gray-600 hover:text-gray-900 font-medium"
          >
            ← Volver a modificar
          </button>
          <button
            onClick={nextStep}
            className="px-8 py-2 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700 shadow-md"
          >
            Confirmar y Elegir Impermeabilización →
          </button>
        </div>
      </div>
    </div>
  );
};

export default CalculosResumen;
