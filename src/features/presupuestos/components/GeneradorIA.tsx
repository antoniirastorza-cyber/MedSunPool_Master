import React, { useState } from 'react';
import { usePresupuestos } from '../context/PresupuestosContext';
import Modelo3D from './Modelo3D';

const GeneradorIA: React.FC = () => {
  const { prevStep, nextStep } = usePresupuestos();
  const [activeTab, setActiveTab] = useState<'3d' | 'image' | 'video'>('3d');
  const [generating, setGenerating] = useState(false);

  const handleGenerate = () => {
    setGenerating(true);
    setTimeout(() => setGenerating(false), 3000); // Simulamos 3s de generación
  };

  return (
    <div className="max-w-5xl mx-auto">
      <div className="bg-gray-900 rounded-2xl overflow-hidden shadow-2xl border border-gray-800">
        {/* Toolbar */}
        <div className="flex border-b border-gray-800 bg-gray-900 text-gray-300">
          <button
            onClick={() => setActiveTab('3d')}
            className={`flex-1 py-4 font-bold text-center border-b-2 hover:bg-gray-800 transition-colors ${activeTab === '3d' ? 'border-blue-500 text-blue-400' : 'border-transparent'}`}
          >
            🧊 Modelo 3D
          </button>
          <button
            onClick={() => setActiveTab('image')}
            className={`flex-1 py-4 font-bold text-center border-b-2 hover:bg-gray-800 transition-colors ${activeTab === 'image' ? 'border-purple-500 text-purple-400' : 'border-transparent'}`}
          >
            🖼️ Render Fotorrealista (Gemini)
          </button>
          <button
            onClick={() => setActiveTab('video')}
            className={`flex-1 py-4 font-bold text-center border-b-2 hover:bg-gray-800 transition-colors ${activeTab === 'video' ? 'border-red-500 text-red-400' : 'border-transparent'}`}
          >
            🎥 Video Tour (Veo)
          </button>
        </div>

        {/* Canvas Area */}
        <div className="h-[560px] bg-black relative">
          {activeTab === '3d' && <Modelo3D />}

          {activeTab === 'image' && (
            <div className="h-full flex flex-col items-center justify-center text-gray-500">
              {generating ? (
                <div className="animate-pulse text-purple-400">✨ Generando imagen con Gemini...</div>
              ) : (
                <>
                  <span className="text-5xl mb-4">🏞️</span>
                  <p>Pulsa generar para visualizar la piscina en el entorno.</p>
                </>
              )}
            </div>
          )}

          {activeTab === 'video' && (
            <div className="h-full flex flex-col items-center justify-center text-gray-500">
              <span className="text-5xl mb-4">🎬</span>
              <p>Video demostrativo con Google Veo.</p>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 bg-gray-800 flex justify-between items-center gap-4">
          <button
            onClick={prevStep}
            className="px-5 py-2 text-gray-300 hover:text-white font-medium rounded-lg hover:bg-gray-700 transition-colors"
          >
            ← Atrás
          </button>

          <div className="flex items-center gap-3">
            {activeTab !== '3d' && (
              <button
                onClick={handleGenerate}
                disabled={generating}
                className="px-6 py-2 bg-gradient-to-r from-purple-600 to-blue-600 text-white font-bold rounded-lg shadow hover:shadow-lg disabled:opacity-50"
              >
                {generating ? 'Generando...' : '✨ Generar Nueva Visualización'}
              </button>
            )}
            <button
              onClick={nextStep}
              className="px-6 py-2 bg-blue-600 text-white font-bold rounded-lg shadow hover:bg-blue-700 transition-colors"
            >
              Continuar a Revisión Final →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GeneradorIA;
