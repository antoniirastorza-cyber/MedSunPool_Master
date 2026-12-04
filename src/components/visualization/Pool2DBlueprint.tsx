import React, { useMemo } from 'react';
import { PoolDimensions, PoolShapeType } from '../../features/presupuestos/components/scene/types';

interface Props {
  shape: PoolShapeType;
  dims: PoolDimensions;
}

const Pool2DBlueprint: React.FC<Props> = ({ shape, dims }) => {
  const {
      largo = 8, ancho = 4, 
      largo1 = 8, ancho1 = 4, largo2 = 4, ancho2 = 3,
      ancho_externo = 6, ancho_interno = 3, altura_brazos = 5, largo_total = 12,
      base = 6, altura = 4, diametro = 4, lado = 5,
      radio_esquinas = 0.5, variante_triangulo = 'isosceles'
  } = dims;

  const { L, W } = useMemo(() => {
    switch (shape) {
      case 'cuadrada': return { L: lado, W: lado };
      case 'circular': return { L: diametro, W: diametro };
      case 'triangulo': return { L: base, W: altura };
      case 'l_shape': return { L: largo1, W: ancho1 + largo2 };
      case 'forma_t': return { L: largo1, W: ancho1 + largo2 };
      case 'u_shape': return { L: ancho_externo, W: largo_total };
      case 'eight': return { L: largo, W: ancho };
      default: return { L: largo, W: ancho };
    }
  }, [shape, dims, lado, diametro, base, altura, largo1, ancho1, largo2, ancho_externo, largo_total, largo, ancho]);

  const pad = Math.max(L, W) * 0.15;
  const viewBoxW = L + pad * 2;
  const viewBoxH = W + pad * 2;
  const cx = viewBoxW / 2;
  const cy = viewBoxH / 2;
  const ox = cx - L / 2;
  const oy = cy - W / 2;

  const getPath = (): string => {
    const m = (x: number, y: number) => `M ${ox + x} ${oy + y}`;
    const l = (x: number, y: number) => `L ${ox + x} ${oy + y}`;
    const a = (rx: number, ry: number, xrot: number, laf: number, sf: number, x: number, y: number) => 
      `A ${rx} ${ry} ${xrot} ${laf} ${sf} ${ox + x} ${oy + y}`;
    
    switch (shape) {
      case 'cuadrada': return `${m(0, 0)} ${l(L, 0)} ${l(L, L)} ${l(0, L)} Z`;
      case 'rectangular': return `${m(0, 0)} ${l(L, 0)} ${l(L, W)} ${l(0, W)} Z`;
      case 'circular': {
        const r = L / 2;
        return `${m(L, r)} ${a(r, r, 0, 1, 0, 0, r)} ${a(r, r, 0, 1, 0, L, r)} Z`;
      }
      case 'ovalada': {
        const rx = L / 2; const ry = W / 2;
        return `${m(L, ry)} ${a(rx, ry, 0, 1, 0, 0, ry)} ${a(rx, ry, 0, 1, 0, L, ry)} Z`;
      }
      case 'triangulo': {
        if (variante_triangulo === 'rectangulo') return `${m(0, 0)} ${l(L, 0)} ${l(0, W)} Z`;
        if (variante_triangulo === 'escaleno') return `${m(0, 0)} ${l(L, 0)} ${l(L * 0.7, W)} Z`;
        return `${m(0, 0)} ${l(L, 0)} ${l(L / 2, W)} Z`;
      }
      case 'rinon': {
        return `${m(0, W/2)} C ${ox + L*0.2} ${oy - W*0.3}, ${ox + L*0.8} ${oy - W*0.3}, ${ox + L} ${oy + W/2} C ${ox + L*0.8} ${oy + W*1.3}, ${ox + L*0.2} ${oy + W*1.3}, ${ox + 0} ${oy + W/2} Z`;
      }
      case 'romana': {
        const r = W / 2;
        return `${m(0, 0)} ${l(L - r, 0)} ${a(r, r, 0, 0, 1, L - r, W)} ${l(0, W)} Z`;
      }
      case 'grecian': {
        const c = radio_esquinas || 0.8;
        return `${m(c, 0)} ${l(L - c, 0)} ${l(L, c)} ${l(L, W - c)} ${l(L - c, W)} ${l(c, W)} ${l(0, W - c)} ${l(0, c)} Z`;
      }
      case 'l_shape': {
        return `${m(0, 0)} ${l(largo1, 0)} ${l(largo1, ancho1)} ${l(largo1 - ancho2, ancho1)} ${l(largo1 - ancho2, ancho1 + largo2)} ${l(0, ancho1 + largo2)} Z`;
      }
      case 'forma_t': {
        const offX = (largo1 - ancho2) / 2;
        return `${m(0, 0)} ${l(largo1, 0)} ${l(largo1, ancho1)} ${l(largo1 - offX, ancho1)} ${l(largo1 - offX, ancho1 + largo2)} ${l(offX, ancho1 + largo2)} ${l(offX, ancho1)} ${l(0, ancho1)} Z`;
      }
      case 'u_shape': {
        const sideW = (ancho_externo - ancho_interno) / 2;
        return `${m(0, 0)} ${l(ancho_externo, 0)} ${l(ancho_externo, largo_total)} ${l(ancho_externo - sideW, largo_total)} ${l(ancho_externo - sideW, largo_total - altura_brazos)} ${l(sideW, largo_total - altura_brazos)} ${l(sideW, largo_total)} ${l(0, largo_total)} Z`;
      }
      case 'teardrop': {
        const r = W / 2;
        return `${m(L - r, 0)} C ${ox - L * 0.2} ${oy}, ${ox - L * 0.2} ${oy + W}, ${ox + L - r} ${oy + W} ${a(r, r, 0, 0, 1, L - r, 0)} Z`;
      }
      case 'yin_yang': {
        const r = L / 2;
        return `${m(r, 0)} ${a(r, r, 0, 0, 1, r, 2 * r)} ${a(r / 2, r / 2, 0, 0, 1, r, r)} ${a(r / 2, r / 2, 0, 0, 0, r, 0)} Z`;
      }
      case 'eight': {
        const r1 = W / 2;
        const centerX1 = r1;
        const centerX2 = L - r1;
        const pinch = 0.7; // Pinch factor
        return `${m(centerX1, 0)} ${a(r1, r1, 0, 1, 0, centerX1, W)} Q ${(centerX1 + centerX2)/2} ${W * pinch}, ${centerX2} ${W} ${a(r1, r1, 0, 1, 0, centerX2, 0)} Q ${(centerX1 + centerX2)/2} ${W * (1 - pinch)}, ${centerX1} 0 Z`;
      }
      default: return `${m(0, 0)} ${l(L, 0)} ${l(L, W)} ${l(0, W)} Z`;
    }
  };

  const path = useMemo(() => getPath(), [shape, dims, L, W, ox, oy]);

  return (
    <div className="w-full h-full flex flex-col items-center justify-center bg-white p-4">
      <svg width="100%" height="100%" viewBox={`0 0 ${viewBoxW} ${viewBoxH}`} className="w-full h-full" style={{maxHeight:'400px'}}>
        <rect x="0" y="0" width={viewBoxW} height={viewBoxH} fill="none" />
        <path d={path} fill="#E0F7FA" stroke="#00838F" strokeWidth="0.1" vectorEffect="non-scaling-stroke"/>
        <text x={cx} y={oy - 0.5} fontSize="0.5" textAnchor="middle" fill="#555">{L.toFixed(1)}m</text>
        <text x={ox - 0.5} y={cy} fontSize="0.5" textAnchor="middle" fill="#555" transform={`rotate(-90, ${ox-0.5}, ${cy})`}>{W.toFixed(1)}m</text>
      </svg>
    </div>
  );
};

export default Pool2DBlueprint;
