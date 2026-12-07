import React, { useMemo, useState } from 'react';
import { Activity } from 'lucide-react';
import Pool2DBlueprint from '../../../../components/visualization/Pool2DBlueprint';
import Pool3DViewer from '../../../../components/visualization/Pool3DViewerFinal';
import PoolShapeIcon from '../../../../components/visualization/PoolShapeIcon';
import { Piscina, Escalera, ImpermeabilizacionSeleccion, Material } from '../../types/presupuestos';
import { FIELD_METADATA, PoolDimensions, PoolShapeType, SHAPE_FIELDS } from '../scene/types';
import {
  calculateSurface,
  calculatePerimeter,
  calculateVolume,
  calculateWetSurface,
} from '../../utils/geometryHelpers';
import { normalizePoolDimensions } from '../../utils/presupuestoAdapter';

interface PiscinaConfiguratorProps {
  initialData?: Partial<Piscina>;
  onSave: (piscina: Piscina) => void;
  recubrimiento?: Material | null;
  impermeabilizacion?: ImpermeabilizacionSeleccion | null;
  coronacion?: Material | null;
  escalera?: Escalera | null;
}

const PiscinaConfigurator: React.FC<PiscinaConfiguratorProps> = ({
  initialData,
  onSave,
  recubrimiento,
  impermeabilizacion,
  coronacion,
  escalera,
}) => {
  const [shape, setShape] = useState<PoolShapeType>((initialData?.forma as PoolShapeType) || 'rectangular');
  const [dims, setDims] = useState<PoolDimensions>({
    largo: 8, ancho: 4, profundidad_minima: 1.2, profundidad_maxima: 1.6,
    ...initialData?.dimensiones,
  } as PoolDimensions);

  const handleShapeChange = (newShape: PoolShapeType) => {
    setShape(newShape);
    const newDims = { ...dims };
    const requiredFields = SHAPE_FIELDS[newShape];
    if (requiredFields) {
      requiredFields.forEach(field => {
        if (!newDims[field]) newDims[field] = FIELD_METADATA[field]?.min || 2;
      });
    }
    setDims(newDims);
  };

  const metrics = useMemo(() => {
    return {
      area: calculateSurface(shape, dims),
      wetArea: calculateWetSurface(shape, dims),
      perimeter: calculatePerimeter(shape, dims),
      volume: calculateVolume(shape, dims),
    };
  }, [dims, shape]);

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

  const fmt2 = (val: number) =>
    (Number.isFinite(val) ? val : 0).toLocaleString('es-ES', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const renderShapeButton = (s: PoolShapeType, label: string) => (
    <button
      key={s}
      type="button"
      onClick={() => handleShapeChange(s)}
      className={`p-2 border rounded-xl flex flex-col items-center justify-center text-xs h-20 transition-all ${
        shape === s
          ? 'border-blue-600 bg-blue-50 text-blue-700 ring-2 ring-blue-200'
          : 'bg-white border-slate-200 hover:border-blue-300 text-slate-600'
      }`}
    >
      <PoolShapeIcon shape={s} size={26} className="mb-1.5" />
      <span className="text-center leading-tight font-medium">{label}</span>
    </button>
  );

  return (
    <div className="flex flex-col lg:flex-row gap-6 h-[800px] p-2">
      <div className="w-full lg:w-1/3 flex flex-col gap-4 overflow-y-auto pr-2">
        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
          <h3 className="font-bold text-navy mb-4 flex items-center gap-2">
            <span className="bg-blue-100 text-blue-700 w-6 h-6 rounded-full flex items-center justify-center text-xs">1</span>
            Selecciona la Forma
          </h3>
          <div className="grid grid-cols-3 gap-2.5">
            {renderShapeButton('rectangular', 'Rectangular')}
            {renderShapeButton('cuadrada', 'Cuadrada')}
            {renderShapeButton('l_shape', 'Forma L')}
            {renderShapeButton('forma_t', 'Forma T')}
            {renderShapeButton('u_shape', 'Forma U')}
            {renderShapeButton('circular', 'Circular')}
            {renderShapeButton('ovalada', 'Ovalada')}
            {renderShapeButton('rinon', 'Riñón')}
            {renderShapeButton('triangulo', 'Triángulo')}
            {renderShapeButton('romana', 'Romana')}
            {renderShapeButton('grecian', 'Griega')}
            {renderShapeButton('teardrop', 'Lágrima')}
            {renderShapeButton('yin_yang', 'Yin Yang')}
            {renderShapeButton('eight', 'Forma 8')}
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex-1">
          <h3 className="font-bold text-navy mb-4 flex items-center gap-2">
             <span className="bg-blue-100 text-blue-700 w-6 h-6 rounded-full flex items-center justify-center text-xs">2</span>
             Medidas Exactas
          </h3>
          <div className="space-y-4">
            {SHAPE_FIELDS[shape]?.map(fieldKey => {
              const meta = FIELD_METADATA[fieldKey];
              if (!meta) return null;
              return (
                <div key={fieldKey} className="group">
                  <div className="flex justify-between mb-1">
                    <label className="text-xs font-bold text-gray-600 uppercase tracking-wide flex items-center gap-1">{meta.icon} {meta.label}</label>
                    <span className="text-xs text-gray-400 font-mono">{meta.unit}</span>
                  </div>
                  <input
                    type="number"
                    min={meta.min}
                    max={meta.max}
                    step={0.1}
                    value={Number.isFinite(dims[fieldKey]) ? dims[fieldKey] : meta.min}
                    onChange={e => {
                      const val = parseFloat(e.target.value);
                      if (Number.isFinite(val)) {
                        setDims({ ...dims, [fieldKey]: val });
                      }
                    }}
                    className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 transition-all font-mono text-right"
                  />
                  <p className="text-[10px] text-gray-400 mt-1 pl-1">{meta.description}</p>
                </div>
              );
            })}
            <div className="pt-4 mt-4 border-t border-gray-100">
               <label className="text-xs font-bold text-gray-600 uppercase mb-3 block">Profundidad</label>
                 <div className="grid grid-cols-2 gap-4">
                   <div>
                      <label className="text-[10px] text-gray-500 mb-1 block">Mínima</label>
                      <input
                        type="number"
                        step="0.1"
                        min={0.4}
                        max={4}
                        value={Number.isFinite(dims.profundidad_minima) ? dims.profundidad_minima : 1.2}
                        onChange={e => {
                          const val = parseFloat(e.target.value);
                          if (Number.isFinite(val)) {
                            setDims({ ...dims, profundidad_minima: val, profundidadMin: val });
                          }
                        }}
                        className="w-full p-2 border rounded-lg text-right font-mono"
                      />
                   </div>
                   <div>
                      <label className="text-[10px] text-gray-500 mb-1 block">Máxima</label>
                      <input
                        type="number"
                        step="0.1"
                        min={0.4}
                        max={4}
                        value={Number.isFinite(dims.profundidad_maxima) ? dims.profundidad_maxima : 1.6}
                        onChange={e => {
                          const val = parseFloat(e.target.value);
                          if (Number.isFinite(val)) {
                            setDims({ ...dims, profundidad_maxima: val, profundidadMax: val });
                          }
                        }}
                        className="w-full p-2 border rounded-lg text-right font-mono"
                      />
                   </div>
                 </div>
            </div>
          </div>
          <button onClick={handleConfirm} className="w-full mt-8 bg-navy hover:bg-blue-900 text-white py-4 rounded-xl font-bold shadow-lg transition-all flex items-center justify-center gap-2">
            <Activity size={20} /> Confirmar Diseño
          </button>
        </div>
      </div>

      <div className="w-full lg:w-2/3 flex flex-col gap-4 h-full">
        <div className="flex-grow bg-gray-100 rounded-2xl overflow-hidden shadow-inner border border-gray-200 relative min-h-[400px]">
           <Pool3DViewer
             shape={shape}
             dims={dims}
             recubrimiento={recubrimiento}
             impermeabilizacion={impermeabilizacion}
             coronacion={coronacion}
             escalera={escalera}
           />
        </div>
        <div className="h-[280px] flex gap-4 shrink-0">
          <div className="w-1/2 bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden flex flex-col relative">
             <div className="absolute top-3 left-3 bg-gray-50 px-2 py-1 rounded text-[10px] font-bold text-gray-500 z-10 border border-gray-200">Plano Técnico 2D</div>
             <Pool2DBlueprint shape={shape} dims={dims} />
          </div>
          <div className="w-1/2 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl border border-blue-100 p-6 flex flex-col justify-center gap-4 relative shadow-sm">
             <h4 className="text-xs font-bold text-blue-800 uppercase tracking-widest border-b border-blue-200 pb-2 mb-2">Estimación</h4>
             <div className="flex justify-between items-baseline group"><span className="text-gray-600 text-sm font-medium">Volumen Agua</span><div className="flex items-baseline gap-1"><span className="font-mono font-bold text-navy text-2xl group-hover:text-blue-600">{fmt2(metrics.volume)}</span><span className="text-xs text-gray-500">m³</span></div></div>
             <div className="flex justify-between items-baseline group"><span className="text-gray-600 text-sm font-medium">Superficie</span><div className="flex items-baseline gap-1"><span className="font-mono font-bold text-navy text-2xl group-hover:text-blue-600">{fmt2(metrics.area)}</span><span className="text-xs text-gray-500">m²</span></div></div>
             <div className="flex justify-between items-baseline group"><span className="text-gray-600 text-sm font-medium">Perímetro</span><div className="flex items-baseline gap-1"><span className="font-mono font-bold text-navy text-2xl group-hover:text-blue-600">{fmt2(metrics.perimeter)}</span><span className="text-xs text-gray-500">m</span></div></div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PiscinaConfigurator;
