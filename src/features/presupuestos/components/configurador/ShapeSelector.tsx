import React from 'react';
import { 
  Square, 
  RectangleHorizontal, 
  Circle, 
  Triangle, 
  Layers, 
  RotateCcw, 
  Layout, 
  Grid2X2,
  Columns,
  Droplets,
  Zap
} from 'lucide-react';
import { PoolShapeType } from '../scene/types';

interface ShapeItem {
  id: PoolShapeType;
  label: string;
  icon: React.ReactNode;
  premium?: boolean;
}

const SHAPES: ShapeItem[] = [
  { id: 'rectangular', label: 'Rectangular', icon: <RectangleHorizontal size={20} /> },
  { id: 'cuadrada', label: 'Cuadrada', icon: <Square size={20} /> },
  { id: 'circular', label: 'Circular', icon: <Circle size={20} /> },
  { id: 'ovalada', label: 'Ovalada', icon: <Circle size={20} className="scale-x-125" /> },
  { id: 'triangulo', label: 'Triángulo', icon: <Triangle size={20} /> },
  { id: 'l_shape', label: 'Forma L', icon: <Layers size={20} /> },
  { id: 'forma_t', label: 'Forma T', icon: <Columns size={20} className="-rotate-90" /> },
  { id: 'u_shape', label: 'Forma U', icon: <Columns size={20} className="rotate-180" /> },
  { id: 'rinon', label: 'Riñón', icon: <RotateCcw size={20} /> },
  { id: 'romana', label: 'Romana', icon: <Layout size={20} /> },
  { id: 'grecian', label: 'Griega', icon: <Grid2X2 size={20} className="rotate-45" /> },
  { id: 'teardrop', label: 'Lágrima', icon: <Droplets size={20} />, premium: true },
  { id: 'yin_yang', label: 'Yin Yang', icon: <Zap size={20} />, premium: true },
  { id: 'eight', label: 'Forma 8', icon: <RotateCcw size={20} className="rotate-90" />, premium: true },
];

interface ShapeSelectorProps {
  selected: PoolShapeType;
  onSelect: (shape: PoolShapeType) => void;
}

const ShapeSelector: React.FC<ShapeSelectorProps> = ({ selected, onSelect }) => {
  return (
    <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-3 gap-3">
      {SHAPES.map((shape) => (
        <button
          key={shape.id}
          onClick={() => onSelect(shape.id)}
          className={`
            flex flex-col items-center justify-center p-3 rounded-xl border-2 transition-all duration-200 relative overflow-hidden
            ${selected === shape.id 
              ? 'border-cyan bg-cyan/5 text-navy shadow-sm ring-1 ring-cyan' 
              : 'border-slate-100 bg-white text-slate-500 hover:border-slate-200 hover:bg-slate-50'
            }
          `}
        >
          {shape.premium && (
            <div className="absolute top-0 right-0 bg-cyan text-white text-[7px] font-black px-1.5 py-0.5 rounded-bl-lg uppercase tracking-tighter">
              Premium
            </div>
          )}
          <div className={`mb-2 ${selected === shape.id ? 'text-cyan' : 'text-slate-400'}`}>
            {shape.icon}
          </div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-center leading-tight">
            {shape.label}
          </span>
        </button>
      ))}
    </div>
  );
};

export default ShapeSelector;
