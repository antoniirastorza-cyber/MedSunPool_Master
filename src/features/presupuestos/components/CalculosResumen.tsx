import React from 'react';
import { usePresupuestos } from '../context/PresupuestosContext';

const CalculosResumen: React.FC = () => {
  const { currentPresupuesto, nextStep, prevStep } = usePresupuestos();
  const { piscina, escalera, cubierta } = currentPresupuesto;

  if (!piscina) return null;

  return (
    <div className="max-w-4xl mx-auto">
      <h2 className="text-2xl font-bold text-gray-800 mb-6 text-center">Resumen de Estructura</h2>

      <div className="bg-white rounded-2xl shadow-lg overflow-hidden border border-gray-100">
        {/* Encabezado Piscina */}
        <div className="bg-blue-600 p-6 text-white">
          <h3 className="text-xl font-bold flex items-center">
            🏊‍♂️ Piscina {piscina.tipo === 'estandar' ? 'Estándar' : 'Personalizada'}
          </h3>
          <p className="opacity-90 mt-1">
            {piscina.dimensiones.largo}m x {piscina.dimensiones.ancho}m (Prof:{' '}
            {piscina.dimensiones.profundidadMedia}m)
          </p>
        </div>

        <div className="p-8 grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Métricas Calculadas */}
          <div className="space-y-6">
            <h4 className="text-sm font-bold text-gray-400 uppercase tracking-wider">
              Métricas Técnicas
            </h4>

            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div>
                <p className="text-gray-500 text-sm">Superficie Total (Vaso)</p>
                <p className="text-2xl font-bold text-gray-800">{piscina.metrosCuadrados} m²</p>
              </div>
              <div className="text-2xl">📐</div>
            </div>

            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div>
                <p className="text-gray-500 text-sm">Perímetro (Coronación)</p>
                <p className="text-2xl font-bold text-gray-800">{piscina.metrosLineales} m</p>
              </div>
              <div className="text-2xl">🔁</div>
            </div>

            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div>
                <p className="text-gray-500 text-sm">Volumen de Agua</p>
                <p className="text-2xl font-bold text-gray-800">{piscina.volumen} m³</p>
              </div>
              <div className="text-2xl">💧</div>
            </div>
          </div>

          {/* Selección Actual */}
          <div className="space-y-6">
            <h4 className="text-sm font-bold text-gray-400 uppercase tracking-wider">
              Configuración Elegida
            </h4>

            <ul className="space-y-4">
              <li className="flex items-start">
                <span className="text-blue-500 mr-2">✓</span>
                <div>
                  <span className="font-semibold text-gray-700">Forma:</span>
                  <p className="text-gray-600 capitalize">{piscina.forma}</p>
                </div>
              </li>
              <li className="flex items-start">
                <span className="text-blue-500 mr-2">✓</span>
                <div>
                  <span className="font-semibold text-gray-700">Escalera:</span>
                  <p className="text-gray-600">
                    {escalera?.tipo.replace('_', ' ').toUpperCase() || 'NO SELECCIONADA'}
                  </p>
                </div>
              </li>
              <li className="flex items-start">
                <span className="text-blue-500 mr-2">✓</span>
                <div>
                  <span className="font-semibold text-gray-700">Cubierta:</span>
                  <p className="text-gray-600 capitalize">{cubierta?.tipo || 'Ninguna'}</p>
                </div>
              </li>
            </ul>

            <div className="mt-8 p-4 bg-yellow-50 text-yellow-800 text-sm rounded-lg border border-yellow-100">
              💡 Estos cálculos se usarán para determinar la cantidad de recubrimiento y coronación
              en el siguiente paso.
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="bg-gray-50 p-6 flex justify-between border-t border-gray-100">
          <button
            onClick={prevStep}
            className="px-6 py-2 text-gray-600 hover:text-gray-900 font-medium"
          >
            ← Volver a modificar
          </button>
          <button
            onClick={nextStep}
            className="px-8 py-2 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700 shadow-md"
          >
            Confirmar y Elegir Materiales →
          </button>
        </div>
      </div>
    </div>
  );
};

export default CalculosResumen;
