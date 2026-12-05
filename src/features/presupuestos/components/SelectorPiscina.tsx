import React, { useEffect, useState } from 'react';
import { usePresupuestos } from '../context/PresupuestosContext';
import { calcularMetrosPiscina } from '../services/presupuestosService';
import { Dimensiones } from '../types/presupuestos';
// Importamos tipos y servicios reales del proyecto
import { Box, Calculator, Settings } from 'lucide-react';
import { getPiscinas } from '../../../services/piscinasEstandarService';
import { PiscinaEstandar } from '../../../types';
import { normalizePoolDimensions } from '../utils/presupuestoAdapter';
import ConfiguradorPro from './configurador/ConfiguradorPro';
import PiscinaConfigurator from './configurador/PiscinaConfigurator';

const SelectorPiscina: React.FC = () => {
  const { currentPresupuesto, updatePiscina, nextStep, prevStep } = usePresupuestos();

  // "tipo" ahora maneja internamente 'estandar' | 'personalizada' (calc) | 'configurador' (3d)
  // Aunque para el presupuesto 'configurador' se guardará como 'personalizada'
  const [activeTab, setActiveTab] = useState<'estandar' | 'calculadora' | 'configurador'>(
    'estandar'
  );

  //Sincronizar tab inicial si ya había selección
  useEffect(() => {
    if (currentPresupuesto.piscina?.tipo === 'personalizada') {
      // Por defecto si es personalizada usamos la calculadora, salvo que queramos persistir qué herramienta se usó
      setActiveTab('calculadora');
    }
  }, [currentPresupuesto.piscina?.tipo]);

  // Estado para dimensiones locales
  const [dims, setDims] = useState<Dimensiones>(
    normalizePoolDimensions(
      currentPresupuesto.piscina?.dimensiones || {
        largo: 8,
        ancho: 4,
        profundidadMin: 1.2,
        profundidadMax: 1.6,
        profundidadMedia: 1.4,
      }
    )
  );
  const [selectedStandardShape, setSelectedStandardShape] = useState<string>(
    currentPresupuesto.piscina?.forma || 'rectangular'
  );

  // Estados para datos reales de Firestore
  const [piscinasReales, setPiscinasReales] = useState<PiscinaEstandar[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Cargar piscinas al montar si estamos en modo estándar
  useEffect(() => {
    const fetchPiscinas = async () => {
      setLoading(true);
      try {
        const data = await getPiscinas(true);
        setPiscinasReales(data);
      } catch (err) {
        console.error('Error cargando piscinas estándar', err);
        setError('No se pudieron cargar los modelos de piscina.');
      } finally {
        setLoading(false);
      }
    };

    fetchPiscinas();
  }, []);

  // Precalculamos métricas para mostrar al usuario en tiempo real
  const metricas = calcularMetrosPiscina(dims.largo, dims.ancho, dims.profundidadMedia);

  const handleStandardSelect = (pool: PiscinaEstandar) => {
    const normalized = normalizePoolDimensions({
      largo: Number(pool.largo),
      ancho: Number(pool.ancho),
      largo2: pool.largo2 ? Number(pool.largo2) : undefined,
      ancho2: pool.ancho2 ? Number(pool.ancho2) : undefined,
      profundidadMin: Number(pool.profundidadMin),
      profundidadMax: Number(pool.profundidadMax),
    });
    setDims(normalized);
    setSelectedStandardShape(pool.forma || 'rectangular');
    setError(null);
  };

  const validate = (): boolean => {
    if (dims.largo < 2 || dims.largo > 25) {
      setError('El largo debe estar entre 2 y 25 metros.');
      return false;
    }
    if (dims.ancho < 2 || dims.ancho > 15) {
      setError('El ancho debe estar entre 2 y 15 metros.');
      return false;
    }
    if (dims.profundidadMedia < 0.5 || dims.profundidadMedia > 3) {
      setError('La profundidad media debe estar entre 0.5 y 3 metros.');
      return false;
    }
    return true;
  };

  const handleSubmit = () => {
    if (!validate()) return;

    const normalized = normalizePoolDimensions(dims);
    // Guardamos siempre como personalizada si no es estándar
    const tipoFinal = activeTab === 'estandar' ? 'estandar' : 'personalizada';

    updatePiscina({
      tipo: tipoFinal,
      forma: selectedStandardShape || 'rectangular',
      dimensiones: normalized,
      metrosCuadrados: metricas.metrosCuadrados,
      superficieEspejo: Number((normalized.largo * normalized.ancho).toFixed(2)),
      metrosLineales: metricas.metrosLineales,
      volumen: metricas.volumen,
    });

    nextStep();
  };

  const handleConfigSave = (poolData: any) => {
    const normalized = normalizePoolDimensions(poolData.dimensiones);
    setDims(normalized);
    updatePiscina({
      ...currentPresupuesto.piscina,
      ...poolData,
      dimensiones: normalized,
      tipo: 'personalizada',
    });
    nextStep();
  };

  return (
    <div className="max-w-6xl mx-auto bg-white p-4 rounded-2xl shadow-sm">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Configuración de la Piscina</h2>

      {/* Tabs Superiores */}
      <div className="flex space-x-2 mb-8 bg-gray-100 p-1 rounded-xl w-fit">
        <button
          onClick={() => setActiveTab('estandar')}
          className={`px-4 py-2 rounded-lg font-medium transition-all flex items-center gap-2 ${
            activeTab === 'estandar'
              ? 'bg-white text-blue-600 shadow-sm'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          <Box size={18} />
          Medidas Estándar
        </button>
        <button
          onClick={() => setActiveTab('calculadora')}
          className={`px-4 py-2 rounded-lg font-medium transition-all flex items-center gap-2 ${
            activeTab === 'calculadora'
              ? 'bg-white text-blue-600 shadow-sm'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          <Calculator size={18} />
          Calculadora Pro
        </button>
        <button
          onClick={() => setActiveTab('configurador')}
          className={`px-4 py-2 rounded-lg font-medium transition-all flex items-center gap-2 ${
            activeTab === 'configurador'
              ? 'bg-white text-violet-600 shadow-sm ring-1 ring-violet-200'
              : 'text-gray-500 hover:text-violet-600'
          }`}
        >
          <Settings size={18} />
          Configurador 3D (Beta)
        </button>
      </div>

      {/* Contenido según tab */}
      <div className="mb-8 min-h-[400px]">
        {activeTab === 'estandar' &&
          (loading ? (
            <div className="flex justify-center items-center h-64 text-gray-500">
              Cargando modelos...
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {piscinasReales.map(pool => {
                const updatedProf = (Number(pool.profundidadMin) + Number(pool.profundidadMax)) / 2;
                const isSelected =
                  Number(pool.largo) === dims.largo &&
                  Number(pool.ancho) === dims.ancho &&
                  Math.abs(updatedProf - dims.profundidadMedia) < 0.1;

                return (
                  <button
                    key={pool.id}
                    onClick={() => handleStandardSelect(pool)}
                    className={`p-4 rounded-lg border-2 text-left transition-all relative ${
                      isSelected
                        ? 'border-blue-500 bg-blue-50 ring-1 ring-blue-500'
                        : 'border-white bg-gray-50 hover:border-gray-300 shadow-sm'
                    }`}
                  >
                    <div className="font-bold text-gray-800 mb-1">{pool.nombre}</div>
                    <div className="text-sm text-gray-600">
                      <span className="font-semibold">
                        {pool.largo} x {pool.ancho} m
                      </span>
                    </div>
                    {isSelected && <div className="absolute top-2 right-2 text-blue-500">✔</div>}
                  </button>
                );
              })}
            </div>
          ))}

        {activeTab === 'calculadora' && (
          <div className="animate-fade-in">
            <PiscinaConfigurator
              initialData={{
                forma: currentPresupuesto.piscina?.forma,
                dimensiones: dims,
              }}
              recubrimiento={currentPresupuesto.recubrimiento}
              impermeabilizacion={currentPresupuesto.impermeabilizacion}
              coronacion={currentPresupuesto.coronacion}
              escalera={currentPresupuesto.escalera}
              onSave={handleConfigSave}
            />
          </div>
        )}

        {activeTab === 'configurador' && (
          <div className="animate-fade-in border-4 border-violet-100 rounded-xl p-2">
            <ConfiguradorPro
              initialData={{
                forma: currentPresupuesto.piscina?.forma,
                dimensiones: dims,
              }}
              recubrimiento={currentPresupuesto.recubrimiento}
              impermeabilizacion={currentPresupuesto.impermeabilizacion}
              coronacion={currentPresupuesto.coronacion}
              escalera={currentPresupuesto.escalera}
              onSave={handleConfigSave}
            />
          </div>
        )}
      </div>

      {/* Resumen Tiempo Real (Solo visible en Estándar o Calculadora si queremos, o siempre) */}
      {/* En configurador ya tenemos métricas visuales, pero mantenemos resumen abajo para coherencia */}
      <div className="grid grid-cols-3 gap-4 mb-8 text-center border-t border-gray-100 pt-6">
        <div className="bg-blue-50 p-4 rounded-lg">
          <p className="text-xs text-blue-500 uppercase font-bold tracking-wider">Superficie</p>
          <p className="text-2xl font-bold text-gray-800">{metricas.metrosCuadrados} m²</p>
        </div>
        <div className="bg-blue-50 p-4 rounded-lg">
          <p className="text-xs text-blue-500 uppercase font-bold tracking-wider">Perímetro</p>
          <p className="text-2xl font-bold text-gray-800">{metricas.metrosLineales} m</p>
        </div>
        <div className="bg-blue-50 p-4 rounded-lg">
          <p className="text-xs text-blue-500 uppercase font-bold tracking-wider">Volumen</p>
          <p className="text-2xl font-bold text-gray-800">{metricas.volumen} m³</p>
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 text-red-600 rounded-lg border border-red-200">
          ⚠️ {error}
        </div>
      )}

      {/* Navegación */}
      <div className="flex justify-between pt-6 border-t border-gray-100">
        <button
          onClick={prevStep}
          className="px-6 py-2 text-gray-600 hover:text-gray-900 font-medium"
        >
          ← Atrás
        </button>
        {activeTab === 'estandar' && (
          <button
            onClick={handleSubmit}
            className="px-8 py-2 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700 shadow-md transition-all hover:shadow-lg"
          >
            Siguiente Paso →
          </button>
        )}
      </div>
    </div>
  );
};
export default SelectorPiscina;
