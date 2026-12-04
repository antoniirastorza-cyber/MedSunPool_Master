import React from 'react';
import { usePresupuestos } from '../context/PresupuestosContext';
import { TipoCubierta } from '../types/presupuestos';

const opcionesCubierta: { type: TipoCubierta; label: string; desc: string; icon: string }[] = [
  {
    type: 'manual',
    label: 'Manual (Manta Térmica)',
    desc: 'Económica, conserva calor y evita evaporación.',
    icon: '🤲',
  },
  {
    type: 'motorizada',
    label: 'Motorizada (Lamas)',
    desc: 'Seguridad y estética. Control remoto incluido.',
    icon: '⚙️',
  },
  {
    type: 'ninguna',
    label: 'Sin Cubierta',
    desc: 'Solo la piscina, sin protección extra.',
    icon: '☀️',
  },
];

const SelectorCubierta: React.FC = () => {
  const { currentPresupuesto, updateCubierta, nextStep, prevStep } = usePresupuestos();
  const selectedType = currentPresupuesto.cubierta?.tipo;

  const handleSelect = (tipo: TipoCubierta) => {
    updateCubierta({
      tipo,
      // Si fuese motorizada, preguntaríamos si lleva cajaAlojamiento, etc.
      cajaAlojamiento: tipo === 'motorizada' ? false : undefined,
    });
    nextStep();
  };

  return (
    <div className="max-w-4xl mx-auto">
      <h2 className="text-2xl font-bold text-gray-800 mb-6 text-center">
        ¿Quieres añadir una Cubierta?
      </h2>

      <div className="space-y-4">
        {opcionesCubierta.map(opc => (
          <button
            key={opc.type}
            onClick={() => handleSelect(opc.type)}
            className={`
              w-full flex items-center p-6 rounded-xl border-2 transition-all text-left group
              ${
                selectedType === opc.type
                  ? 'border-blue-500 bg-blue-50 shadow-md ring-1 ring-blue-500'
                  : 'border-white bg-white hover:border-gray-300 shadow-sm'
              }
            `}
          >
            <div
              className={`
              w-16 h-16 rounded-full flex items-center justify-center text-3xl mr-6 flex-shrink-0
              ${selectedType === opc.type ? 'bg-blue-200' : 'bg-gray-100 group-hover:bg-gray-200'}
            `}
            >
              {opc.icon}
            </div>
            <div>
              <h3
                className={`text-lg font-bold ${selectedType === opc.type ? 'text-blue-900' : 'text-gray-800'}`}
              >
                {opc.label}
              </h3>
              <p className="text-gray-500">{opc.desc}</p>
            </div>
          </button>
        ))}
      </div>

      <div className="flex justify-start mt-8">
        <button
          onClick={prevStep}
          className="px-6 py-2 text-gray-600 hover:text-gray-900 font-medium"
        >
          ← Atrás
        </button>
      </div>
    </div>
  );
};

export default SelectorCubierta;
