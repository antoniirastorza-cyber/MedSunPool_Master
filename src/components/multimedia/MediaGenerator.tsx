import { Image as ImageIcon, Loader2, PlayCircle, Video, Wand2 } from 'lucide-react';
import React, { useState } from 'react';
import {
  animatePoolImage,
  generateMarketingVideo,
  generatePoolDesign,
} from '../../services/gemini';
import { saveProjectMedia } from '../../services/multimediaService';
import {
  ImagenRender,
  PiscinaPersonalizadaPayload,
  ProyectoMultimedia,
  VideoPromo,
} from '../../types';

interface Props {
  quote: PiscinaPersonalizadaPayload;
  mediaCollection: ProyectoMultimedia;
  onUpdate: (updated: ProyectoMultimedia) => void;
}

const MediaGenerator: React.FC<Props> = ({ quote, mediaCollection, onUpdate }) => {
  const [activeTab, setActiveTab] = useState<'image' | 'video' | 'animate'>('image');
  const [loading, setLoading] = useState(false);

  // Config State
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '1:1' | '4:3'>('16:9');
  const [style, setStyle] = useState('Fotorealista, luz día soleado');
  const [music, setMusic] = useState('Ambiental Relax');
  const [camera, setCamera] = useState('Orbital suave');
  const [baseImageForAnim, setBaseImageForAnim] = useState<string>('');

  // Construct dynamic prompt based on Quote details
  const buildBasePrompt = () => {
    return `Piscina ${quote.largo}x${quote.ancho}m, calidad ${quote.calidad}. 
            Recubrimiento tipo ${quote.recubrimientoId || 'Gresite azul'}, 
            coronación ${quote.coronacionId || 'Piedra blanca'}. 
            Entorno jardín mediterráneo.`;
  };

  const handleGenerateImage = async () => {
    setLoading(true);
    try {
      const fullPrompt = `${buildBasePrompt()}. Estilo: ${style}.`;
      const urls = await generatePoolDesign(fullPrompt, aspectRatio, '1K');

      if (urls.length > 0) {
        const newImages: ImagenRender[] = urls.map(url => ({
          id: Date.now().toString() + Math.random(),
          url: url,
          descripcionPrompt: fullPrompt,
          fechaCreacion: new Date(),
          ratio: aspectRatio as any,
          editable: true,
          visible: false,
        }));

        const updated = {
          ...mediaCollection,
          imagenes: [...mediaCollection.imagenes, ...newImages],
        };
        await saveProjectMedia(updated);
        onUpdate(updated);
        alert('¡Render Generado!');
      }
    } catch (e) {
      alert('Error generando imagen');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateVideo = async () => {
    setLoading(true);
    try {
      const fullPrompt = `${buildBasePrompt()}. Movimiento de cámara: ${camera}.`;
      const url = await generateMarketingVideo(fullPrompt, aspectRatio);

      if (url) {
        const newVideo: VideoPromo = {
          id: Date.now().toString(),
          url: url,
          duracion: 5, // Preview usually 5-6s
          musica: music,
          estiloCamara: camera,
          overlayAnalisis: false,
          fechaCreacion: new Date(),
          exportado: false,
          visible: false,
        };

        const updated = {
          ...mediaCollection,
          videos: [...mediaCollection.videos, newVideo],
        };
        await saveProjectMedia(updated);
        onUpdate(updated);
        alert('¡Vídeo Veo Generado!');
      }
    } catch (e) {
      alert('Error generando vídeo. Verifica cuota API.');
    } finally {
      setLoading(false);
    }
  };

  const handleAnimate = async () => {
    if (!baseImageForAnim) return alert('Selecciona una imagen base primero');
    setLoading(true);
    try {
      const url = await animatePoolImage(
        baseImageForAnim,
        'Cinematic subtle water movement, sunlight reflection, high quality'
      );
      if (url) {
        const newVideo: VideoPromo = {
          id: Date.now().toString(),
          url: url,
          duracion: 5,
          musica: music,
          estiloCamara: 'Estática con movimiento interno',
          overlayAnalisis: false,
          fechaCreacion: new Date(),
          exportado: false,
          visible: false,
        };

        const updated = {
          ...mediaCollection,
          videos: [...mediaCollection.videos, newVideo],
        };
        await saveProjectMedia(updated);
        onUpdate(updated);
      }
    } catch (e) {
      alert('Error animando imagen.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-[12px] shadow-soft p-6 h-fit">
      <h3 className="font-bold text-navy mb-4 flex items-center gap-2">
        <Wand2 className="text-cyan" /> Generador IA
      </h3>

      <div className="flex gap-2 mb-6 bg-gray-100 p-1 rounded-lg">
        <button
          onClick={() => setActiveTab('image')}
          className={`flex-1 py-2 text-sm font-bold rounded-md ${activeTab === 'image' ? 'bg-white shadow text-navy' : 'text-gray-500'}`}
        >
          <ImageIcon size={16} className="inline mr-1" /> Renders
        </button>
        <button
          onClick={() => setActiveTab('video')}
          className={`flex-1 py-2 text-sm font-bold rounded-md ${activeTab === 'video' ? 'bg-white shadow text-navy' : 'text-gray-500'}`}
        >
          <Video size={16} className="inline mr-1" /> Veo Video
        </button>
        <button
          onClick={() => setActiveTab('animate')}
          className={`flex-1 py-2 text-sm font-bold rounded-md ${activeTab === 'animate' ? 'bg-white shadow text-navy' : 'text-gray-500'}`}
        >
          <PlayCircle size={16} className="inline mr-1" /> Animar
        </button>
      </div>

      <div className="space-y-4">
        {/* Common Inputs */}
        <div>
          <label className="block text-xs font-bold text-gray-500 mb-1">Ratio de Aspecto</label>
          <select
            value={aspectRatio}
            onChange={(e: any) => setAspectRatio(e.target.value)}
            className="w-full p-2 border rounded"
          >
            <option value="16:9">16:9 (Panorámico)</option>
            <option value="1:1">1:1 (Cuadrado/Redes)</option>
            <option value="4:3">4:3 (Estándar)</option>
          </select>
        </div>

        {activeTab === 'image' && (
          <div>
            <label className="block text-xs font-bold text-gray-500 mb-1">Estilo Visual</label>
            <input
              value={style}
              onChange={e => setStyle(e.target.value)}
              className="w-full p-2 border rounded"
              placeholder="Ej. Atardecer, minimalista..."
            />
            <button
              onClick={handleGenerateImage}
              disabled={loading}
              className="w-full mt-4 bg-navy text-white py-3 rounded-lg font-bold hover:bg-[#152e4d] flex justify-center items-center gap-2"
            >
              {loading ? <Loader2 className="animate-spin" /> : <ImageIcon />} Generar Render
            </button>
          </div>
        )}

        {activeTab === 'video' && (
          <>
            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1">Estilo Cámara</label>
              <select
                value={camera}
                onChange={e => setCamera(e.target.value)}
                className="w-full p-2 border rounded"
              >
                <option>Orbital suave</option>
                <option>Fly-through (Vuelo rasante)</option>
                <option>Cenital (Vista dron)</option>
                <option>Zoom in lento</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1">Música de Fondo</label>
              <select
                value={music}
                onChange={e => setMusic(e.target.value)}
                className="w-full p-2 border rounded"
              >
                <option>Ambiental Relax</option>
                <option>Chillout Poolside</option>
                <option>Modern Beat</option>
                <option>Sonido de Agua Natural</option>
              </select>
            </div>
            <button
              onClick={handleGenerateVideo}
              disabled={loading}
              className="w-full mt-4 bg-cyan text-white py-3 rounded-lg font-bold hover:bg-[#138496] flex justify-center items-center gap-2"
            >
              {loading ? <Loader2 className="animate-spin" /> : <Video />} Generar Video (Veo)
            </button>
            <p className="text-[10px] text-gray-400 text-center mt-2">Requiere cuota Veo activa.</p>
          </>
        )}

        {activeTab === 'animate' && (
          <>
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center">
              {baseImageForAnim ? (
                <div className="relative">
                  <img src={baseImageForAnim} className="w-full h-32 object-cover rounded" />
                  <button
                    onClick={() => setBaseImageForAnim('')}
                    className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1"
                  >
                    <Loader2 size={12} />
                  </button>
                </div>
              ) : (
                <p className="text-xs text-gray-500">
                  Selecciona un render de la galería para animarlo.
                </p>
              )}
            </div>
            {mediaCollection.imagenes.length > 0 && !baseImageForAnim && (
              <div className="grid grid-cols-4 gap-1 mt-2">
                {mediaCollection.imagenes.slice(0, 4).map(img => (
                  <img
                    key={img.id}
                    src={img.url}
                    onClick={() => setBaseImageForAnim(img.url)}
                    className="w-full h-16 object-cover cursor-pointer hover:opacity-80 rounded"
                  />
                ))}
              </div>
            )}
            <button
              onClick={handleAnimate}
              disabled={loading || !baseImageForAnim}
              className="w-full mt-4 bg-purple-600 text-white py-3 rounded-lg font-bold hover:bg-purple-700 flex justify-center items-center gap-2"
            >
              {loading ? <Loader2 className="animate-spin" /> : <PlayCircle />} Animar Imagen
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export default MediaGenerator;
