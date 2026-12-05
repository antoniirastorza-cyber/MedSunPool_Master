import React, { useMemo, useState } from 'react';
import { 
  Undo2, 
  Save, 
  Info,
  Box,
  LayoutGrid
} from 'lucide-react';
import { PoolDimensions, PoolShapeType, PoolSceneData } from '../scene/types';
import { Piscina, Escalera, ImpermeabilizacionSeleccion, Material } from '../../types/presupuestos';
import PoolEditor2D from '../scene/2d/PoolEditor2D';
import PoolViewer3D from '../scene/3d/PoolViewer3D';
import ShapeSelector from './ShapeSelector';
import DimensionPanel from './DimensionPanel';
import {
  calculateSurface,
  calculatePerimeter,
  calculateVolume,
  calculateWetSurface,
} from '../../utils/geometryHelpers';
import { normalizePoolDimensions } from '../../utils/presupuestoAdapter';

interface ConfiguradorProProps {
  initialData?: Partial<Piscina>;
  onSave: (piscina: Piscina) => void;
  recubrimiento?: Material | null;
  impermeabilizacion?: ImpermeabilizacionSeleccion | null;
  coronacion?: Material | null;
  escalera?: Escalera | null;
}

const PRESETS = [
  { label: '6x3 m', shape: 'rectangular', dims: { largo: 6, ancho: 3 } },
  { label: '8x4 m', shape: 'rectangular', dims: { largo: 8, ancho: 4 } },
  { label: '10x5 m', shape: 'rectangular', dims: { largo: 10, ancho: 5 } },
  { label: 'Circular 4m', shape: 'circular', dims: { diametro: 4 } },
];

const ConfiguradorPro: React.FC<ConfiguradorProProps> = ({
  initialData,
  onSave,
  recubrimiento,
  impermeabilizacion,
  coronacion,
  escalera,
}) => {
  const [shape, setShape] = useState<PoolShapeType>((initialData?.forma as PoolShapeType) || 'rectangular');
  const [dims, setDims] = useState<PoolDimensions>({
    largo: initialData?.dimensiones?.largo || 8,
    ancho: initialData?.dimensiones?.ancho || 4,
    profundidad_minima: initialData?.dimensiones?.profundidad_minima || 1.2,
    profundidad_maxima: initialData?.dimensiones?.profundidad_maxima || 1.6,
    tipo_esquina: (initialData?.dimensiones?.tipo_esquina as any) || 'viva',
    radio_esquinas: initialData?.dimensiones?.radio_esquinas || 0.5,
    variante_triangulo: (initialData?.dimensiones?.variante_triangulo as any) || 'isosceles',
    tipoFondo: initialData?.dimensiones?.tipoFondo || 'plano',
    ...initialData?.dimensiones
  });

  const metrics = useMemo(() => ({
    area: calculateSurface(shape, dims),
    wetArea: calculateWetSurface(shape, dims),
    perimeter: calculatePerimeter(shape, dims),
    volume: calculateVolume(shape, dims),
  }), [shape, dims]);

  const sceneData: PoolSceneData = useMemo(() => ({
    shape,
    dimensions: dims as any,
    elements: [],
    coping: { material: 'piedra_crema', width: 0.35 },
    coating: { material: 'liner_azul_marmol', color: '#00B4D8' }
  }), [shape, dims]);

  const handleDimChange = (field: string, value: any) => {
    setDims(prev => ({ ...prev, [field]: value }));
  };

  const applyPreset = (preset: any) => {
    setShape(preset.shape as PoolShapeType);
    setDims(prev => ({ ...prev, ...preset.dims }));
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
    <div className="flex flex-col w-full h-full bg-slate-50 overflow-hidden font-sans">
      <div className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 z-20 shadow-sm shrink-0">
        <div className="flex items-center gap-4">
          <div className="bg-cyan/10 p-2 rounded-lg"><Box className="text-cyan" size={20} /></div>
          <div>
            <h2 className="text-sm font-black text-navy uppercase tracking-widest leading-none">Configurador Pro <span className="text-cyan">v3.0</span></h2>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-[9px] font-bold text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded uppercase">Beta Phase 3</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button className="p-2 text-slate-400 hover:text-navy transition-colors"><Undo2 size={20} /></button>
          <button onClick={handleConfirm} className="flex items-center gap-2 bg-navy text-white px-5 py-2.5 rounded-xl font-bold text-xs hover:bg-blue-900 transition-all shadow-lg active:scale-95">
            <Save size={16} /> GUARDAR DISEÑO
          </button>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        <div className="w-80 lg:w-96 bg-white border-r border-slate-200 overflow-y-auto custom-scrollbar flex-none">
          <div className="p-6 space-y-8">
            <section>
              <div className="flex items-center gap-2 mb-4">
                <LayoutGrid size={14} className="text-cyan" />
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Ajustes Rápidos</label>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {PRESETS.map((p, i) => (
                  <button key={i} onClick={() => applyPreset(p)} className="py-2 px-3 text-[9px] font-bold uppercase bg-slate-50 border border-slate-100 rounded-lg hover:bg-cyan/5 hover:border-cyan/30 text-slate-500 hover:text-navy transition-all">
                    {p.label}
                  </button>
                ))}
              </div>
            </section>

            <section className="pt-6 border-t border-slate-100">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-4">Selecciona una forma base</label>
              <ShapeSelector selected={shape} onSelect={setShape} />
            </section>

            <section className="pt-6 border-t border-slate-100">
              <DimensionPanel shape={shape} dims={dims} onChange={handleDimChange} />
            </section>

            <section className="bg-navy p-5 rounded-2xl text-white shadow-xl sticky bottom-0">
              <div className="flex items-center gap-2 mb-3 opacity-60">
                <Info size={12} />
                <span className="text-[9px] font-bold uppercase tracking-widest">Resultado Estimado</span>
              </div>
              <div className="grid grid-cols-2 gap-y-4 gap-x-6">
                <div><span className="block text-[10px] font-bold text-cyan/70 uppercase tracking-tighter">Capacidad</span><span className="text-xl font-black">{metrics.volume.toFixed(1)} m³</span></div>
                <div><span className="block text-[10px] font-bold text-cyan/70 uppercase tracking-tighter">Área Espejo</span><span className="text-xl font-black">{metrics.area.toFixed(1)} m²</span></div>
              </div>
            </section>
          </div>
        </div>

        <div className="flex-1 flex flex-col bg-slate-100/50 p-4 relative overflow-hidden">
          <div className="flex-1 bg-white rounded-3xl shadow-2xl border border-white relative overflow-hidden">
            <PoolViewer3D
              data={sceneData}
              showWater={true}
              recubrimiento={recubrimiento}
              impermeabilizacion={impermeabilizacion}
              coronacion={coronacion}
              escalera={escalera}
            />
            
            {/* Minimapa 2D posicionado de forma más segura e integrada */}
            <div className="absolute bottom-6 left-6 w-72 h-52 bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl border border-white/50 overflow-hidden z-10 transition-all hover:w-80 hover:h-60">
              <div className="absolute top-3 left-3 flex items-center gap-2 bg-slate-100/80 px-2 py-1 rounded-md z-20 pointer-events-none">
                <div className="w-1.5 h-1.5 rounded-full bg-cyan animate-pulse"></div>
                <span className="text-[9px] font-black text-slate-500 uppercase tracking-tighter">Plano Técnico 2D</span>
              </div>
              <PoolEditor2D data={sceneData} width={320} height={240} onUpdateElement={() => {}} onSelectElement={() => {}} selectedElementId={null} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConfiguradorPro;
