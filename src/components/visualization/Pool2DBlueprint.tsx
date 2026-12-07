import React, { useMemo } from 'react';
import { PoolDimensions, PoolShapeType } from '../../features/presupuestos/components/scene/types';
import { computeHydraulicLayout2D } from '../../features/presupuestos/services/hidraulicaCalculator';
import { HidraulicaCalculo } from '../../features/presupuestos/types/presupuestos';
import { buildCenteredPoolSvgPath } from '../../features/presupuestos/utils/pool3DGeometry';

interface Props {
  shape: PoolShapeType;
  dims: PoolDimensions;
  hidraulica?: HidraulicaCalculo | null;
}

const Pool2DBlueprint: React.FC<Props> = ({ shape, dims, hidraulica }) => {
  const { svgPath, contour } = useMemo(
    () => buildCenteredPoolSvgPath(shape, dims),
    [shape, dims]
  );

  const layout = useMemo(
    () => (hidraulica ? computeHydraulicLayout2D(contour.bounds, hidraulica) : null),
    [contour.bounds, hidraulica]
  );

  const L = contour.bounds.width;
  const W = contour.bounds.height;
  const pad = Math.max(L, W, 1) * (layout ? 0.34 : 0.22);
  const viewBoxW = L + pad * 2;
  const viewBoxH = W + pad * 2;
  const minVbX = -L / 2 - pad;
  const minVbY = -W / 2 - pad;
  const labelFontSize = Math.max(0.32, Math.min(0.75, Math.max(L, W) * 0.06));
  const microFontSize = Math.max(0.24, labelFontSize * 0.72);
  const markerR = Math.max(0.14, Math.min(0.28, Math.max(L, W) * 0.026));

  return (
    <div className="w-full h-full flex flex-col items-center justify-center bg-white p-3">
      <svg
        width="100%"
        height="100%"
        viewBox={`${minVbX} ${minVbY} ${viewBoxW} ${viewBoxH}`}
        className="w-full h-full"
        style={{ maxHeight: '360px' }}
      >
        <rect x={minVbX} y={minVbY} width={viewBoxW} height={viewBoxH} fill="none" />
        <path
          d={svgPath}
          fill="#E0F7FA"
          stroke="#00838F"
          strokeWidth="0.1"
          vectorEffect="non-scaling-stroke"
        />

        {layout && hidraulica && (
          <g>
            {/* Trazado de tuberías hacia el punto de centralización */}
            {layout.skimmers.map((sk, idx) => (
              <line
                key={`pipe-sk-${idx}`}
                x1={sk.x}
                y1={sk.y}
                x2={layout.colector.x}
                y2={layout.colector.y}
                stroke="#0369a1"
                strokeWidth={0.055}
                strokeDasharray="0.18 0.1"
              />
            ))}
            {layout.sumideros.map((sum, idx) => (
              <line
                key={`pipe-sum-${idx}`}
                x1={sum.x}
                y1={sum.y}
                x2={layout.colector.x}
                y2={layout.colector.y}
                stroke="#6366f1"
                strokeWidth={0.055}
                strokeDasharray="0.16 0.1"
              />
            ))}
            <line
              x1={layout.limpiafondos.x}
              y1={layout.limpiafondos.y}
              x2={layout.colector.x}
              y2={layout.colector.y}
              stroke="#d97706"
              strokeWidth={0.05}
              strokeDasharray="0.16 0.1"
            />
            {layout.impulsores.map((imp, idx) => (
              <line
                key={`pipe-imp-${idx}`}
                x1={layout.colector.x}
                y1={layout.colector.y}
                x2={imp.x}
                y2={imp.y}
                stroke="#059669"
                strokeWidth={0.05}
                strokeDasharray="0.2 0.12"
                opacity={0.8}
              />
            ))}

            {/* Salida principal de zanja hacia caseta depuradora */}
            <line
              x1={layout.colector.x}
              y1={layout.colector.y}
              x2={layout.casetaSalida.x}
              y2={layout.casetaSalida.y}
              stroke="#0f172a"
              strokeWidth={0.09}
            />
            <circle
              cx={layout.colector.x}
              cy={layout.colector.y}
              r={markerR * 0.8}
              fill="#0f172a"
            />
            <rect
              x={layout.casetaSalida.x - markerR * 1.1}
              y={layout.casetaSalida.y - markerR * 0.9}
              width={markerR * 2.2}
              height={markerR * 1.8}
              rx={0.06}
              fill="#0f172a"
            />
            <text
              x={layout.casetaSalida.x}
              y={layout.casetaSalida.y + markerR * 2.1}
              fontSize={microFontSize}
              fontWeight="bold"
              textAnchor="middle"
              fill="#0f172a"
            >
              Caseta ({hidraulica.distanciaCasetaM}m)
            </text>

            {/* Skimmers (borde profundo) */}
            {layout.skimmers.map((sk, idx) => (
              <g key={`sk-${idx}`}>
                <rect
                  x={sk.x - markerR * 0.7}
                  y={sk.y - markerR * 0.9}
                  width={markerR * 1.4}
                  height={markerR * 1.8}
                  rx={0.04}
                  fill="#0284c7"
                  stroke="#ffffff"
                  strokeWidth={0.03}
                />
              </g>
            ))}

            {/* Boquillas de impulsión + flechas de flujo */}
            {layout.impulsores.map((imp, idx) => (
              <g key={`imp-${idx}`}>
                <circle
                  cx={imp.x}
                  cy={imp.y}
                  r={markerR * 0.65}
                  fill="#10b981"
                  stroke="#ffffff"
                  strokeWidth={0.03}
                />
                <line
                  x1={imp.x + markerR * 0.8}
                  y1={imp.y}
                  x2={imp.x + markerR * 2.6}
                  y2={imp.y}
                  stroke="#059669"
                  strokeWidth={0.055}
                />
                <polygon
                  points={`${imp.x + markerR * 3.0},${imp.y} ${imp.x + markerR * 2.2},${imp.y - markerR * 0.45} ${imp.x + markerR * 2.2},${imp.y + markerR * 0.45}`}
                  fill="#059669"
                />
              </g>
            ))}

            {/* Sumidero(s) de fondo */}
            {layout.sumideros.map((sum, idx) => (
              <g key={`sum-${idx}`}>
                <circle
                  cx={sum.x}
                  cy={sum.y}
                  r={markerR * 0.9}
                  fill="#4f46e5"
                  stroke="#ffffff"
                  strokeWidth={0.03}
                />
                <line
                  x1={sum.x - markerR * 0.5}
                  y1={sum.y}
                  x2={sum.x + markerR * 0.5}
                  y2={sum.y}
                  stroke="#ffffff"
                  strokeWidth={0.035}
                />
                <line
                  x1={sum.x}
                  y1={sum.y - markerR * 0.5}
                  x2={sum.x}
                  y2={sum.y + markerR * 0.5}
                  stroke="#ffffff"
                  strokeWidth={0.035}
                />
              </g>
            ))}

            {/* Toma limpiafondos */}
            <circle
              cx={layout.limpiafondos.x}
              cy={layout.limpiafondos.y}
              r={markerR * 0.72}
              fill="#f59e0b"
              stroke="#ffffff"
              strokeWidth={0.03}
            />
          </g>
        )}

        <text x={0} y={-W / 2 - pad * 0.42} fontSize={labelFontSize} textAnchor="middle" fill="#555">
          {L.toFixed(1)}m
        </text>
        <text
          x={-L / 2 - pad * 0.42}
          y={0}
          fontSize={labelFontSize}
          textAnchor="middle"
          fill="#555"
          transform={`rotate(-90, ${-L / 2 - pad * 0.42}, 0)`}
        >
          {W.toFixed(1)}m
        </text>
      </svg>

      {hidraulica && (
        <div className="w-full pt-2 mt-1 border-t border-slate-100 grid grid-cols-2 gap-x-2 gap-y-1 text-[10px] text-slate-600">
          <div className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-xs bg-sky-600 inline-block shrink-0" />
            <span>Skimmers ({hidraulica.numSkimmers})</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block shrink-0" />
            <span>Impulsores ({hidraulica.numImpulsores})</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-indigo-600 inline-block shrink-0" />
            <span>Sumidero ({hidraulica.numSumideros})</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block shrink-0" />
            <span>Limpiafondos (1)</span>
          </div>
          <div className="col-span-2 flex items-center justify-between pt-0.5 text-[10px] font-semibold text-navy">
            <span>→ Caseta ({hidraulica.distanciaCasetaM} m)</span>
            <span>
              Ø{hidraulica.diametroAspiracionMm} / Ø{hidraulica.diametroImpulsionMm} mm
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default Pool2DBlueprint;
