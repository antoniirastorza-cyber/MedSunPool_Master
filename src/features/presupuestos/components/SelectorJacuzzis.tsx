import React from 'react';
import { usePresupuestos } from '../context/PresupuestosContext';
import { Jacuzzi, TipoJacuzzi } from '../types/presupuestos';

const OPCIONES_JACUZZI: { tipo: TipoJacuzzi; label: string; precio: number; icon: string }[] = [
  { tipo: 'burbuja', label: 'Jacuzzi Burbujas', precio: 2500, icon: '🛁' },
  { tipo: 'chorros', label: 'Hidromasaje Chorros', precio: 3200, icon: '🚿' },
  { tipo: 'cascada', label: 'Cascada Spa', precio: 1800, icon: '🌊' },
];

const SelectorJacuzzis: React.FC = () => {
  const { currentPresupuesto, addJacuzzi, removeJacuzzi, nextStep, prevStep } = usePresupuestos();
  const jacuzzis = currentPresupuesto.jacuzzis || [];

  const handleAdd = (opcion: (typeof OPCIONES_JACUZZI)[0]) => {
    const nuevo: Jacuzzi = {
      tipo: opcion.tipo,
      nombre: opcion.label,
      precio: opcion.precio,
    };
    addJacuzzi(nuevo);
  };

  return (
    <div className="max-w-4xl mx-auto">
      <h2 className="text-2xl font-bold text-gray-800 mb-2 text-center">Wellness & Jacuzzi</h2>
      <p className="text-gray-500 text-center mb-8">Elementos de hidromasaje y relax.</p>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        {OPCIONES_JACUZZI.map(opc => (
          <button
            key={opc.tipo}
            onClick={() => handleAdd(opc)}
            className="flex flex-col items-center p-6 bg-white border border-gray-200 rounded-xl hover:border-blue-400 hover:shadow-md transition-all"
          >
            <span className="text-4xl mb-3">{opc.icon}</span>
            <span className="font-bold text-gray-800">{opc.label}</span>
            <span className="text-blue-600 font-medium mt-1">+{opc.precio}€</span>
            <span className="text-xs text-gray-400 mt-2 bg-gray-50 px-2 py-1 rounded">
              Click para añadir
            </span>
          </button>
        ))}
      </div>

      {/* Lista seleccionados */}
      {jacuzzis.length > 0 && (
        <div className="bg-blue-50 p-6 rounded-xl border border-blue-100 mb-8">
          <h3 className="font-bold text-blue-900 mb-4">Elementos Añadidos ({jacuzzis.length})</h3>
          <div className="space-y-2">
            {jacuzzis.map((j, idx) => (
              <div
                key={idx}
                className="flex justify-between items-center bg-white p-3 rounded shadow-sm"
              >
                <span className="text-gray-700">{j.nombre}</span>
                <div className="flex items-center gap-3">
                  <span className="font-semibold">{j.precio}€</span>
                  <button
                    onClick={() => removeJacuzzi(idx)}
                    className="text-red-400 hover:text-red-600"
                  >
                    ✕
                  </button>
                </div>
              </div>
            ))}
          </div>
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
          className="px-8 py-2 bg-blue-600 text-white rounded-lg font-bold shadow-md hover:bg-blue-700"
        >
          Ir al Carrito Final →
        </button>
      </div>
    </div>
  );
};

export default SelectorJacuzzis;
