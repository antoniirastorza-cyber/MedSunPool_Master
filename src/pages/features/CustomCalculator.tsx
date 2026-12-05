import {
  Calculator,
  ChevronLeft,
  ChevronRight,
  Circle,
  Columns,
  Layers,
  Loader2,
  Magnet,
  MousePointer2,
  Save,
  Square,
  Triangle,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import FiltrationGroupSelector from '../../components/filtration/FiltrationGroupSelector';
import Pool2DBlueprint from '../../components/visualization/Pool2DBlueprint';
import Pool3DViewer from '../../components/visualization/Pool3DViewerFinal';
import { useAuth } from '../../contexts/AuthContext';
import {
  calculatePerimeter,
  calculateSurface,
  calculateVolume,
} from '../../features/presupuestos/utils/geometryHelpers';
import { normalizePoolDimensions } from '../../features/presupuestos/utils/presupuestoAdapter';
import { catalogService } from '../../services/catalogService';
import { getConfig } from '../../services/configuracionService';
import { getPreciosBase } from '../../services/preciosBaseService';
import { saveCustomQuote } from '../../services/presupuestosService';
import {
  ConfiguracionGeneral,
  GrupoFiltracion,
  PiscinaPersonalizadaPayload,
  PoolDimensions,
  PoolShapeType,
  PrecioBaseVaso,
  UnifiedCatalogItem,
} from '../../types';

const CustomCalculator: React.FC = () => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [step, setStep] = useState(0); // 0 = Shape, 1 = Dims, etc.
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Data
  const [catalogItems, setCatalogItems] = useState<UnifiedCatalogItem[]>([]);
  const [config, setConfig] = useState<ConfiguracionGeneral | null>(null);
  const [preciosBase, setPreciosBase] = useState<PrecioBaseVaso[]>([]);

  // Configuration State
  const [shape, setShape] = useState<PoolShapeType>('rectangular');
  const [dims, setDims] = useState<PoolDimensions>({
    largo: 0,
    ancho: 0,
    largo2: 0,
    ancho2: 0,
    profundidadMin: 1.2, // Default depth is useful
    profundidadMax: 1.6,
    tipoFondo: 'plano',
  });

  const [metrics, setMetrics] = useState({ area: 0, volume: 0, perimeter: 0 });

  // Selections
  const [quality, setQuality] = useState<'Premium' | 'Estándar' | 'Económica'>('Estándar');
  const [selectedIds, setSelectedIds] = useState({
    grupoFiltracion: '',
    recubrimiento: '',
    coronacion: '',
    extras: [] as string[],
  });
  const [clientName, setClientName] = useState('');
  const [comments, setComments] = useState('');

  // --- 1. Initialization ---
  useEffect(() => {
    const init = async () => {
      try {
        const [items, cfg, bases] = await Promise.all([
          catalogService.getUnifiedCatalog(),
          getConfig(),
          getPreciosBase(),
        ]);
        setCatalogItems(items);
        setConfig(cfg);
        setPreciosBase(bases);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    init();
  }, []);

  // --- 2. Real-time Metrics Calculation ---
  useEffect(() => {
    const largoVal = Number(dims.largo) || 0;
    const anchoVal = Number(dims.ancho) || 0;
    if (largoVal <= 0 && anchoVal <= 0) {
      setMetrics({ volume: 0, perimeter: 0, area: 0 });
      return;
    }

    const mappedDims: PoolDimensions = {
      ...dims,
      largo: largoVal,
      ancho: anchoVal,
      largo1: dims.largo1 ?? largoVal,
      ancho1: dims.ancho1 ?? anchoVal,
      base: dims.base ?? largoVal,
      altura: dims.altura ?? anchoVal,
      diametro: dims.diametro ?? largoVal,
      lado: dims.lado ?? largoVal,
      largo_total: dims.largo_total ?? largoVal,
      ancho_externo: dims.ancho_externo ?? anchoVal,
    };

    const area = calculateSurface(shape, mappedDims);
    const perimeter = calculatePerimeter(shape, mappedDims);
    const volume = calculateVolume(shape, mappedDims);

    setMetrics({
      volume: parseFloat(volume.toFixed(2)),
      perimeter: parseFloat(perimeter.toFixed(2)),
      area: parseFloat(area.toFixed(2)),
    });
  }, [dims, shape]);

  // Derived Filtration Groups from Catalog
  const filtrationGroups = useMemo(() => {
    return catalogItems
      .filter(i => i.tipo === 'grupo_filtracion')
      .map(i => ({ ...i, ...(i.originalData || {}) }) as unknown as GrupoFiltracion);
  }, [catalogItems]);

  // --- Auto-Select Filtration Group on Volume Change ---
  useEffect(() => {
    if (filtrationGroups.length > 0 && metrics.volume > 0) {
      // Logic duplicated from filtracionService to avoid importing service logic if simple
      // Matches volume range
      const rec = filtrationGroups.find(
        g => metrics.volume >= g.volumenMin && metrics.volume <= g.volumenMax
      );

      if (rec) {
        if (!selectedIds.grupoFiltracion) {
          setSelectedIds(prev => ({ ...prev, grupoFiltracion: rec.id! }));
        }
      }
    }
  }, [metrics.volume, filtrationGroups, selectedIds.grupoFiltracion]);

  // --- 3. Filtering Helpers ---
  const coatings = useMemo(
    () => catalogItems.filter(i => i.tipo === 'recubrimiento'),
    [catalogItems]
  );
  const copings = useMemo(() => catalogItems.filter(i => i.tipo === 'coronacion'), [catalogItems]);
  const selectedCoatingItem = useMemo(
    () => coatings.find(c => c.id === selectedIds.recubrimiento),
    [coatings, selectedIds.recubrimiento]
  );
  const selectedCopingItem = useMemo(
    () => copings.find(c => c.id === selectedIds.coronacion),
    [copings, selectedIds.coronacion]
  );
  const extrasList = useMemo(
    () =>
      catalogItems.filter(
        i => !['piscina', 'recubrimiento', 'coronacion', 'grupo_filtracion'].includes(i.tipo)
      ),
    [catalogItems]
  );

  // --- 4. Cost Calculation ---
  const costs = useMemo(() => {
    if (!config)
      return {
        vaso: 0,
        recubrimiento: 0,
        coronacion: 0,
        equipamiento: 0,
        extras: 0,
        totalNeto: 0,
        iva: 0,
        total: 0,
      };

    // Calculate Base Price (Vaso)
    // Priority: 1. Range match in preciosBase. 2. Fallback to config values.
    let vasoCost = 0;
    const volume = metrics.volume;
    const applicableRange = preciosBase.find(r => volume >= r.rangoMinM3 && volume <= r.rangoMaxM3);

    if (applicableRange) {
      // Use range price (assumed €/m² wet surface as per user instruction context)
      vasoCost = metrics.area * applicableRange.precioGunite;
      // Note: We could also log source for debugging but keeping it simple
    } else {
      // Fallback
      vasoCost = metrics.area * config.precioBaseM2 + metrics.volume * config.precioBaseM3;
    }

    // Filtration Cost
    const groupItem = catalogItems.find(i => i.id === selectedIds.grupoFiltracion);
    const eqCost = groupItem ? groupItem.precio : 0;

    const coating = catalogItems.find(i => i.id === selectedIds.recubrimiento);
    const coatingCost = coating ? coating.precio * metrics.area : 0;
    const coping = catalogItems.find(i => i.id === selectedIds.coronacion);
    const copingCost = coping ? coping.precio * metrics.perimeter : 0;

    const extrasCost = selectedIds.extras.reduce((acc, id) => {
      const p = catalogItems.find(item => item.id === id);
      return acc + (p?.precio || 0);
    }, 0);

    let multiplier = 1;
    if (quality === 'Premium') multiplier = 1.15;
    if (quality === 'Económica') multiplier = 0.9;

    const totalNeto = (vasoCost + eqCost + coatingCost + copingCost + extrasCost) * multiplier;
    const ivaAmount = totalNeto * (config.iva / 100);

    return {
      vaso: vasoCost,
      recubrimiento: coatingCost,
      coronacion: copingCost,
      equipamiento: eqCost,
      extras: extrasCost,
      totalNeto,
      iva: ivaAmount,
      total: totalNeto + ivaAmount,
    };
  }, [metrics, selectedIds, quality, config, catalogItems, preciosBase]);

  // --- 5. Save Handler ---
  const handleSave = async () => {
    if (!clientName) return alert('Por favor, ingrese el nombre del cliente.');
    setSaving(true);
    try {
      const normalizedDims = normalizePoolDimensions(dims);
      const payload: PiscinaPersonalizadaPayload = {
        tipo: 'Personalizada',
        forma: shape,
        largo: normalizedDims.largo,
        ancho: normalizedDims.ancho,
        largo2: normalizedDims.largo2,
        ancho2: normalizedDims.ancho2,
        profundidadMin: normalizedDims.profundidadMin ?? 1.2,
        profundidadMax: normalizedDims.profundidadMax ?? 1.6,
        superficie: metrics.area,
        volumen: metrics.volume,
        perimetro: metrics.perimeter,

        grupoFiltracionId: selectedIds.grupoFiltracion,
        recubrimientoId: selectedIds.recubrimiento,
        coronacionId: selectedIds.coronacion,
        extrasIds: selectedIds.extras,

        calidad: quality,
        costes: costs,
        comentarios: comments,
        fecha: new Date(),
        usuarioId: currentUser?.uid || 'unknown',
        clienteNombre: clientName,
        estado: 'Borrador',
      };

      await saveCustomQuote(payload);
      alert('Presupuesto guardado correctamente.');
      navigate('/');
    } catch (e) {
      console.error(e);
      alert('Error al guardar.');
    } finally {
      setSaving(false);
    }
  };

  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="animate-spin text-navy" size={48} />
      </div>
    );

  return (
    <div className="h-[calc(100vh-80px)] flex flex-col">
      {/* TOP BAR: Navigation & Steps */}
      <div className="bg-white border-b border-gray-200 px-6 py-3 flex justify-between items-center shrink-0">
        <div>
          <h1 className="text-xl font-bold text-navy flex items-center gap-2">
            <Calculator size={20} /> Calculadora Pro
          </h1>
        </div>
        <div className="flex gap-1">
          {[0, 1, 2, 3, 4, 5].map(s => (
            <div
              key={s}
              className={`w-8 h-1 rounded-full ${step >= s ? 'bg-cyan' : 'bg-gray-200'}`}
            ></div>
          ))}
        </div>
        <div className="font-mono font-bold text-navy">{costs.total.toLocaleString()} €</div>
      </div>

      {/* MAIN CONTENT: 3 PANE LAYOUT */}
      <div className="flex flex-1 overflow-hidden">
        {/* LEFT: CONFIGURATION WIZARD (Scrollable) */}
        <div className="w-full lg:w-1/3 border-r border-gray-200 bg-gray-50 overflow-y-auto p-6">
          {/* Step 0: Shape */}
          {step === 0 && (
            <div className="animate-fadeIn">
              <h3 className="font-bold text-navy mb-4">1. Selecciona Forma</h3>
              <div className="grid grid-cols-3 gap-2">
                <button
                  onClick={() => setShape('rectangular')}
                  className={`p-4 border rounded-xl flex flex-col items-center justify-center text-center hover:bg-white transition ${shape === 'rectangular' ? 'border-cyan bg-white shadow' : 'border-gray-200'}`}
                >
                  <Square className="mb-2 text-navy" /> <span className="text-xs">Rectangular</span>
                </button>
                <button
                  onClick={() => setShape('circular')}
                  className={`p-4 border rounded-xl flex flex-col items-center justify-center text-center hover:bg-white transition ${shape === 'circular' ? 'border-cyan bg-white shadow' : 'border-gray-200'}`}
                >
                  <Circle className="mb-2 text-navy" /> <span className="text-xs">Circular</span>
                </button>
                <button
                  onClick={() => setShape('ovalada')}
                  className={`p-4 border rounded-xl flex flex-col items-center justify-center text-center hover:bg-white transition ${shape === 'ovalada' ? 'border-cyan bg-white shadow' : 'border-gray-200'}`}
                >
                  <Circle className="mb-2 text-navy scale-x-125" />{' '}
                  <span className="text-xs">Ovalada</span>
                </button>
                <button
                  onClick={() => setShape('triangulo')}
                  className={`p-4 border rounded-xl flex flex-col items-center justify-center text-center hover:bg-white transition ${shape === 'triangulo' ? 'border-cyan bg-white shadow' : 'border-gray-200'}`}
                >
                  <Triangle className="mb-2 text-navy" /> <span className="text-xs">Triángulo</span>
                </button>
                <button
                  onClick={() => setShape('l_shape')}
                  className={`p-4 border rounded-xl flex flex-col items-center justify-center text-center hover:bg-white transition ${shape === 'l_shape' ? 'border-cyan bg-white shadow' : 'border-gray-200'}`}
                >
                  <Layers className="mb-2 text-navy" /> <span className="text-xs">Forma en L</span>
                </button>
                <button
                  onClick={() => setShape('rinon')}
                  className={`p-4 border rounded-xl flex flex-col items-center justify-center text-center hover:bg-white transition ${shape === 'rinon' ? 'border-cyan bg-white shadow' : 'border-gray-200'}`}
                >
                  <MousePointer2 className="mb-2 text-navy" />{' '}
                  <span className="text-xs">Riñón</span>
                </button>
                <button
                  onClick={() => setShape('u_shape')}
                  className={`p-4 border rounded-xl flex flex-col items-center justify-center text-center hover:bg-white transition ${shape === 'u_shape' ? 'border-cyan bg-white shadow' : 'border-gray-200'}`}
                >
                  <Magnet className="mb-2 text-navy rotate-180" />{' '}
                  <span className="text-xs">Forma U</span>
                </button>
                <button
                  onClick={() => setShape('forma_t')}
                  className={`p-4 border rounded-xl flex flex-col items-center justify-center text-center hover:bg-white transition ${shape === 'forma_t' ? 'border-cyan bg-white shadow' : 'border-gray-200'}`}
                >
                  <Columns className="mb-2 text-navy -rotate-90" />{' '}
                  <span className="text-xs">Forma T</span>
                </button>
              </div>
            </div>
          )}

          {/* Step 1: Dimensions */}
          {step === 1 && (
            <div className="animate-fadeIn space-y-4">
              <h3 className="font-bold text-navy mb-4">2. Dimensiones y Profundidad</h3>
              <div className="bg-white p-4 rounded-xl shadow-sm space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                    Largo Principal (m)
                  </label>
                  <input
                    type="number"
                    value={dims.largo}
                    onChange={e => setDims({ ...dims, largo: parseFloat(e.target.value) })}
                    className="w-full p-2 border rounded font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                    Ancho Principal (m)
                  </label>
                  <input
                    type="number"
                    value={dims.ancho}
                    onChange={e => setDims({ ...dims, ancho: parseFloat(e.target.value) })}
                    className="w-full p-2 border rounded font-bold"
                  />
                </div>
                {shape === 'l_shape' && (
                  <>
                    <div>
                      <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                        Largo Extensión (m)
                      </label>
                      <input
                        type="number"
                        value={dims.largo2}
                        onChange={e => setDims({ ...dims, largo2: parseFloat(e.target.value) })}
                        className="w-full p-2 border rounded font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                        Ancho Extensión (m)
                      </label>
                      <input
                        type="number"
                        value={dims.ancho2}
                        onChange={e => setDims({ ...dims, ancho2: parseFloat(e.target.value) })}
                        className="w-full p-2 border rounded font-bold"
                      />
                    </div>
                  </>
                )}
                <div className="grid grid-cols-2 gap-2 pt-2 border-t">
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                      Prof. Mín
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={dims.profundidadMin}
                      onChange={e =>
                        setDims({ ...dims, profundidadMin: parseFloat(e.target.value) })
                      }
                      className="w-full p-2 border rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                      Prof. Máx
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={dims.profundidadMax}
                      onChange={e =>
                        setDims({ ...dims, profundidadMax: parseFloat(e.target.value) })
                      }
                      className="w-full p-2 border rounded"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Filtration (UPDATED WITH GROUPS) */}
          {step === 2 && (
            <div className="animate-fadeIn space-y-4">
              <h3 className="font-bold text-navy">3. Sistema de Filtración</h3>

              <FiltrationGroupSelector
                volume={metrics.volume}
                groups={filtrationGroups}
                catalog={catalogItems} // Pass catalogItems here
                selectedGroupId={selectedIds.grupoFiltracion}
                onSelect={id => setSelectedIds({ ...selectedIds, grupoFiltracion: id })}
              />
            </div>
          )}

          {/* Step 3: Coating/Coping */}
          {step === 3 && (
            <div className="animate-fadeIn space-y-4">
              <h3 className="font-bold text-navy">4. Acabados</h3>
              <label className="block text-xs font-bold text-gray-500">Recubrimiento (Vaso)</label>
              <div className="grid grid-cols-2 gap-2">
                {coatings.map(p => {
                  const imgUrl =
                    p.imagenes && Array.isArray(p.imagenes) && p.imagenes.length > 0
                      ? p.imagenes[0].url
                      : p.image;
                  return (
                    <div
                      key={p.id}
                      onClick={() => setSelectedIds({ ...selectedIds, recubrimiento: p.id })}
                      className={`p-2 border rounded bg-white text-center cursor-pointer ${selectedIds.recubrimiento === p.id ? 'border-cyan ring-1 ring-cyan' : ''}`}
                    >
                      {imgUrl && (
                        <img src={imgUrl} className="w-full h-16 object-cover rounded mb-1" />
                      )}
                      <div className="text-xs font-bold">{p.nombre}</div>
                      <div className="text-xs text-navy mt-1 font-mono">
                        {p.precio.toFixed(2)} €/m²
                      </div>
                    </div>
                  );
                })}
              </div>
              <label className="block text-xs font-bold text-gray-500 mt-4">
                Coronación (Borde)
              </label>
              <div className="grid grid-cols-2 gap-2">
                {copings.map(p => {
                  const imgUrl =
                    p.imagenes && Array.isArray(p.imagenes) && p.imagenes.length > 0
                      ? p.imagenes[0].url
                      : p.image;

                  return (
                    <div
                      key={p.id}
                      onClick={() => setSelectedIds({ ...selectedIds, coronacion: p.id })}
                      className={`p-2 border rounded bg-white text-center cursor-pointer ${selectedIds.coronacion === p.id ? 'border-cyan ring-1 ring-cyan' : ''}`}
                    >
                      {imgUrl && (
                        <img src={imgUrl} className="w-full h-16 object-cover rounded mb-1" />
                      )}
                      <div className="text-xs font-bold">{p.nombre}</div>
                      <div className="text-xs text-navy mt-1 font-mono">
                        {p.precio.toFixed(2)} €/ml
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Step 4: Quality & Extras */}
          {step === 4 && (
            <div className="animate-fadeIn space-y-4">
              <h3 className="font-bold text-navy">5. Extras y Calidad</h3>
              <div className="flex gap-2">
                {(['Económica', 'Estándar', 'Premium'] as const).map(q => (
                  <button
                    key={q}
                    onClick={() => setQuality(q)}
                    className={`flex-1 py-2 text-xs font-bold rounded border ${quality === q ? 'bg-navy text-white' : 'bg-white'}`}
                  >
                    {q}
                  </button>
                ))}
              </div>
              <div className="space-y-2">
                {extrasList.map(p => (
                  <label
                    key={p.id}
                    className="flex items-center gap-2 p-2 bg-white border rounded cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={selectedIds.extras.includes(p.id)}
                      onChange={e => {
                        if (e.target.checked)
                          setSelectedIds(prev => ({ ...prev, extras: [...prev.extras, p.id] }));
                        else
                          setSelectedIds(prev => ({
                            ...prev,
                            extras: prev.extras.filter(id => id !== p.id),
                          }));
                      }}
                    />
                    <span className="text-sm flex-1">{p.nombre}</span>
                    <span className="text-xs font-bold">{p.precio}€</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Step 5: Finish */}
          {step === 5 && (
            <div className="animate-fadeIn space-y-4">
              <h3 className="font-bold text-navy">6. Finalizar</h3>
              <input
                placeholder="Nombre Cliente"
                value={clientName}
                onChange={e => setClientName(e.target.value)}
                className="w-full p-3 border rounded"
              />
              <textarea
                placeholder="Notas..."
                value={comments}
                onChange={e => setComments(e.target.value)}
                className="w-full p-3 border rounded h-24"
              />
              <button
                onClick={handleSave}
                disabled={saving}
                className="w-full bg-cyan text-white py-3 rounded font-bold hover:bg-[#138496] flex justify-center gap-2"
              >
                {saving ? <Loader2 className="animate-spin" /> : <Save />} Guardar
              </button>
            </div>
          )}

          {/* Nav Buttons */}
          <div className="flex justify-between mt-8 pt-4 border-t border-gray-200">
            <button
              onClick={() => setStep(s => Math.max(0, s - 1))}
              disabled={step === 0}
              className="text-gray-500 disabled:opacity-30 font-bold flex items-center"
            >
              <ChevronLeft size={16} /> Atrás
            </button>
            {step < 5 && (
              <button
                onClick={() => setStep(s => Math.min(5, s + 1))}
                className="bg-navy text-white px-6 py-2 rounded-lg font-bold flex items-center hover:bg-[#152e4d]"
              >
                Siguiente <ChevronRight size={16} />
              </button>
            )}
          </div>
        </div>

        {/* CENTER: 3D VISUALIZER */}
        <div className="hidden md:block md:w-1/3 lg:w-1/2 bg-gray-200 relative">
          <Pool3DViewer
            shape={shape}
            dims={dims}
            textureUrl={selectedCoatingItem?.imagenUrl}
            copingUrl={selectedCopingItem?.imagenUrl}
            recubrimiento={
              selectedCoatingItem
                ? {
                    id: selectedCoatingItem.id,
                    nombre: selectedCoatingItem.nombre,
                    tipo: selectedCoatingItem.nombre,
                    precio: selectedCoatingItem.precio,
                    imagenUrl: selectedCoatingItem.imagenUrl,
                  }
                : null
            }
            coronacion={
              selectedCopingItem
                ? {
                    id: selectedCopingItem.id,
                    nombre: selectedCopingItem.nombre,
                    tipo: selectedCopingItem.nombre,
                    precio: selectedCopingItem.precio,
                    imagenUrl: selectedCopingItem.imagenUrl,
                  }
                : null
            }
          />
        </div>

        {/* RIGHT: 2D BLUEPRINT & STATS */}
        <div className="w-full lg:w-1/6 border-l border-gray-200 bg-white p-4 flex flex-col overflow-y-auto">
          <h4 className="text-xs font-bold text-gray-400 uppercase mb-2">Plano Técnico</h4>
          <div className="border border-gray-100 rounded-lg mb-4 bg-white">
            <Pool2DBlueprint shape={shape} dims={dims} />
          </div>

          <h4 className="text-xs font-bold text-gray-400 uppercase mb-2">Métricas</h4>
          <div className="bg-blue-50 p-3 rounded-lg space-y-2 mb-4">
            <div className="flex justify-between text-sm">
              <span>Volumen</span> <span className="font-bold">{metrics.volume} m³</span>
            </div>
            <div className="flex justify-between text-sm">
              <span>Superficie</span> <span className="font-bold">{metrics.area} m²</span>
            </div>
            <div className="flex justify-between text-sm">
              <span>Perímetro</span> <span className="font-bold">{metrics.perimeter} ml</span>
            </div>
          </div>

          <h4 className="text-xs font-bold text-gray-400 uppercase mb-2">Costes</h4>
          <div className="space-y-1 text-xs">
            <div className="flex justify-between">
              <span>Estructura</span> <span>{costs.vaso.toFixed(0)}€</span>
            </div>
            <div className="flex justify-between">
              <span>Filtración</span> <span>{costs.equipamiento.toFixed(0)}€</span>
            </div>
            <div className="flex justify-between">
              <span>Acabados</span>{' '}
              <span>{(costs.recubrimiento + costs.coronacion).toFixed(0)}€</span>
            </div>
          </div>
          <div className="mt-auto pt-4 border-t">
            <div className="text-xs text-gray-500 text-right">Total Estimado</div>
            <div className="text-2xl font-bold text-navy text-right">
              {costs.total.toLocaleString()} €
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CustomCalculator;
