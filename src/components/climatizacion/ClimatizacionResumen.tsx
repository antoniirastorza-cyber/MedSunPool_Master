import { ChevronDown, ChevronUp, Sun, Wind, Zap } from 'lucide-react';
import React, { useState } from 'react';
import { LineaClimatizacion } from '../../types/climatizacion';

interface ClimatizacionResumenProps {
  linea: LineaClimatizacion;
}

const ClimatizacionResumen: React.FC<ClimatizacionResumenProps> = ({ linea }) => {
  const [expanded, setExpanded] = useState(false);

  const { bomba_calor, paneles_solares, componentes_auxiliares, calculos } = linea;

  return (
    <div className="border border-gray-200 rounded-lg bg-white overflow-hidden shadow-sm hover:shadow-md transition-shadow">
      {/* HEADER CLOSED */}
      <div
        className="p-4 flex items-center justify-between cursor-pointer bg-gradient-to-r from-gray-50 to-white"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-center gap-4">
          <div className="p-2 bg-orange-100 text-orange-600 rounded-lg">
            <Zap size={20} />
          </div>
          <div>
            <h4 className="font-bold text-navy text-sm">
              Sistema de Climatización{' '}
              {linea.tipo_sistema === 'hibrido'
                ? 'Híbrido'
                : linea.tipo_sistema === 'bomba_calor'
                  ? 'Bomba de Calor'
                  : 'Solar'}
            </h4>
            <div className="text-xs text-gray-500 flex gap-2">
              <span>Vol: {linea.volumen_piscina_m3}m³</span>
              <span>•</span>
              <span className="capitalize text-cyan">{linea.modo.replace('_', ' ')}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right">
            <span className="block text-xs text-gray-400 uppercase">Total</span>
            <span className="block font-bold text-navy">
              {calculos.coste_total_con_iva.toLocaleString()}€
            </span>
          </div>
          {expanded ? (
            <ChevronUp size={16} className="text-gray-400" />
          ) : (
            <ChevronDown size={16} className="text-gray-400" />
          )}
        </div>
      </div>

      {/* EXPANDED CONTENT */}
      {expanded && (
        <div className="p-4 border-t border-gray-100 text-sm space-y-4 bg-white animate-in slide-in-from-top-2 duration-200">
          {/* BOMBA CALOR */}
          {bomba_calor && (
            <div className="flex justify-between items-center py-2 border-b border-gray-50">
              <div className="flex items-center gap-2">
                <Wind size={16} className="text-orange-400" />
                <span className="font-medium text-gray-700">
                  Bomba de Calor {bomba_calor.potencia_seleccionada_kw}kW
                </span>
                <span className="text-xs bg-gray-100 px-2 rounded text-gray-500 capitalize">
                  {bomba_calor.gama}
                </span>
              </div>
              <span className="font-mono text-gray-600">
                {bomba_calor.subtotal.toLocaleString()}€
              </span>
            </div>
          )}

          {/* SOLAR */}
          {paneles_solares && (
            <div className="flex justify-between items-center py-2 border-b border-gray-50">
              <div className="flex items-center gap-2">
                <Sun size={16} className="text-yellow-500" />
                <span className="font-medium text-gray-700">
                  Paneles Solares {paneles_solares.superficie_seleccionada_m2}m²
                </span>
                <span className="text-xs bg-gray-100 px-2 rounded text-gray-500 capitalize">
                  {paneles_solares.gama}
                </span>
              </div>
              <span className="font-mono text-gray-600">
                {paneles_solares.subtotal.toLocaleString()}€
              </span>
            </div>
          )}

          {/* COMPONENTES */}
          <div className="space-y-1 pl-6">
            <span className="text-xs font-bold text-gray-400 uppercase">
              Componentes Auxiliares
            </span>
            {componentes_auxiliares.map(comp => (
              <div key={comp.id} className="flex justify-between text-xs text-gray-500">
                <span>• {comp.nombre}</span>
                <span>{comp.subtotal.toLocaleString()}€</span>
              </div>
            ))}
          </div>

          {/* SUMMARY FOOTER */}
          <div className="bg-gray-50 p-3 rounded-lg space-y-1">
            <div className="flex justify-between text-xs text-gray-500">
              <span>Suma Materiales</span>
              <span>{calculos.coste_componentes.toLocaleString()}€</span>
            </div>
            <div className="flex justify-between text-xs text-gray-500">
              <span>Instalación ({calculos.margen_instalacion_porcentaje}%)</span>
              <span>{calculos.coste_instalacion.toLocaleString()}€</span>
            </div>
            <div className="flex justify-between text-xs text-gray-500">
              <span>IVA ({calculos.iva_porcentaje}%)</span>
              <span>{calculos.iva.toLocaleString()}€</span>
            </div>
            <div className="flex justify-between text-sm font-bold text-navy pt-2 border-t border-gray-200">
              <span>TOTAL FINAL</span>
              <span>{calculos.coste_total_con_iva.toLocaleString()}€</span>
            </div>
          </div>

          {calculos.coste_anual_estimado?.incluir && (
            <div className="text-center text-xs text-green-600 bg-green-50 p-2 rounded border border-green-100">
              💡 {calculos.coste_anual_estimado.texto}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ClimatizacionResumen;
