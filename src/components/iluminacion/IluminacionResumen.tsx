import { Lightbulb, Zap } from 'lucide-react';
import React from 'react';
import { LineaIluminacion } from '../../types/iluminacion';

interface IluminacionResumenProps {
  linea: LineaIluminacion;
  onEditar?: () => void;
}

const IluminacionResumen: React.FC<IluminacionResumenProps> = ({ linea, onEditar }) => {
  const tipoLabel = {
    blanco: 'LED Blanco',
    rgb: 'LED RGB',
    flotante: 'LED Flotante',
  };

  const gamaLabel = {
    economica: 'Económica',
    media: 'Confort',
    premium: 'Premium',
  };

  return (
    <div className="bg-white rounded-xl shadow-soft border border-gray-100 overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-amber-500 to-orange-500 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2 text-white">
          <Lightbulb size={20} />
          <span className="font-bold">Iluminación</span>
        </div>
        {onEditar && (
          <button
            onClick={onEditar}
            className="text-xs bg-white/20 hover:bg-white/30 px-3 py-1 rounded-full text-white font-medium"
          >
            Editar
          </button>
        )}
      </div>

      {/* Content */}
      <div className="p-4 space-y-3">
        {/* Sistema */}
        <div className="flex justify-between items-center">
          <div>
            <div className="font-bold text-navy">
              {tipoLabel[linea.focos_led.tipo]} - {gamaLabel[linea.focos_led.gama]}
            </div>
            <div className="text-sm text-gray-500">
              {linea.focos_led.cantidad_seleccionada} focos × {linea.focos_led.precio_por_foco}€
            </div>
          </div>
          <div className="text-lg font-bold text-amber-600">
            {linea.calculos.coste_focos.toFixed(0)}€
          </div>
        </div>

        {/* Componentes */}
        <div className="text-sm text-gray-500 border-t pt-2">
          <div className="flex justify-between">
            <span>Componentes + Instalación</span>
            <span className="font-mono">
              {(
                linea.calculos.coste_auxiliares_obligatorios + linea.calculos.coste_instalacion
              ).toFixed(0)}
              €
            </span>
          </div>
        </div>

        {/* Total */}
        <div className="border-t pt-3 flex justify-between items-center">
          <span className="font-bold text-gray-700">Total (IVA inc.)</span>
          <span className="text-xl font-bold text-amber-600">
            {linea.calculos.coste_total_con_iva.toFixed(2)}€
          </span>
        </div>

        {/* Consumo */}
        {linea.calculos.consumo_estimado_anual_kwh && (
          <div className="flex items-center gap-2 text-xs text-gray-500 bg-gray-50 p-2 rounded-lg">
            <Zap size={14} className="text-amber-500" />
            <span>
              Consumo: ~{linea.calculos.consumo_estimado_anual_kwh} kWh/año (
              {linea.calculos.coste_electricidad_anual}€)
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

export default IluminacionResumen;
