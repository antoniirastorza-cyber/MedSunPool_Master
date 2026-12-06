import {
  Box,
  Columns,
  Info,
  LayoutGrid,
  Map as MapIcon,
  Save,
  Undo2,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import {
  Escalera,
  ImpermeabilizacionSeleccion,
  Material,
  Piscina,
} from '../../types/presupuestos';
import {
  calculatePerimeter,
  calculateSurface,
  calculateVolume,
  calculateWetSurface,
} from '../../utils/geometryHelpers';
import { normalizePoolDimensions } from '../../utils/presupuestoAdapter';
import PoolEditor2D from '../scene/2d/PoolEditor2D';
import PoolViewer3D from '../scene/3d/PoolViewer3D';
import { PoolDimensions, PoolSceneData, PoolShapeType } from '../scene/types';
import DimensionPanel from './DimensionPanel';
import ShapeSelector from './ShapeSelector';

interface ConfiguradorProProps {
  initialData?: Partial<Piscina>;
  onSave: (piscina: Piscina) => void;
  recubrimiento?: Material | null;
  impermeabilizacion?: ImpermeabilizacionSeleccion | null;
  coronacion?: Material | null;
  escalera?: Escalera | null;
}

const PRESETS = [
  { label: '6×3 m', shape: 'rectangular', dims: { largo: 6, ancho: 3 } },
  { label: '8×4 m', shape: 'rectangular', dims: { largo: 8, ancho: 4 } },
  { label: 'Cuadrada 8×8', shape: 'cuadrada', dims: { lado: 8 } },
  { label: 'Circular 4m', shape: 'circular', dims: { diametro: 4 } },
];

type ConfiguratorViewMode = '3d' | '2d' | 'split';

const ConfiguradorPro: React.FC<ConfiguradorProProps> = ({
  initialData,
  onSave,
  recubrimiento,
  impermeabilizacion,
  coronacion,
  escalera,
}) => {
  const [shape, setShape] = useState<PoolShapeType>(
    (initialData?.forma as PoolShapeType) || 'rectangular'
  );
  const [dims, setDims] = useState<PoolDimensions>({
    largo: initialData?.dimensiones?.largo || 8,
    ancho: initialData?.dimensiones?.ancho || 4,
    lado: initialData?.dimensiones?.lado || 5,
    diametro: initialData?.dimensiones?.diametro || 4,
    profundidad_minima: initialData?.dimensiones?.profundidad_minima || 1.2,
    profundidad_maxima: initialData?.dimensiones?.profundidad_maxima || 1.6,
    tipo_esquina: (initialData?.dimensiones?.tipo_esquina as any) || 'viva',
    radio_esquinas: initialData?.dimensiones?.radio_esquinas || 0.5,
    variante_triangulo: (initialData?.dimensiones?.variante_triangulo as any) || 'isosceles',
    tipoFondo: initialData?.dimensiones?.tipoFondo || 'plano',
    ...initialData?.dimensiones,
  });
  const [viewMode, setViewMode] = useState<ConfiguratorViewMode>('3d');

  const metrics = useMemo(
    () => ({
      area: calculateSurface(shape, dims),
      wetArea: calculateWetSurface(shape, dims),
      perimeter: calculatePerimeter(shape, dims),
      volume: calculateVolume(shape, dims),
    }),
    [shape, dims]
  );

  const sceneData: PoolSceneData = useMemo(
    () => ({
      shape,
      dimensions: dims as any,
      elements: [],
      coping: { material: 'Piedra Natural Crema', width: 0.35 },
      coating: { material: 'Liner Azul', color: '#0891b2' },
    }),
    [shape, dims]
  );

  const handleDimChange = (field: string, value: any) => {
    setDims(prev => ({ ...prev, [field]: value }));
  };

  const applyPreset = (preset: (typeof PRESETS)[number]) => {
    setShape(preset.shape as PoolShapeType);
    setDims(prev => ({ ...prev, ...preset.dims }));
  };

  const handleReset = () => {
    setShape('rectangular');
    setDims(prev => ({
      ...prev,
      largo: 8,
      ancho: 4,
      lado: 5,
      diametro: 4,
      profundidad_minima: 1.2,
      profundidad_maxima: 1.6,
    }));
  };

  const handleConfirm = () => {
    const normalized = normalizePoolDimensions(dims);
    onSave({
      tipo: 'personalizada',
      forma: shape,
      dimensiones: normalized,
      metrosCuadrados: Number(metrics.wetArea.toFixed(2)),
      superficieEspejo: Number(metrics.area.toFixed(2)),
      metrosLineales: Number(metrics.perimeter.toFixed(2)),
      volumen: Number(metrics.volume.toFixed(2)),
    });
  };

  return (
    <div className="flex flex-col w-full bg-slate-50 font-sans">
      {/* Cabecera del Configurador */}
      <div className="bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3 shrink-0">
        <div className="flex items-center gap-3">
          <div className="bg-cyan/10 p-2 rounded-lg">
            <Box className="text-cyan" size={20} />
          </div>
          <div>
            <h2 className="text-sm font-black text-navy uppercase tracking-widest leading-none">
              Configurador Pro <span className="text-cyan">v3.0</span>
            </h2>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded uppercase">
                Diseño Paramétrico 3D / 2D
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {/* Selector de vista 3D / 2D / Dividida sin solapamientos */}
          <div className="inline-flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => setViewMode('3d')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors ${
                viewMode === '3d'
                  ? 'bg-white text-navy shadow-sm'
                  : 'text-slate-500 hover:text-navy'
              }`}
            >
              <Box size={13} />
              Visor 3D
            </button>
            <button
              type="button"
              onClick={() => setViewMode('2d')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors ${
                viewMode === '2d'
                  ? 'bg-white text-navy shadow-sm'
                  : 'text-slate-500 hover:text-navy'
              }`}
            >
              <MapIcon size={13} />
              Plano 2D
            </button>
            <button
              type="button"
              onClick={() => setViewMode('split')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors ${
                viewMode === 'split'
                  ? 'bg-white text-navy shadow-sm'
                  : 'text-slate-500 hover:text-navy'
              }`}
            >
              <Columns size={13} />
              3D + 2D
            </button>
          </div>

          <button
            type="button"
            onClick={handleReset}
            className="p-2 text-slate-400 hover:text-navy transition-colors rounded-lg hover:bg-slate-100"
            title="Restablecer medidas 8×4 m"
          >
            <Undo2 size={18} />
          </button>

          <button
            type="button"
            onClick={handleConfirm}
            className="flex items-center gap-2 bg-navy text-white px-4 py-2 rounded-xl font-bold text-xs hover:bg-blue-900 transition-all shadow-md active:scale-95"
          >
            <Save size={15} /> GUARDAR DISEÑO
          </button>
        </div>
      </div>

      {/* Cuerpo principal: Panel izquierdo scrollable + Área derecha sin superposiciones */}
      <div className="flex flex-col lg:flex-row lg:h-[calc(100vh-13.5rem)] min-h-[500px]">
        {/* Panel lateral de parámetros */}
        <div className="w-full lg:w-[360px] xl:w-[390px] bg-white border-b lg:border-b-0 lg:border-r border-slate-200 overflow-y-auto flex-none">
          <div className="p-5 space-y-6">
            <section>
              <div className="flex items-center gap-2 mb-3">
                <LayoutGrid size={14} className="text-cyan" />
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  Ajustes Rápidos
                </label>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {PRESETS.map((p, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => applyPreset(p)}
                    className="py-2 px-3 text-[10px] font-bold uppercase bg-slate-50 border border-slate-200/70 rounded-lg hover:bg-cyan/5 hover:border-cyan/40 text-slate-600 hover:text-navy transition-all"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </section>

            <section className="pt-5 border-t border-slate-100">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">
                Selecciona una forma base
              </label>
              <ShapeSelector selected={shape} onSelect={setShape} />
            </section>

            <section className="pt-5 border-t border-slate-100">
              <DimensionPanel shape={shape} dims={dims} onChange={handleDimChange} />
            </section>

            <section className="bg-navy p-4 rounded-2xl text-white shadow-lg">
              <div className="flex items-center gap-2 mb-2.5 opacity-75">
                <Info size={12} />
                <span className="text-[9px] font-bold uppercase tracking-widest">
                  Resultado Estimado
                </span>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <span className="block text-[9px] font-bold text-cyan/80 uppercase">
                    Capacidad
                  </span>
                  <span className="text-base font-black">{metrics.volume.toFixed(1)} m³</span>
                </div>
                <div>
                  <span className="block text-[9px] font-bold text-cyan/80 uppercase">
                    Área Espejo
                  </span>
                  <span className="text-base font-black">{metrics.area.toFixed(1)} m²</span>
                </div>
                <div>
                  <span className="block text-[9px] font-bold text-cyan/80 uppercase">
                    Perímetro
                  </span>
                  <span className="text-base font-black">{metrics.perimeter.toFixed(1)} ml</span>
                </div>
              </div>
            </section>
          </div>
        </div>

        {/* Área derecha dedicada (3D, 2D o dividida — cero tarjetas flotantes tapando controles) */}
        <div className="flex-1 flex flex-col gap-4 bg-slate-100/70 p-4 overflow-y-auto">
          {(viewMode === '3d' || viewMode === 'split') && (
            <div
              className={`bg-white rounded-2xl shadow-md border border-slate-200 overflow-hidden flex flex-col ${
                viewMode === '3d' ? 'flex-1 min-h-[460px]' : 'h-[420px] shrink-0'
              }`}
            >
              <PoolViewer3D
                data={sceneData}
                showWater={true}
                recubrimiento={recubrimiento}
                impermeabilizacion={impermeabilizacion}
                coronacion={coronacion}
                escalera={escalera}
              />
            </div>
          )}

          {(viewMode === '2d' || viewMode === 'split') && (
            <div
              className={`bg-white rounded-2xl shadow-md border border-slate-200 overflow-hidden flex flex-col ${
                viewMode === '2d' ? 'flex-1 min-h-[460px]' : 'min-h-[260px] shrink-0'
              }`}
            >
              <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-cyan" />
                  <span className="text-xs font-black text-navy uppercase tracking-wider">
                    Plano Técnico 2D
                  </span>
                </div>
                <span className="text-xs text-slate-500 font-medium">
                  {metrics.area.toFixed(2)} m² · {metrics.perimeter.toFixed(2)} ml
                </span>
              </div>
              <div className="flex-1 flex items-center justify-center p-4 bg-white overflow-auto">
                <PoolEditor2D
                  data={sceneData}
                  width={viewMode === '2d' ? 680 : 540}
                  height={viewMode === '2d' ? 420 : 240}
                  onUpdateElement={() => {}}
                  onSelectElement={() => {}}
                  selectedElementId={null}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ConfiguradorPro;
