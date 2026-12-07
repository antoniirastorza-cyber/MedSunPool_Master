import React, { useMemo } from 'react';
import { PoolDimensions as PoolDimensions3D } from '../../features/presupuestos/components/scene/types';
import {
  buildCenteredPoolSvgPath,
  intersectContourHorizontal,
  intersectContourVertical,
} from '../../features/presupuestos/utils/pool3DGeometry';
import { StairParams, StairType } from '../../types/stairs';

interface Stair2DPlantProps {
  type: StairType;
  params: StairParams;
  poolShape?: string;
  poolDims?: Partial<PoolDimensions3D> | null;
}

const Stair2DPlant: React.FC<Stair2DPlantProps> = ({ type, params, poolShape, poolDims }) => {
  const poolL = poolDims?.largo || params.poolDimensions?.length || 8;
  const poolW = poolDims?.ancho || params.poolDimensions?.width || 4;
  const poolSide = params.poolSide || 'south';
  const position = params.position || 'center';

  const effectiveDims = useMemo<Partial<PoolDimensions3D>>(
    () => ({
      largo: poolL,
      ancho: poolW,
      profundidadMin: poolDims?.profundidadMin ?? params.poolDimensions?.depth ?? 1.2,
      profundidadMax: poolDims?.profundidadMax ?? params.poolDimensions?.depth ?? 1.6,
      ...(poolDims || {}),
    }),
    [poolDims, poolL, poolW, params.poolDimensions?.depth]
  );

  const { svgPath, contour } = useMemo(
    () => buildCenteredPoolSvgPath(poolShape || 'rectangular', effectiveDims, true),
    [poolShape, effectiveDims]
  );

  const boundL = contour.bounds.width || poolL;
  const boundW = contour.bounds.height || poolW;

  const scale = 20; // 1m = 20px
  const padding = 55;

  // Canvas Dimensions
  const canvasW = boundL * scale + padding * 2;
  const canvasH = boundW * scale + padding * 2;
  const centerX = canvasW / 2;
  const centerY = canvasH / 2;

  const PL_px = boundL * scale;
  const PW_px = boundW * scale;
  const PX = centerX - PL_px / 2;
  const PY = centerY - PW_px / 2;

  // --- STAIR DIMENSIONS ---
  let stairLen = type === 'interior_circular' ? params.diametro || 2 : params.largoEscalones || 2;

  const numSteps = params.numeroEscalones || 3;
  const treadDepth = params.profundidadHuella || 0.3;
  const totalRun = numSteps * treadDepth;

  // Special Handling for Exterior Dimensions
  if (type === 'exterior') {
    const isCorner = position === 'corner_left' || position === 'corner_right';
    const stairWidth = params.largoEscalones || 2;
    const defaultPar = isCorner ? totalRun : stairWidth;
    stairLen = params.exteriorBoxWidth || defaultPar;
  }

  const stairLenPx = stairLen * scale;
  const treadDepthPx = treadDepth * scale;
  const totalDepthPx = totalRun * scale;

  // Calculate TRANSFORM anchored to the REAL pool contour edge
  const { x, y, rot } = useMemo(() => {
    const svgPts = contour.contour.map(p => ({ x: p.x, y: -p.y }));
    const minSvgX = contour.bounds.minX;
    const maxSvgX = contour.bounds.maxX;
    const minSvgY = -contour.bounds.maxY; // top (Norte)
    const maxSvgY = -contour.bounds.minY; // bottom (Sur)

    const wallSpanMeters = poolSide === 'north' || poolSide === 'south' ? boundL : boundW;
    const offsetMeters =
      position === 'corner_left'
        ? type === 'interior_circular'
          ? wallSpanMeters / 2 - 0.1
          : Math.max(0, wallSpanMeters / 2 - stairLen / 2)
        : position === 'corner_right'
          ? type === 'interior_circular'
            ? -wallSpanMeters / 2 + 0.1
            : -Math.max(0, wallSpanMeters / 2 - stairLen / 2)
          : 0;

    let wx = 0;
    let wy = 0;
    let rotation = 0;

    if (poolSide === 'north') {
      wx = offsetMeters;
      wy = intersectContourVertical(svgPts, wx, 'minY') ?? minSvgY;
      rotation = 0;
    } else if (poolSide === 'south') {
      wx = -offsetMeters;
      wy = intersectContourVertical(svgPts, wx, 'maxY') ?? maxSvgY;
      rotation = 180;
    } else if (poolSide === 'east') {
      wy = offsetMeters;
      wx = intersectContourHorizontal(svgPts, wy, 'maxX') ?? maxSvgX;
      rotation = 90;
    } else {
      // 'west'
      wy = -offsetMeters;
      wx = intersectContourHorizontal(svgPts, wy, 'minX') ?? minSvgX;
      rotation = 270;
    }

    return {
      x: centerX + wx * scale,
      y: centerY + wy * scale,
      rot: rotation,
    };
  }, [contour, poolSide, position, boundL, boundW, stairLen, type, centerX, centerY, scale]);

  if (type === 'inox') {
    return (
      <div className="h-full flex items-center justify-center text-gray-400 text-sm italic">
        Vista planta no disponible para INOX
      </div>
    );
  }

  // RENDER CONTENT
  const renderContent = () => {
    if (type === 'interior_recta') {
      const w = stairLenPx;
      const h = totalDepthPx;

      return (
        <g>
          <rect x={-w / 2} y={0} width={w} height={h} fill={'#ffd54f'} stroke="#e65100" />
          {Array.from({ length: numSteps }).map((_, i) => {
            const yLine = (i + 1) * treadDepthPx;
            return (
              <line
                key={i}
                x1={-w / 2}
                y1={yLine}
                x2={w / 2}
                y2={yLine}
                stroke="#ff6f00"
                opacity="0.5"
              />
            );
          })}
        </g>
      );
    } else if (type === 'exterior') {
      const isCorner = position.includes('corner');
      const stairWidth = params.largoEscalones || 2;

      // Parallel Dimension (Along Wall).
      const w_scaled = stairLenPx;

      // Perpendicular Dimension (Sticking Out).
      const defaultPerp = isCorner ? stairWidth : totalRun;
      const perpVal = params.exteriorBoxLength || defaultPerp;
      const h_scaled = perpVal * scale;

      // MINI-POOL 2D REPRESENTATION
      // Box is OUTSIDE. Y goes 0 to -h.
      // It touches pool at Y=0.
      // We want open side at Y=0.
      // Walls at X +/- w/2 and Y = -h.

      return (
        <g>
          {/* Water Interior */}
          <rect
            x={-w_scaled / 2}
            y={-h_scaled}
            width={w_scaled}
            height={h_scaled}
            fill="url(#waterPattern)"
            opacity="0.8"
          />

          {/* Walls Outline (Open at Y=0) */}
          {/* Left Wall (-X) */}
          <line
            x1={-w_scaled / 2}
            y1={0}
            x2={-w_scaled / 2}
            y2={-h_scaled}
            stroke="#006064"
            strokeWidth="2"
          />
          {/* Right Wall (+X) */}
          <line
            x1={w_scaled / 2}
            y1={0}
            x2={w_scaled / 2}
            y2={-h_scaled}
            stroke="#006064"
            strokeWidth="2"
          />
          {/* Back Wall (Bottom, Y=-h) */}
          <line
            x1={-w_scaled / 2}
            y1={-h_scaled}
            x2={w_scaled / 2}
            y2={-h_scaled}
            stroke="#006064"
            strokeWidth="2"
          />

          {/* Steps */}
          {Array.from({ length: numSteps }).map((_, i) => {
            if (isCorner) {
              let rx = 0;
              if (position === 'corner_left') {
                rx = w_scaled / 2 - (i + 1) * treadDepthPx;
              } else {
                rx = -w_scaled / 2 + i * treadDepthPx;
              }

              return (
                <rect
                  key={i}
                  x={rx}
                  y={-h_scaled}
                  width={treadDepthPx}
                  height={h_scaled}
                  fill="#ffd54f"
                  stroke="#ff6f00"
                  opacity="0.8"
                />
              );
            } else {
              const dist = (numSteps - i) * treadDepthPx;
              const ry = -dist;
              return (
                <rect
                  key={i}
                  x={-w_scaled / 2}
                  y={ry}
                  width={w_scaled}
                  height={treadDepthPx}
                  fill="#ffd54f"
                  stroke="#ff6f00"
                  opacity="0.8"
                />
              );
            }
          })}
        </g>
      );
    }

    if (type === 'interior_circular') {
      const maxRadius = ((params.diametro || 2) * scale) / 2;
      const transform = '';

      return (
        <g transform={transform}>
          {Array.from({ length: numSteps }).map((_, i) => {
            const r = maxRadius - i * treadDepthPx;
            if (r <= 0) return null;

            if (position.includes('corner')) {
              const isLeft = position === 'corner_left';
              const endX = isLeft ? -r : r;
              const sweep = isLeft ? 0 : 1;

              return (
                <path
                  key={i}
                  d={`M 0 0 L ${endX} 0 A ${r} ${r} 0 0 ${sweep} 0 ${r} L 0 0`}
                  fill="#ffd54f"
                  stroke="#e65100"
                />
              );
            } else {
              return (
                <path
                  key={i}
                  d={`M -${r} 0 A ${r} ${r} 0 0 0 ${r} 0 L -${r} 0`}
                  fill="#ffd54f"
                  stroke="#e65100"
                />
              );
            }
          })}
        </g>
      );
    }
  };

  return (
    <div className="w-full h-full flex flex-col items-center justify-center">
      <h3 className="text-xs font-bold text-gray-400 uppercase mb-2">Vista Planta (Top)</h3>
      <div className="border border-gray-200 bg-white p-2 rounded overflow-auto max-w-full">
        <svg width={canvasW} height={canvasH} viewBox={`0 0 ${canvasW} ${canvasH}`}>
          <defs>
            <pattern
              id="waterPattern"
              x="0"
              y="0"
              width="20"
              height="20"
              patternUnits="userSpaceOnUse"
            >
              <rect x="0" y="0" width="20" height="20" fill="#e0f7fa" />
              <path d="M0 10 Q5 5 10 10 T20 10" fill="none" stroke="#b2ebf2" strokeWidth="1" />
            </pattern>
          </defs>

          {/* Pool Body (contorno real según forma elegida) */}
          <g transform={`translate(${centerX}, ${centerY}) scale(${scale})`}>
            <path
              d={svgPath}
              fill="url(#waterPattern)"
              stroke="#006064"
              strokeWidth="2"
              vectorEffect="non-scaling-stroke"
            />
          </g>

          {/* Simple Walls Indicators */}
          <text x={PX + PL_px / 2} y={PY - 10} textAnchor="middle" fontSize="10" fill="#999">
            Norte
          </text>
          <text
            x={PX + PL_px / 2}
            y={PY + PW_px + 15}
            textAnchor="middle"
            fontSize="10"
            fill="#999"
          >
            Sur
          </text>
          <text
            x={PX - 15}
            y={PY + PW_px / 2}
            textAnchor="middle"
            fontSize="10"
            fill="#999"
            transform={`rotate(-90, ${PX - 15}, ${PY + PW_px / 2})`}
          >
            Oeste
          </text>
          <text
            x={PX + PL_px + 15}
            y={PY + PW_px / 2}
            textAnchor="middle"
            fontSize="10"
            fill="#999"
            transform={`rotate(90, ${PX + PL_px + 15}, ${PY + PW_px / 2})`}
          >
            Este
          </text>

          {/* Stair Group */}
          <g transform={`translate(${x}, ${y}) rotate(${rot})`}>{renderContent()}</g>
        </svg>
      </div>
    </div>
  );
};

export default Stair2DPlant;
