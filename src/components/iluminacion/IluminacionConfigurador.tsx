import { ChevronDown, Info, Lightbulb, Minus, Plus, Zap } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { iluminacionService } from '../../services/iluminacionService';
import {
  ConfiguracionIluminacion,
  GamaIluminacion,
  LineaIluminacion,
  SistemaIluminacion,
  TipoIluminacion,
} from '../../types/iluminacion';

interface IluminacionConfiguradorProps {
  largo?: number;
  ancho?: number;
  onLineaGenerada?: (linea: LineaIluminacion) => void;
  onSave?: (linea: LineaIluminacion) => void;
}

const IluminacionConfigurador: React.FC<IluminacionConfiguradorProps> = ({
  largo: initialLargo,
  ancho: initialAncho,
  onLineaGenerada,
  onSave,
}) => {
  // Form State
  const [largo, setLargo] = useState(initialLargo || 8);
  const [ancho, setAncho] = useState(initialAncho || 4);
  const [gama, setGama] = useState<GamaIluminacion>('media');
  const [tipoLuz, setTipoLuz] = useState<TipoIluminacion>('rgb');
  const [cantidadFocos, setCantidadFocos] = useState(3);

  useEffect(() => {
    if (typeof initialLargo === 'number' && initialLargo > 0) setLargo(initialLargo);
    if (typeof initialAncho === 'number' && initialAncho > 0) setAncho(initialAncho);
    if (initialLargo && initialAncho) {
      setCantidadFocos(iluminacionService.calcularCantidadFocos(initialLargo, initialAncho));
    }
  }, [initialLargo, initialAncho]);

  // Data State
  const [sistemas, setSistemas] = useState<SistemaIluminacion[]>([]);
  const [config, setConfig] = useState<ConfiguracionIluminacion | null>(null);
  const [linea, setLinea] = useState<LineaIluminacion | null>(null);
  const [loading, setLoading] = useState(true);

  // UI State
  const [showPersonalizacion, setShowPersonalizacion] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (sistemas.length > 0) {
      generarPresupuesto();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [largo, ancho, gama, tipoLuz, cantidadFocos, sistemas]);

  const loadData = async () => {
    setLoading(true);
    const [sys, cfg] = await Promise.all([
      iluminacionService.getSistemas(),
      iluminacionService.getConfiguracion(),
    ]);
    setSistemas(sys.filter(s => s.activo));
    setConfig(cfg);
    setLoading(false);
  };

  const generarPresupuesto = async () => {
    const result = await iluminacionService.generarPresupuestoIluminacion(
      largo,
      ancho,
      gama,
      tipoLuz
    );
    if (result) {
      // Override cantidad si fue personalizado
      if (result.focos_led.cantidad_seleccionada !== cantidadFocos) {
        const sistema = sistemas.find(s => s.id === result.focos_led.sistema_id);
        if (sistema) {
          result.focos_led.cantidad_seleccionada = cantidadFocos;
          result.focos_led.subtotal = cantidadFocos * sistema.precio_por_foco;
          // Recalcular totales
          const costeFocos = result.focos_led.subtotal;
          const costeAux = result.componentes_auxiliares.reduce((a, c) => a + c.subtotal, 0);
          const subtotal = costeFocos + costeAux;
          const instalacion = subtotal * (result.calculos.margen_instalacion_porcentaje / 100);
          const sinIva = subtotal + instalacion;
          const iva = sinIva * (result.calculos.iva_porcentaje / 100);
          result.calculos.coste_focos = costeFocos;
          result.calculos.subtotal_componentes = subtotal;
          result.calculos.coste_instalacion = instalacion;
          result.calculos.coste_total_sin_iva = sinIva;
          result.calculos.iva = iva;
          result.calculos.coste_total_con_iva = sinIva + iva;
        }
      }
      setLinea(result);
      onLineaGenerada?.(result);
    }
  };

  const sistemaActual = sistemas.find(s => s.tipo === tipoLuz && s.gama === gama);

  const handleCantidadChange = (delta: number) => {
    const nueva = Math.max(1, Math.min(10, cantidadFocos + delta));
    setCantidadFocos(nueva);
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl p-8 shadow-soft animate-pulse">
        <div className="h-8 bg-gray-200 rounded w-1/3 mb-4"></div>
        <div className="h-32 bg-gray-100 rounded"></div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-soft overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-amber-500 to-orange-500 p-6 text-white">
        <div className="flex items-center gap-3">
          <div className="bg-white/20 p-3 rounded-full">
            <Lightbulb size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-bold">Iluminación</h2>
            <p className="text-amber-100">Configura la iluminación LED de tu piscina</p>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-6 space-y-6">
        {/* Dimensiones */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-bold text-gray-600 mb-1">Largo piscina (m)</label>
            <input
              type="number"
              value={largo}
              onChange={e => setLargo(parseFloat(e.target.value) || 0)}
              className="w-full p-3 border border-gray-200 rounded-lg text-center font-mono text-lg focus:ring-2 focus:ring-amber-500"
            />
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-600 mb-1">Ancho piscina (m)</label>
            <input
              type="number"
              value={ancho}
              onChange={e => setAncho(parseFloat(e.target.value) || 0)}
              className="w-full p-3 border border-gray-200 rounded-lg text-center font-mono text-lg focus:ring-2 focus:ring-amber-500"
            />
          </div>
        </div>

        {/* Info superficie */}
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex items-center gap-3">
          <Info className="text-amber-600" size={20} />
          <div>
            <span className="font-bold text-amber-800">
              Superficie: {(largo * ancho).toFixed(1)} m²
            </span>
            <span className="text-amber-600 ml-2">
              → {iluminacionService.calcularCantidadFocos(largo, ancho)} focos recomendados
            </span>
          </div>
        </div>

        {/* Selector Gama */}
        <div>
          <label className="block text-sm font-bold text-gray-600 mb-2">Gama</label>
          <div className="grid grid-cols-3 gap-3">
            {(['economica', 'media', 'premium'] as GamaIluminacion[]).map(g => (
              <button
                key={g}
                onClick={() => setGama(g)}
                className={`p-4 rounded-xl border-2 transition-all text-center ${
                  gama === g
                    ? 'border-amber-500 bg-amber-50 text-amber-700'
                    : 'border-gray-200 hover:border-amber-300'
                }`}
              >
                <div className="font-bold capitalize">{g}</div>
                <div className="text-xs text-gray-500 mt-1">
                  {g === 'economica' && 'Desde 80€/foco'}
                  {g === 'media' && 'Desde 135€/foco'}
                  {g === 'premium' && 'Desde 200€/foco'}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Selector Tipo */}
        <div>
          <label className="block text-sm font-bold text-gray-600 mb-2">Tipo de iluminación</label>
          <div className="grid grid-cols-3 gap-3">
            <button
              onClick={() => setTipoLuz('blanco')}
              className={`p-4 rounded-xl border-2 transition-all ${
                tipoLuz === 'blanco'
                  ? 'border-amber-500 bg-amber-50'
                  : 'border-gray-200 hover:border-amber-300'
              }`}
            >
              <div className="w-8 h-8 mx-auto rounded-full bg-gradient-to-br from-white to-gray-200 border border-gray-300 mb-2"></div>
              <div className="font-bold text-sm">Blanco</div>
            </button>
            <button
              onClick={() => setTipoLuz('rgb')}
              className={`p-4 rounded-xl border-2 transition-all ${
                tipoLuz === 'rgb'
                  ? 'border-amber-500 bg-amber-50'
                  : 'border-gray-200 hover:border-amber-300'
              }`}
            >
              <div className="w-8 h-8 mx-auto rounded-full bg-gradient-to-br from-red-500 via-green-500 to-blue-500 mb-2"></div>
              <div className="font-bold text-sm">RGB</div>
            </button>
            <button
              onClick={() => setTipoLuz('flotante')}
              className={`p-4 rounded-xl border-2 transition-all ${
                tipoLuz === 'flotante'
                  ? 'border-amber-500 bg-amber-50'
                  : 'border-gray-200 hover:border-amber-300'
              }`}
            >
              <div className="w-8 h-8 mx-auto rounded-full bg-gradient-to-br from-purple-400 to-pink-400 animate-pulse mb-2"></div>
              <div className="font-bold text-sm">Flotante</div>
            </button>
          </div>
        </div>

        {/* Sistema seleccionado */}
        {sistemaActual && (
          <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
            <div className="flex justify-between items-start">
              <div>
                <h4 className="font-bold text-navy">{sistemaActual.nombre}</h4>
                <p className="text-sm text-gray-500">{sistemaActual.descripcion}</p>
                <div className="flex gap-2 mt-2 text-xs">
                  <span className="bg-amber-100 text-amber-700 px-2 py-0.5 rounded">
                    {sistemaActual.potencia_w}W
                  </span>
                  <span className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded">
                    {sistemaActual.ip_rating}
                  </span>
                  {sistemaActual.caracteristicas.wifi && (
                    <span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded">WiFi</span>
                  )}
                </div>
              </div>
              <div className="text-right">
                <div className="text-2xl font-bold text-amber-600">
                  {sistemaActual.precio_por_foco} €
                </div>
                <div className="text-xs text-gray-500">/foco</div>
              </div>
            </div>
          </div>
        )}

        {/* Personalización (si habilitada) */}
        {config?.mostrar_personalizacion_presupuestos && (
          <div className="border-t pt-4">
            <button
              onClick={() => setShowPersonalizacion(!showPersonalizacion)}
              className="flex items-center justify-between w-full p-3 bg-gray-50 rounded-lg hover:bg-gray-100"
            >
              <span className="font-bold text-gray-700">Personalizar cantidad</span>
              <ChevronDown
                className={`transition-transform ${showPersonalizacion ? 'rotate-180' : ''}`}
              />
            </button>

            {showPersonalizacion && (
              <div className="mt-4 p-4 bg-amber-50/50 rounded-lg">
                <label className="block text-sm font-bold text-gray-600 mb-2">
                  Cantidad de focos
                </label>
                <div className="flex items-center justify-center gap-4">
                  <button
                    onClick={() => handleCantidadChange(-1)}
                    disabled={cantidadFocos <= 1}
                    className="p-3 rounded-full bg-white border border-gray-200 hover:bg-gray-50 disabled:opacity-50"
                  >
                    <Minus size={20} />
                  </button>
                  <span className="text-4xl font-bold text-amber-600 w-16 text-center">
                    {cantidadFocos}
                  </span>
                  <button
                    onClick={() => handleCantidadChange(1)}
                    disabled={cantidadFocos >= 10}
                    className="p-3 rounded-full bg-white border border-gray-200 hover:bg-gray-50 disabled:opacity-50"
                  >
                    <Plus size={20} />
                  </button>
                </div>
                {cantidadFocos > 6 && (
                  <p className="text-xs text-amber-600 text-center mt-2">
                    ⚠️ Más de 6 focos puede requerir transformador de mayor potencia
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {/* Resumen de costes */}
        {linea && (
          <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl p-6 border border-gray-200">
            <h4 className="font-bold text-gray-700 mb-4 flex items-center gap-2">
              <Zap className="text-amber-500" size={18} />
              Resumen de Costes
            </h4>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">
                  {linea.focos_led.cantidad_seleccionada} focos × {linea.focos_led.precio_por_foco}€
                </span>
                <span className="font-mono">{linea.calculos.coste_focos.toFixed(2)} €</span>
              </div>
              <div className="flex justify-between text-gray-500">
                <span>Componentes obligatorios</span>
                <span className="font-mono">
                  {linea.calculos.coste_auxiliares_obligatorios.toFixed(2)} €
                </span>
              </div>
              <div className="flex justify-between text-gray-500">
                <span>Instalación ({linea.calculos.margen_instalacion_porcentaje}%)</span>
                <span className="font-mono">{linea.calculos.coste_instalacion.toFixed(2)} €</span>
              </div>

              <div className="border-t border-gray-300 pt-2 mt-2">
                <div className="flex justify-between text-gray-600">
                  <span>Subtotal</span>
                  <span className="font-mono">
                    {linea.calculos.coste_total_sin_iva.toFixed(2)} €
                  </span>
                </div>
                <div className="flex justify-between text-gray-500">
                  <span>IVA ({linea.calculos.iva_porcentaje}%)</span>
                  <span className="font-mono">{linea.calculos.iva.toFixed(2)} €</span>
                </div>
              </div>

              <div className="border-t-2 border-amber-400 pt-3 mt-3">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-lg text-gray-800">TOTAL</span>
                  <span className="text-2xl font-bold text-amber-600">
                    {linea.calculos.coste_total_con_iva.toFixed(2)} €
                  </span>
                </div>
              </div>

              {/* Consumo estimado */}
              {linea.calculos.consumo_estimado_anual_kwh && (
                <div className="mt-4 p-3 bg-green-50 rounded-lg text-xs text-green-700">
                  <span className="font-bold">Consumo estimado:</span>{' '}
                  {linea.calculos.consumo_estimado_anual_kwh} kWh/año ≈{' '}
                  {linea.calculos.coste_electricidad_anual}€/año
                </div>
              )}

              {onSave && (
                <button
                  type="button"
                  onClick={() => onSave(linea)}
                  className="mt-4 w-full py-3 bg-cyan text-white rounded-lg font-bold hover:bg-[#138496] shadow-md transition-colors"
                >
                  Añadir al Presupuesto
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default IluminacionConfigurador;
