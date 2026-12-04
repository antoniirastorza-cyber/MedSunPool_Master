import React, { useCallback, useEffect, useState } from 'react';
import { getPlayas } from '../../playas/services/playasService';
import { Playa as PlayaCatalogo } from '../../../types/playas';
import { usePresupuestos } from '../context/PresupuestosContext';
import { calcularCostePlaya } from '../services/presupuestosService';
import { Playa } from '../types/presupuestos';

const isPermissionDeniedError = (err: unknown): boolean => {
  const code = (err as { code?: string })?.code || '';
  const message = (err as { message?: string })?.message || '';
  return code === 'permission-denied' || message.toLowerCase().includes('permission');
};

const SelectorPlayas: React.FC = () => {
  const { currentPresupuesto, addPlaya, removePlaya, nextStep, prevStep } = usePresupuestos();
  const playas = currentPresupuesto.playas || [];

  const [catalogo, setCatalogo] = useState<PlayaCatalogo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedPlayaId, setSelectedPlayaId] = useState<string>('');
  const [superficie, setSuperficie] = useState<string>('');

  const loadPlayas = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getPlayas();
      const activas = data.filter(p => p.activo !== false);
      setCatalogo(activas);
      if (activas.length > 0) {
        setSelectedPlayaId(prev => prev || activas[0].id || '');
      }
    } catch (err) {
      console.error('Error cargando playas de Firestore:', err);
      if (isPermissionDeniedError(err)) {
        setError(
          'Permiso denegado (permission-denied) al leer la colección "playas" en Firestore.'
        );
      } else {
        setError('No se pudo cargar el catálogo de playas desde Firestore.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPlayas();
  }, [loadPlayas]);

  const selectedCatalogItem = catalogo.find(p => p.id === selectedPlayaId);

  const handleAdd = () => {
    const sup = parseFloat(superficie);
    if (!selectedCatalogItem || !Number.isFinite(sup) || sup <= 0) return;

    const precioM2 = Number(selectedCatalogItem.precio_m2 || 0);
    const playa: Playa = {
      id: selectedCatalogItem.id,
      nombre: selectedCatalogItem.nombre,
      tipo: selectedCatalogItem.tipo,
      superficie: sup,
      precioM2,
      costeTotal: calcularCostePlaya(sup, precioM2),
    };

    addPlaya(playa);
    setSuperficie('');
  };

  return (
    <div className="max-w-4xl mx-auto">
      <h2 className="text-2xl font-bold text-gray-800 mb-2 text-center">Zonas de Playa / Relax</h2>
      <p className="text-gray-500 text-center mb-8">
        Añade zonas de baja profundidad o plataformas sumergidas desde el catálogo.
      </p>

      {loading ? (
        <div className="bg-white p-8 rounded-xl border border-gray-200 text-center text-gray-500 mb-8">
          Cargando catálogo real de playas...
        </div>
      ) : error ? (
        <div className="bg-red-50 border border-red-200 text-red-700 p-6 rounded-xl mb-8 flex flex-col sm:flex-row justify-between items-center gap-4">
          <p className="text-sm font-medium">{error}</p>
          <button
            onClick={loadPlayas}
            className="px-4 py-2 bg-red-600 text-white text-sm font-bold rounded-lg hover:bg-red-700 shrink-0"
          >
            Reintentar
          </button>
        </div>
      ) : catalogo.length === 0 ? (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 p-6 rounded-xl mb-8 text-center">
          No hay playas activas disponibles en Firestore en este momento. Puedes continuar al
          siguiente paso.
        </div>
      ) : (
        <div className="bg-gray-50 p-6 rounded-xl border border-gray-200 mb-8 flex flex-col md:flex-row gap-4 items-end">
          <div className="flex-1 w-full">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Modelo de Playa
            </label>
            <select
              className="w-full p-2.5 border border-gray-300 rounded-md bg-white"
              value={selectedPlayaId}
              onChange={e => setSelectedPlayaId(e.target.value)}
            >
              {catalogo.map(item => (
                <option key={item.id} value={item.id}>
                  {item.nombre} ({item.tipo}) — {Number(item.precio_m2 || 0).toFixed(2)}€/m²
                </option>
              ))}
            </select>
            {selectedCatalogItem?.descripcion && (
              <p className="text-xs text-gray-500 mt-1">{selectedCatalogItem.descripcion}</p>
            )}
          </div>
          <div className="w-full md:w-36">
            <label className="block text-sm font-medium text-gray-700 mb-1">Superficie (m²)</label>
            <input
              type="number"
              min="0.5"
              step="0.5"
              placeholder="Ej: 6"
              className="w-full p-2.5 border border-gray-300 rounded-md bg-white"
              value={superficie}
              onChange={e => setSuperficie(e.target.value)}
            />
          </div>
          <button
            onClick={handleAdd}
            disabled={!selectedCatalogItem || !(parseFloat(superficie) > 0)}
            className="w-full md:w-auto px-6 py-2.5 bg-green-600 text-white font-bold rounded-md hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed"
          >
            + Añadir
          </button>
        </div>
      )}

      {/* Lista de Playas añadidas */}
      {playas.length > 0 ? (
        <div className="space-y-3 mb-8">
          {playas.map((p, idx) => (
            <div
              key={`${p.id || p.tipo}-${idx}`}
              className="flex justify-between items-center bg-white p-4 rounded-lg shadow-sm border border-gray-100"
            >
              <div>
                <span className="font-bold text-gray-800 mr-2">
                  {p.nombre || p.tipo.replace('_', ' ')}
                </span>
                <span className="text-gray-500 text-sm">
                  ({p.superficie} m² × {p.precioM2.toFixed(2)}€/m²)
                </span>
              </div>
              <div className="flex items-center gap-4">
                <span className="font-bold text-blue-900">{p.costeTotal.toFixed(2)}€</span>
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
