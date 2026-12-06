import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Download,
  Image as ImageIcon,
  Layers,
  Loader2,
  Sparkles,
  Video,
} from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pool3DCaptureBridge } from '../../../components/visualization/Pool3DUnifiedViewer';
import {
  animatePoolImage,
  integratePoolWithGemini,
  isGeminiConfigured,
} from '../../../services/gemini';
import {
  compressImageToDataUrl,
  uploadPresupuestoImage,
} from '../../../services/presupuestoMediaService';
import { usePresupuestos } from '../context/PresupuestosContext';
import { buildPoolVisualizationPrompt } from '../utils/aiVisualization';
import CompositorTerreno3D from './CompositorTerreno3D';
import Modelo3D from './Modelo3D';

type GeneratorTab = '3d' | 'composer' | 'image' | 'video';
type CompareView = 'original' | 'composer' | 'ai';

const LIGHTING_OPTIONS = [
  {
    id: 'dia',
    label: 'Día soleado mediterráneo',
    promptValue: 'Luz natural mediterránea de día soleado, cielo azul y reflejos cristalinos en el agua',
  },
  {
    id: 'atardecer',
    label: 'Atardecer cálido (Golden Hour)',
    promptValue: 'Luz cálida de atardecer mediterráneo con sombras largas suaves y reflejos dorados',
  },
  {
    id: 'noche',
    label: 'Noche con iluminación LED',
    promptValue: 'Hora azul al anochecer con focos LED subacuáticos iluminando el agua en tono turquesa vibrante',
  },
];

