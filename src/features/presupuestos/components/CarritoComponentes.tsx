import React, { useEffect, useState } from 'react';
import { usePresupuestos } from '../context/PresupuestosContext';
import { getCatalogoComponentes } from '../services/presupuestosService';
import { ComponentePresupuesto } from '../types/presupuestos';

const CarritoComponentes: React.FC = () => {
  const { currentPresupuesto, addItem, removeItem, updateItemQuantity, nextStep, prevStep } =
    usePresupuestos();
  const cartItems = currentPresupuesto.items || [];

  const [catalogo, setCatalogo] = useState<ComponentePresupuesto[]>([]);
  const [loading, setLoading] = useState(true);

  // Carga asíncrona del catálogo real unificado
  useEffect(() => {
    const loadCatalog = async () => {
      setLoading(true);
      try {
        const data = await getCatalogoComponentes();
        setCatalogo(data);
      } catch (err) {
        console.error('Error loading catalog components', err);
      } finally {
        setLoading(false);
      }
    };
    loadCatalog();
  }, []);

  const cartTotal = cartItems.reduce((acc, item) => acc + item.precioUnitario * item.cantidad, 0);

  return (
    <div className="max-w-6xl mx-auto flex flex-col lg:flex-row gap-8">
      {/* Columna Izq: Catálogo */}
      <div className="flex-1">
        <h2 className="text-2xl font-bold text-gray-800 mb-6">Equipamiento Extra</h2>

        {loading ? (
          <div className="py-12 text-center text-gray-500">Cargando catálogo de extras...</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[600px] overflow-y-auto pr-2">
            {catalogo.length === 0 && <p>No hay extras disponibles.</p>}
            {catalogo.map(item => {
              const inCart = cartItems.find(i => i.id === item.id);
              return (
                <div
                  key={item.id}
                  className="bg-white p-4 rounded-xl border border-gray-100 hover:shadow-md transition-shadow"
                >
                  <div className="flex justify-between items-start mb-2">
                    <span className="text-xs font-bold text-blue-500 uppercase tracking-wide bg-blue-50 px-2 py-1 rounded">
                      {item.categoria}
                    </span>
                    <span className="font-bold text-gray-900">
                      {item.precioUnitario.toFixed(2)}€
                    </span>
                  </div>
                  <h3 className="font-medium text-gray-800 mb-4">{item.nombre}</h3>
                  {item.variante && <p className="text-xs text-gray-400 mb-2">{item.variante}</p>}

                  {inCart ? (
                    <div className="flex items-center justify-between bg-gray-50 rounded-lg p-2">
                      <button
                        onClick={() => updateItemQuantity(item.id, inCart.cantidad - 1)}
                        className="w-8 h-8 flex items-center justify-center bg-white rounded shadow text-gray-600 font-bold hover:bg-gray-100"
                      >
                        -
                      </button>
                      <span className="font-bold text-gray-800">{inCart.cantidad}</span>
                      <button
                        onClick={() => updateItemQuantity(item.id, inCart.cantidad + 1)}
                        className="w-8 h-8 flex items-center justify-center bg-white rounded shadow text-blue-600 font-bold hover:bg-blue-50"
                      >
                        +
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => addItem(item)}
                      className="w-full py-2 bg-white border-2 border-blue-600 text-blue-600 font-bold rounded-lg hover:bg-blue-600 hover:text-white transition-colors"
                    >
                      Añadir
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Columna Der: Resumen Carrito */}
      <div className="w-full lg:w-96">
        <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-100 sticky top-8">
          <h3 className="text-xl font-bold text-gray-800 mb-6 border-b pb-4">Resumen Extras</h3>

          {cartItems.length === 0 ? (
            <p className="text-gray-400 text-center py-8 italic">No has añadido extras aún.</p>
          ) : (
            <div className="space-y-4 mb-6 max-h-[400px] overflow-y-auto">
              {cartItems.map(item => (
                <div key={item.id} className="flex justify-between items-center text-sm">
                  <div className="flex-1">
                    <p className="font-medium text-gray-700">{item.nombre}</p>
                    <p className="text-gray-400">x{item.cantidad}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-gray-900">
                      {(item.precioUnitario * item.cantidad).toFixed(2)}€
                    </p>
                    <button
                      onClick={() => removeItem(item.id)}
                      className="text-xs text-red-400 hover:text-red-600 underline"
                    >
                      Quitar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="border-t pt-4 mt-auto">
            <div className="flex justify-between items-center mb-6">
              <span className="text-gray-600 font-medium">Subtotal Extras</span>
              <span className="text-2xl font-bold text-blue-600">{cartTotal.toFixed(2)}€</span>
            </div>

            <div className="flex justify-between gap-3">
              <button
                onClick={prevStep}
                className="flex-1 py-3 text-gray-600 font-medium bg-gray-100 rounded-xl hover:bg-gray-200"
              >
                Atrás
              </button>
              <button
                onClick={nextStep}
                className="flex-1 py-3 bg-blue-600 text-white font-bold rounded-xl shadow-lg hover:bg-blue-700 hover:shadow-xl transition-all"
              >
                Continuar
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CarritoComponentes;
