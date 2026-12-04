import { Bot, Check, Droplets } from 'lucide-react';
import React from 'react';
import { LineaLimpieza } from '../../types/limpieza';

interface LimpiezaResumenProps {
  linea: LineaLimpieza;
}

const LimpiezaResumen: React.FC<LimpiezaResumenProps> = ({ linea }) => {
  return (
    <div className="bg-white rounded-xl shadow-soft border border-gray-100 overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-green-500 to-teal-500 p-4 text-white">
        <div className="flex items-center gap-2">
          <Bot size={20} />
          <span className="font-bold">Limpieza y Robot</span>
        </div>
      </div>

      {/* Content */}
      <div className="p-4 space-y-3">
        {/* Sistema Básico */}
        <div className="flex items-center gap-3">
          <div className="bg-blue-50 p-2 rounded-lg">
            <Droplets size={16} className="text-blue-500" />
          </div>
          <div className="flex-1">
            <div className="text-sm font-bold text-navy">{linea.sistema_basico.nombre}</div>
            <div className="text-xs text-gray-500">Obligatorio</div>
          </div>
          <div className="text-sm font-bold text-navy">{linea.sistema_basico.subtotal}€</div>
        </div>

        {/* Robot */}
        {linea.robot_limpiador && (
          <div className="flex items-center gap-3 pt-2 border-t">
            <div className="bg-green-50 p-2 rounded-lg">
              <Bot size={16} className="text-green-500" />
            </div>
            <div className="flex-1">
              <div className="text-sm font-bold text-navy">{linea.robot_limpiador.nombre}</div>
              <div className="text-xs text-gray-500 capitalize">{linea.robot_limpiador.gama}</div>
            </div>
            <div className="text-sm font-bold text-navy">{linea.robot_limpiador.subtotal}€</div>
          </div>
        )}

        {/* Componentes count */}
        {linea.componentes_auxiliares.length > 0 && (
          <div className="flex items-center gap-2 text-xs text-gray-500 pt-2 border-t">
            <Check size={12} className="text-green-500" />
            <span>+{linea.componentes_auxiliares.length} componentes incluidos</span>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="bg-gray-50 px-4 py-3 flex justify-between items-center">
        <span className="text-xs text-gray-500">Total con IVA</span>
        <span className="text-lg font-bold text-navy">
          {linea.calculos.coste_total_con_iva.toLocaleString('es-ES', { maximumFractionDigits: 0 })}
          €
        </span>
      </div>
    </div>
  );
};

export default LimpiezaResumen;
