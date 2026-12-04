import React from 'react';
import { StairParams, StairType } from '../../types/stairs';

interface Stair2DProps {
  type: StairType;
  params: StairParams;
}

// Paleta definida en 06_TABLA_RAPIDA.txt
const COLORS = {
  agua: '#1E90FF',
  escalera: '#FFD700',
  recubrimiento: '#C0C0C0',
  borde: '#000000',
  fondo: '#F5F5F5',
  texto: '#333333',
};

const Stair2D: React.FC<Stair2DProps> = ({ type, params }) => {
  const steps = params.numeroEscalones || 3;
  const scale = 50; // Pixels per meter

  if (type === 'inox') {
    return (
      <div className="flex flex-col items-center justify-center p-8 bg-gray-50 rounded-lg border border-gray-200 h-full">
        <div className="text-6xl mb-4">🪜</div>
        <p className="font-bold text-gray-500">Vista esquemática no necesaria para INOX</p>
        <p className="text-sm text-gray-400">Modelo prefabricado estándar</p>
      </div>
    );
  }

  // RECTA / EXTERIOR (Similar top-down view)
  if (type === 'interior_recta' || type === 'exterior') {
    const width = (params.largoEscalones || 2) * scale;
    const stepDepth = params.profundidadHuella * scale;
    const totalDepth = steps * stepDepth;

    const poolWidth = width + 100;
    const poolHeight = totalDepth + 100;

    return (
      <svg
        width="100%"
        height="300"
        viewBox={`0 0 ${poolWidth} ${poolHeight}`}
        className="bg-white border text-center mx-auto"
      >
        <rect width="100%" height="100%" fill={COLORS.fondo} />

        {/* Piscina Agua */}
        <rect x="0" y="50" width="100%" height="100%" fill={COLORS.agua} opacity="0.2" />

        {/* Borde Piscina */}
        <line x1="0" y1="50" x2="100%" y2="50" stroke={COLORS.borde} strokeWidth="4" />

        {/* Escalones */}
        {Array.from({ length: steps }).map((_, i) => (
          <rect
            key={i}
            x={(poolWidth - width) / 2}
            y={50 + i * stepDepth}
            width={width}
            height={stepDepth}
            fill={COLORS.escalera}
            stroke={COLORS.borde}
            strokeWidth="1"
          />
        ))}

        {/* Recubrimiento (Si aplica, visualmente es el borde de los escalones) */}
        <rect
          x={(poolWidth - width) / 2 - 5}
          y={50 - 5}
          width={width + 10}
          height={totalDepth + 10}
          fill="none"
          stroke={COLORS.recubrimiento}
          strokeWidth="4"
          strokeDasharray="5,5"
        />

        {/* Texto */}
        <text
          x="50%"
          y="30"
          textAnchor="middle"
          fill={COLORS.texto}
          fontSize="12"
          fontWeight="bold"
        >
          Borde Piscina ({type === 'exterior' ? 'Exterior' : 'Interior'})
        </text>
        <text
          x="50%"
          y={50 + totalDepth + 20}
          textAnchor="middle"
          fill={COLORS.texto}
          fontSize="12"
        >
          {steps} Escalones
        </text>
      </svg>
    );
  }

  // CIRCULAR
  if (type === 'interior_circular') {
    const diameter = (params.diametro || 2) * scale;
    const radius = diameter / 2;
    const stepDepth = params.profundidadHuella * scale; // Aprox visual

    return (
      <svg
        width="100%"
        height="300"
        viewBox={`0 0 ${diameter + 100} ${diameter + 100}`}
        className="bg-white border mx-auto"
      >
        <rect width="100%" height="100%" fill={COLORS.fondo} />

        {/* Agua */}
        <rect x="0" y="50" width="100%" height="100%" fill={COLORS.agua} opacity="0.2" />
        <line x1="0" y1="50" x2="100%" y2="50" stroke={COLORS.borde} strokeWidth="4" />

        {/* Arcos Escalones (Semicírculos) */}
        <g transform={`translate(${(diameter + 100) / 2}, 50)`}>
          {Array.from({ length: steps }).map((_, i) => {
            const r = radius - i * (radius / steps);
            return (
              <path
                key={i}
                d={`M -${r} 0 A ${r} ${r} 0 0 0 ${r} 0`}
                fill={COLORS.escalera}
                stroke={COLORS.borde}
                strokeWidth="1"
              />
            );
          })}
        </g>
        <text
          x="50%"
          y="30"
          textAnchor="middle"
          fill={COLORS.texto}
          fontSize="12"
          fontWeight="bold"
        >
          Borde Piscina
        </text>
      </svg>
    );
  }

  return <div>Tipo desconocido</div>;
};

export default Stair2D;
