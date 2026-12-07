import { AlertTriangle, Info, MapPin } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { PoolDimensions as PoolDimensions3D } from '../../features/presupuestos/components/scene/types';
import {
  Escalera,
  ImpermeabilizacionSeleccion,
  Material,
  TipoEscalera,
} from '../../features/presupuestos/types/presupuestos';
import { DEFAULT_STAIR_PARAMS, escalerasCalculator } from '../../services/escalerasCalculator';
import {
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
  const [params, setParams] = useState<StairParams>(initialParams || DEFAULT_STAIR_PARAMS);

  // Specific for INOX
  const [inoxModel, setInoxModel] = useState<number>(5);

  // Recubrimiento
  const [recubrimientoId, setRecubrimientoId] = useState<string>('aluminio');
  const [includeRecubrimiento, setIncludeRecubrimiento] = useState<boolean>(true);

  const [result, setResult] = useState<StairCalculationResult | null>(null);

  // Recalculate Logic
  useEffect(() => {
    // Pass pricingConfig to calculate
    const calc = escalerasCalculator.calculate(
      type,
      params,
      pricingConfig, // Use prop
      inoxModel,
      includeRecubrimiento ? recubrimientoId : undefined
    );
    setResult(calc);
  }, [type, params, inoxModel, recubrimientoId, includeRecubrimiento, pricingConfig]);

  // Handlers
  const handleParamChange = (key: keyof StairParams, value: any) => {
    setParams(prev => ({ ...prev, [key]: value }));
  };

  const handlePoolSelect = (dims: PoolDimensions, name: string) => {
    setParams(prev => ({
      ...prev,
      poolDimensions: dims,
      // Reset dependant params
      numeroEscalones: Math.round(dims.depth / prev.altoEscalon),
    }));
    setStep('config');
  };

  const handleCreateQuoteLine = () => {
    if (!result || !result.valid) return;

    // Helper to get material info
    // Materials are opt-in in config now
    const matInfo = pricingConfig.materiales_recubrimiento?.find(m => m.id === recubrimientoId);
    let precioML = 0;
    if (matInfo) {
      // handle flexible type
      precioML = (matInfo as any).precio_ml || matInfo.precio_ml_default || 0;
    }

    const line: StairQuoteLine = {
      nombre:
        type === 'inox'
          ? `Escalera INOX ${inoxModel} escalones`
          : `Escalera ${type === 'interior_recta' ? 'Interior Recta' : type === 'interior_circular' ? 'Interior Circular' : 'Exterior'}`,
      tipo: type,
      cantidad: 1,
      unidad: 'ud',

      parametros: type !== 'inox' ? result.params : undefined,

      recubrimiento:
        type !== 'inox' && includeRecubrimiento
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
      tipo: type as TipoEscalera,
      nombre: `Escalera ${type}`,
      peldaños: liveParams.numeroEscalones,
      ancho: liveParams.largoEscalones || liveParams.diametro || 2,
      parametros: liveParams,
    }),
    [type, liveParams]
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
  if (type === 'inox') {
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
                current={params.poolSide || 'south'}
                onClick={v => handleParamChange('poolSide', v)}
              />
              <PosBtn
                label="Sur"
                val="south"
                current={params.poolSide || 'south'}
                onClick={v => handleParamChange('poolSide', v)}
              />
              <PosBtn
                label="Este"
                val="east"
                current={params.poolSide || 'south'}
                onClick={v => handleParamChange('poolSide', v)}
              />
              <PosBtn
                label="Oeste"
                val="west"
                current={params.poolSide || 'south'}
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
            label={type === 'interior_circular' ? 'Diámetro Escalera' : 'Ancho Escalera'}
            val={type === 'interior_circular' ? params.diametro || 2 : params.largoEscalones || 2}
            min={0.5}
            max={(() => {
              const side = params.poolSide || 'south';
              // Check if we are on Long side (Length) or Short side (Width)
              // Assumption: North/South = Length. East/West = Width.
              const isLongSide = side === 'north' || side === 'south';
              return isLongSide
                ? params.poolDimensions?.length || 8
                : params.poolDimensions?.width || 4;
            })()}
            step={0.1}
            unit="m"
            onChange={v =>
              handleParamChange(type === 'interior_circular' ? 'diametro' : 'largoEscalones', v)
            }
          />

          {/* Exterior Box Inputs */}
          {type === 'exterior' && (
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
            <Stair3DViewer type={type} params={liveParams} />
          )}
        </div>

        {/* Dual Views 2D */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 h-[350px]">
          {/* Top View */}
          <div className="bg-white p-2 rounded-xl shadow-sm border border-gray-100 relative overflow-hidden">
            <Stair2DPlant
              type={type}
              params={liveParams}
              poolShape={poolShape}
              poolDims={poolDims}
            />
          </div>

          {/* Side View */}
          <div className="bg-white p-2 rounded-xl shadow-sm border border-gray-100 relative overflow-hidden">
            <Stair2DSide type={type} params={liveParams} />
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
