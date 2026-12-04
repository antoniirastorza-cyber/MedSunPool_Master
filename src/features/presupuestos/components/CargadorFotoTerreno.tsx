import React, { useState } from 'react';
import { usePresupuestos } from '../context/PresupuestosContext';
import { analizarTerrenoSimulado } from '../services/presupuestosService';

const CargadorFotoTerreno: React.FC = () => {
  const {
    currentPresupuesto,
    analisisTerreno,
    setAnalisisTerreno,
    setFotoTerrenoUrl,
    nextStep,
    prevStep,
  } = usePresupuestos();

  const [localPreview, setLocalPreview] = useState<string | null>(
    currentPresupuesto.fotoTerrenoUrl || null
  );
  const [loading, setLoading] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setLocalPreview(url);
      setFotoTerrenoUrl(url); // En real subiríamos a Firebase Storage aquí
      // Limpiamos análisis anterior si cambiamos foto
      setAnalisisTerreno(null);
    }
  };

  const handleAnalizar = async () => {
    if (!localPreview) return;
    setLoading(true);
    try {
      const resultado = await analizarTerrenoSimulado('temp_id', localPreview);
      setAnalisisTerreno(resultado);
    } catch (error) {
      console.error('Error analizando terreno', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <h2 className="text-2xl font-bold text-gray-800 mb-2 text-center">
        Análisis Inteligente del Terreno
      </h2>
      <p className="text-gray-500 text-center mb-8">
        Sube una foto del lugar y nuestra IA detectará posibles costes extra.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
        {/* Uploader / Preview */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200">
          <div
            className={`
                    w-full h-64 border-2 border-dashed rounded-xl flex flex-col items-center justify-center bg-gray-50 mb-4 overflow-hidden relative
                    ${!localPreview ? 'border-gray-300' : 'border-blue-500'}
                  `}
          >
            {localPreview ? (
              <img src={localPreview} alt="Terreno" className="w-full h-full object-cover" />
            ) : (
              <div className="text-center p-4">
                <span className="text-4xl mb-2 block">📸</span>
                <span className="text-gray-400 text-sm">
                  Arrastra tu foto o haz click para subir
                </span>
              </div>
            )}
            <input
              type="file"
              accept="image/*"
              className="absolute inset-0 opacity-0 cursor-pointer"
              onChange={handleFileChange}
            />
          </div>

          <div className="flex gap-4">
            <button
              onClick={handleAnalizar}
              disabled={!localPreview || loading || !!analisisTerreno}
              className={`
                         flex-1 py-3 rounded-xl font-bold transition-all flex justify-center items-center gap-2
                         ${!localPreview || !!analisisTerreno ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'bg-gradient-to-r from-purple-600 to-blue-600 text-white shadow-lg hover:shadow-xl'}
                       `}
            >
              {loading
                ? 'Analizando...'
                : analisisTerreno
                  ? '¡Análisis Completo!'
                  : '✨ Analizar con IA'}
            </button>
          </div>
        </div>

        {/* Resultados Análisis */}
        <div
          className={`transition-opacity duration-500 ${analisisTerreno ? 'opacity-100' : 'opacity-50 blur-sm'}`}
        >
          {analisisTerreno ? (
            <div className="bg-white p-6 rounded-2xl shadow-lg border border-purple-100">
              <div className="flex items-center gap-2 mb-4">
                <span className="text-xl">🤖</span>
                <h3 className="font-bold text-gray-800">Resultado del Análisis</h3>
              </div>

              <div className="space-y-4 text-sm">
                <div className="bg-blue-50 p-3 rounded-lg">
                  <span className="block text-xs font-bold text-blue-500 uppercase">
                    Observación
                  </span>
                  <p className="text-gray-700 mt-1">{analisisTerreno.observacionesIA}</p>
                </div>

                <div className="grid grid-cols-2 gap-2 text-center">
                  <div className="bg-gray-50 p-2 rounded">
                    <span className="block text-xs text-gray-400">Acceso</span>
                    <span
                      className={`font-bold capitalize ${analisisTerreno.accesoMaquinaria === 'malo' ? 'text-red-500' : 'text-green-600'}`}
                    >
                      {analisisTerreno.accesoMaquinaria}
                    </span>
                  </div>
                  <div className="bg-gray-50 p-2 rounded">
                    <span className="block text-xs text-gray-400">Suelo</span>
                    <span className="font-bold text-gray-700">
                      {analisisTerreno.tipoSueloEstimado}
                    </span>
                  </div>
                </div>

                <div>
                  <span className="font-bold text-gray-700 block mb-2">
                    Costes Extra Sugeridos:
                  </span>
                  <ul className="space-y-2">
                    {analisisTerreno.costesExtraSugeridos.map((c, i) => (
                      <li
                        key={i}
                        className="flex justify-between items-center bg-orange-50 p-2 rounded border border-orange-100"
                      >
                        <span className="text-orange-800">{c.concepto}</span>
                        <span className="font-bold text-orange-900">+{c.importe}€</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          ) : (
            <div className="h-full flex items-center justify-center text-gray-400 text-center p-8 bg-gray-50 rounded-2xl border border-dashed border-gray-200">
              <p>Sube una foto y pulsa Analizar para ver la magia.</p>
            </div>
          )}
        </div>
      </div>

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
          Continuar a Visualización →
        </button>
      </div>
    </div>
  );
};

export default CargadorFotoTerreno;
