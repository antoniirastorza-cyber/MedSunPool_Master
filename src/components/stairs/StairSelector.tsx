import { ArrowRight, Circle, Layers, Settings, Shield } from 'lucide-react';
import React from 'react';
import { StairType } from '../../types/stairs';

interface StairSelectorProps {
  onSelect: (type: StairType) => void;
  hasPool?: boolean;
}

const StairSelector: React.FC<StairSelectorProps> = ({ onSelect, hasPool = true }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {/* INOX */}
      <button
        onClick={() => onSelect('inox')}
        className="bg-white p-6 rounded-xl shadow-soft border-2 border-transparent hover:border-blue-500 text-left group transition-all h-full flex flex-col"
      >
        <div className="flex justify-between items-start mb-4">
          <div className="p-3 bg-blue-50 rounded-lg text-blue-600 group-hover:bg-blue-100 transition-colors">
            <Settings size={28} />
          </div>
          <span className="bg-blue-50 text-blue-700 text-xs font-bold px-2 py-1 rounded border border-blue-100">
            Desde 350€
          </span>
        </div>
        <h3 className="font-bold text-lg text-navy mb-2">INOX Prefabricada</h3>
        <p className="text-sm text-gray-500 mb-6 flex-1">
          Escaleras de acero inoxidable estándar de 3 a 6 peldaños. Instalación rápida sin obra.
        </p>
        <div className="flex items-center text-blue-600 font-bold text-sm mt-auto">
          Configurar Modelo{' '}
          <ArrowRight size={16} className="ml-2 group-hover:translate-x-1 transition-transform" />
        </div>
      </button>

      {/* INTERIOR RECTA */}
      <button
        onClick={() => onSelect('interior_recta')}
        disabled={!hasPool}
        className={`bg-white p-6 rounded-xl shadow-soft border-2 border-transparent text-left group transition-all h-full flex flex-col ${
          !hasPool ? 'opacity-50 cursor-not-allowed grayscale' : 'hover:border-purple-500'
        }`}
      >
        <div className="flex justify-between items-start mb-4">
          <div className="p-3 bg-purple-50 rounded-lg text-purple-600 group-hover:bg-purple-100 transition-colors">
            <Layers size={28} />
          </div>
          <span className="bg-purple-50 text-purple-700 text-xs font-bold px-2 py-1 rounded border border-purple-100">
            Obra Interior
          </span>
        </div>
        <h3 className="font-bold text-lg text-navy mb-2">Interior Recta</h3>
        <p className="text-sm text-gray-500 mb-6 flex-1">
          Integrada en el vaso de la piscina. Rectangular y personalizable.
        </p>
        {hasPool ? (
          <div className="flex items-center text-purple-600 font-bold text-sm mt-auto">
            Configurar{' '}
            <ArrowRight size={16} className="ml-2 group-hover:translate-x-1 transition-transform" />
          </div>
        ) : (
          <div className="text-red-400 text-xs font-bold mt-auto flex items-center gap-1">
            ⚠️ Requiere Piscina Previa
          </div>
        )}
      </button>

      {/* INTERIOR CIRCULAR */}
      <button
        onClick={() => onSelect('interior_circular')}
        disabled={!hasPool}
        className={`bg-white p-6 rounded-xl shadow-soft border-2 border-transparent text-left group transition-all h-full flex flex-col ${
          !hasPool ? 'opacity-50 cursor-not-allowed grayscale' : 'hover:border-pink-500'
        }`}
      >
        <div className="flex justify-between items-start mb-4">
          <div className="p-3 bg-pink-50 rounded-lg text-pink-600 group-hover:bg-pink-100 transition-colors">
            <Circle size={28} />
          </div>
          <span className="bg-pink-50 text-pink-700 text-xs font-bold px-2 py-1 rounded border border-pink-100">
            Diseño Curvo
          </span>
        </div>
        <h3 className="font-bold text-lg text-navy mb-2">Interior Circular</h3>
        <p className="text-sm text-gray-500 mb-6 flex-1">
          Diseño en arco o circular. Optimiza espacio con estética clásica.
        </p>
        {hasPool ? (
          <div className="flex items-center text-pink-600 font-bold text-sm mt-auto">
            Configurar{' '}
            <ArrowRight size={16} className="ml-2 group-hover:translate-x-1 transition-transform" />
          </div>
        ) : (
          <div className="text-red-400 text-xs font-bold mt-auto flex items-center gap-1">
            ⚠️ Requiere Piscina Previa
          </div>
        )}
      </button>

      {/* EXTERIOR */}
      <button
        onClick={() => onSelect('exterior')}
        disabled={!hasPool}
        className={`bg-white p-6 rounded-xl shadow-soft border-2 border-transparent text-left group transition-all h-full flex flex-col ${
          !hasPool ? 'opacity-50 cursor-not-allowed grayscale' : 'hover:border-orange-500'
        }`}
      >
        <div className="flex justify-between items-start mb-4">
          <div className="p-3 bg-orange-50 rounded-lg text-orange-600 group-hover:bg-orange-100 transition-colors">
            <Shield size={28} />
          </div>
          <span className="bg-orange-50 text-orange-700 text-xs font-bold px-2 py-1 rounded border border-orange-100">
            Obra Exterior
          </span>
        </div>
        <h3 className="font-bold text-lg text-navy mb-2">Escalera Exterior</h3>
        <p className="text-sm text-gray-500 mb-6 flex-1">
          Vaso secundario adosado al exterior. Ideal para terrenos complejos.
        </p>
        {hasPool ? (
          <div className="flex items-center text-orange-600 font-bold text-sm mt-auto">
            Configurar{' '}
            <ArrowRight size={16} className="ml-2 group-hover:translate-x-1 transition-transform" />
          </div>
        ) : (
          <div className="text-red-400 text-xs font-bold mt-auto flex items-center gap-1">
            ⚠️ Requiere Piscina Previa
          </div>
        )}
      </button>
    </div>
  );
};

export default StairSelector;
