import React from 'react';
import { PoolShapeType, PoolDimensions, SHAPE_FIELDS, FIELD_METADATA, CornerStyle, TriangleVariant } from '../scene/types';
import DepthProfileViewer from './DepthProfileViewer';
import { Square, IterationCw, Scissors, Triangle } from 'lucide-react';

interface DimensionPanelProps {
  shape: PoolShapeType;
  dims: PoolDimensions;
  onChange: (field: string, value: any) => void;
}

const DimensionPanel: React.FC<DimensionPanelProps> = ({ shape, dims, onChange }) => {
  const activeFields = SHAPE_FIELDS[shape] || [];
  const depthFields = ['profundidad_minima', 'profundidad_maxima'];

  const renderSelector = (field: string) => {
    if (field === 'tipo_esquina') {
      const options: { id: CornerStyle; label: string; icon: any }[] = [
        { id: 'viva', label: 'Viva', icon: <Square size={14} /> },
        { id: 'redondeada', label: 'Curva', icon: <IterationCw size={14} /> },
        { id: 'achaflanada', label: 'Chaflán', icon: <Scissors size={14} /> },
      ];
      return (
        <div key={field} className="space-y-3">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Estilo de Esquinas</label>
          <div className="flex gap-2">
            {options.map(opt => (
              <button
                key={opt.id}
                onClick={() => onChange(field, opt.id)}
                className={`flex-1 flex items-center justify-center gap-2 p-2 rounded-lg border-2 transition-all ${dims[field] === opt.id ? 'border-cyan bg-cyan/5 text-navy font-bold shadow-sm' : 'border-slate-100 text-slate-400 hover:border-slate-200'}`}
              >
                {opt.icon}
                <span className="text-[10px] uppercase tracking-tighter">{opt.label}</span>
              </button>
            ))}
          </div>
        </div>
      );
    }

    if (field === 'variante_triangulo') {
      const options: { id: TriangleVariant; label: string }[] = [
        { id: 'isosceles', label: 'Isósceles' },
        { id: 'rectangulo', label: 'Rectángulo' },
        { id: 'escaleno', label: 'Escaleno' },
      ];
      return (
        <div key={field} className="space-y-3">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Variante</label>
          <div className="flex gap-2">
            {options.map(opt => (
              <button
                key={opt.id}
                onClick={() => onChange(field, opt.id)}
                className={`flex-1 py-2 rounded-lg border-2 text-[10px] uppercase font-bold transition-all ${dims[field] === opt.id ? 'border-cyan bg-cyan/5 text-navy shadow-sm' : 'border-slate-100 text-slate-400 hover:border-slate-200'}`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      );
    }

    const meta = FIELD_METADATA[field];
    if (!meta) return null;

    // Ocultar radio_esquinas si la esquina es viva
    if (field === 'radio_esquinas' && dims.tipo_esquina === 'viva') return null;

    const stepVal = field.includes('radio') || field.includes('curvatura') ? 0.05 : 0.1;
    const currentVal = Number.isFinite(dims[field]) ? Number(dims[field]) : meta.min;

    return (
      <div key={field} className="group">
        <div className="flex justify-between items-center mb-2 gap-2">
          <label className="text-xs font-bold text-navy flex items-center gap-2">
            <span className="opacity-60">{meta.icon}</span>
            {meta.label}
          </label>
          <div className="flex items-center gap-1">
            <input
              type="number"
              min={meta.min}
              max={meta.max}
              step={stepVal}
              value={currentVal}
              onChange={e => {
                const v = parseFloat(e.target.value);
                if (Number.isFinite(v)) {
                  onChange(field, Math.min(meta.max, Math.max(meta.min, v)));
                }
              }}
              aria-label={meta.label}
              className="w-16 px-2 py-0.5 border border-slate-200 rounded-md text-right font-mono font-bold text-xs text-navy bg-white focus:outline-none focus:ring-1 focus:ring-cyan"
            />
            <span className="text-[10px] text-slate-400 font-semibold">{meta.unit}</span>
          </div>
        </div>
        <input
          type="range"
          min={meta.min}
          max={meta.max}
          step={stepVal}
          value={currentVal}
          onChange={e => {
            const v = parseFloat(e.target.value);
            if (Number.isFinite(v)) onChange(field, v);
          }}
          className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-cyan group-hover:bg-slate-200 transition-colors"
        />
        <p className="mt-1 text-[9px] text-slate-400 leading-tight">{meta.description}</p>
      </div>
    );
  };

  return (
    <div className="space-y-8">
      <div>
        <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-4 border-b pb-2">Geometría y Forma</h4>
        <div className="space-y-6">
          {activeFields.map(field => renderSelector(field))}
        </div>
      </div>

      <div>
        <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-4 border-b pb-2">Perfil de Profundidad</h4>
        <div className="space-y-5 bg-slate-50 p-4 rounded-xl border border-slate-100">
          <DepthProfileViewer min={dims.profundidad_minima || 1.2} max={dims.profundidad_maxima || 1.6} />
          {depthFields.map(field => {
            const meta = FIELD_METADATA[field];
            const val = Number.isFinite(dims[field]) ? Number(dims[field]) : meta.min;
            return (
              <div key={field}>
                <div className="flex justify-between items-center mb-1 gap-2">
                  <label className="text-[10px] font-bold text-navy uppercase">{meta.label}</label>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      min={meta.min}
                      max={meta.max}
                      step={0.05}
                      value={val}
                      onChange={e => {
                        const v = parseFloat(e.target.value);
                        if (Number.isFinite(v)) {
                          onChange(field, Math.min(meta.max, Math.max(meta.min, v)));
                        }
                      }}
                      aria-label={meta.label}
                      className="w-16 px-1.5 py-0.5 border border-slate-200 rounded text-right font-mono font-bold text-xs text-cyan-700 bg-white focus:outline-none focus:ring-1 focus:ring-cyan"
                    />
                    <span className="text-[10px] text-slate-400 font-semibold">m</span>
                  </div>
                </div>
                <input
                  type="range"
                  min={meta.min}
                  max={meta.max}
                  step={0.05}
                  value={val}
                  onChange={e => {
                    const v = parseFloat(e.target.value);
                    if (Number.isFinite(v)) onChange(field, v);
                  }}
                  className="w-full h-2 bg-white rounded-lg appearance-none cursor-pointer accent-navy border border-slate-200"
                />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default DimensionPanel;
