import { Calculator, Check, Settings, Sun, Thermometer, Wind } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { climatizacionService } from '../../services/climatizacionService';
import {
  ConfiguracionClimatizacion,
  GamaClimatizacion,
  LineaClimatizacion,
  TipoSistemaClimatizacion,
} from '../../types/climatizacion';

interface ClimatizacionConfiguradorProps {
  volumenInicialM3?: number;
  onSave?: (linea: LineaClimatizacion) => void;
  onCancel?: () => void;
}

const ClimatizacionConfigurador: React.FC<ClimatizacionConfiguradorProps> = ({
  volumenInicialM3 = 48,
  onSave,
  onCancel,
}) => {
  // Inputs
  const [volumen, setVolumen] = useState(volumenInicialM3);
  const [tipoPreferido, setTipoPreferido] = useState<TipoSistemaClimatizacion>('hibrido');
  const [gamaPreferida, setGamaPreferida] = useState<GamaClimatizacion | undefined>(undefined); // Undefined = auto

  useEffect(() => {
    if (Number.isFinite(volumenInicialM3) && volumenInicialM3 > 0) {
      setVolumen(volumenInicialM3);
    }
  }, [volumenInicialM3]);

  // Data State
  const [config, setConfig] = useState<ConfiguracionClimatizacion | null>(null);
  const [presupuesto, setPresupuesto] = useState<LineaClimatizacion | null>(null);
  const [loading, setLoading] = useState(false);

  // UI State
  const [showPersonalizacion, setShowPersonalizacion] = useState(false);

  // Load Config
  useEffect(() => {
    climatizacionService.getConfiguracion().then(setConfig);
  }, []);

  // Recalculate
  useEffect(() => {
    const calc = async () => {
      setLoading(true);
      const res = await climatizacionService.generarPresupuestoClimatizacion(
        volumen,
        tipoPreferido,
        gamaPreferida
      );
      setPresupuesto(res);
      setLoading(false);
    };
    if (volumen > 0) calc();
  }, [volumen, tipoPreferido, gamaPreferida]);

  // Handlers
  const handleVolumenChange = (v: number) => setVolumen(v);

  if (!config) return <div className="p-8 text-center">Cargando configuración...</div>;

  return (
    <div className="bg-white p-6 rounded-xl shadow-soft max-w-4xl mx-auto border border-gray-100">
      {/* HEADER */}
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-navy flex items-center gap-2">
          <Thermometer className="text-orange-500" />
          Climatización de Piscina
        </h2>
        <div className="flex gap-2">
          {config.mostrar_personalizacion_presupuestos && (
            <button
              onClick={() => setShowPersonalizacion(!showPersonalizacion)}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-bold transition-all ${
                showPersonalizacion
                  ? 'bg-navy text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              <Settings size={16} />
              {showPersonalizacion ? 'Ocultar Avanzado' : 'Personalizar'}
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* LEFT COLUMN: INPUTS */}
        <div className="lg:col-span-1 space-y-6">
          {/* VOLUMEN */}
          <div className="bg-blue-50 p-4 rounded-xl border border-blue-100">
            <label className="block text-sm font-bold text-navy mb-2">Volumen Piscina (m³)</label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                value={volumen}
                onChange={e => handleVolumenChange(parseFloat(e.target.value) || 0)}
                className="w-full text-2xl font-bold text-center text-navy bg-white border-2 border-blue-200 rounded-lg py-2 focus:border-cyan focus:ring-0 outline-none"
              />
              <span className="text-gray-500 font-bold">m³</span>
            </div>
            <div className="text-xs text-blue-500 mt-2 flex items-center gap-1">
              <Calculator size={12} />
              Calculado auto. si viene de presupuesto
            </div>
          </div>

          {/* SELECCION TIPO (Solo si personalizacion activa o si queremos mostrar tabs simples) */}
          {showPersonalizacion && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase mb-2">
                  Tipo Sistema
                </label>
                <div className="grid grid-cols-1 gap-2">
                  <TypeButton
                    id="hibrido"
                    label="Híbrido (Recomendado)"
                    icon={<Sun size={18} />}
                    active={tipoPreferido}
                    onClick={setTipoPreferido}
                  />
                  <TypeButton
                    id="bomba_calor"
                    label="Solo Bomba de Calor"
                    icon={<Wind size={18} />}
                    active={tipoPreferido}
                    onClick={setTipoPreferido}
                  />
                  <TypeButton
                    id="paneles_solares"
                    label="Solo Solar"
                    icon={<Sun size={18} />}
                    active={tipoPreferido}
                    onClick={setTipoPreferido}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase mb-2">
                  Gama / Calidad
                </label>
                <select
                  value={gamaPreferida || ''}
                  onChange={e =>
                    setGamaPreferida(
                      e.target.value ? (e.target.value as GamaClimatizacion) : undefined
                    )
                  }
                  className="w-full p-2 border border-gray-300 rounded-lg text-sm"
                >
                  <option value="">Automática (Según volumen)</option>
                  <option value="economica">Económica</option>
                  <option value="media">Media (Estándar)</option>
                  <option value="premium">Premium (Alto Rendimiento)</option>
                </select>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: RESULTS */}
        <div className="lg:col-span-2">
          {loading || !presupuesto ? (
            <div className="h-full flex items-center justify-center text-gray-400 animate-pulse">
              Calculando propuesta óptima...
            </div>
          ) : (
            <div className="space-y-6">
              {/* SUMMARY CARD */}
              <div className="bg-gradient-to-br from-white to-gray-50 border border-gray-200 rounded-xl overflow-hidden shadow-sm">
                <div className="bg-navy p-4 text-white flex justify-between items-center">
                  <span className="font-bold uppercase tracking-wider text-sm">
                    Propuesta Generada
                  </span>
                  <span className="bg-cyan px-2 py-0.5 rounded text-xs font-bold text-white shadow-sm">
                    {presupuesto.bomba_calor?.gama.toUpperCase() ||
                      presupuesto.paneles_solares?.gama.toUpperCase()}
                  </span>
                </div>

                <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-8">
                  {/* BOMBA DE CALOR */}
                  {presupuesto.bomba_calor && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-orange-500 font-bold border-b border-orange-100 pb-1 mb-2">
                        <Wind size={20} />
                        Bomba de Calor
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600">Potencia necesaria:</span>
                        <span className="font-bold text-navy">
                          {presupuesto.bomba_calor.potencia_calculada_kw} kW
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600">Modelo Gama:</span>
                        <span className="font-bold text-navy capitalize">
                          {presupuesto.bomba_calor.gama}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600">Precio Eq.:</span>
                        <span className="font-bold text-navy">
                          {presupuesto.bomba_calor.subtotal.toLocaleString()}€
                        </span>
                      </div>
                    </div>
                  )}

                  {/* SOLAR */}
                  {presupuesto.paneles_solares && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-yellow-500 font-bold border-b border-yellow-100 pb-1 mb-2">
                        <Sun size={20} />
                        Paneles Solares
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600">Superficie necesaria:</span>
                        <span className="font-bold text-navy">
                          {presupuesto.paneles_solares.superficie_calculada_m2} m²
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600">Modelo Gama:</span>
                        <span className="font-bold text-navy capitalize">
                          {presupuesto.paneles_solares.gama}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600">Precio Eq.:</span>
                        <span className="font-bold text-navy">
                          {presupuesto.paneles_solares.subtotal.toLocaleString()}€
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* AUXILIARY */}
                <div className="bg-gray-50 p-4 border-t border-gray-200">
                  <div className="text-xs font-bold text-gray-400 uppercase mb-3">
                    Componentes Incluidos
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                    {presupuesto.componentes_auxiliares.map(comp => (
                      <div
                        key={comp.id}
                        className="flex items-center gap-2 text-xs text-gray-600 bg-white p-2 rounded border border-gray-100 shadow-sm"
                      >
                        <Check size={12} className="text-green-500" />
                        <span className="truncate" title={comp.nombre}>
                          {comp.nombre}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* TOTAL FOOTER */}
              <div className="flex items-center justify-between bg-blue-50 p-6 rounded-xl border border-blue-100">
                <div className="flex flex-col">
                  <span className="text-sm text-gray-500">Total Instalado (estimado)</span>
                  <span className="text-3xl font-bold text-navy">
                    {presupuesto.calculos.coste_total_con_iva.toLocaleString('es-ES', {
                      maximumFractionDigits: 0,
                    })}
                    €
                  </span>
                  <span className="text-xs text-blue-400">
                    IVA incluido ({config.iva_porcentaje}%)
                  </span>
                </div>

                {(onSave || onCancel) && (
                  <div className="flex gap-3">
                    {onCancel && (
                      <button
                        onClick={onCancel}
                        className="px-6 py-3 rounded-lg font-bold text-gray-500 hover:bg-white transition-colors"
                      >
                        Cancelar
                      </button>
                    )}
                    {onSave && (
                      <button
                        onClick={() => onSave(presupuesto)}
                        className="px-8 py-3 bg-cyan text-white rounded-lg font-bold hover:bg-[#138496] shadow-lg shadow-cyan/20 transition-all transform hover:scale-105"
                      >
                        Añadir al Presupuesto
                      </button>
                    )}
                  </div>
                )}
              </div>

              {presupuesto.calculos.coste_anual_estimado?.incluir && (
                <div className="text-center text-xs text-gray-400">
                  {presupuesto.calculos.coste_anual_estimado.texto}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const TypeButton = ({ id, label, icon, active, onClick }: any) => (
  <button
    onClick={() => onClick(id)}
    className={`w-full flex items-center gap-3 p-3 rounded-lg border transition-all text-left ${
      active === id
        ? 'border-cyan bg-cyan/5 text-navy ring-1 ring-cyan font-bold'
        : 'border-gray-200 hover:border-cyan/50 text-gray-600'
    }`}
  >
    <div
      className={`p-2 rounded-full ${active === id ? 'bg-cyan text-white' : 'bg-gray-100 text-gray-400'}`}
    >
      {icon}
    </div>
    {label}
  </button>
);

export default ClimatizacionConfigurador;
