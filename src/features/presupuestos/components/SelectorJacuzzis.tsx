import React, { useCallback, useEffect, useState } from 'react';
import { getJacuzzis } from '../../jacuzzis/services/jacuzzisService';
import { Jacuzzi as JacuzziCatalogo } from '../../../types/jacuzzis';
import { usePresupuestos } from '../context/PresupuestosContext';
import { Jacuzzi } from '../types/presupuestos';

const isPermissionDeniedError = (err: unknown): boolean => {
  const code = (err as { code?: string })?.code || '';
  const message = (err as { message?: string })?.message || '';
  return code === 'permission-denied' || message.toLowerCase().includes('permission');
};

const SelectorJacuzzis: React.FC = () => {
  const { currentPresupuesto, addJacuzzi, removeJacuzzi, nextStep, prevStep } = usePresupuestos();
  const jacuzzis = currentPresupuesto.jacuzzis || [];

  const [catalogo, setCatalogo] = useState<JacuzziCatalogo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadJacuzzis = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getJacuzzis();
      setCatalogo(data.filter(j => j.activo !== false));
    } catch (err) {
      console.error('Error cargando jacuzzis de Firestore:', err);
      if (isPermissionDeniedError(err)) {
        setError(
          'Permiso denegado (permission-denied) al leer la colección "jacuzzis" en Firestore.'
        );
      } else {
        setError('No se pudo cargar el catálogo de jacuzzis desde Firestore.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadJacuzzis();
  }, [loadJacuzzis]);

  const handleAdd = (opcion: JacuzziCatalogo) => {
    const nuevo: Jacuzzi = {
      id: opcion.id,
      tipo: opcion.tipo,
      nombre: opcion.nombre,
      personas: opcion.personas,
      precio: Number(opcion.precio_unidad || 0),
    };
    addJacuzzi(nuevo);
  };

  return (
    <div className="max-w-4xl mx-auto">
      <h2 className="text-2xl font-bold text-gray-800 mb-2 text-center">Wellness & Jacuzzi</h2>
      <p className="text-gray-500 text-center mb-8">
        Elementos de hidromasaje y relax disponibles en catálogo.
      </p>

      {loading ? (
        <div className="bg-white p-8 rounded-xl border border-gray-200 text-center text-gray-500 mb-8">
          Cargando catálogo real de jacuzzis...
        </div>
      ) : error ? (
        <div className="bg-red-50 border border-red-200 text-red-700 p-6 rounded-xl mb-8 flex flex-col sm:flex-row justify-between items-center gap-4">
          <p className="text-sm font-medium">{error}</p>
          <button
            onClick={loadJacuzzis}
            className="px-4 py-2 bg-red-600 text-white text-sm font-bold rounded-lg hover:bg-red-700 shrink-0"
          >
            Reintentar
          </button>
        </div>
      ) : catalogo.length === 0 ? (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 p-6 rounded-xl mb-8 text-center">
          No hay jacuzzis activos disponibles en Firestore en este momento. Puedes continuar al
          carrito final.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          {catalogo.map(opc => (
            <button
              key={opc.id || opc.nombre}
              onClick={() => handleAdd(opc)}
              className="flex flex-col items-center p-5 bg-white border border-gray-200 rounded-xl hover:border-blue-400 hover:shadow-md transition-all text-center"
            >
              {opc.imagen_url ? (
                <img
                  src={opc.imagen_url}
                  alt={opc.nombre}
                  className="w-full h-32 object-cover rounded-lg mb-3"
                />
              ) : (
                <div className="w-full h-24 bg-blue-50 rounded-lg flex items-center justify-center text-3xl mb-3">
                  🛁
                </div>
              )}
              <span className="font-bold text-gray-800">{opc.nombre}</span>
              <span className="text-xs text-gray-500 capitalize mt-0.5">
                {opc.tipo} • {opc.personas} plazas
              </span>
              {opc.descripcion && (
                <p className="text-xs text-gray-400 mt-2 line-clamp-2">{opc.descripcion}</p>
              )}
              <span className="text-blue-600 font-bold mt-2">
                +{Number(opc.precio_unidad || 0).toFixed(2)}€
              </span>
              <span className="text-xs text-gray-400 mt-2 bg-gray-50 px-2 py-1 rounded">
                Click para añadir
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Lista seleccionados */}
      {jacuzzis.length > 0 && (
        <div className="bg-blue-50 p-6 rounded-xl border border-blue-100 mb-8">
          <h3 className="font-bold text-blue-900 mb-4">Elementos Añadidos ({jacuzzis.length})</h3>
          <div className="space-y-2">
            {jacuzzis.map((j, idx) => (
              <div
                key={`${j.id || j.nombre}-${idx}`}
                className="flex justify-between items-center bg-white p-3 rounded shadow-sm"
              >
                <div>
                  <span className="text-gray-800 font-medium">{j.nombre}</span>
                  {j.personas && (
                    <span className="text-xs text-gray-400 ml-2">({j.personas} plazas)</span>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-semibold">{j.precio.toFixed(2)}€</span>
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
