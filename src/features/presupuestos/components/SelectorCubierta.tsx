import React, { useCallback, useEffect, useState } from 'react';
import { CubiertaCatalogo, getCubiertas } from '../../../services/cubiertasService';
import { usePresupuestos } from '../context/PresupuestosContext';

const isPermissionDeniedError = (err: unknown): boolean => {
  const code = (err as { code?: string })?.code || '';
  const message = (err as { message?: string })?.message || '';
  return code === 'permission-denied' || message.toLowerCase().includes('permission');
};

const SelectorCubierta: React.FC = () => {
  const { currentPresupuesto, updateCubierta, nextStep, prevStep } = usePresupuestos();
  const selectedCubierta = currentPresupuesto.cubierta;

  const [cubiertas, setCubiertas] = useState<CubiertaCatalogo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const piscina = currentPresupuesto.piscina;
  const superficieEspejo =
    piscina?.superficieEspejo ||
    (piscina?.dimensiones
      ? Number(piscina.dimensiones.largo || 0) * Number(piscina.dimensiones.ancho || 0)
      : 0);

  const loadCubiertas = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getCubiertas(true);
      setCubiertas(data);
    } catch (err) {
      console.error('Error cargando cubiertas de Firestore:', err);
      if (isPermissionDeniedError(err)) {
        setError(
          'Permiso denegado (permission-denied) al leer la colección "cubiertas" en Firestore.'
        );
      } else {
        setError('No se pudo cargar el catálogo de cubiertas desde Firestore.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCubiertas();
  }, [loadCubiertas]);

  const computeCoverCost = (item: CubiertaCatalogo): number => {
    const unit = item.unidad.toLowerCase();
    if ((unit === 'm2' || unit === 'm²') && superficieEspejo > 0) {
      return Number((item.precio * superficieEspejo).toFixed(2));
    }
    return Number(item.precio.toFixed(2));
  };

  const handleSelectCatalogCover = (item: CubiertaCatalogo) => {
    const unit = item.unidad.toLowerCase();
    const isPorM2 = unit === 'm2' || unit === 'm²';
    updateCubierta({
      id: item.id,
      tipo: item.tipo || 'manual',
      nombre: item.nombre,
      modelo: item.nombre,
      precioUnitario: item.precio,
      unidad: item.unidad,
      superficieCalculada: isPorM2 ? superficieEspejo : undefined,
      costeTotal: computeCoverCost(item),
      cajaAlojamiento: item.tipo.toLowerCase().includes('motor'),
    });
    nextStep();
  };

  const handleSelectNone = () => {
    updateCubierta({
      tipo: 'ninguna',
      nombre: 'Sin Cubierta',
      costeTotal: 0,
    });
    nextStep();
  };

  return (
    <div className="max-w-4xl mx-auto">
      <h2 className="text-2xl font-bold text-gray-800 mb-2 text-center">
        ¿Quieres añadir una Cubierta?
      </h2>
      <p className="text-gray-500 text-center mb-6">
        Opciones de catálogo cargadas desde Firestore
        {superficieEspejo > 0 ? ` (espejo de agua: ${superficieEspejo.toFixed(2)} m²)` : ''}.
      </p>

      {loading ? (
        <div className="bg-white p-8 rounded-xl border border-gray-200 text-center text-gray-500 mb-6">
          Cargando catálogo real de cubiertas...
        </div>
      ) : error ? (
        <div className="bg-red-50 border border-red-200 text-red-700 p-6 rounded-xl mb-6 flex flex-col sm:flex-row justify-between items-center gap-4">
          <p className="text-sm font-medium">{error}</p>
          <button
            onClick={loadCubiertas}
            className="px-4 py-2 bg-red-600 text-white text-sm font-bold rounded-lg hover:bg-red-700 shrink-0"
          >
            Reintentar
          </button>
        </div>
      ) : cubiertas.length === 0 ? (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 p-6 rounded-xl mb-6 text-center">
          No hay cubiertas activas configuradas en Firestore en este momento.
        </div>
      ) : (
        <div className="space-y-4 mb-4">
          {cubiertas.map(item => {
            const isSelected = selectedCubierta?.id === item.id;
            const estimatedCost = computeCoverCost(item);
            const unit = item.unidad.toLowerCase();
            const isPorM2 = unit === 'm2' || unit === 'm²';

            return (
              <button
                key={item.id}
                onClick={() => handleSelectCatalogCover(item)}
                className={`
                  w-full flex items-center justify-between p-6 rounded-xl border-2 transition-all text-left group
                  ${
                    isSelected
                      ? 'border-blue-500 bg-blue-50 shadow-md ring-1 ring-blue-500'
                      : 'border-white bg-white hover:border-gray-300 shadow-sm'
                  }
                `}
              >
                <div className="flex items-center">
                  {item.imagenUrl ? (
                    <img
                      src={item.imagenUrl}
                      alt={item.nombre}
                      className="w-16 h-16 rounded-xl object-cover mr-6 flex-shrink-0 border border-gray-200"
                    />
                  ) : (
                    <div
                      className={`
                        w-16 h-16 rounded-full flex items-center justify-center text-2xl mr-6 flex-shrink-0
                        ${isSelected ? 'bg-blue-200' : 'bg-gray-100 group-hover:bg-gray-200'}
                      `}
                    >
                      🛡️
                    </div>
                  )}
                  <div>
                    <h3
                      className={`text-lg font-bold ${isSelected ? 'text-blue-900' : 'text-gray-800'}`}
                    >
                      {item.nombre}
                    </h3>
                    <p className="text-gray-500 text-sm">
                      {item.descripcion || `Cubierta tipo ${item.tipo}`}
                    </p>
                    <p className="text-xs text-gray-400 mt-1">
                      Tarifa: {item.precio.toFixed(2)}€/{item.unidad}
                    </p>
                  </div>
                </div>

                <div className="text-right ml-4 shrink-0">
                  <div className="text-lg font-bold text-blue-900">
                    {estimatedCost.toFixed(2)}€
                  </div>
                  {isPorM2 && superficieEspejo > 0 && (
                    <div className="text-xs text-gray-500">
                      ({superficieEspejo.toFixed(1)} m²)
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Opción de usuario: Sin Cubierta */}
      <button
        onClick={handleSelectNone}
        className={`
          w-full flex items-center justify-between p-6 rounded-xl border-2 transition-all text-left group
          ${
            selectedCubierta?.tipo === 'ninguna'
              ? 'border-blue-500 bg-blue-50 shadow-md ring-1 ring-blue-500'
              : 'border-white bg-white hover:border-gray-300 shadow-sm'
          }
        `}
      >
        <div className="flex items-center">
          <div
            className={`
              w-16 h-16 rounded-full flex items-center justify-center text-3xl mr-6 flex-shrink-0
              ${selectedCubierta?.tipo === 'ninguna' ? 'bg-blue-200' : 'bg-gray-100 group-hover:bg-gray-200'}
            `}
          >
            ☀️
          </div>
          <div>
            <h3
              className={`text-lg font-bold ${selectedCubierta?.tipo === 'ninguna' ? 'text-blue-900' : 'text-gray-800'}`}
            >
              Sin Cubierta
            </h3>
            <p className="text-gray-500 text-sm">Solo la piscina, sin protección extra.</p>
          </div>
        </div>
        <span className="font-bold text-gray-600">0.00€</span>
      </button>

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
