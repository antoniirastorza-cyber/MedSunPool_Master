import React, { useEffect, useState } from 'react';
import Pool3DUnifiedViewer from '../../../components/visualization/Pool3DUnifiedViewer';
import { usePresupuestos } from '../context/PresupuestosContext';
import { getCoronaciones } from '../../../services/materialesService';
import { Material } from '../types/presupuestos';

const SelectorCoronaciones: React.FC = () => {
  const { currentPresupuesto, updateCoronacion, nextStep, prevStep } = usePresupuestos();
  const selectedId = currentPresupuesto.coronacion?.id;
  const perimetro = currentPresupuesto.piscina?.metrosLineales || 0;

  const [items, setItems] = useState<Material[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchItems = async () => {
      try {
        const data = await getCoronaciones(true); // onlyVisible
        const mapped: Material[] = data.map(d => ({
          id: d.id || '',
          nombre: d.nombre,
          tipo: d.material || 'piedra',
          precio: d.precioML || 0,
          color: '#e0e0e0',
          imagenUrl: d.imagenes?.[0]?.url,
        }));
        setItems(mapped);
      } catch (error) {
        console.error('Error cargando coronaciones:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchItems();
  }, []);

  const handleSelect = (mat: Material) => {
    updateCoronacion(mat);
  };

  return (
    <div className="max-w-6xl mx-auto">
      <h2 className="text-2xl font-bold text-gray-800 mb-2 text-center">Borde / Coronación</h2>
      <p className="text-gray-500 text-center mb-6">
        Calculado sobre <strong>{perimetro} m lineales</strong> de perímetro.
      </p>

      {currentPresupuesto.piscina && (
        <div className="h-[250px] rounded-2xl overflow-hidden border border-slate-200 shadow-sm bg-slate-50 mb-8">
          <Pool3DUnifiedViewer
            shape={currentPresupuesto.piscina.forma}
            dims={currentPresupuesto.piscina.dimensiones}
            recubrimiento={currentPresupuesto.recubrimiento}
            impermeabilizacion={currentPresupuesto.impermeabilizacion}
            coronacion={currentPresupuesto.coronacion}
            escalera={currentPresupuesto.escalera}
            compact
          />
        </div>
      )}

      {loading ? (
        <div className="text-center py-12">
          <p className="text-gray-500">Cargando catálogo...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {items.map(mat => (
            <button
              key={mat.id}
              onClick={() => handleSelect(mat)}
              className={`
                relative flex flex-col rounded-xl overflow-hidden border-2 transition-all group p-4
                ${selectedId === mat.id ? 'border-blue-500 bg-blue-50 ring-1 ring-blue-500' : 'border-gray-200 bg-white hover:border-blue-300'}
              `}
            >
              <div className="flex items-center space-x-4 mb-4">
                <div className="w-16 h-16 rounded-lg border border-gray-200 shadow-sm overflow-hidden flex-shrink-0 bg-gray-100">
                  {mat.imagenUrl ? (
                    <img
                      src={mat.imagenUrl}
                      alt={mat.nombre}
                      className="w-full h-full object-cover"
                    />
                  ) : null}
                </div>
                <div className="text-left">
                  <h3 className="font-bold text-gray-800 leading-tight">{mat.nombre}</h3>
                  <p className="text-xs text-gray-500 mt-1">{mat.precio}€/ml</p>
                </div>
              </div>

              <div className="mt-auto text-right font-bold text-xl text-blue-900">
                {Math.round(mat.precio * perimetro)}€
              </div>

              {selectedId === mat.id && (
                <div className="absolute top-2 right-2 text-blue-500 font-bold">✓</div>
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

export default SelectorCoronaciones;
