import { PoolShapeType, PoolDimensions } from '../components/scene/types';

export const generatePoolPath = (shape: PoolShapeType, dims: PoolDimensions, scale: number = 1): string => {
  const { 
    largo = 8, ancho = 4, lado = 5, diametro = 4, 
    base = 6, altura = 4, largo1 = 8, ancho1 = 4, 
    largo2 = 4, ancho2 = 4, 
    largo_total = 12, ancho_externo = 6, ancho_interno = 3, altura_brazos = 5,
    radio_esquinas = 0.5, variante_triangulo = 'isosceles'
  } = dims;

  switch (shape) {
    case 'cuadrada': {
      const s = lado; return `M ${-s/2} ${-s/2} h ${s} v ${s} h ${-s} Z`;
    }
    case 'rectangular': {
      return `M ${-largo/2} ${-ancho/2} h ${largo} v ${ancho} h ${-largo} Z`;
    }
    case 'triangulo': {
      if (variante_triangulo === 'rectangulo') return `M ${-base/2} ${altura/2} L ${base/2} ${altura/2} L ${-base/2} ${-altura/2} Z`;
      if (variante_triangulo === 'escaleno') return `M ${-base/2} ${altura/2} L ${base/2} ${altura/2} L ${base/4} ${-altura/2} Z`;
      return `M ${-base/2} ${altura/2} L ${base/2} ${altura/2} L 0 ${-altura/2} Z`;
    }
    case 'circular': {
      const r = diametro / 2; return `M 0 ${-r} A ${r},${r} 0 1,0 0 ${r} A ${r},${r} 0 1,0 0 ${-r} Z`;
    }
    case 'ovalada': {
      const rx = largo / 2; const ry = ancho / 2; return `M 0 ${-ry} A ${rx},${ry} 0 1,0 0 ${ry} A ${rx},${ry} 0 1,0 0 ${-ry} Z`;
    }
    case 'l_shape': {
      const x0 = -largo1/2; const y0 = -ancho1/2; return `M ${x0} ${y0} h ${largo1} v ${ancho1} h ${-ancho2} v ${largo2} h ${-(largo1-ancho2)} Z`;
    }
    case 'u_shape': {
      const wEx = ancho_externo; const wIn = ancho_interno; const bW = (wEx - wIn) / 2; return `M ${-wEx/2} ${-largo_total/2} h ${bW} v ${altura_brazos} h ${wIn} v ${-altura_brazos} h ${bW} v ${largo_total} h ${-wEx} Z`;
    }
    case 'rinon': {
      const w = largo; const h = ancho; return `M ${-w/2} 0 C ${-w/2} ${-h*0.8} ${w/2} ${-h*0.4} ${w/2} 0 C ${w/2} ${h*1.2} ${-w/2} ${h*0.8} ${-w/2} 0 Z`;
    }
    case 'romana': {
      const r = ancho / 2; return `M ${-largo/2} ${-ancho/2} h ${largo} a ${r},${r} 0 0,1 0,${ancho} h ${-largo} Z`;
    }
    case 'grecian': {
      const c = radio_esquinas || 1; return `M ${-largo/2 + c} ${-ancho/2} L ${largo/2 - c} ${-ancho/2} L ${largo/2} ${-ancho/2 + c} L ${largo/2} ${ancho/2 - c} L ${largo/2 - c} ${ancho/2} L ${-largo/2 + c} ${ancho/2} L ${-largo/2} ${ancho/2 - c} L ${-largo/2} ${-ancho/2 + c} Z`;
    }
    case 'teardrop': {
      const l = largo; const w = ancho; return `M 0 ${-w/2} C ${-l*0.8} ${-w/2} ${-l*0.8} ${w/2} 0 ${w/2} A ${w/2},${w/2} 0 0,0 0 ${-w/2} Z`;
    }
    case 'yin_yang': {
      const r = diametro/2; const r2 = r/2; return `M 0 ${r} A ${r},${r} 0 0,1 0 ${-r} A ${r2},${r2} 0 0,1 0 0 A ${r2},${r2} 0 0,0 0 ${r} Z`;
    }
    case 'eight': {
      const r1 = ancho / 2; const r2 = ancho / 2.5; const d = largo / 4; return `M ${-d} ${-r1} A ${r1},${r1} 0 1,0 ${-d} ${r1} L ${d} ${r2} A ${r2},${r2} 0 1,0 ${d} ${-r2} L ${-d} ${-r1} Z`;
    }
    default:
      return `M ${-largo/2} ${-ancho/2} h ${largo} v ${ancho} h ${-largo} Z`;
  }
};
