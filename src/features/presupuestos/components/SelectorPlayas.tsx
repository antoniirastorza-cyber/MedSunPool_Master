import React, { useState } from 'react';
import { usePresupuestos } from '../context/PresupuestosContext';
import { Playa, TipoPlaya } from '../types/presupuestos';
import { calcularCostePlaya } from '../services/presupuestosService';

const PRECIOS_PLAYA: Record<TipoPlaya, number> = {
  progresiva: 120, // precio ejemplo m2
  tumbona: 150,
  interactiva: 200,
};

const SelectorPlayas: React.FC = () => {
  const { currentPresupuesto, addPlaya, removePlaya, nextStep, prevStep } = usePresupuestos();
  const playas = currentPresupuesto.playas || [];

  const [newPlaya, setNewPlaya] = useState<Partial<Playa>>({ tipo: 'progresiva', superficie: 0 });

  const handleAdd = () => {
    if (!newPlaya.tipo || !newPlaya.superficie || newPlaya.superficie <= 0) return;

    const precio = PRECIOS_PLAYA[newPlaya.tipo];
    const playa: Playa = {
      tipo: newPlaya.tipo,
      superficie: newPlaya.superficie,
      precioM2: precio,
      costeTotal: calcularCostePlaya(newPlaya.superficie, precio),
    };

    addPlaya(playa);
    setNewPlaya({ tipo: 'progresiva', superficie: 0 }); // Reset
  };

  return (
    <div className="max-w-4xl mx-auto">
      <h2 className="text-2xl font-bold text-gray-800 mb-2 text-center">Zonas de Playa / Relax</h2>
      <p className="text-gray-500 text-center mb-8">
        Añade zonas de baja profundidad o plataformas sumergidas.
      </p>

      {/* Formulario Añadir */}
      <div className="bg-gray-50 p-6 rounded-xl border border-gray-200 mb-8 flex flex-col md:flex-row gap-4 items-end">
        <div className="flex-1 w-full">
          <label className="block text-sm font-medium text-gray-700 mb-1">Tipo de Playa</label>
          <select
            className="w-full p-2 border border-gray-300 rounded-md"
            value={newPlaya.tipo}
            onChange={e => setNewPlaya({ ...newPlaya, tipo: e.target.value as TipoPlaya })}
          >
            <option value="progresiva">Entrada Progresiva (Rampa)</option>
            <option value="tumbona">Zona Tumbona (Plataforma)</option>
            <option value="interactiva">Playa Interactiva (Juegos)</option>
          </select>
        </div>
        <div className="w-full md:w-32">
          <label className="block text-sm font-medium text-gray-700 mb-1">Superficie (m²)</label>
          <input
            type="number"
            min="0"
            className="w-full p-2 border border-gray-300 rounded-md"
            value={newPlaya.superficie || ''}
            onChange={e => setNewPlaya({ ...newPlaya, superficie: parseFloat(e.target.value) })}
          />
        </div>
        <button
          onClick={handleAdd}
          className="w-full md:w-auto px-6 py-2 bg-green-600 text-white font-bold rounded-md hover:bg-green-700"
        >
          + Añadir
        </button>
      </div>

      {/* Lista de Playas */}
      {playas.length > 0 ? (
        <div className="space-y-3 mb-8">
          {playas.map((p, idx) => (
            <div
              key={idx}
              className="flex justify-between items-center bg-white p-4 rounded-lg shadow-sm border border-gray-100"
            >
              <div>
                <span className="font-bold text-gray-800 capitalize mr-2">
                  {p.tipo.replace('_', ' ')}
                </span>
                <span className="text-gray-500 text-sm">
                  ({p.superficie} m² x {p.precioM2}€)
                </span>
              </div>
              <div className="flex items-center gap-4">
                <span className="font-bold text-blue-900">{p.costeTotal}€</span>
                <button
                  onClick={() => removePlaya(idx)}
                  className="text-red-500 hover:text-red-700 text-sm font-medium"
                >
                  Eliminar
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-6 text-gray-400 italic bg-white rounded-lg border border-dashed border-gray-200 mb-8">
          No has añadido ninguna playa extra.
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
          Continuar →
        </button>
      </div>
    </div>
  );
};

export default SelectorPlayas;
