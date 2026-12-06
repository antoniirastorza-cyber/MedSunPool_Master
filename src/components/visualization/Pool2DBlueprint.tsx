import React, { useMemo } from 'react';
import { PoolDimensions, PoolShapeType } from '../../features/presupuestos/components/scene/types';
import { buildCenteredPoolSvgPath } from '../../features/presupuestos/utils/pool3DGeometry';

interface Props {
  shape: PoolShapeType;
  dims: PoolDimensions;
}

const Pool2DBlueprint: React.FC<Props> = ({ shape, dims }) => {
  const { svgPath, contour } = useMemo(
    () => buildCenteredPoolSvgPath(shape, dims),
    [shape, dims]
  );

  const L = contour.bounds.width;
  const W = contour.bounds.height;
  const pad = Math.max(L, W, 1) * 0.22;
  const viewBoxW = L + pad * 2;
  const viewBoxH = W + pad * 2;
  const minVbX = -L / 2 - pad;
  const minVbY = -W / 2 - pad;
  const labelFontSize = Math.max(0.35, Math.min(0.85, Math.max(L, W) * 0.065));

  return (
    <div className="w-full h-full flex flex-col items-center justify-center bg-white p-4">
      <svg
        width="100%"
        height="100%"
        viewBox={`${minVbX} ${minVbY} ${viewBoxW} ${viewBoxH}`}
        className="w-full h-full"
        style={{ maxHeight: '400px' }}
      >
        <rect x={minVbX} y={minVbY} width={viewBoxW} height={viewBoxH} fill="none" />
        <path
          d={svgPath}
          fill="#E0F7FA"
          stroke="#00838F"
          strokeWidth="0.1"
          vectorEffect="non-scaling-stroke"
        />
        <text x={0} y={-W / 2 - pad * 0.35} fontSize={labelFontSize} textAnchor="middle" fill="#555">
          {L.toFixed(1)}m
        </text>
        <text
          x={-L / 2 - pad * 0.35}
          y={0}
          fontSize={labelFontSize}
          textAnchor="middle"
          fill="#555"
          transform={`rotate(-90, ${-L / 2 - pad * 0.35}, 0)`}
        >
          {W.toFixed(1)}m
        </text>
      </svg>
    </div>
  );
};

export default Pool2DBlueprint;
