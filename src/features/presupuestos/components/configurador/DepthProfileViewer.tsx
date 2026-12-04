import React from 'react';

interface DepthProfileViewerProps {
  min: number;
  max: number;
}

const DepthProfileViewer: React.FC<DepthProfileViewerProps> = ({ min, max }) => {
  const width = 300;
  const height = 100;
  const scale = height / 3;
  const hMin = min * scale;
  const hMax = max * scale;

  return (
    <div className="w-full bg-slate-100 rounded-xl p-4 border border-slate-200">
      <div className="flex justify-between items-center mb-2">
        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Vista de Perfil (Corte)</span>
        <span className="text-[9px] font-bold text-cyan bg-white px-2 py-0.5 rounded shadow-sm border border-slate-100">
          Pendiente: {Math.abs(max - min).toFixed(2)}m
        </span>
      </div>
      
      <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} className="overflow-visible">
        {[1, 2, 3].map(m => (
          <line 
            key={m}
            x1="0" y1={m * scale} x2={width} y2={m * scale} 
            stroke="#cbd5e1" strokeWidth="0.5" strokeDasharray="4 4"
          />
        ))}

        <defs>
          <linearGradient id="depthGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#90e0ef" />
            <stop offset="100%" stopColor="#0077b6" />
          </linearGradient>
        </defs>

        <path 
          d={`M 0 0 V ${hMin} L ${width} ${hMax} V 0 Z`} 
          fill="url(#depthGrad)" 
          fillOpacity="0.8"
        />
        
        <path 
          d={`M 0 ${hMin} L ${width} ${hMax}`} 
          fill="none" 
          stroke="#023e8a" 
          strokeWidth="3" 
          strokeLinecap="round"
        />

        <text x="5" y={hMin - 5} fontSize="10" fontWeight="bold" fill="#023e8a">{min}m</text>
        <text x={width - 5} y={hMax - 5} textAnchor="end" fontSize="10" fontWeight="bold" fill="#023e8a">{max}m</text>
      </svg>
    </div>
  );
};

export default DepthProfileViewer;
