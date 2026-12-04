import React, { useEffect, useState } from 'react';
import { usePresupuestos } from '../context/PresupuestosContext';
import { getRecubrimientos } from '../../../services/materialesService';
import { Material } from '../types/presupuestos';

const SelectorRecubrimientos: React.FC = () => {
  const { currentPresupuesto, updateRecubrimiento, nextStep, prevStep } = usePresupuestos();
  const selectedId = currentPresupuesto.recubrimiento?.id;
  const superficie = currentPresupuesto.piscina?.metrosCuadrados || 0;

  const [items, setItems] = useState<Material[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchItems = async () => {
      try {
        const data = await getRecubrimientos(true); // onlyVisible = true
        // Mapear al tipo Material que usa el presupuesto
        const mapped: Material[] = data.map(d => ({
          id: d.id || '',
          nombre: d.nombre,
          tipo: d.material || 'recubrimiento',
          precio: d.precioM2 || 0,
          color: '#e0e0e0', // Fallback si no hay imagen
          imagenUrl: d.imagenes?.[0]?.url,
        }));
        setItems(mapped);
      } catch (error) {
        console.error('Error cargando recubrimientos:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchItems();
  }, []);

  const handleSelect = (mat: Material) => {
    updateRecubrimiento(mat);
  };

  return (
    <div className="max-w-6xl mx-auto">
      <h2 className="text-2xl font-bold text-gray-800 mb-2 text-center">
        Material del Vaso (Recubrimiento)
      </h2>
      <p className="text-gray-500 text-center mb-8">
        Calculado sobre <strong>{superficie} m²</strong> de superficie.
      </p>

      {loading ? (
        <div className="text-center py-12">
          <p className="text-gray-500">Cargando catálogo...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {items.map(mat => (
            <button
              key={mat.id}
              onClick={() => handleSelect(mat)}
              className={`
                relative flex flex-col rounded-xl overflow-hidden border-2 transition-all group
                ${selectedId === mat.id ? 'border-blue-500 shadow-lg scale-105' : 'border-gray-100 hover:border-gray-300 shadow-sm'}
              `}
            >
              {/* Imagen o Color */}
              <div className="h-40 w-full bg-gray-100 relative">
                {mat.imagenUrl ? (
                  <img
                    src={mat.imagenUrl}
                    alt={mat.nombre}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-300 bg-gray-50">
                    No img
                  </div>
                )}
              </div>

              <div className="p-4 bg-white flex-1 flex flex-col w-full text-left">
                <h3 className="font-bold text-gray-800 mb-1">{mat.nombre}</h3>
                <p className="text-xs text-blue-600 font-semibold mb-2 capitalize">{mat.tipo}</p>

                <div className="mt-auto pt-3 border-t border-gray-100 flex justify-between items-center text-sm">
                  <span className="text-gray-500">{mat.precio}€/m²</span>
                  <span className="font-bold text-gray-900">
                    {Math.round(mat.precio * superficie)}€
                  </span>
                </div>
              </div>

              {selectedId === mat.id && (
                <div className="absolute top-2 right-2 bg-blue-500 text-white rounded-full p-1 shadow-md">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-4 w-4"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path
                      fillRule="evenodd"
                      d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                      clipRule="evenodd"
                    />
                  </svg>
                </div>
              )}
            </button>
          ))}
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
          disabled={!selectedId}
          className={`px-8 py-2 rounded-lg font-bold shadow-md transition-all ${
            selectedId
              ? 'bg-blue-600 text-white hover:bg-blue-700'
              : 'bg-gray-300 text-gray-500 cursor-not-allowed'
          }`}
        >
          Siguiente Paso →
        </button>
      </div>
    </div>
  );
};

export default SelectorRecubrimientos;
