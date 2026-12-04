import {
  AlertTriangle,
  Camera,
  Eye,
  EyeOff,
  FileText,
  History,
  Layers,
  Loader2,
  MapPin,
  Maximize,
  Save,
  Upload,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { getAnalysisHistory, saveAnalysis } from '../../services/analisisTerrenoService';
import { analyzeTerrainMedia } from '../../services/gemini';
import { AnalisisTerreno, UserRole } from '../../types';

const TerrainAnalyzer: React.FC = () => {
  const { currentUser } = useAuth();
  const isAdmin = currentUser?.role === UserRole.ADMIN;

  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [address, setAddress] = useState('');
  const [files, setFiles] = useState<{ url: string; base64: string; type: 'image' | 'video' }[]>(
    []
  );
  const [analysis, setAnalysis] = useState<AnalisisTerreno | null>(null);
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<AnalisisTerreno[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  // Load history on mount
  useEffect(() => {
    const loadHist = async () => {
      const h = await getAnalysisHistory();
      setHistory(h);
    };
    loadHist();
  }, []);

  // Geolocation Handler
  const handleGeolocate = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        pos => {
          setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
          // Mock reverse geocoding if no API key for it
          setAddress(`${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`);
        },
        err => alert('Permiso de ubicación denegado.')
      );
    }
  };

  // File Handler
  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles: { url: string; base64: string; type: 'image' | 'video' }[] = [];

      for (let i = 0; i < e.target.files.length; i++) {
        const file = e.target.files[i];
        const url = URL.createObjectURL(file);
        const base64 = await new Promise<string>(resolve => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result as string);
          reader.readAsDataURL(file);
        });

        newFiles.push({
          url,
          base64,
          type: file.type.startsWith('video') ? 'video' : 'image',
        });
      }
      setFiles(prev => [...prev, ...newFiles]);
    }
  };

  // Analyze Handler
  const handleAnalyze = async () => {
    if (files.length === 0) return alert('Sube al menos una imagen o vídeo.');
    setLoading(true);
    try {
      const imageBase64s = files.filter(f => f.type === 'image').map(f => f.base64);
      // Note: Video processing in this demo extracts first frame or assumes user uploaded images mostly.
      // Real implementation would extract frames from video blob.

      const result = await analyzeTerrainMedia(imageBase64s, address || 'Ubicación desconocida');

      const newAnalysis: AnalisisTerreno = {
        direccion: address,
        ubicacion: location || { lat: 0, lng: 0 },
        imagenes: files.map(f => f.url), // In real app, upload to Storage first
        videos: [],
        ...result,
        sugerenciaCostesExtra: result.costEstimates || [],
        visibleEnPresupuesto: false,
        usuarioId: currentUser?.uid || 'unknown',
      };

      setAnalysis(newAnalysis);
    } catch (e) {
      console.error(e);
      alert('Error en el análisis IA.');
    } finally {
      setLoading(false);
    }
  };

  // Save Handler
  const handleSave = async () => {
    if (!analysis) return;
    try {
      await saveAnalysis(analysis);
      alert('Análisis guardado en historial.');
      const h = await getAnalysisHistory();
      setHistory(h);
    } catch (e) {
      alert('Error al guardar.');
    }
  };

  // Helper for Soil Color
  const getSoilColor = (type: string) => {
    const t = type.toLowerCase();
    if (t.includes('roca')) return 'bg-gray-600 text-white';
    if (t.includes('arcilla')) return 'bg-red-700 text-white';
    if (t.includes('arena')) return 'bg-yellow-200 text-yellow-800';
    return 'bg-green-100 text-green-800';
  };

  return (
    <div className="max-w-7xl mx-auto pb-12">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-navy flex items-center gap-2">
            <MapPin className="text-cyan" /> Análisis Inteligente de Terreno
          </h1>
          <p className="text-sm text-gray-500">
            Evaluación técnica por IA para instalación de piscinas.
          </p>
        </div>
        <button
          onClick={() => setShowHistory(!showHistory)}
          className="bg-white border border-gray-300 text-navy px-4 py-2 rounded hover:bg-gray-50 flex items-center gap-2"
        >
          <History size={18} /> Historial
        </button>
      </div>

      {showHistory && (
        <div className="bg-white p-4 rounded-[12px] shadow-soft mb-6 overflow-x-auto">
          <h3 className="font-bold text-navy mb-2">Análisis Recientes</h3>
          <div className="flex gap-4">
            {history.map(h => (
              <div
                key={h.id}
                onClick={() => setAnalysis(h)}
                className="min-w-[200px] border rounded p-3 cursor-pointer hover:bg-blue-50"
              >
                <div className="text-xs text-gray-500">
                  {new Date(h.fecha?.seconds * 1000).toLocaleDateString()}
                </div>
                <div className="font-bold text-sm truncate">{h.direccion}</div>
                <div className={`text-xs px-1 rounded mt-1 w-fit ${getSoilColor(h.tipoSuelo)}`}>
                  {h.tipoSuelo}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* LEFT: INPUTS */}
        <div className="space-y-6">
          {/* 1. Location */}
          <div className="bg-white p-6 rounded-[12px] shadow-soft">
            <h3 className="font-bold text-navy mb-4 flex items-center gap-2">
              <MapPin size={20} /> Ubicación del Terreno
            </h3>

            <div className="relative h-64 bg-gray-100 rounded-lg mb-4 overflow-hidden flex items-center justify-center border border-gray-200">
              {location ? (
                // Simplified Map Representation
                <div className="w-full h-full bg-blue-50 flex flex-col items-center justify-center relative">
                  <div
                    className="absolute inset-0 opacity-20"
                    style={{
                      backgroundImage: 'radial-gradient(#1B3A5F 1px, transparent 1px)',
                      backgroundSize: '20px 20px',
                    }}
                  ></div>
                  <MapPin size={48} className="text-red-500 drop-shadow-lg -mt-8 animate-bounce" />
                  <p className="text-navy font-bold mt-2">{address}</p>
                  <p className="text-xs text-gray-500">
                    Lat: {location.lat.toFixed(4)}, Lng: {location.lng.toFixed(4)}
                  </p>
                </div>
              ) : (
                <p className="text-gray-400 text-sm">Mapa no activo. Seleccione ubicación.</p>
              )}

              <button
                onClick={handleGeolocate}
                className="absolute bottom-4 right-4 bg-white p-2 rounded shadow hover:bg-gray-100 text-navy"
                title="Usar mi ubicación actual"
              >
                <MapPin size={20} />
              </button>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={address}
                onChange={e => setAddress(e.target.value)}
                placeholder="Dirección completa..."
                className="flex-1 p-2 border rounded focus:border-cyan"
              />
            </div>
          </div>

          {/* 2. Media Upload */}
          <div className="bg-white p-6 rounded-[12px] shadow-soft">
            <h3 className="font-bold text-navy mb-4 flex items-center gap-2">
              <Camera size={20} /> Captura Visual (Gemini Vision)
            </h3>

            <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:bg-gray-50 transition-colors cursor-pointer relative">
              <input
                type="file"
                multiple
                accept="image/*,video/*"
                onChange={handleFileSelect}
                className="absolute inset-0 opacity-0 cursor-pointer"
              />
              <Upload className="mx-auto text-gray-400 mb-2" size={32} />
              <p className="text-sm text-gray-600 font-medium">
                Arrastra fotos/videos o haz clic para subir
              </p>
              <p className="text-xs text-gray-400 mt-1">Soporta JPG, PNG, MP4</p>
            </div>

            {files.length > 0 && (
              <div className="grid grid-cols-4 gap-2 mt-4">
                {files.map((f, i) => (
                  <div key={i} className="aspect-square rounded overflow-hidden border relative">
                    {f.type === 'video' ? (
                      <video src={f.url} className="w-full h-full object-cover" />
                    ) : (
                      <img src={f.url} className="w-full h-full object-cover" />
                    )}
                  </div>
                ))}
              </div>
            )}

            <button
              onClick={handleAnalyze}
              disabled={loading || files.length === 0}
              className="w-full mt-6 bg-navy text-white py-3 rounded-lg font-bold hover:bg-[#152e4d] disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? <Loader2 className="animate-spin" /> : <Layers />}
              Analizar Terreno con IA
            </button>
          </div>
        </div>

        {/* RIGHT: ANALYSIS RESULTS */}
        <div className="space-y-6">
          {analysis ? (
            <div className="bg-white p-6 rounded-[12px] shadow-soft border-t-4 border-cyan animate-fadeIn">
              <div className="flex justify-between items-start mb-6">
                <h2 className="text-xl font-bold text-navy">Resultado del Análisis</h2>
                <div className="flex items-center gap-2">
                  {isAdmin && (
                    <button
                      onClick={() =>
                        setAnalysis({
                          ...analysis,
                          visibleEnPresupuesto: !analysis.visibleEnPresupuesto,
                        })
                      }
                      className={`p-2 rounded text-xs font-bold flex items-center gap-1 ${analysis.visibleEnPresupuesto ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}
                    >
                      {analysis.visibleEnPresupuesto ? <Eye size={14} /> : <EyeOff size={14} />}
                      {analysis.visibleEnPresupuesto ? 'Visible en PDF' : 'Oculto'}
                    </button>
                  )}
                </div>
              </div>

              {/* Grid of Details */}
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="p-4 bg-gray-50 rounded-lg border border-gray-100">
                  <span className="text-xs text-gray-500 uppercase block mb-1">Tipo de Suelo</span>
                  <span
                    className={`font-bold px-2 py-1 rounded text-sm ${getSoilColor(analysis.tipoSuelo)}`}
                  >
                    {analysis.tipoSuelo}
                  </span>
                </div>
                <div className="p-4 bg-gray-50 rounded-lg border border-gray-100">
                  <span className="text-xs text-gray-500 uppercase block mb-1">Pendiente Est.</span>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${analysis.pendientes > 15 ? 'bg-red-500' : analysis.pendientes > 5 ? 'bg-orange-400' : 'bg-green-500'}`}
                        style={{ width: `${Math.min(analysis.pendientes * 3, 100)}%` }}
                      ></div>
                    </div>
                    <span className="font-bold text-navy text-sm">{analysis.pendientes}°</span>
                  </div>
                </div>
                <div className="p-4 bg-gray-50 rounded-lg border border-gray-100">
                  <span className="text-xs text-gray-500 uppercase block mb-1">Área Útil Est.</span>
                  <span className="font-bold text-navy text-lg flex items-center gap-1">
                    <Maximize size={16} /> {analysis.areaUtil} m²
                  </span>
                </div>
                <div className="p-4 bg-gray-50 rounded-lg border border-gray-100">
                  <span className="text-xs text-gray-500 uppercase block mb-1">Drenaje</span>
                  <span
                    className={`font-bold text-sm ${analysis.drenaje === 'Malo' ? 'text-red-600' : 'text-green-600'}`}
                  >
                    {analysis.drenaje}
                  </span>
                </div>
              </div>

              {/* Warnings */}
              {(analysis.advertencias.length > 0 || analysis.barreras.length > 0) && (
                <div className="bg-orange-50 border-l-4 border-orange-400 p-4 mb-6">
                  <h4 className="font-bold text-orange-800 flex items-center gap-2 mb-2">
                    <AlertTriangle size={18} /> Advertencias y Barreras
                  </h4>
                  <ul className="list-disc list-inside text-sm text-orange-700 space-y-1">
                    {[...analysis.advertencias, ...analysis.barreras].map((w, i) => (
                      <li key={i}>{w}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Recommendation */}
              <div className="mb-6">
                <h4 className="font-bold text-navy mb-2 flex items-center gap-2">
                  <FileText size={18} /> Recomendación IA
                </h4>
                <p className="text-sm text-gray-700 bg-blue-50 p-3 rounded-lg border border-blue-100 italic">
                  "{analysis.recomendacionIA}"
                </p>
              </div>

              {/* Costs (Admin Only) */}
              {isAdmin && (
                <div className="mb-6 border-t pt-4">
                  <h4 className="font-bold text-navy mb-2">Sugerencia Costes Extra (Validar)</h4>
                  {analysis.sugerenciaCostesExtra.length > 0 ? (
                    <div className="space-y-2">
                      {analysis.sugerenciaCostesExtra.map((cost, idx) => (
                        <div
                          key={idx}
                          className="flex justify-between text-sm p-2 bg-gray-50 rounded hover:bg-gray-100"
                        >
                          <span>{cost.concepto}</span>
                          <span className="font-mono font-bold">{cost.valor} €</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-gray-400">
                      No se detectaron costes extra significativos.
                    </p>
                  )}
                </div>
              )}

              <button
                onClick={handleSave}
                className="w-full bg-cyan text-white py-3 rounded-lg font-bold hover:bg-[#138496] flex items-center justify-center gap-2"
              >
                <Save size={18} /> Guardar en Expediente
              </button>
            </div>
          ) : (
            <div className="bg-white p-12 rounded-[12px] shadow-soft flex flex-col items-center justify-center text-center h-full border-2 border-dashed border-gray-200">
              <div className="bg-gray-50 p-4 rounded-full mb-4">
                <Layers size={48} className="text-gray-300" />
              </div>
              <h3 className="text-lg font-bold text-gray-400">Esperando Análisis</h3>
              <p className="text-sm text-gray-400 max-w-xs mt-2">
                Sube imágenes del terreno y haz clic en "Analizar" para obtener el informe técnico.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TerrainAnalyzer;
