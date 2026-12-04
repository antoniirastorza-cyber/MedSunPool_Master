import React, { useState } from 'react';
import { generateMarketingVideo } from '../../services/gemini';
import { Loader2, PlayCircle, Video as VideoIcon } from 'lucide-react';

const VeoStudio: React.FC = () => {
  const [prompt, setPrompt] = useState('');
  const [aspectRatio, setAspectRatio] = useState('16:9');
  const [loading, setLoading] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);

  const handleGenerate = async () => {
    if (!prompt) return;
    setLoading(true);
    setVideoUrl(null);

    try {
      const url = await generateMarketingVideo(prompt, aspectRatio);
      setVideoUrl(url);
    } catch (err) {
      console.error(err);
      alert('Error generando video. Verifique la cuota de API.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-navy text-white p-8 rounded-2xl mb-8 relative overflow-hidden">
        <div className="relative z-10">
          <h1 className="text-2xl font-bold mb-2">MedSunPool Marketing Studio</h1>
          <p className="opacity-80">Crea videos publicitarios de alta calidad con Veo 3.1</p>
        </div>
        <div className="absolute right-0 top-0 opacity-10 transform translate-x-10 -translate-y-10">
          <VideoIcon size={150} />
        </div>
      </div>

      <div className="bg-white rounded-[12px] shadow-soft p-6">
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">Prompt del Video</label>
          <textarea
            value={prompt}
            onChange={e => setPrompt(e.target.value)}
            placeholder="Un dron volando sobre una piscina de lujo con agua cristalina, rodeada de palmeras, luz de día soleada, cinemático..."
            className="w-full p-4 border border-gray-300 rounded-lg h-32 focus:border-cyan focus:ring-1 focus:ring-cyan resize-none"
          />
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-4">
            <span className="text-sm font-medium text-gray-700">Formato:</span>
            <button
              onClick={() => setAspectRatio('16:9')}
              className={`px-3 py-1.5 rounded border text-sm ${aspectRatio === '16:9' ? 'bg-navy text-white border-navy' : 'bg-white text-gray-600 border-gray-300'}`}
            >
              16:9 (Landscape)
            </button>
            <button
              onClick={() => setAspectRatio('9:16')}
              className={`px-3 py-1.5 rounded border text-sm ${aspectRatio === '9:16' ? 'bg-navy text-white border-navy' : 'bg-white text-gray-600 border-gray-300'}`}
            >
              9:16 (Story/Reel)
            </button>
          </div>

          <button
            onClick={handleGenerate}
            disabled={loading || !prompt}
            className="bg-cyan hover:bg-[#138496] text-white font-medium py-2.5 px-6 rounded-lg flex items-center gap-2 disabled:opacity-50 transition-colors"
          >
            {loading ? <Loader2 className="animate-spin" /> : <PlayCircle />}
            {loading ? 'Generando (puede tardar)...' : 'Generar Video'}
          </button>
        </div>

        {/* Video Player Area */}
        <div className="bg-gray-900 rounded-xl aspect-video flex items-center justify-center relative overflow-hidden">
          {loading && (
            <div className="text-center text-white">
              <Loader2 className="animate-spin mx-auto mb-4" size={48} />
              <p>La IA está renderizando tu video...</p>
              <p className="text-xs text-gray-400 mt-2">Esto toma entre 1-2 minutos.</p>
            </div>
          )}

          {!loading && !videoUrl && (
            <div className="text-gray-500 flex flex-col items-center">
              <VideoIcon size={48} className="mb-2 opacity-50" />
              <p>El resultado aparecerá aquí</p>
            </div>
          )}

          {videoUrl && (
            <video src={videoUrl} controls className="w-full h-full object-contain" autoPlay />
          )}
        </div>

        <div className="mt-4 p-4 bg-yellow-50 border border-yellow-100 rounded-lg text-xs text-yellow-800">
          <strong>Nota:</strong> La generación de video con Veo requiere una clave API de
          facturación activa. Si ves un error, verifica tu configuración en Google AI Studio.
        </div>
      </div>
    </div>
  );
};

export default VeoStudio;
