import { AlertTriangle, Info, MapPin } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { PoolDimensions as PoolDimensions3D } from '../../features/presupuestos/components/scene/types';
import {
  Escalera,
  ImpermeabilizacionSeleccion,
  Material,
  TipoEscalera,
} from '../../features/presupuestos/types/presupuestos';
import {
  buildCenteredPoolSvgPath,
  normalizePoolShapeName,
} from '../../features/presupuestos/utils/pool3DGeometry';
import { isCurvedSideForShape } from '../../features/presupuestos/utils/stairGeometry';
import { DEFAULT_STAIR_PARAMS, escalerasCalculator } from '../../services/escalerasCalculator';
import {
  CircularStairStyle,
  ExteriorStairShape,
  PoolDimensions,
  StairCalculationResult,
  StairParams,
  StairPricingConfig,
  StairQuoteLine,
  StairType,
} from '../../types/stairs';
import Pool3DUnifiedViewer from '../visualization/Pool3DUnifiedViewer';
import Stair2DPlant from './Stair2DPlant';
import Stair2DSide from './Stair2DSide';
import Stair3DViewer from './Stair3DViewer';
import StairPoolSelector from './StairPoolSelector';

interface StairConfiguratorProps {
  type: StairType;
  // poolDepth is legacy, now we use poolDimensions within params or state
  initialParams?: StairParams;
  pricingConfig: StairPricingConfig;
  poolShape?: string;
  poolDims?: Partial<PoolDimensions3D> | null;
  recubrimiento?: Material | null;
  impermeabilizacion?: ImpermeabilizacionSeleccion | null;
  coronacion?: Material | null;
  onSave: (quoteLine: StairQuoteLine) => void;
  onCancel: () => void;
}