const GeneradorIA: React.FC = () => {
  const {
    currentPresupuesto,
    prevStep,
    nextStep,
    setStep,
    setCaptura3dUrl,
    setComposicion3dUrl,
    setRenderIaUrl,
    setStorageWarning,
  } = usePresupuestos();

  const captureBridgeRef = useRef<Pool3DCaptureBridge | null>(null);

  const [activeTab, setActiveTab] = useState<GeneratorTab>('3d');
  const [transparentPoolUrl, setTransparentPoolUrl] = useState<string | null>(null);
  const [savingComposite, setSavingComposite] = useState(false);

  const [lightingId, setLightingId] = useState('dia');
  const [extraNotes, setExtraNotes] = useState('');
  const [showPromptPreview, setShowPromptPreview] = useState(false);

  const [generatingAi, setGeneratingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [compareView, setCompareView] = useState<CompareView>(() =>
    currentPresupuesto.renderIaUrl
      ? 'ai'
      : currentPresupuesto.composicion3dUrl
        ? 'composer'
        : 'original'
  );

  // Cache local DataURL de la composición recién generada para enviar a Gemini sin CORS
  const [localCompositeDataUrl, setLocalCompositeDataUrl] = useState<string | null>(
    currentPresupuesto.composicion3dUrl?.startsWith('data:image/')
      ? currentPresupuesto.composicion3dUrl
      : null
  );
  const [localTerrainDataUrl, setLocalTerrainDataUrl] = useState<string | null>(
    currentPresupuesto.fotoTerrenoUrl?.startsWith('data:image/')
      ? currentPresupuesto.fotoTerrenoUrl
      : null
  );

  const [generatingVideo, setGeneratingVideo] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoError, setVideoError] = useState<string | null>(null);

  const terrainPhotoUrl = currentPresupuesto.fotoTerrenoUrl || null;
  const composicionUrl = currentPresupuesto.composicion3dUrl || null;
  const renderIaUrl = currentPresupuesto.renderIaUrl || null;

  const selectedLighting =
    LIGHTING_OPTIONS.find(o => o.id === lightingId)?.promptValue ||
    LIGHTING_OPTIONS[0].promptValue;

  const technicalPrompt = useMemo(
    () =>
      buildPoolVisualizationPrompt(currentPresupuesto, {
        hasTerrainPhoto: Boolean(terrainPhotoUrl),
        hasCompositeGuide: Boolean(composicionUrl),
        lightingStyle: selectedLighting,
        extraNotes,
      }),
    [currentPresupuesto, terrainPhotoUrl, composicionUrl, selectedLighting, extraNotes]
  );

  const handleCaptureTransparent = useCallback((): string | null => {
    const bridge = captureBridgeRef.current;
    if (!bridge) return null;
    const png = bridge.captureTransparentPool();
    if (png) {
      setTransparentPoolUrl(png);
      setCaptura3dUrl(png);
    }
    return png;
  }, [setCaptura3dUrl]);

  // Auto-capturar la piscina transparente cuando el usuario abre el compositor y aún no hay overlay
  useEffect(() => {
    if (activeTab === 'composer' && terrainPhotoUrl && !transparentPoolUrl) {
      const timer = window.setTimeout(() => {
        handleCaptureTransparent();
      }, 280);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [activeTab, terrainPhotoUrl, transparentPoolUrl, handleCaptureTransparent]);

  const handleConfirmComposite = async (compositeDataUrl: string) => {
    setSavingComposite(true);
    try {
      setLocalCompositeDataUrl(compositeDataUrl);
      const res = await uploadPresupuestoImage({
        dataUrl: compositeDataUrl,
        presupuestoId: currentPresupuesto.id,
        kind: 'composicion3d',
      });
      setComposicion3dUrl(res.url);
      if (!res.storageUploaded && res.storageError) {
        setStorageWarning(res.storageError);
      }
      setCompareView('composer');
    } finally {
      setSavingComposite(false);
    }
  };

  const resolveInputImageForGemini = async (): Promise<string | undefined> => {
    if (localCompositeDataUrl) return localCompositeDataUrl;
    if (composicionUrl) {
      if (composicionUrl.startsWith('data:image/')) return composicionUrl;
      const converted = await compressImageToDataUrl(composicionUrl, {
        maxWidth: 1280,
        quality: 0.88,
        mimeType: 'image/jpeg',
      });
      setLocalCompositeDataUrl(converted);
      return converted;
    }
    if (localTerrainDataUrl) return localTerrainDataUrl;
    if (terrainPhotoUrl) {
      if (terrainPhotoUrl.startsWith('data:image/')) return terrainPhotoUrl;
      const converted = await compressImageToDataUrl(terrainPhotoUrl, {
        maxWidth: 1280,
        quality: 0.88,
        mimeType: 'image/jpeg',
      });
      setLocalTerrainDataUrl(converted);
      return converted;
    }
    return undefined;
  };

  const handleGeneratePhotorealistic = async () => {
    setGeneratingAi(true);
    setAiError(null);

    try {
      if (!isGeminiConfigured()) {
        throw new Error(
          'Falta configurar GEMINI_API_KEY en .env.local para generar renders fotorrealistas.'
        );
      }

      const baseImg = await resolveInputImageForGemini();
      const output = await integratePoolWithGemini({
        prompt: technicalPrompt,
        baseImageBase64: baseImg,
        aspectRatio: '16:9',
      });

      const compressedRender = await compressImageToDataUrl(output.imageDataUrl, {
        maxWidth: 1440,
        quality: 0.9,
        mimeType: 'image/jpeg',
      });

      const uploadRes = await uploadPresupuestoImage({
        dataUrl: compressedRender,
        presupuestoId: currentPresupuesto.id,
        kind: 'render_ia',
      });

      setRenderIaUrl(uploadRes.url, output.modelUsed);
      if (!uploadRes.storageUploaded && uploadRes.storageError) {
        setStorageWarning(uploadRes.storageError);
      }
      setCompareView('ai');
    } catch (err: any) {
      console.error('Error en integración fotorrealista Gemini:', err);
      setAiError(
        err?.message ||
          'No se pudo generar el render con Gemini. Revisa la cuota o clave en .env.local e inténtalo de nuevo.'
      );
    } finally {
      setGeneratingAi(false);
    }
  };

  const handleGenerateVideo = async () => {
    const sourceImage =
      renderIaUrl ||
      localCompositeDataUrl ||
      composicionUrl ||
      currentPresupuesto.captura3dUrl;
    if (!sourceImage) {
      setVideoError(
        'Genera primero un Render Fotorrealista o confirma el Encaje 3D para animarlo con Veo.'
      );
      return;
    }

    setGeneratingVideo(true);
    setVideoError(null);
    try {
      const dataUrl = sourceImage.startsWith('data:image/')
        ? sourceImage
        : await compressImageToDataUrl(sourceImage, {
            maxWidth: 1280,
            quality: 0.88,
            mimeType: 'image/png',
          });
      const url = await animatePoolImage(
        dataUrl,
        `Suave movimiento cinemático orbital alrededor de la piscina en jardín mediterráneo, destellos naturales en el agua, ${selectedLighting}`
      );
      if (!url) {
        throw new Error('Veo no devolvió ningún vídeo.');
      }
      setVideoUrl(url);
    } catch (err: any) {
      console.error('Error generando vídeo Veo:', err);
      setVideoError(
        err?.message ||
          'No se pudo generar el vídeo con Veo (verifica que tu clave disponga de cuota para veo-3.1-fast-generate-preview).'
      );
    } finally {
      setGeneratingVideo(false);
    }
  };

  const activeComparisonSrc =
    compareView === 'ai'
      ? renderIaUrl
      : compareView === 'composer'
        ? composicionUrl
        : terrainPhotoUrl;

  return (
    <div className="max-w-6xl mx-auto">
      <div className="bg-gray-900 rounded-2xl overflow-hidden shadow-2xl border border-gray-800">
        {/* Toolbar de pestañas */}
        <div className="flex flex-wrap border-b border-gray-800 bg-gray-900 text-gray-300">
          <button
            type="button"
            onClick={() => setActiveTab('3d')}
            className={`flex-1 min-w-[140px] py-3.5 px-3 font-bold text-xs sm:text-sm text-center border-b-2 hover:bg-gray-800 transition-colors ${
              activeTab === '3d' ? 'border-blue-500 text-blue-400 bg-gray-800/50' : 'border-transparent'
            }`}
          >
            🧊 Modelo 3D Interactivo
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('composer')}
            className={`flex-1 min-w-[160px] py-3.5 px-3 font-bold text-xs sm:text-sm text-center border-b-2 hover:bg-gray-800 transition-colors ${
              activeTab === 'composer'
                ? 'border-cyan-400 text-cyan-300 bg-gray-800/50'
                : 'border-transparent'
            }`}
          >
            📐 Encaje 3D sobre Foto
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('image')}
            className={`flex-1 min-w-[180px] py-3.5 px-3 font-bold text-xs sm:text-sm text-center border-b-2 hover:bg-gray-800 transition-colors ${
              activeTab === 'image'
                ? 'border-purple-500 text-purple-300 bg-gray-800/50'
                : 'border-transparent'
            }`}
          >
            🖼️ Render Fotorrealista (Gemini)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('video')}
            className={`flex-1 min-w-[130px] py-3.5 px-3 font-bold text-xs sm:text-sm text-center border-b-2 hover:bg-gray-800 transition-colors ${
              activeTab === 'video' ? 'border-rose-500 text-rose-400 bg-gray-800/50' : 'border-transparent'
            }`}
          >
            🎥 Video Tour (Veo)
          </button>
        </div>

        {/* Área principal */}
        <div className="bg-slate-950 min-h-[560px] relative">
          {/* PESTAÑA 1: Visor 3D Unificado completo */}
          {activeTab === '3d' && (
            <div className="h-[560px] relative">
              <Modelo3D captureBridgeRef={captureBridgeRef} />
              {terrainPhotoUrl && (
                <button
                  type="button"
                  onClick={() => {
                    handleCaptureTransparent();
                    setActiveTab('composer');
                  }}
                  className="absolute top-3 right-3 z-20 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold px-3 py-2 rounded-xl shadow-lg flex items-center gap-1.5 transition-colors"
                >
                  <Camera size={14} />
                  Encajar esta vista sobre Foto del Terreno →
                </button>
              )}
            </div>
          )}

          {/* PESTAÑA 2: Compositor 3D sobre Foto del Terreno */}
          {activeTab === 'composer' && (
            <div className="p-5 space-y-4">
              {!terrainPhotoUrl ? (
                <div className="h-[480px] flex flex-col items-center justify-center text-center text-slate-300 bg-slate-900 rounded-2xl border border-dashed border-slate-700 p-8 space-y-4">
                  <ImageIcon size={44} className="text-slate-500" />
                  <div>
                    <h3 className="text-lg font-bold text-white">
                      Necesitas una fotografía del terreno del Paso 12
                    </h3>
                    <p className="text-xs text-slate-400 mt-1 max-w-md">
                      Vuelve al Paso 12 para subir o capturar la foto del jardín/parcela y así encajar encima la piscina 3D transparente.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(12)}
                    className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold"
                  >
                    ← Ir al Paso 12 (Foto del Terreno)
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Mini selector de ángulo 3D vivo para re-capturar sin cambiar de pestaña */}
                  <details className="bg-slate-900 border border-slate-800 rounded-xl p-3 text-slate-200">
                    <summary className="cursor-pointer text-xs font-bold flex items-center justify-between">
                      <span className="flex items-center gap-2">
                        <Layers size={14} className="text-cyan-400" />
                        Ajustar ángulo de cámara 3D antes de refrescar captura transparente
                      </span>
                      <span className="text-cyan-400">Abrir / Cerrar cámara 3D</span>
                    </summary>
                    <div className="mt-3 h-[260px] rounded-xl overflow-hidden border border-slate-700 relative">
                      <Modelo3D captureBridgeRef={captureBridgeRef} compact hidePreviewToast />
                    </div>
                  </details>

                  {/* Instancia oculta auxiliar si el details está cerrado para mantener bridge vivo */}
                  <CompositorTerreno3D
                    terrainPhotoUrl={localTerrainDataUrl || terrainPhotoUrl}
                    poolOverlayUrl={transparentPoolUrl}
                    savingComposite={savingComposite}
                    existingCompositeUrl={composicionUrl || undefined}
                    onRefreshFrom3D={() => {
                      const png = handleCaptureTransparent();
                      if (!png) {
                        // Si details estaba cerrado sin montar aún canvas en DOM en este tab, abrir temporalmente Modelo3D o avisar
                        setActiveTab('3d');
                      }
                    }}
                    onConfirmComposite={handleConfirmComposite}
                  />

                  {composicionUrl && (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => setActiveTab('image')}
                        className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white text-xs font-bold shadow-lg flex items-center gap-2"
                      >
                        <Sparkles size={14} />
                        Pasar a Render Fotorrealista con Gemini →
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* PESTAÑA 3: Generación Fotorrealista Gemini + Comparador Visual */}
          {activeTab === 'image' && (
            <div className="p-5 grid grid-cols-1 lg:grid-cols-3 gap-5">
              {/* Panel de control Gemini */}
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-4 text-slate-200">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Sparkles size={16} className="text-purple-400" />
                    Integración Fotorrealista (Gemini)
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-1">
                    {composicionUrl
                      ? 'Se enviará tu encaje 3D sobre la foto real para respetar posición, escala y materiales.'
                      : terrainPhotoUrl
                        ? 'Se enviará la fotografía del terreno. Consejo: realiza primero el Encaje 3D para fijar la ubicación exacta.'
                        : 'Sin foto de terreno: Gemini generará una visualización arquitectónica directa de tu piscina configurada.'}
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Ambiente e Iluminación
                  </label>
                  <select
                    value={lightingId}
                    onChange={e => setLightingId(e.target.value)}
                    className="w-full p-2 rounded-lg bg-slate-800 border border-slate-700 text-xs text-white"
                  >
                    {LIGHTING_OPTIONS.map(opt => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Notas visuales adicionales (opcional)
                  </label>
                  <textarea
                    value={extraNotes}
                    onChange={e => setExtraNotes(e.target.value)}
                    placeholder="Ej. Mantener césped natural alrededor, ducha exterior inox junto a la esquina..."
                    rows={2}
                    className="w-full p-2 rounded-lg bg-slate-800 border border-slate-700 text-xs text-white resize-none"
                  />
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => setShowPromptPreview(v => !v)}
                    className="text-[11px] text-cyan-400 hover:underline font-medium"
                  >
                    {showPromptPreview ? 'Ocultar prompt técnico' : 'Ver prompt técnico generado'}
                  </button>
                  {showPromptPreview && (
                    <div className="mt-2 p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-[10px] text-slate-400 leading-relaxed max-h-32 overflow-y-auto">
                      {technicalPrompt}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleGeneratePhotorealistic}
                  disabled={generatingAi}
                  className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white font-bold text-xs shadow-lg flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {generatingAi ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      Generando render con Gemini...
                    </>
                  ) : (
                    <>
                      <Sparkles size={16} />
                      Generar integración fotorrealista con IA
                    </>
                  )}
                </button>

                {aiError && (
                  <div className="bg-red-950/70 border border-red-700 text-red-200 rounded-xl p-3 text-xs flex items-start gap-2">
                    <AlertTriangle size={15} className="shrink-0 mt-0.5 text-red-400" />
                    <span>{aiError}</span>
                  </div>
                )}

                {renderIaUrl && (
                  <div className="bg-emerald-950/60 border border-emerald-700/60 rounded-xl p-3 text-xs text-emerald-200 space-y-1">
                    <div className="flex items-center gap-1.5 font-bold">
                      <CheckCircle2 size={14} className="text-emerald-400" />
                      Render IA integrado en el proyecto
                    </div>
                    {currentPresupuesto.renderIaModelo && (
                      <p className="text-[11px] text-emerald-300/80">
                        Modelo: {currentPresupuesto.renderIaModelo}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Comparador visual Foto Original | Encaje 3D | Render IA */}
              <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex bg-slate-950 p-1 rounded-xl border border-slate-800 gap-1">
                    <button
                      type="button"
                      onClick={() => setCompareView('original')}
                      disabled={!terrainPhotoUrl}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                        compareView === 'original'
                          ? 'bg-slate-700 text-white'
                          : 'text-slate-400 hover:text-white disabled:opacity-40'
                      }`}
                    >
                      Foto Original
                    </button>
                    <button
                      type="button"
                      onClick={() => setCompareView('composer')}
                      disabled={!composicionUrl}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                        compareView === 'composer'
                          ? 'bg-cyan-600 text-white'
                          : 'text-slate-400 hover:text-white disabled:opacity-40'
                      }`}
                    >
                      Encaje 3D
                    </button>
                    <button
                      type="button"
                      onClick={() => setCompareView('ai')}
                      disabled={!renderIaUrl}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                        compareView === 'ai'
                          ? 'bg-purple-600 text-white'
                          : 'text-slate-400 hover:text-white disabled:opacity-40'
                      }`}
                    >
                      Render Fotorrealista IA
                    </button>
                  </div>

                  {activeComparisonSrc && (
                    <a
                      href={activeComparisonSrc}
                      download={`medsunpool-${compareView}.jpg`}
                      className="text-xs text-slate-300 hover:text-white bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-700 inline-flex items-center gap-1.5"
                    >
                      <Download size={13} />
                      Descargar
                    </a>
                  )}
                </div>

                <div className="flex-1 min-h-[380px] bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-center overflow-hidden relative">
                  {generatingAi ? (
                    <div className="text-center space-y-2 p-6">
                      <Loader2 size={36} className="animate-spin text-purple-400 mx-auto" />
                      <p className="text-sm font-semibold text-purple-300">
                        Integrando piscina fotorrealista con Gemini...
                      </p>
                      <p className="text-xs text-slate-400">
                        Esto puede tardar unos segundos según la complejidad de la escena.
                      </p>
                    </div>
                  ) : activeComparisonSrc ? (
                    <img
                      src={activeComparisonSrc}
                      alt={`Vista ${compareView}`}
                      className="w-full h-full max-h-[440px] object-contain"
                    />
                  ) : (
                    <div className="text-center text-slate-500 p-8 space-y-2">
                      <ImageIcon size={40} className="mx-auto opacity-50" />
                      <p className="text-sm">
                        Pulsa &ldquo;Generar integración fotorrealista con IA&rdquo; o confirma primero tu Encaje 3D.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* PESTAÑA 4: Video Tour real con Veo */}
          {activeTab === 'video' && (
            <div className="h-[560px] p-6 flex flex-col items-center justify-center text-center gap-4 text-slate-300">
              {videoUrl ? (
                <div className="w-full max-w-3xl space-y-3">
                  <video
                    src={videoUrl}
                    controls
                    className="w-full max-h-[420px] rounded-xl border border-slate-700 bg-black"
                  />
                  <button
                    type="button"
                    onClick={handleGenerateVideo}
                    disabled={generatingVideo}
                    className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold"
                  >
                    Generar otro vídeo con Veo
                  </button>
                </div>
              ) : (
                <>
                  <Video size={46} className="text-rose-400 opacity-80" />
                  <div className="max-w-md space-y-1">
                    <h3 className="text-base font-bold text-white">
                      Animación de Proyecto con Google Veo
                    </h3>
                    <p className="text-xs text-slate-400">
                      Genera un vídeo tour real a partir de tu Render IA o Encaje 3D utilizando el modelo `veo-3.1-fast-generate-preview`.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleGenerateVideo}
                    disabled={generatingVideo}
                    className="px-6 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs flex items-center gap-2 disabled:opacity-50"
                  >
                    {generatingVideo ? (
                      <>
                        <Loader2 size={15} className="animate-spin" />
                        Generando vídeo en Veo...
                      </>
                    ) : (
                      <>
                        <Video size={15} />
                        Animar diseño con Veo
                      </>
                    )}
                  </button>
                  {videoError && (
                    <div className="max-w-lg bg-red-950/70 border border-red-700 text-red-200 rounded-xl p-3 text-xs">
                      {videoError}
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-gray-800 flex flex-wrap justify-between items-center gap-4 border-t border-gray-700">
          <button
            type="button"
            onClick={prevStep}
            className="px-5 py-2 text-gray-300 hover:text-white font-medium rounded-lg hover:bg-gray-700 transition-colors"
          >
            ← Atrás
          </button>

          <div className="flex flex-wrap items-center gap-3">
            {currentPresupuesto.storageWarning && (
              <span className="text-[11px] text-amber-300">
                Storage en fallback local (PDF operativo)
              </span>
            )}
            <button
              type="button"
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
