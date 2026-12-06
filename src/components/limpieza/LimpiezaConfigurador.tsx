import { AlertTriangle, Bot, Check, Droplets, Settings, Zap } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { limpiezaService } from '../../services/limpiezaService';
import {
  ComponenteAuxiliarLimpieza,
  ConfiguracionLimpieza,
  GamaLimpieza,
  LineaLimpieza,
  RobotLimpiador,
  ValidacionRobot,
} from '../../types/limpieza';

interface LimpiezaConfiguradorProps {
  volumenInicialM3?: number;
  onSave?: (linea: LineaLimpieza) => void;
  onCancel?: () => void;
}

const LimpiezaConfigurador: React.FC<LimpiezaConfiguradorProps> = ({
  volumenInicialM3 = 48,
  onSave,
  onCancel,
}) => {
  // Inputs
  const [volumen, setVolumen] = useState(volumenInicialM3);
  const [gamaPreferida, setGamaPreferida] = useState<GamaLimpieza>('media');
  const [incluirRobot, setIncluirRobot] = useState(true);
  const [robotSeleccionado, setRobotSeleccionado] = useState<string | null>(null);
  const [componentesSeleccionados, setComponentesSeleccionados] = useState<string[]>([]);

  useEffect(() => {
    if (Number.isFinite(volumenInicialM3) && volumenInicialM3 > 0) {
      setVolumen(volumenInicialM3);
    }
  }, [volumenInicialM3]);

  // Data State
  const [config, setConfig] = useState<ConfiguracionLimpieza | null>(null);
  const [robots, setRobots] = useState<RobotLimpiador[]>([]);
  const [componentes, setComponentes] = useState<ComponenteAuxiliarLimpieza[]>([]);
  const [presupuesto, setPresupuesto] = useState<LineaLimpieza | null>(null);
  const [validacion, setValidacion] = useState<ValidacionRobot | null>(null);
  const [loading, setLoading] = useState(true);

  // UI State
  const [showPersonalizacion, setShowPersonalizacion] = useState(false);

  // Load initial data
  useEffect(() => {
    const loadData = async () => {
      const [cfg, robs, comps] = await Promise.all([
        limpiezaService.getConfiguracion(),
        limpiezaService.getRobots(),
        limpiezaService.getComponentes(),
      ]);
      setConfig(cfg);
      setRobots(robs.filter(r => r.activo));
      setComponentes(comps.filter(c => c.activo));

      // Seleccionar componentes por defecto
      const defaultComps = comps
        .filter(c => c.activo && (c.seleccionado_por_defecto || !c.opcional))
        .map(c => c.id);
      setComponentesSeleccionados(defaultComps);

      setLoading(false);
    };
    loadData();
  }, []);

  // Recalculate when inputs change
  useEffect(() => {
    if (loading) return;

    const recalcular = async () => {
      const linea = await limpiezaService.generarLineaLimpieza(
        volumen,
        gamaPreferida,
        robotSeleccionado || undefined,
        incluirRobot,
        componentesSeleccionados
      );
      setPresupuesto(linea);

      // Validar robot
      if (linea.robot_limpiador) {
        const robot = robots.find(r => r.id === linea.robot_limpiador?.id);
        if (robot) {
          setValidacion(limpiezaService.validarRobotParaVolumen(robot, volumen));
        }
      } else {
        setValidacion(null);
      }
    };
    recalcular();
  }, [
    volumen,
    gamaPreferida,
    robotSeleccionado,
    incluirRobot,
    componentesSeleccionados,
    loading,
    robots,
  ]);

  // Handlers
  const handleGamaChange = (gama: GamaLimpieza) => {
    setGamaPreferida(gama);
    setRobotSeleccionado(null); // Reset para obtener recomendación automática
  };

  const handleRobotChange = (robotId: string) => {
    setRobotSeleccionado(robotId);
  };

  const handleComponenteToggle = (compId: string) => {
    setComponentesSeleccionados(prev =>
      prev.includes(compId) ? prev.filter(id => id !== compId) : [...prev, compId]
    );
  };

  const robotsGama = robots.filter(r => r.gama === gamaPreferida);
  const robotRecomendadoId = limpiezaService.recomendarRobot(volumen, gamaPreferida);

  if (loading) {
    return <div className="p-8 text-center animate-pulse">Cargando configuración...</div>;
  }

  return (
    <div className="bg-white p-6 rounded-xl shadow-soft max-w-4xl mx-auto border border-gray-100">
      {/* HEADER */}
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-navy flex items-center gap-2">
          <Bot className="text-green-500" />
          Limpieza y Robots Automáticos
        </h2>
        <div className="flex gap-2">
          {config?.mostrar_personalizacion_presupuestos && (
            <button
              onClick={() => setShowPersonalizacion(!showPersonalizacion)}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-bold transition-all ${
                showPersonalizacion
                  ? 'bg-navy text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              <Settings size={16} />
              {showPersonalizacion ? 'Ocultar Opciones' : 'Personalizar'}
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
                onChange={e => setVolumen(parseFloat(e.target.value) || 0)}
                className="w-full text-2xl font-bold text-center text-navy bg-white border-2 border-blue-200 rounded-lg py-2 focus:border-cyan focus:ring-0 outline-none"
              />
              <span className="text-gray-500 font-bold">m³</span>
            </div>
          </div>

          {/* GAMA */}
          <div>
            <label className="block text-xs font-bold text-gray-400 uppercase mb-2">
              Gama / Presupuesto
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['economica', 'media', 'premium'] as GamaLimpieza[]).map(gama => (
                <button
                  key={gama}
                  onClick={() => handleGamaChange(gama)}
                  className={`py-2 px-3 rounded-lg text-sm font-bold transition-all ${
                    gamaPreferida === gama
                      ? 'bg-cyan text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {gama.charAt(0).toUpperCase() + gama.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {/* INCLUIR ROBOT */}
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <span className="text-sm font-bold text-navy">Incluir Robot Automático</span>
            <button
              onClick={() => setIncluirRobot(!incluirRobot)}
              className={`w-12 h-6 rounded-full transition-all ${
                incluirRobot ? 'bg-green-500' : 'bg-gray-300'
              }`}
            >
              <div
                className={`w-5 h-5 bg-white rounded-full shadow transform transition-transform ${
                  incluirRobot ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* ROBOT SELECTOR (si personalización activa) */}
          {showPersonalizacion && incluirRobot && (
            <div>
              <label className="block text-xs font-bold text-gray-400 uppercase mb-2">
                Seleccionar Robot ({gamaPreferida})
              </label>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {robotsGama.map(robot => (
                  <button
                    key={robot.id}
                    onClick={() => handleRobotChange(robot.id)}
                    className={`w-full p-3 rounded-lg border text-left transition-all ${
                      (robotSeleccionado || robotRecomendadoId) === robot.id
                        ? 'border-cyan bg-cyan/5 ring-1 ring-cyan'
                        : 'border-gray-200 hover:border-cyan/50'
                    }`}
                  >
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-navy text-sm">{robot.nombre}</span>
                      <span className="text-cyan font-bold">{robot.precio}€</span>
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                      Hasta {robot.volumen_maximo_m3}m³ • {robot.tiempo_ciclo_horas}h ciclo
                      {robot.id === robotRecomendadoId && (
                        <span className="ml-2 text-green-500 font-bold">★ Recomendado</span>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* COMPONENTES OPCIONALES */}
          {showPersonalizacion && (
            <div>
              <label className="block text-xs font-bold text-gray-400 uppercase mb-2">
                Componentes Adicionales
              </label>
              <div className="space-y-2">
                {componentes
                  .filter(c => c.opcional)
                  .map(comp => (
                    <label
                      key={comp.id}
                      className="flex items-center justify-between p-2 bg-gray-50 rounded-lg cursor-pointer hover:bg-gray-100"
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={componentesSeleccionados.includes(comp.id)}
                          onChange={() => handleComponenteToggle(comp.id)}
                          className="w-4 h-4 text-cyan rounded"
                        />
                        <span className="text-sm text-navy">{comp.nombre}</span>
                      </div>
                      <span className="text-sm font-bold text-gray-500">{comp.precio}€</span>
                    </label>
                  ))}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: RESULTS */}
        <div className="lg:col-span-2">
          {!presupuesto ? (
            <div className="h-full flex items-center justify-center text-gray-400 animate-pulse">
              Calculando propuesta...
            </div>
          ) : (
            <div className="space-y-6">
              {/* VALIDATION WARNING */}
              {validacion && !validacion.valido && (
                <div className="bg-amber-50 border border-amber-200 p-4 rounded-xl flex items-start gap-3">
                  <AlertTriangle className="text-amber-500 flex-shrink-0" />
                  <div>
                    <div className="font-bold text-amber-700">Advertencia</div>
                    <div className="text-sm text-amber-600">{validacion.mensaje}</div>
                  </div>
                </div>
              )}

              {/* SUMMARY CARD */}
              <div className="bg-gradient-to-br from-white to-gray-50 border border-gray-200 rounded-xl overflow-hidden shadow-sm">
                <div className="bg-navy p-4 text-white flex justify-between items-center">
                  <span className="font-bold uppercase tracking-wider text-sm">
                    Propuesta de Limpieza
                  </span>
                  <span className="bg-cyan px-2 py-0.5 rounded text-xs font-bold">
                    {gamaPreferida.toUpperCase()}
                  </span>
                </div>

                <div className="p-6 space-y-6">
                  {/* SISTEMA BÁSICO */}
                  <div className="flex items-start gap-4">
                    <div className="bg-blue-100 p-3 rounded-lg">
                      <Droplets className="text-blue-600" size={24} />
                    </div>
                    <div className="flex-1">
                      <div className="font-bold text-navy">{presupuesto.sistema_basico.nombre}</div>
                      <div className="text-sm text-gray-500">
                        {presupuesto.sistema_basico.descripcion}
                      </div>
                      <div className="text-right font-bold text-navy mt-1">
                        {presupuesto.sistema_basico.subtotal.toLocaleString()}€
                      </div>
                    </div>
                  </div>

                  {/* ROBOT */}
                  {presupuesto.robot_limpiador && (
                    <div className="flex items-start gap-4 pt-4 border-t">
                      <div className="bg-green-100 p-3 rounded-lg">
                        <Bot className="text-green-600" size={24} />
                      </div>
                      <div className="flex-1">
                        <div className="font-bold text-navy">
                          {presupuesto.robot_limpiador.nombre}
                        </div>
                        <div className="flex flex-wrap gap-2 mt-2">
                          {presupuesto.robot_limpiador.limpia.map(zona => (
                            <span
                              key={zona}
                              className="text-xs bg-green-50 text-green-600 px-2 py-0.5 rounded"
                            >
                              {zona === 'fondo' && 'Fondo'}
                              {zona === 'paredes' && 'Paredes'}
                              {zona === 'linea_flotacion' && 'Línea flotación'}
                            </span>
                          ))}
                          {presupuesto.robot_limpiador.caracteristicas.wifi && (
                            <span className="text-xs bg-purple-50 text-purple-600 px-2 py-0.5 rounded">
                              WiFi
                            </span>
                          )}
                        </div>
                        <div className="text-right font-bold text-navy mt-2">
                          {presupuesto.robot_limpiador.subtotal.toLocaleString()}€
                        </div>
                      </div>
                    </div>
                  )}

                  {/* COMPONENTES */}
                  {presupuesto.componentes_auxiliares.length > 0 && (
                    <div className="pt-4 border-t">
                      <div className="text-xs font-bold text-gray-400 uppercase mb-3">
                        Componentes Incluidos
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {presupuesto.componentes_auxiliares.map(comp => (
                          <div
                            key={comp.id}
                            className="flex items-center gap-2 text-xs text-gray-600 bg-gray-50 p-2 rounded"
                          >
                            <Check size={12} className="text-green-500" />
                            <span className="flex-1 truncate">{comp.nombre}</span>
                            <span className="font-bold">{comp.subtotal}€</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* TOTALS */}
              <div className="bg-blue-50 p-6 rounded-xl border border-blue-100">
                <div className="grid grid-cols-2 gap-4 mb-4 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Sistema básico:</span>
                    <span className="font-bold">
                      {presupuesto.calculos.coste_sistema_basico.toLocaleString()}€
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Robot:</span>
                    <span className="font-bold">
                      {presupuesto.calculos.coste_robot.toLocaleString()}€
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Componentes:</span>
                    <span className="font-bold">
                      {presupuesto.calculos.coste_componentes_auxiliares.toLocaleString()}€
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Instalación:</span>
                    <span className="font-bold">
                      {presupuesto.calculos.coste_instalacion_robot.toLocaleString()}€
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-blue-200">
                  <div>
                    <div className="text-sm text-gray-500">
                      Total con IVA ({presupuesto.calculos.iva_porcentaje}%)
                    </div>
                    <div className="text-3xl font-bold text-navy">
                      {presupuesto.calculos.coste_total_con_iva.toLocaleString('es-ES', {
                        maximumFractionDigits: 0,
                      })}
                      €
                    </div>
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
              </div>

              {/* MANTENIMIENTO ANUAL */}
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl text-sm">
                <div className="flex items-center gap-2 text-gray-600">
                  <Zap size={16} className="text-amber-500" />
                  Coste mantenimiento anual estimado
                </div>
                <div className="font-bold text-navy">
                  ~{presupuesto.calculos.coste_total_mantenimiento_anual.toLocaleString()}€/año
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default LimpiezaConfigurador;