const StairConfigurator: React.FC<StairConfiguratorProps> = ({
  type,
  initialParams,
  pricingConfig,
  poolShape,
  poolDims,
  recubrimiento,
  impermeabilizacion,
  coronacion,
  onSave,
  onCancel,
}) => {
  // Step State: 'pool' -> 'config'
  const [step, setStep] = useState<'pool' | 'config'>(
    initialParams?.poolDimensions ? 'config' : 'pool'
  );

  // States
  const [activeType, setActiveType] = useState<StairType>(type);
  const [params, setParams] = useState<StairParams>(() => ({
    ...DEFAULT_STAIR_PARAMS,
    poolSide: 'west',
    ...(initialParams || {}),
    ...(type === 'exterior' && !initialParams?.exteriorShape
      ? { exteriorShape: 'recta' as ExteriorStairShape }
      : {}),
  }));
  const [manualStyleChosen, setManualStyleChosen] = useState<boolean>(
    Boolean(initialParams?.circularStyle)
  );

  useEffect(() => {
    setActiveType(type);
  }, [type]);

  // Specific for INOX
  const [inoxModel, setInoxModel] = useState<number>(5);

  // Recubrimiento
  const [recubrimientoId, setRecubrimientoId] = useState<string>('aluminio');
  const [includeRecubrimiento, setIncludeRecubrimiento] = useState<boolean>(true);

  const [result, setResult] = useState<StairCalculationResult | null>(null);

  const currentSide = params.poolSide || 'west';
  const normalizedShape = normalizePoolShapeName(poolShape);
  const isCurvedWall = isCurvedSideForShape(normalizedShape, currentSide);

  // Recalculate Logic
  useEffect(() => {
    const calc = escalerasCalculator.calculate(
      activeType,
      params,
      pricingConfig,
      inoxModel,
      includeRecubrimiento ? recubrimientoId : undefined
    );
    setResult(calc);
  }, [activeType, params, inoxModel, recubrimientoId, includeRecubrimiento, pricingConfig]);

  // Handlers
  const handleParamChange = (key: keyof StairParams, value: any) => {
    setParams(prev => {
      const next: StairParams = { ...prev, [key]: value };
      if (key === 'poolSide') {
        const nextSide = value as 'north' | 'south' | 'east' | 'west';
        const isNextLong = nextSide === 'north' || nextSide === 'south';
        const sideSpan = isNextLong
          ? prev.poolDimensions?.length || poolDims?.largo || 8
          : prev.poolDimensions?.width || poolDims?.ancho || 4;
        if (activeType === 'interior_circular') {
          if (normalizedShape === 'romana' && nextSide === 'east' && !manualStyleChosen) {
            next.circularStyle = 'coliseo';
            next.diametro = Math.min(sideSpan, Math.max(2.0, sideSpan));
          } else if (next.diametro && next.diametro > sideSpan) {
            next.diametro = sideSpan;
          }
        } else if (next.largoEscalones && next.largoEscalones > sideSpan) {
          next.largoEscalones = sideSpan;
        }
      }
      return next;
    });
  };

  const handleTogglePlacement = (targetPlacement: 'interior' | 'exterior') => {
    const isRoundFamily =
      activeType === 'interior_circular' ||
      (activeType === 'exterior' && params.exteriorShape === 'circular');
    if (targetPlacement === 'interior') {
      setActiveType(isRoundFamily ? 'interior_circular' : 'interior_recta');
    } else {
      setActiveType('exterior');
      setParams(prev => ({
        ...prev,
        exteriorShape: isRoundFamily ? 'circular' : 'recta',
      }));
    }
  };

  const handleSelectCircularStyle = (style: CircularStairStyle) => {
    setManualStyleChosen(true);
    setParams(prev => {
      const side = prev.poolSide || 'west';
      const isLong = side === 'north' || side === 'south';
      const sideSpan = isLong
        ? prev.poolDimensions?.length || poolDims?.largo || 8
        : prev.poolDimensions?.width || poolDims?.ancho || 4;
      const nextDiam =
        style === 'coliseo'
          ? Math.min(sideSpan, Math.max(prev.diametro || 2, Math.min(sideSpan, sideSpan)))
          : prev.diametro || 2;
      return {
        ...prev,
        circularStyle: style,
        diametro: nextDiam,
      };
    });
  };

  const handlePoolSelect = (dims: PoolDimensions, name: string) => {
    void name;
    setParams(prev => ({
      ...prev,
      poolDimensions: dims,
      numeroEscalones: Math.round(dims.depth / prev.altoEscalon),
    }));
    setStep('config');
  };

  const handleCreateQuoteLine = () => {
    if (!result || !result.valid) return;

    const matInfo = pricingConfig.materiales_recubrimiento?.find(m => m.id === recubrimientoId);
    let precioML = 0;
    if (matInfo) {
      precioML = (matInfo as any).precio_ml || matInfo.precio_ml_default || 0;
    }

    const circularStyleLabel =
      (result.params.circularStyle || 'abanico') === 'coliseo' ? 'Coliseo' : 'Abanico';
    const exteriorShapeLabel =
      result.params.exteriorShape === 'circular' ? 'Circular (Romana)' : 'Recta';

    const line: StairQuoteLine = {
      nombre:
        activeType === 'inox'
          ? `Escalera INOX ${inoxModel} escalones`
          : activeType === 'interior_recta'
            ? 'Escalera Interior Recta'
            : activeType === 'interior_circular'
              ? `Escalera Interior Circular (${circularStyleLabel})`
              : `Escalera Exterior ${exteriorShapeLabel}`,
      tipo: activeType,
      cantidad: 1,
      unidad: 'ud',

      parametros: activeType !== 'inox' ? result.params : undefined,

      recubrimiento:
        activeType !== 'inox' && includeRecubrimiento
          ? {
              aplicable: true,
              incluido: true,
              material: recubrimientoId,
              ml_calculados: result.metrics.ml_borde,
              precio_ml: precioML,
              subtotal_recubrimiento: result.pricing.precioRecubrimiento,
            }
          : undefined,

      precioBase: result.pricing.precioEscalera,
      precioUnitario: result.pricing.subtotal,
      subtotal: result.pricing.subtotal,
      iva: result.pricing.iva,
      total: result.pricing.total,
      timestamp: new Date().toISOString(),
    };

    onSave(line);
  };

  // Obtain materials directly from config to render UI
  const MATERIALS = pricingConfig.materiales_recubrimiento || [];

  const liveParams = result?.params || params;
  const previewEscalera = useMemo<Escalera>(
    () => ({
      tipo: activeType as TipoEscalera,
      nombre: `Escalera ${activeType}`,
      peldaños: liveParams.numeroEscalones,
      ancho: liveParams.largoEscalones || liveParams.diametro || 2,
      parametros: liveParams,
    }),
    [activeType, liveParams]
  );

  const effectivePoolDims3D = useMemo<Partial<PoolDimensions3D>>(
    () => ({
      largo: liveParams.poolDimensions?.length || 8,
      ancho: liveParams.poolDimensions?.width || 4,
      profundidadMin: liveParams.poolDimensions?.depth || 1.2,
      profundidadMax: liveParams.poolDimensions?.depth || 1.6,
      ...(poolDims || {}),
    }),
    [liveParams.poolDimensions, poolDims]
  );

  void buildCenteredPoolSvgPath;

  // POOL SELECTION STEP
  if (step === 'pool') {
    return (
      <div className="max-w-4xl mx-auto">
        <StairPoolSelector
          onSelect={handlePoolSelect}
          selectedPoolName={params.poolDimensions?.shape === 'custom' ? 'Personalizada' : undefined}
        />
        <div className="text-center mt-4">
          <button onClick={onCancel} className="text-gray-500 hover:underline">
            Cancelar
          </button>
        </div>
      </div>
    );
  }

  // --- RENDER INOX PANEL ---
  if (activeType === 'inox') {
    return (
      <div className="bg-white p-6 rounded-xl shadow-soft">
        <div className="flex justify-between mb-4">
          <h2 className="text-xl font-bold text-navy">Configurar Modelo INOX</h2>
          <button onClick={() => setStep('pool')} className="text-sm text-cyan hover:underline">
            Cambiar Piscina
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[3, 4, 5, 6].map(steps => {
            const price = pricingConfig.precios_base.inox[steps];
            return (
              <button
                key={steps}
                onClick={() => setInoxModel(steps)}
                className={`p-6 border-2 rounded-xl text-center transition-all flex flex-col items-center gap-2 ${inoxModel === steps ? 'border-cyan bg-cyan/5 ring-1 ring-cyan scale-105' : 'border-gray-100 hover:border-cyan/50'}`}
              >
                <span className="text-3xl font-bold text-navy">{steps}</span>
                <span className="text-xs font-bold text-gray-500 uppercase tracking-widest">
                  Escalones
                </span>
                <span className="text-xs text-gray-400 mt-2 font-mono">{price}€</span>
              </button>
            );
          })}
        </div>
        {ResultSummary(result, onCancel, handleCreateQuoteLine)}
      </div>
    );
  }

  // --- RENDER CONSTRUCTION PANEL (Recta, Circular, Exterior) ---
  return (
    <div className="flex flex-col lg:flex-row gap-8 h-full">
      {/* CONTROLS */}
      <div className="w-full lg:w-1/3 bg-white p-6 rounded-xl shadow-soft h-fit">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-navy flex items-center gap-2">
            <Info size={20} className="text-cyan" />
            Configuración
          </h2>
          <button
            onClick={() => setStep('pool')}
            className="text-xs text-cyan border border-cyan px-2 py-1 rounded hover:bg-cyan/10"
          >
            Cambiar Piscina
          </button>
        </div>

        {params.poolDimensions && (
          <div className="mb-4 text-xs bg-gray-50 p-2 rounded text-gray-500">
            Piscina ({params.poolDimensions.length}x{params.poolDimensions.width}m) - Prof:{' '}
            {params.poolDimensions.depth}m
          </div>
        )}

        <div className="space-y-6">
          {/* Ubicación Constructiva: Interior (dentro del vaso) vs Exterior (añadido al vaso) */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2.5">
            <span className="block text-xs font-bold text-slate-700 uppercase tracking-wide">
              Ubicación Constructiva
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleTogglePlacement('interior')}
                className={`px-3 py-2 rounded-lg text-xs font-bold border transition-all ${
                  activeType !== 'exterior'
                    ? 'bg-navy text-white border-navy shadow-xs'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-cyan'
                }`}
              >
                Interior (dentro del vaso)
              </button>
              <button
                type="button"
                onClick={() => handleTogglePlacement('exterior')}
                className={`px-3 py-2 rounded-lg text-xs font-bold border transition-all ${
                  activeType === 'exterior'
                    ? 'bg-navy text-white border-navy shadow-xs'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-cyan'
                }`}
              >
                Exterior (añadido al vaso)
              </button>
            </div>

            {activeType === 'exterior' && (
              <div className="pt-1 border-t border-slate-200/80">
                <span className="block text-[11px] font-semibold text-slate-500 mb-1.5">
                  Forma del añadido exterior
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <PosBtn
                    label="Recta (Cajón)"
                    val="recta"
                    current={params.exteriorShape || 'recta'}
                    onClick={v => handleParamChange('exteriorShape', v)}
                  />
                  <PosBtn
                    label="Circular (Romana)"
                    val="circular"
                    current={params.exteriorShape || 'recta'}
                    onClick={v => handleParamChange('exteriorShape', v)}
                  />
                </div>
              </div>
            )}

            {activeType === 'interior_circular' && (
              <div className="pt-1 border-t border-slate-200/80 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-slate-600">
                    Estilo / Dirección de bajada
                  </span>
                  {isCurvedWall && (
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
                      Coliseo recomendado en lado curvo
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleSelectCircularStyle('abanico')}
                    className={`px-2.5 py-2 rounded-lg text-xs font-bold border text-left transition-all ${
                      (params.circularStyle || 'abanico') === 'abanico'
                        ? 'bg-cyan text-white border-cyan shadow-xs'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-cyan'
                    }`}
                  >
                    <div>Abanico (Convexa)</div>
                    <div className="text-[10px] font-normal opacity-85">
                      Saliente desde lado recto
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectCircularStyle('coliseo')}
                    className={`px-2.5 py-2 rounded-lg text-xs font-bold border text-left transition-all ${
                      params.circularStyle === 'coliseo'
                        ? 'bg-cyan text-white border-cyan shadow-xs'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-cyan'
                    }`}
                  >
                    <div>Coliseo / Anfiteatro</div>
                    <div className="text-[10px] font-normal opacity-85">
                      Gradas desde borde curvo
                    </div>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Position Selection */}
          <div className="mb-4">
            <label className="block text-sm font-bold text-gray-700 mb-2 flex items-center gap-2">
              <MapPin size={16} /> Ubicación
            </label>

            {/* Side Selector */}
            <div className="grid grid-cols-4 gap-1 mb-2">
              <PosBtn
                label="Norte"
                val="north"
                current={currentSide}
                onClick={v => handleParamChange('poolSide', v)}
              />
              <PosBtn
                label="Sur"
                val="south"
                current={currentSide}
                onClick={v => handleParamChange('poolSide', v)}
              />
              <PosBtn
                label="Este"
                val="east"
                current={currentSide}
                onClick={v => handleParamChange('poolSide', v)}
              />
              <PosBtn
                label="Oeste"
                val="west"
                current={currentSide}
                onClick={v => handleParamChange('poolSide', v)}
              />
            </div>

            <label className="block text-xs font-bold text-gray-500 mb-2 mt-2">
              Posición relativa al lado
            </label>
            <div className="grid grid-cols-2 gap-2">
              <PosBtn
                label="Centro"
                val="center"
                current={params.position}
                onClick={v => handleParamChange('position', v)}
              />
              <PosBtn
                label="Esq. Izq"
                val="corner_left"
                current={params.position}
                onClick={v => handleParamChange('position', v)}
              />
              <PosBtn
                label="Esq. Der"
                val="corner_right"
                current={params.position}
                onClick={v => handleParamChange('position', v)}
              />
            </div>
          </div>

          {/* Alto Escalón */}
          <RangeControl
            label="Alto Escalón (Contrahuella)"
            val={params.altoEscalon}
            min={0.15}
            max={0.3}
            step={0.01}
            unit="m"
            onChange={v => handleParamChange('altoEscalon', v)}
          />

          {/* Profundidad Huella */}
          <RangeControl
            label="Profundidad Huella"
            val={params.profundidadHuella}
            min={0.2}
            max={0.4}
            step={0.01}
            unit="m"
            onChange={v => handleParamChange('profundidadHuella', v)}
          />

          {/* Largo / Diámetro */}
          <RangeControl
            label={
              activeType === 'interior_circular' ||
              (activeType === 'exterior' && params.exteriorShape === 'circular')
                ? 'Diámetro Escalera'
                : 'Ancho Escalera'
            }
            val={
              activeType === 'interior_circular' ||
              (activeType === 'exterior' && params.exteriorShape === 'circular')
                ? params.diametro || 2
                : params.largoEscalones || 2
            }
            min={0.8}
            max={(() => {
              const isLongSide = currentSide === 'north' || currentSide === 'south';
              return isLongSide
                ? params.poolDimensions?.length || poolDims?.largo || 8
                : params.poolDimensions?.width || poolDims?.ancho || 4;
            })()}
            step={0.1}
            unit="m"
            onChange={v =>
              handleParamChange(
                activeType === 'interior_circular' ||
                  (activeType === 'exterior' && params.exteriorShape === 'circular')
                  ? 'diametro'
                  : 'largoEscalones',
                v
              )
            }
          />

          {/* Exterior Box Inputs */}
          {activeType === 'exterior' && (
            <div className="space-y-4 pt-4 border-t border-gray-100">
              <h4 className="font-bold text-navy text-sm">Cajón de Obra Exterior</h4>
              <RangeControl
                label="Ancho Cajón (Paralelo a piscina)"
                val={params.exteriorBoxWidth || (params.largoEscalones || 2) + 0.4}
                min={params.largoEscalones || 2}
                max={(params.largoEscalones || 2) + 3}
                step={0.1}
                unit="m"
                onChange={v => handleParamChange('exteriorBoxWidth', v)}
              />
              <RangeControl
                label="Saliente (Hacia fuera)"
                val={params.exteriorBoxLength || 1.5}
                min={1.0}
                max={3.0}
                step={0.1}
                unit="m"
                onChange={v => handleParamChange('exteriorBoxLength', v)}
              />
            </div>
          )}

          {/* Recubrimiento */}
          <div className="bg-gray-50 p-4 rounded-xl border border-gray-100 mt-6">
            <div className="flex items-center justify-between mb-4">
              <span className="font-bold text-navy">Recubrimiento Borde</span>
              <input
                type="checkbox"
                checked={includeRecubrimiento}
                onChange={e => setIncludeRecubrimiento(e.target.checked)}
                className="w-5 h-5 text-cyan rounded focus:ring-cyan"
              />
            </div>

            {includeRecubrimiento && (
              <div className="grid grid-cols-2 gap-2">
                {MATERIALS.map(mat => {
                  const price = (mat as any).precio_ml || mat.precio_ml_default || 0;
                  return (
                    <button
                      key={mat.id}
                      onClick={() => setRecubrimientoId(mat.id)}
                      className={`text-xs p-2 rounded border text-left flex flex-col gap-1 transition-all ${
                        recubrimientoId === mat.id
                          ? 'border-cyan bg-white shadow-sm ring-1 ring-cyan'
                          : 'border-gray-200 hover:bg-white'
                      }`}
                    >
                      <span className="font-bold">{mat.nombre}</span>
                      <span className="text-gray-500">{price}€/ml</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {ResultSummary(result, onCancel, handleCreateQuoteLine)}
        </div>
      </div>

      {/* VISUALIZATION & METRICS */}
      <div className="w-full lg:w-2/3 flex flex-col gap-6">
        {/* 3D Viewer (forma real de la piscina si viene del wizard) */}
        <div className="bg-white p-2 rounded-xl shadow-sm border border-gray-100 relative overflow-hidden">
          {poolShape ? (
            <div className="h-[360px] rounded-lg overflow-hidden">
              <Pool3DUnifiedViewer
                shape={poolShape}
                dims={effectivePoolDims3D}
                recubrimiento={recubrimiento}
                impermeabilizacion={impermeabilizacion}
                coronacion={coronacion}
                escalera={previewEscalera}
                initialShowWater
                compact
              />
            </div>
          ) : (
            <Stair3DViewer type={activeType} params={liveParams} />
          )}
        </div>

        {/* Dual Views 2D */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 h-[350px]">
          {/* Top View */}
          <div className="bg-white p-2 rounded-xl shadow-sm border border-gray-100 relative overflow-hidden">
            <Stair2DPlant
              type={activeType}
              params={liveParams}
              poolShape={poolShape}
              poolDims={poolDims}
            />
          </div>

          {/* Side View */}
          <div className="bg-white p-2 rounded-xl shadow-sm border border-gray-100 relative overflow-hidden">
            <Stair2DSide type={activeType} params={liveParams} />
          </div>
        </div>

        {/* Metrics */}
        <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 grid grid-cols-3 gap-4">
          <div className="flex flex-col">
            <span className="text-xs uppercase text-blue-400 font-bold">Escalones Calc.</span>
            <span className="text-xl font-bold text-navy">{result?.params.numeroEscalones}</span>
          </div>
          <div className="flex flex-col text-center">
            <span className="text-xs uppercase text-blue-400 font-bold">Sup. Mojada</span>
            <span className="text-xl font-bold text-navy">
              {result?.metrics.superficie_mojada.toFixed(2)} m²
            </span>
          </div>
          <div className="flex flex-col text-right">
            <span className="text-xs uppercase text-blue-400 font-bold">ML Borde</span>
            <span className="text-xl font-bold text-navy">
              {result?.metrics.ml_borde.toFixed(2)} ml
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

// Helper Components
const RangeControl: React.FC<{
  label: string;
  val: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  onChange: (v: number) => void;
}> = ({ label, val, min, max, step, unit, onChange }) => (
  <div>
    <div className="flex justify-between mb-2">
      <span className="text-sm font-bold text-gray-600">{label}</span>
      <span className="text-sm font-bold text-cyan font-mono">
        {val.toFixed(2)} {unit}
      </span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={val}
      onChange={e => onChange(parseFloat(e.target.value))}
      className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-cyan"
    />
    <div className="flex justify-between text-xs text-gray-400 mt-1 font-mono">
      <span>
        {min}
        {unit}
      </span>
      <span>
        {max}
        {unit}
      </span>
    </div>
  </div>
);

const PosBtn: React.FC<{
  label: string;
  val: any;
  current?: any;
  onClick: (v: any) => void;
}> = ({ label, val, current, onClick }) => (
  <button
    onClick={() => onClick(val)}
    className={`px-3 py-2 rounded text-xs font-bold transition-all ${current === val ? 'bg-navy text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}
  >
    {label}
  </button>
);

const ResultSummary = (
  result: StairCalculationResult | null,
  onCancel: () => void,
  onSave: () => void
) => {
  if (!result) return null;

  return (
    <div className="bg-white p-6 rounded-xl shadow-soft mt-auto border-t border-gray-100">
      {/* Errors */}
      {!result.valid && (
        <div className="mb-4 p-3 bg-red-50 text-red-600 text-sm rounded-lg flex items-start gap-2 border border-red-100">
          <AlertTriangle size={16} className="mt-0.5 shrink-0" />
          <div className="flex flex-col">
            <span className="font-bold">Error en validación:</span>
            {result.errors.map((e, i) => (
              <span key={i}>• {e}</span>
            ))}
          </div>
        </div>
      )}

      {/* Pricing */}
      <h3 className="text-xs font-bold text-gray-400 uppercase mb-4">Desglose Económico</h3>
      <div className="space-y-2 text-sm">
        <div className="flex justify-between text-gray-600">
          <span>Precio Base Escalera</span>
          <span className="font-mono">{result.pricing.precioEscalera.toFixed(2)}€</span>
        </div>
        {result.pricing.precioObraExterior && (
          <div className="flex justify-between text-gray-500 text-xs pl-4">
            <span>(Incluye Obra + Superficie)</span>
          </div>
        )}
        <div className="flex justify-between text-gray-600">
          <span>Recubrimiento</span>
          <span className="font-mono">{result.pricing.precioRecubrimiento.toFixed(2)}€</span>
        </div>
        <div className="flex justify-between text-gray-500 text-xs">
          <span>IVA (21%)</span>
          <span className="font-mono">{result.pricing.iva.toFixed(2)}€</span>
        </div>
        <div className="border-t border-gray-100 my-2 pt-2 flex justify-between items-center">
          <span className="font-bold text-navy text-lg">TOTAL</span>
          <span className="font-bold text-green-600 text-2xl font-mono">
            {result.pricing.total.toFixed(2)}€
          </span>
        </div>
      </div>

      <div className="flex gap-4 mt-6">
        <button
          onClick={onCancel}
          className="flex-1 py-3 border border-gray-300 rounded-lg font-bold text-gray-600 hover:bg-gray-50"
        >
          Cancelar
        </button>
        <button
          onClick={onSave}
          disabled={!result.valid}
          className="flex-1 py-3 bg-cyan text-white rounded-lg font-bold hover:bg-[#138496] shadow-lg shadow-cyan/20 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none transition-all"
        >
          Añadir al Presupuesto
        </button>
      </div>
    </div>
  );
};

export default StairConfigurator;
