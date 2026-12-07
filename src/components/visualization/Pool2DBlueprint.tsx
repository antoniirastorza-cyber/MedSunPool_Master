import React, { useMemo } from 'react';
import { PoolDimensions, PoolShapeType } from '../../features/presupuestos/components/scene/types';
import {
  HydraulicPoint2D,
  computeHydraulicLayout2D,
} from '../../features/presupuestos/services/hidraulicaCalculator';
import { HidraulicaCalculo } from '../../features/presupuestos/types/presupuestos';
import { buildCenteredPoolSvgPath } from '../../features/presupuestos/utils/pool3DGeometry';

interface Props {
  shape: PoolShapeType;
  dims: PoolDimensions;
  hidraulica?: HidraulicaCalculo | null;
}

const ptsToSvg = (pts: HydraulicPoint2D[]): string =>
  pts.map(p => `${p.x.toFixed(3)},${p.y.toFixed(3)}`).join(' ');

const Pool2DBlueprint: React.FC<Props> = ({ shape, dims, hidraulica }) => {
  const { svgPath, contour } = useMemo(
    () => buildCenteredPoolSvgPath(shape, dims),
    [shape, dims]
  );

  const layout = useMemo(() => {
    if (!hidraulica) return null;
    const svgContour = contour.contour.map(p => ({ x: p.x, y: -p.y }));
    const svgBounds = {
      ...contour.bounds,
      minY: -contour.bounds.maxY,
      maxY: -contour.bounds.minY,
    };
    return computeHydraulicLayout2D(svgBounds, hidraulica, svgContour);
  }, [contour, hidraulica]);

  const L = contour.bounds.width;
  const W = contour.bounds.height;
  const baseBounds = layout ? layout.totalBounds : contour.bounds;
  const sideScale = Math.max(L, W, 4);

  const extraLeft = layout
    ? layout.ladoCaseta === 'extremo_somero'
      ? Math.max(1.75, sideScale * 0.22)
      : Math.max(1.1, sideScale * 0.14)
    : Math.max(1.0, L * 0.22);
  const extraRight = layout
    ? layout.ladoCaseta === 'extremo_profundo'
      ? Math.max(1.75, sideScale * 0.22)
      : layout.ladoCaseta === 'extremo_somero'
        ? Math.max(1.1, sideScale * 0.14)
        : Math.max(0.55, sideScale * 0.07)
    : Math.max(0.9, L * 0.2);
  const extraTop = layout
    ? layout.ladoCaseta === 'lateral_izquierdo'
      ? Math.max(1.1, sideScale * 0.14)
      : Math.max(1.05, sideScale * 0.13)
    : Math.max(1.0, W * 0.24);
  const extraBottom = layout
    ? layout.ladoCaseta === 'lateral_derecho'
      ? Math.max(1.25, sideScale * 0.16)
      : layout.ladoCaseta === 'lateral_izquierdo'
        ? Math.max(1.05, sideScale * 0.13)
        : Math.max(0.65, sideScale * 0.08)
    : Math.max(0.85, W * 0.22);

  const minVbX = baseBounds.minX - extraLeft;
  const maxVbX = baseBounds.maxX + extraRight;
  const minVbY = baseBounds.minY - extraTop;
  const maxVbY = baseBounds.maxY + extraBottom;
  const viewBoxW = maxVbX - minVbX;
  const viewBoxH = maxVbY - minVbY;

  const labelFontSize = Math.max(0.34, Math.min(0.72, sideScale * 0.056));
  const microFontSize = Math.max(0.28, Math.min(0.52, sideScale * 0.044));
  const markerR = Math.max(0.14, Math.min(0.26, sideScale * 0.024));

  const lengthLabelY =
    layout?.ladoCaseta === 'lateral_izquierdo'
      ? baseBounds.maxY + labelFontSize * 1.15
      : baseBounds.minY - labelFontSize * 0.55;
  const widthLabelX =
    layout?.ladoCaseta === 'extremo_somero'
      ? baseBounds.maxX + labelFontSize * 0.95
      : baseBounds.minX - labelFontSize * 0.65;

  const isHorizontalCaseta =
    layout?.ladoCaseta === 'extremo_profundo' || layout?.ladoCaseta === 'extremo_somero';
  const casetaLabelY =
    layout?.ladoCaseta === 'lateral_izquierdo'
      ? (layout?.casetaSalida.y || 0) - markerR * 1.65
      : (layout?.casetaSalida.y || 0) + markerR * 2.35;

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
            {/* 1. Circuito Skimmers (carril exterior azul, colector común) */}
            {layout.routes.skimmers.stubs.map(([a, b], idx) => (
              <line
                key={`sk-stub-${idx}`}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke="#0284c7"
                strokeWidth={0.055}
                strokeLinecap="round"
              />
            ))}
            {layout.routes.skimmers.header.length >= 2 && (
              <polyline
                points={ptsToSvg(layout.routes.skimmers.header)}
                fill="none"
                stroke="#0284c7"
                strokeWidth={0.065}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
            {layout.routes.skimmers.trunk.length >= 2 && (
              <polyline
                points={ptsToSvg(layout.routes.skimmers.trunk)}
                fill="none"
                stroke="#0284c7"
                strokeWidth={0.065}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
            <line
              x1={layout.routes.skimmers.casetaRun[0].x}
              y1={layout.routes.skimmers.casetaRun[0].y}
              x2={layout.routes.skimmers.casetaRun[1].x}
              y2={layout.routes.skimmers.casetaRun[1].y}
              stroke="#0284c7"
              strokeWidth={0.065}
              strokeLinecap="round"
            />
            {layout.routes.skimmers.tees.map((t, idx) => (
              <circle
                key={`sk-tee-${idx}`}
                cx={t.x}
                cy={t.y}
                r={0.08}
                fill="#0284c7"
                stroke="#ffffff"
                strokeWidth={0.02}
              />
            ))}

            {/* 2. Circuito Impulsores (carril exterior verde, colector común) */}
            {layout.routes.impulsores.stubs.map(([a, b], idx) => (
              <line
                key={`imp-stub-${idx}`}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke="#059669"
                strokeWidth={0.055}
                strokeLinecap="round"
              />
            ))}
            {layout.routes.impulsores.header.length >= 2 && (
              <polyline
                points={ptsToSvg(layout.routes.impulsores.header)}
                fill="none"
                stroke="#059669"
                strokeWidth={0.065}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
            {layout.routes.impulsores.trunk.length >= 2 && (
              <polyline
                points={ptsToSvg(layout.routes.impulsores.trunk)}
                fill="none"
                stroke="#059669"
                strokeWidth={0.065}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
            <line
              x1={layout.routes.impulsores.casetaRun[0].x}
              y1={layout.routes.impulsores.casetaRun[0].y}
              x2={layout.routes.impulsores.casetaRun[1].x}
              y2={layout.routes.impulsores.casetaRun[1].y}
              stroke="#059669"
              strokeWidth={0.065}
              strokeLinecap="round"
            />
            {layout.routes.impulsores.tees.map((t, idx) => (
              <circle
                key={`imp-tee-${idx}`}
                cx={t.x}
                cy={t.y}
                r={0.08}
                fill="#059669"
                stroke="#ffffff"
                strokeWidth={0.02}
              />
            ))}

            {/* 3. Circuito Toma Limpiafondos (carril exterior ámbar) */}
            {layout.routes.limpiafondos.stubs.map(([a, b], idx) => (
              <line
                key={`lf-stub-${idx}`}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke="#d97706"
                strokeWidth={0.055}
                strokeLinecap="round"
              />
            ))}
            {layout.routes.limpiafondos.trunk.length >= 2 && (
              <polyline
                points={ptsToSvg(layout.routes.limpiafondos.trunk)}
                fill="none"
                stroke="#d97706"
                strokeWidth={0.06}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
            <line
              x1={layout.routes.limpiafondos.casetaRun[0].x}
              y1={layout.routes.limpiafondos.casetaRun[0].y}
              x2={layout.routes.limpiafondos.casetaRun[1].x}
              y2={layout.routes.limpiafondos.casetaRun[1].y}
              stroke="#d97706"
              strokeWidth={0.06}
              strokeLinecap="round"
            />

            {/* 4. Sumidero de fondo: discontinuo bajo solera, continuo al salir al exterior */}
            {layout.routes.sumidero.underSlabBranches.map((branch, idx) => (
              <polyline
                key={`sum-br-${idx}`}
                points={ptsToSvg(branch)}
                fill="none"
                stroke="#4f46e5"
                strokeWidth={0.055}
                strokeDasharray="0.2 0.13"
                strokeLinecap="round"
              />
            ))}
            {layout.routes.sumidero.underSlabMain.length >= 2 && (
              <polyline
                points={ptsToSvg(layout.routes.sumidero.underSlabMain)}
                fill="none"
                stroke="#4f46e5"
                strokeWidth={0.06}
                strokeDasharray="0.22 0.14"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
            {layout.routes.sumidero.exteriorTrunk.length >= 2 && (
              <polyline
                points={ptsToSvg(layout.routes.sumidero.exteriorTrunk)}
                fill="none"
                stroke="#4f46e5"
                strokeWidth={0.06}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
            <line
              x1={layout.routes.sumidero.casetaRun[0].x}
              y1={layout.routes.sumidero.casetaRun[0].y}
              x2={layout.routes.sumidero.casetaRun[1].x}
              y2={layout.routes.sumidero.casetaRun[1].y}
              stroke="#4f46e5"
              strokeWidth={0.06}
              strokeLinecap="round"
            />
            <circle
              cx={layout.routes.sumidero.riserPoint.x}
              cy={layout.routes.sumidero.riserPoint.y}
              r={0.075}
              fill="#4f46e5"
              stroke="#ffffff"
              strokeWidth={0.02}
            />

            {/* Colector de centralización (4 tomas ordenadas) */}
            <rect
              x={layout.colector.x - (isHorizontalCaseta ? 0.08 : 0.3)}
              y={layout.colector.y - (isHorizontalCaseta ? 0.3 : 0.08)}
              width={isHorizontalCaseta ? 0.16 : 0.6}
              height={isHorizontalCaseta ? 0.6 : 0.16}
              rx={0.04}
              fill="#0f172a"
            />

            {/* Caseta depuradora */}
            <rect
              x={layout.casetaSalida.x - (isHorizontalCaseta ? 0.24 : 0.32)}
              y={layout.casetaSalida.y - (isHorizontalCaseta ? 0.32 : 0.22)}
              width={isHorizontalCaseta ? 0.48 : 0.64}
              height={isHorizontalCaseta ? 0.64 : 0.44}
              rx={0.06}
              fill="#0f172a"
            />
            <text
              x={layout.casetaSalida.x}
              y={casetaLabelY}
              fontSize={microFontSize}
              fontWeight="bold"
              textAnchor="middle"
              fill="#0f172a"
            >
              Caseta ({hidraulica.distanciaCasetaM}m)
            </text>

            {/* Skimmers (borde profundo) */}
            {layout.skimmers.map((sk, idx) => (
              <rect
                key={`sk-${idx}`}
                x={sk.x - markerR * 0.7}
                y={sk.y - markerR * 0.9}
                width={markerR * 1.4}
                height={markerR * 1.8}
                rx={0.04}
                fill="#0284c7"
                stroke="#ffffff"
                strokeWidth={0.03}
              />
            ))}

            {/* Boquillas de impulsión + flechas de flujo hacia el interior */}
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

        <text x={0} y={lengthLabelY} fontSize={labelFontSize} textAnchor="middle" fill="#475569">
          {L.toFixed(1)}m
        </text>
        <text
          x={widthLabelX}
          y={0}
          fontSize={labelFontSize}
          textAnchor="middle"
          fill="#475569"
          transform={`rotate(-90, ${widthLabelX}, 0)`}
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
            <span className="w-2.5 h-2 rounded-full bg-indigo-600 inline-block shrink-0" />
            <span>Sumidero ({hidraulica.numSumideros}) · solera</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block shrink-0" />
            <span>Limpiafondos (1)</span>
          </div>
          <div className="col-span-2 flex items-center justify-between pt-0.5 text-[10px] font-semibold text-navy">
            <span>4 líneas exteriores → Caseta ({hidraulica.distanciaCasetaM} m)</span>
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
