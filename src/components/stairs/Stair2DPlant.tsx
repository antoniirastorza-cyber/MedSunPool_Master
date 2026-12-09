import React, { useMemo } from 'react';
import { PoolDimensions as PoolDimensions3D } from '../../features/presupuestos/components/scene/types';
import { Escalera, TipoEscalera } from '../../features/presupuestos/types/presupuestos';
import {
  buildCenteredPoolSvgPath,
  sanitizePoolDims3D,
} from '../../features/presupuestos/utils/pool3DGeometry';
import {
  Vec2,
  buildStairLayout2D,
} from '../../features/presupuestos/utils/stairGeometry';
import { StairParams, StairType } from '../../types/stairs';

interface Stair2DPlantProps {
  type: StairType;
  params: StairParams;
  poolShape?: string;
  poolDims?: Partial<PoolDimensions3D> | null;
}

const polyToSvgPath = (poly: ReadonlyArray<Vec2>): string => {
  if (!poly || poly.length < 3) return '';
  return (
    poly
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(4)} ${(-p.y).toFixed(4)}`)
      .join(' ') + ' Z'
  );
};

const Stair2DPlant: React.FC<Stair2DPlantProps> = ({ type, params, poolShape, poolDims }) => {
  const poolL = poolDims?.largo || params.poolDimensions?.length || 8;
  const poolW = poolDims?.ancho || params.poolDimensions?.width || 4;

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

  const sanitizedDims = useMemo(() => sanitizePoolDims3D(effectiveDims), [effectiveDims]);

  const { svgPath, contour } = useMemo(
    () => buildCenteredPoolSvgPath(poolShape || 'rectangular', effectiveDims, true),
    [poolShape, effectiveDims]
  );

  const escaleraObj = useMemo<Escalera>(
    () => ({
      tipo: type as TipoEscalera,
      peldaños: params.numeroEscalones,
      ancho: params.largoEscalones || params.diametro || 2,
      parametros: params,
    }),
    [type, params]
  );

  const layout = useMemo(
    () =>
      buildStairLayout2D({
        escalera: escaleraObj,
        contourData: contour,
        dims: sanitizedDims,
      }),
    [escaleraObj, contour, sanitizedDims]
  );

  // Calcula el bounding box real en coordenadas de piscina (incluyendo cajón exterior si aplica)
  const viewBounds = useMemo(() => {
    let minX = contour.bounds.minX;
    let maxX = contour.bounds.maxX;
    let minSvgY = -contour.bounds.maxY;
    let maxSvgY = -contour.bounds.minY;

    const expandPt = (p: Vec2) => {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      const sy = -p.y;
      if (sy < minSvgY) minSvgY = sy;
      if (sy > maxSvgY) maxSvgY = sy;
    };

    if (layout) {
      layout.steps.forEach(s => s.polygons.forEach(poly => poly.forEach(expandPt)));
      layout.exteriorBay?.copingPolygons.forEach(poly => poly.forEach(expandPt));
      layout.exteriorBay?.floorPolygons.forEach(poly => poly.forEach(expandPt));
    }

    const pad = 1.05;
    return {
      minX: minX - pad,
      maxX: maxX + pad,
      minSvgY: minSvgY - pad,
      maxSvgY: maxSvgY + pad,
      width: maxX - minX + pad * 2,
      height: maxSvgY - minSvgY + pad * 2,
    };
  }, [contour.bounds, layout]);

  if (type === 'inox') {
    return (
      <div className="h-full flex items-center justify-center text-gray-400 text-sm italic">
        Vista planta no disponible para INOX
      </div>
    );
  }

  const labelNorteY = -contour.bounds.maxY - 0.35;
  const labelSurY = -contour.bounds.minY + 0.55;
  const labelOesteX = contour.bounds.minX - 0.45;
  const labelEsteX = contour.bounds.maxX + 0.45;

  return (
    <div className="w-full h-full flex flex-col items-center justify-center">
      <div className="flex items-center justify-between w-full px-2 mb-1">
        <h3 className="text-xs font-bold text-gray-400 uppercase">Vista Planta (Top)</h3>
        {layout && (
          <span className="text-[10px] font-semibold text-cyan-800 bg-cyan-50 px-2 py-0.5 rounded border border-cyan-100">
            {layout.tipo === 'exterior'
              ? `Exterior ${layout.exteriorShape === 'circular' ? 'Curva' : 'Recta'}`
              : layout.tipo === 'interior_circular'
                ? `Interior ${layout.circularStyle === 'coliseo' ? 'Coliseo' : 'Abanico'}`
                : 'Interior Recta'}
          </span>
        )}
      </div>

      <div className="border border-gray-200 bg-white p-2 rounded overflow-hidden w-full flex-1 flex items-center justify-center">
        <svg
          className="w-full h-full max-h-[285px]"
          viewBox={`${viewBounds.minX.toFixed(3)} ${viewBounds.minSvgY.toFixed(3)} ${viewBounds.width.toFixed(3)} ${viewBounds.height.toFixed(3)}`}
          preserveAspectRatio="xMidYMid meet"
        >
          <defs>
            <pattern
              id="waterPattern"
              x="0"
              y="0"
              width="0.8"
              height="0.8"
              patternUnits="userSpaceOnUse"
            >
              <rect x="0" y="0" width="0.8" height="0.8" fill="#e0f7fa" />
              <path
                d="M0 0.4 Q0.2 0.25 0.4 0.4 T0.8 0.4"
                fill="none"
                stroke="#b2ebf2"
                strokeWidth="0.04"
              />
            </pattern>
          </defs>

          {/* Añadido exterior constructivo (si es escalera exterior) */}
          {layout?.exteriorBay && (
            <g>
              {layout.exteriorBay.copingPolygons.map((poly, idx) => (
                <path
                  key={`cop-${idx}`}
                  d={polyToSvgPath(poly)}
                  fill="#cbd5e1"
                  stroke="#64748b"
                  strokeWidth="0.04"
                />
              ))}
              {layout.exteriorBay.waterPolygons.map((poly, idx) => (
                <path
                  key={`wat-${idx}`}
                  d={polyToSvgPath(poly)}
                  fill="url(#waterPattern)"
                  stroke="#006064"
                  strokeWidth="0.06"
                />
              ))}
            </g>
          )}

          {/* Vaso principal de la piscina (contorno real según forma elegida) */}
          <path
            d={svgPath}
            fill="url(#waterPattern)"
            stroke="#006064"
            strokeWidth="0.08"
          />

          {/* Peldaños (ordenados de menor profundidad a mayor, o dibujados del fondo hacia la superficie) */}
          {layout &&
            [...layout.steps]
              .sort((a, b) => a.yTop - b.yTop)
              .map(step => {
                // Peldaño 1 (más alto) en tono más cálido claro; peldaños inferiores algo más intensos
                const toneRatio = (step.stepIndex - 1) / Math.max(1, layout.numSteps - 1);
                const opacity = 0.94 - toneRatio * 0.22;
                const fill = step.stepIndex === 1 ? '#ffe082' : '#ffd54f';
                return (
                  <g key={`step-${step.stepIndex}`}>
                    {step.polygons.map((poly, pIdx) => (
                      <path
                        key={`poly-${pIdx}`}
                        d={polyToSvgPath(poly)}
                        fill={fill}
                        fillOpacity={opacity}
                        stroke="#e65100"
                        strokeWidth="0.045"
                        strokeLinejoin="round"
                      />
                    ))}
                  </g>
                );
              })}

          {/* Etiquetas de orientación cardinal */}
          <text
            x={0}
            y={labelNorteY}
            textAnchor="middle"
            fontSize="0.42"
            fontWeight="600"
            fill="#64748b"
          >
            Norte
          </text>
          <text
            x={0}
            y={labelSurY}
            textAnchor="middle"
            fontSize="0.42"
            fontWeight="600"
            fill="#64748b"
          >
            Sur
          </text>
          <text
            x={labelOesteX}
            y={0}
            textAnchor="middle"
            dominantBaseline="middle"
            fontSize="0.42"
            fontWeight="600"
            fill="#64748b"
            transform={`rotate(-90, ${labelOesteX}, 0)`}
          >
            Oeste
          </text>
          <text
            x={labelEsteX}
            y={0}
            textAnchor="middle"
            dominantBaseline="middle"
            fontSize="0.42"
            fontWeight="600"
            fill="#64748b"
            transform={`rotate(90, ${labelEsteX}, 0)`}
          >
            Este
          </text>
        </svg>
      </div>
    </div>
  );
};

export default Stair2DPlant;
