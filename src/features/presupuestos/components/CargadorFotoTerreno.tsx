import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Loader2,
  MapPin,
  RefreshCw,
  Sparkles,
  Upload,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { analyzeTerrainMedia, isGeminiConfigured } from '../../../services/gemini';
import {
  compressImageToDataUrl,
  uploadPresupuestoImage,
} from '../../../services/presupuestoMediaService';
import { usePresupuestos } from '../context/PresupuestosContext';
import { TipoTerrenoExcavacion } from '../types/presupuestos';
import { parseTerrainAnalysisResponse } from '../utils/aiVisualization';

interface EditableCostItem {
  concepto: string;
  importe: number;
  incluir: boolean;
}

const CargadorFotoTerreno: React.FC = () => {
  const {
    currentPresupuesto,
    analisisTerreno,
    setAnalisisTerreno,
    aplicarDiagnosticoTerreno,
    setFotoTerrenoUrl,
    setStorageWarning,
    nextStep,
    prevStep,
  } = usePresupuestos();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  const [previewUrl, setPreviewUrl] = useState<string | null>(
    currentPresupuesto.fotoTerrenoUrl || null
  );
  const [imageDataUrlForAi, setImageDataUrlForAi] = useState<string | null>(
    currentPresupuesto.fotoTerrenoUrl?.startsWith('data:image/')
      ? currentPresupuesto.fotoTerrenoUrl
      : null
  );
  const [locationHint, setLocationHint] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [storageInfo, setStorageInfo] = useState<{
    uploaded: boolean;
    message?: string;
  } | null>(null);

  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  // Estado editable del diagnóstico antes/después de aplicarlo al presupuesto
  const [selectedTipoTerreno, setSelectedTipoTerreno] = useState<TipoTerrenoExcavacion>(
    analisisTerreno?.tipoTerrenoSugerido ||
      currentPresupuesto.obraCivil?.tipoTerreno ||
      'normal'
  );
  const [editableCosts, setEditableCosts] = useState<EditableCostItem[]>(() =>
    (analisisTerreno?.costesExtraSugeridos || []).map(c => ({
      concepto: c.concepto,
      importe: c.importe,
      incluir: true,
    }))
  );
  const [diagnosticoAplicado, setDiagnosticoAplicado] = useState(
    Boolean(analisisTerreno?.aplicadoAlPresupuesto)
  );

  useEffect(() => {
    if (analisisTerreno) {
      setSelectedTipoTerreno(
        analisisTerreno.tipoTerrenoSugerido ||
          currentPresupuesto.obraCivil?.tipoTerreno ||
          'normal'
      );
      setEditableCosts(
        (analisisTerreno.costesExtraSugeridos || []).map(c => ({
          concepto: c.concepto,
          importe: c.importe,
          incluir: true,
        }))
      );
      setDiagnosticoAplicado(Boolean(analisisTerreno.aplicadoAlPresupuesto));
    }
  }, [analisisTerreno, currentPresupuesto.obraCivil?.tipoTerreno]);

  const processSelectedFile = async (file: File) => {
    setUploadingPhoto(true);
    setAnalysisError(null);
    try {
      const compressedDataUrl = await compressImageToDataUrl(file, {
        maxWidth: 1400,
        quality: 0.86,
        mimeType: 'image/jpeg',
      });

      setPreviewUrl(compressedDataUrl);
      setImageDataUrlForAi(compressedDataUrl);
      setAnalisisTerreno(null);
      setDiagnosticoAplicado(false);

      const uploadRes = await uploadPresupuestoImage({
        dataUrl: compressedDataUrl,
        presupuestoId: currentPresupuesto.id,
        kind: 'terreno',
      });

      setFotoTerrenoUrl(uploadRes.url);

      if (uploadRes.storageUploaded) {
        setStorageInfo({ uploaded: true });
        setStorageWarning(undefined);
      } else {
        const msg =
          uploadRes.storageError ||
          'Firebase Storage no permitió la subida; se conserva la imagen en sesión.';
        setStorageInfo({ uploaded: false, message: msg });
        setStorageWarning(msg);
      }
    } catch (err: any) {
      console.error('Error procesando fotografía del terreno:', err);
      setAnalysisError(err?.message || 'No se pudo procesar la fotografía seleccionada.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void processSelectedFile(file);
    }
    e.target.value = '';
  };

  const ensureDataUrlForAi = async (): Promise<string> => {
    if (imageDataUrlForAi) return imageDataUrlForAi;
    if (!previewUrl) throw new Error('No hay fotografía cargada.');
    if (previewUrl.startsWith('data:image/')) return previewUrl;
    const converted = await compressImageToDataUrl(previewUrl, {
      maxWidth: 1400,
      quality: 0.86,
      mimeType: 'image/jpeg',
    });
    setImageDataUrlForAi(converted);
    return converted;
  };

  const handleAnalizar = async () => {
    if (!previewUrl) return;
    setAnalyzing(true);
    setAnalysisError(null);

    try {
      if (!isGeminiConfigured()) {
        throw new Error(
          'Falta configurar GEMINI_API_KEY en .env.local para ejecutar el análisis real con Gemini.'
        );
      }

      const dataUrl = await ensureDataUrlForAi();
      const rawResponse = await analyzeTerrainMedia(
        [dataUrl],
        locationHint.trim() || 'Parcela residencial en España'
      );

      const parsed = parseTerrainAnalysisResponse(
        rawResponse,
        currentPresupuesto.id || 'borrador',
        rawResponse?._modelUsed
      );
      setAnalisisTerreno(parsed);
      setDiagnosticoAplicado(false);
    } catch (error: any) {
      console.error('Error analizando terreno con Gemini:', error);
      setAnalysisError(
        error?.message || 'No se pudo completar el análisis con Gemini. Inténtalo de nuevo.'
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const handleApplyToBudget = () => {
    const selectedExtras = editableCosts
      .filter(c => c.incluir && Number.isFinite(c.importe) && c.importe > 0)
      .map(c => ({ concepto: c.concepto, importe: Number(c.importe) }));

    aplicarDiagnosticoTerreno({
      tipoTerreno: selectedTipoTerreno,
      sobrecostes: selectedExtras,
    });
    setDiagnosticoAplicado(true);
  };

  return (
    <div className="max-w-5xl mx-auto">
      <div className="text-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-1">
          Fotografía y Análisis Técnico del Terreno
        </h2>
        <p className="text-gray-500 text-sm">
          Sube o toma una fotografía real del emplazamiento para evaluarla con Gemini Vision y usarla en el encaje 3D.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Bloque izquierdo: Carga de foto real + botones */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 space-y-4">
          <div
            className={`w-full h-64 border-2 border-dashed rounded-xl flex flex-col items-center justify-center bg-gray-50 overflow-hidden relative ${
              !previewUrl ? 'border-gray-300' : 'border-blue-500'
            }`}
          >
            {previewUrl ? (
              <img src={previewUrl} alt="Fotografía del terreno" className="w-full h-full object-cover" />
            ) : (
              <div className="text-center p-4">
                <Upload className="mx-auto text-gray-400 mb-2" size={34} />
                <span className="text-gray-600 text-sm font-medium block">
                  Sube una fotografía del jardín o parcela
                </span>
                <span className="text-gray-400 text-xs block mt-1">
                  JPG o PNG · Se usará para análisis IA y fotomontaje 3D
                </span>
              </div>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
              aria-label="Subir foto del terreno desde archivo"
            />
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={handleFileChange}
              aria-label="Capturar foto del terreno con cámara"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadingPhoto}
              className="py-2 px-3 rounded-lg border border-gray-300 text-gray-700 text-xs font-semibold hover:bg-gray-50 flex items-center justify-center gap-1.5"
            >
              <Upload size={14} />
              {previewUrl ? 'Cambiar fotografía' : 'Subir archivo'}
            </button>
            <button
              type="button"
              onClick={() => cameraInputRef.current?.click()}
              disabled={uploadingPhoto}
              className="py-2 px-3 rounded-lg border border-gray-300 text-gray-700 text-xs font-semibold hover:bg-gray-50 flex items-center justify-center gap-1.5"
            >
              <Camera size={14} />
              Usar cámara
            </button>
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-600 flex items-center gap-1 mb-1">
              <MapPin size={13} className="text-blue-600" />
              Ubicación o notas del acceso (opcional)
            </label>
            <input
              type="text"
              value={locationHint}
              onChange={e => setLocationHint(e.target.value)}
              placeholder="Ej. Valencia, parcela con acceso lateral de 2,5 m..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
            />
          </div>

          {storageInfo && !storageInfo.uploaded && (
            <div className="text-xs bg-amber-50 border border-amber-200 text-amber-800 rounded-lg p-2.5">
              <strong>Storage en fallback local:</strong> {storageInfo.message}. La foto sigue disponible en esta sesión y en el PDF.
            </div>
          )}

          {storageInfo?.uploaded && (
            <div className="text-xs bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg p-2.5 flex items-center gap-1.5">
              <CheckCircle2 size={14} />
              Fotografía guardada en Firebase Storage.
            </div>
          )}

          <button
            type="button"
            onClick={handleAnalizar}
            disabled={!previewUrl || analyzing || uploadingPhoto}
            className={`w-full py-3 rounded-xl font-bold transition-all flex justify-center items-center gap-2 ${
              !previewUrl || analyzing || uploadingPhoto
                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                : 'bg-gradient-to-r from-purple-600 to-blue-600 text-white shadow-lg hover:shadow-xl'
            }`}
          >
            {analyzing ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                Analizando terreno con Gemini...
              </>
            ) : (
              <>
                <Sparkles size={18} />
                {analisisTerreno ? 'Reanalizar con Gemini IA' : 'Analizar terreno con Gemini IA'}
              </>
            )}
          </button>

          {analysisError && (
            <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 text-xs space-y-2">
              <div className="flex items-start gap-2">
                <AlertTriangle size={15} className="shrink-0 mt-0.5" />
                <span>{analysisError}</span>
              </div>
              <button
                type="button"
                onClick={handleAnalizar}
                className="inline-flex items-center gap-1 px-2.5 py-1 bg-red-600 text-white rounded font-semibold hover:bg-red-700"
              >
                <RefreshCw size={12} />
                Reintentar
              </button>
            </div>
          )}
        </div>

        {/* Bloque derecho: Diagnóstico real + Aplicar al presupuesto */}
        <div>
          {analisisTerreno ? (
            <div className="bg-white p-6 rounded-2xl shadow-lg border border-purple-100 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-bold text-gray-800 flex items-center gap-2">
                  <Sparkles size={18} className="text-purple-600" />
                  Diagnóstico Técnico IA
                </h3>
                {analisisTerreno.modeloUsado && (
                  <span className="text-[11px] bg-purple-50 text-purple-700 border border-purple-200 px-2 py-0.5 rounded-full font-semibold">
                    {analisisTerreno.modeloUsado}
                  </span>
                )}
              </div>

              <div className="bg-blue-50 p-3 rounded-lg text-sm">
                <span className="block text-[11px] font-bold text-blue-600 uppercase">
                  Observaciones Técnicas
                </span>
                <p className="text-gray-700 mt-1">{analisisTerreno.observacionesIA}</p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs">
                <div className="bg-gray-50 p-2 rounded-lg border border-gray-100">
                  <span className="block text-gray-400">Suelo</span>
                  <span className="font-bold text-gray-800">
                    {analisisTerreno.tipoSueloEstimado}
                  </span>
                </div>
                <div className="bg-gray-50 p-2 rounded-lg border border-gray-100">
                  <span className="block text-gray-400">Pendiente</span>
                  <span className="font-bold text-gray-800">
                    {analisisTerreno.pendienteGrados ?? 0}°
                    {analisisTerreno.desnivelDetectado ? ' (Desnivel)' : ' (Llano)'}
                  </span>
                </div>
                <div className="bg-gray-50 p-2 rounded-lg border border-gray-100">
                  <span className="block text-gray-400">Acceso Máq.</span>
                  <span
                    className={`font-bold capitalize ${
                      analisisTerreno.accesoMaquinaria === 'malo'
                        ? 'text-red-600'
                        : analisisTerreno.accesoMaquinaria === 'regular'
                          ? 'text-amber-600'
                          : 'text-emerald-600'
                    }`}
                  >
                    {analisisTerreno.accesoMaquinaria}
                  </span>
                </div>
                <div className="bg-gray-50 p-2 rounded-lg border border-gray-100">
                  <span className="block text-gray-400">Drenaje / Área</span>
                  <span className="font-bold text-gray-800">
                    {analisisTerreno.drenaje || 'N/D'}
                    {analisisTerreno.areaUtilEstimada ? ` · ${analisisTerreno.areaUtilEstimada}m²` : ''}
                  </span>
                </div>
              </div>

              {((analisisTerreno.barrerasDetectadas?.length || 0) > 0 ||
                (analisisTerreno.advertencias?.length || 0) > 0) && (
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-900">
                  <span className="font-bold block mb-1">Barreras y advertencias detectadas:</span>
                  <ul className="list-disc list-inside space-y-0.5">
                    {[
                      ...(analisisTerreno.barrerasDetectadas || []),
                      ...(analisisTerreno.advertencias || []),
                    ].map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Control explícito para trasladar al presupuesto */}
              <div className="border-t border-gray-100 pt-4 space-y-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Clasificación de terreno para excavación (Obra Civil):
                  </label>
                  <select
                    value={selectedTipoTerreno}
                    onChange={e => {
                      setSelectedTipoTerreno(e.target.value as TipoTerrenoExcavacion);
                      setDiagnosticoAplicado(false);
                    }}
                    className="w-full p-2 border border-gray-300 rounded-lg text-sm bg-white"
                  >
                    <option value="normal">Normal / Tierra vegetal (coef. 1.00)</option>
                    <option value="arcilloso">Arcilloso / Compacto (coef. 1.15)</option>
                    <option value="rocoso">Rocoso / Picado especial (coef. 1.45)</option>
                  </select>
                </div>

                <div>
                  <span className="text-xs font-bold text-gray-700 block mb-1.5">
                    Sobrecostes sugeridos (opcional, editables):
                  </span>
                  {editableCosts.length === 0 ? (
                    <p className="text-xs text-gray-500 bg-gray-50 p-2 rounded">
                      No se detectaron sobrecostes adicionales obligatorios.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {editableCosts.map((c, i) => (
                        <div
                          key={i}
                          className="flex items-center justify-between gap-2 bg-orange-50/70 p-2 rounded-lg border border-orange-100 text-xs"
                        >
                          <label className="flex items-center gap-2 flex-1 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={c.incluir}
                              onChange={e => {
                                setEditableCosts(prev =>
                                  prev.map((item, idx) =>
                                    idx === i ? { ...item, incluir: e.target.checked } : item
                                  )
                                );
                                setDiagnosticoAplicado(false);
                              }}
                            />
                            <span className="text-orange-950 font-medium">{c.concepto}</span>
                          </label>
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              min={0}
                              step={10}
                              value={c.importe}
                              onChange={e => {
                                const val = parseFloat(e.target.value);
                                setEditableCosts(prev =>
                                  prev.map((item, idx) =>
                                    idx === i
                                      ? { ...item, importe: Number.isFinite(val) ? Math.max(0, val) : 0 }
                                      : item
                                  )
                                );
                                setDiagnosticoAplicado(false);
                              }}
                              className="w-20 px-2 py-1 border border-orange-200 rounded text-right font-mono bg-white"
                            />
                            <span className="font-bold text-orange-900">€</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleApplyToBudget}
                  className={`w-full py-2.5 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 ${
                    diagnosticoAplicado
                      ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                      : 'bg-navy text-white hover:bg-blue-900'
                  }`}
                >
                  <CheckCircle2 size={16} />
                  {diagnosticoAplicado
                    ? 'Diagnóstico aplicado al presupuesto (Actualizar)'
                    : 'Aplicar diagnóstico al presupuesto'}
                </button>
              </div>
            </div>
          ) : (
            <div className="h-full min-h-[260px] flex flex-col items-center justify-center text-gray-400 text-center p-8 bg-gray-50 rounded-2xl border border-dashed border-gray-200">
              <Sparkles size={36} className="mb-3 text-gray-300" />
              <p className="text-sm font-medium text-gray-500">
                Sube una foto del terreno y pulsa &ldquo;Analizar terreno con Gemini IA&rdquo;
              </p>
              <p className="text-xs text-gray-400 mt-1">
                También puedes avanzar directamente al Paso 13 si no necesitas diagnóstico de parcela.
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="flex justify-between mt-8 border-t border-gray-100 pt-6">
        <button
          type="button"
          onClick={prevStep}
          className="px-6 py-2 text-gray-600 hover:text-gray-900 font-medium"
        >
          ← Atrás
        </button>
        <button
          type="button"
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
