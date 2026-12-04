import { Circle, Columns, Layers, Maximize, MousePointer2, Square, Triangle } from 'lucide-react';
import React, { useEffect } from 'react';
import Pool2DBlueprint from '../../components/visualization/Pool2DBlueprint';
import { PoolDimensions, PoolShapeType } from '../../types';

interface PoolGeometryFormProps {
  shape: PoolShapeType;
  setShape: (s: PoolShapeType) => void;
  dims: PoolDimensions;
  setDims: (d: PoolDimensions) => void;
  showVisualizer?: boolean;
}

const SHAPES: { id: PoolShapeType; label: string; icon: React.ReactNode }[] = [
  { id: 'rectangular', label: 'Rectangular', icon: <Square size={16} /> },
  { id: 'circular', label: 'Circular', icon: <Circle size={16} /> },
  { id: 'ovalada', label: 'Ovalada', icon: <Circle size={16} className="scale-x-125" /> },
  { id: 'triangulo', label: 'Triángulo', icon: <Triangle size={16} /> },
  { id: 'l_shape', label: 'Forma L', icon: <Layers size={16} /> },
  { id: 'rinon', label: 'Riñón', icon: <MousePointer2 size={16} /> },
  { id: 'u_shape', label: 'Forma U', icon: <Maximize size={16} /> },
  { id: 'forma_t', label: 'Forma T', icon: <Columns size={16} className="-rotate-90" /> },
];

const PoolGeometryForm: React.FC<PoolGeometryFormProps> = ({
  shape,
  setShape,
  dims,
  setDims,
  showVisualizer = true,
}) => {
  // Update diameter/radius logic if shape changes to circular
  useEffect(() => {
    if (shape === 'circular' && dims.largo !== dims.ancho) {
      setDims({ ...dims, ancho: dims.largo });
    }
  }, [shape]);

  const handleChange = (field: keyof PoolDimensions, value: number) => {
    const newDims = { ...dims, [field]: value };
    if (shape === 'circular' && (field === 'largo' || field === 'ancho')) {
      newDims.largo = value;
      newDims.ancho = value;
    }
    setDims(newDims);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* 1. Shape Selection */}
      <div>
        <label className="block text-sm font-bold text-navy mb-3">Forma del Vaso</label>
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
          {SHAPES.map(s => (
            <button
              key={s.id}
              onClick={() => setShape(s.id)}
              className={`p-3 border rounded-xl flex flex-col items-center justify-center gap-2 text-xs font-bold transition-all ${
                shape === s.id
                  ? 'bg-cyan/10 border-cyan text-navy ring-1 ring-cyan'
                  : 'bg-white border-gray-200 text-gray-500 hover:border-gray-300 hover:bg-gray-50'
              }`}
            >
              <div className={shape === s.id ? 'text-cyan' : 'text-gray-400'}>{s.icon}</div>
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div className={`grid grid-cols-1 ${showVisualizer ? 'lg:grid-cols-3' : ''} gap-6`}>
        {/* 2. Dimensions Inputs */}
        <div className="lg:col-span-1 space-y-4">
          <h4 className="font-bold text-gray-700 border-b pb-2">Dimensiones</h4>

          {shape === 'circular' ? (
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                Diámetro (m)
              </label>
              <input
                type="number"
                step="0.1"
                value={dims.largo}
                onChange={e => handleChange('largo', parseFloat(e.target.value) || 0)}
                className="w-full p-2 border border-gray-300 rounded font-bold focus:ring-2 focus:ring-cyan focus:border-cyan outline-none"
              />
            </div>
          ) : (
            <>
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                  Largo Principal (m)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={dims.largo}
                  onChange={e => handleChange('largo', parseFloat(e.target.value) || 0)}
                  className="w-full p-2 border border-gray-300 rounded font-bold focus:ring-2 focus:ring-cyan focus:border-cyan outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                  Ancho Principal (m)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={dims.ancho}
                  onChange={e => handleChange('ancho', parseFloat(e.target.value) || 0)}
                  className="w-full p-2 border border-gray-300 rounded font-bold focus:ring-2 focus:ring-cyan focus:border-cyan outline-none"
                />
              </div>
            </>
          )}

          {(shape === 'l_shape' || shape === 'forma_t' || shape === 'u_shape') && (
            <div className="p-3 bg-gray-50 rounded-lg space-y-3 border border-gray-100">
              <span className="text-xs font-bold text-navy block">Extensiones</span>
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase mb-1">
                  Largo Extensión (m)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={dims.largo2}
                  onChange={e => handleChange('largo2', parseFloat(e.target.value) || 0)}
                  className="w-full p-2 border border-gray-200 rounded font-medium focus:ring-cyan focus:border-cyan outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase mb-1">
                  Ancho Extensión (m)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={dims.ancho2}
                  onChange={e => handleChange('ancho2', parseFloat(e.target.value) || 0)}
                  className="w-full p-2 border border-gray-200 rounded font-medium focus:ring-cyan focus:border-cyan outline-none"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 pt-2">
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                Prof. Mín (m)
              </label>
              <input
                type="number"
                step="0.1"
                value={dims.profundidadMin}
                onChange={e => handleChange('profundidadMin', parseFloat(e.target.value) || 0)}
                className="w-full p-2 border border-gray-300 rounded focus:ring-cyan focus:border-cyan outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                Prof. Máx (m)
              </label>
              <input
                type="number"
                step="0.1"
                value={dims.profundidadMax}
                onChange={e => handleChange('profundidadMax', parseFloat(e.target.value) || 0)}
                className="w-full p-2 border border-gray-300 rounded focus:ring-cyan focus:border-cyan outline-none"
              />
            </div>
          </div>

          <div className="bg-blue-50 p-3 rounded text-xs text-navy space-y-1">
            <div className="flex justify-between">
              <span>Profundidad Media:</span>
              <span className="font-bold">
                {((dims.profundidadMin || 0) + (dims.profundidadMax || 0)) / 2
                  ? (((dims.profundidadMin || 0) + (dims.profundidadMax || 0)) / 2).toFixed(2)
                  : '0.00'}
                m
              </span>
            </div>
          </div>
        </div>

        {/* 3. Visualizer */}
        {showVisualizer && (
          <div className="lg:col-span-2 bg-white border rounded-xl overflow-hidden flex items-center justify-center p-4 min-h-[300px]">
            <Pool2DBlueprint shape={shape} dims={dims} />
          </div>
        )}
      </div>
    </div>
  );
};

export default PoolGeometryForm;
