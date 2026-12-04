import React, { useMemo } from 'react';
import { ExtrudeGeometry, Shape } from 'three';
import { PoolDimensions, PoolShapeType } from '../types';

interface Props {
  shape: PoolShapeType;
  dimensions: PoolDimensions;
}

export const PoolShell: React.FC<Props> = ({ shape, dimensions }) => {
  const { waterGeometry, shellGeometry } = useMemo(() => {
    const shapePath = new Shape();
    const { 
      largo = 8, ancho = 4, lado = 5, diametro = 4, 
      base = 6, altura = 4, largo1 = 8, ancho1 = 4, 
      largo2 = 4, ancho2 = 3, 
      largo_total = 12, ancho_externo = 6, ancho_interno = 3, altura_brazos = 5,
      radio_esquinas = 0.5, variante_triangulo = 'isosceles'
    } = dimensions;

    const d = dimensions.profundidad_maxima ?? dimensions.profundidadMax ?? 1.6;

    switch (shape) {
      case 'cuadrada': {
        const s = lado;
        shapePath.moveTo(-s/2, -s/2); shapePath.lineTo(s/2, -s/2); shapePath.lineTo(s/2, s/2); shapePath.lineTo(-s/2, s/2); shapePath.lineTo(-s/2, -s/2);
        break;
      }
      case 'rectangular': {
        shapePath.moveTo(-largo/2, -ancho/2); shapePath.lineTo(largo/2, -ancho/2); shapePath.lineTo(largo/2, ancho/2); shapePath.lineTo(-largo/2, ancho/2); shapePath.lineTo(-largo/2, -ancho/2);
        break;
      }
      case 'triangulo': {
        if (variante_triangulo === 'rectangulo') {
          shapePath.moveTo(-base/2, -altura/2); shapePath.lineTo(base/2, -altura/2); shapePath.lineTo(-base/2, altura/2); shapePath.lineTo(-base/2, -altura/2);
        } else if (variante_triangulo === 'escaleno') {
          shapePath.moveTo(-base/2, -altura/2); shapePath.lineTo(base/2, -altura/2); shapePath.lineTo(base/4, altura/2); shapePath.lineTo(-base/2, -altura/2);
        } else {
          shapePath.moveTo(-base/2, -altura/2); shapePath.lineTo(base/2, -altura/2); shapePath.lineTo(0, altura/2); shapePath.lineTo(-base/2, -altura/2);
        }
        break;
      }
      case 'circular': { shapePath.absarc(0, 0, diametro/2, 0, Math.PI*2, false); break; }
      case 'ovalada': { shapePath.absellipse(0, 0, largo/2, ancho/2, 0, Math.PI*2, false); break; }
      case 'l_shape': {
        const x0 = -largo1/2; const y0 = -ancho1/2;
        shapePath.moveTo(x0, y0); shapePath.lineTo(x0+largo1, y0); shapePath.lineTo(x0+largo1, y0+ancho1); shapePath.lineTo(x0+largo1-ancho2, y0+ancho1); shapePath.lineTo(x0+largo1-ancho2, y0+ancho1+largo2); shapePath.lineTo(x0, y0+ancho1+largo2); shapePath.lineTo(x0, y0);
        break;
      }
      case 'forma_t': {
        const barW = largo1; const barH = ancho1;
        const stemW = ancho2; const stemH = largo2;
        const offsetX = stemW / 2;
        shapePath.moveTo(-barW/2, -barH/2);
        shapePath.lineTo(barW/2, -barH/2);
        shapePath.lineTo(barW/2, barH/2);
        shapePath.lineTo(offsetX, barH/2);
        shapePath.lineTo(offsetX, barH/2 + stemH);
        shapePath.lineTo(-offsetX, barH/2 + stemH);
        shapePath.lineTo(-offsetX, barH/2);
        shapePath.lineTo(-barW/2, barH/2);
        shapePath.lineTo(-barW/2, -barH/2);
        break;
      }
      case 'u_shape': {
        const wEx = ancho_externo; const wIn = ancho_interno; const bW = (wEx - wIn) / 2; const hFull = largo_total; const hArm = altura_brazos;
        shapePath.moveTo(-wEx/2, -hFull/2); shapePath.lineTo(wEx/2, -hFull/2); shapePath.lineTo(wEx/2, hFull/2); shapePath.lineTo(wEx/2-bW, hFull/2); shapePath.lineTo(wEx/2-bW, hFull/2-hArm); shapePath.lineTo(-wEx/2+bW, hFull/2-hArm); shapePath.lineTo(-wEx/2+bW, hFull/2); shapePath.lineTo(-wEx/2, hFull/2); shapePath.lineTo(-wEx/2, -hFull/2);
        break;
      }
      case 'rinon': {
        const w = largo; const h = ancho;
        shapePath.moveTo(-w/2, 0);
        shapePath.bezierCurveTo(-w/2, -h*0.8, w/2, -h*0.4, w/2, 0);
        shapePath.bezierCurveTo(w/2, h*1.2, -w/2, h*0.8, -w/2, 0);
        break;
      }
      case 'romana': {
        const r = ancho / 2;
        shapePath.moveTo(-largo/2, -ancho/2); shapePath.lineTo(largo/2, -ancho/2); shapePath.absarc(largo/2, 0, r, -Math.PI/2, Math.PI/2, false); shapePath.lineTo(-largo/2, ancho/2); shapePath.lineTo(-largo/2, -ancho/2);
        break;
      }
      case 'grecian': {
        const c = radio_esquinas || 1;
        shapePath.moveTo(-largo/2+c, -ancho/2); shapePath.lineTo(largo/2-c, -ancho/2); shapePath.lineTo(largo/2, -ancho/2+c); shapePath.lineTo(largo/2, ancho/2-c); shapePath.lineTo(largo/2-c, ancho/2); shapePath.lineTo(-largo/2+c, ancho/2); shapePath.lineTo(-largo/2, ancho/2-c); shapePath.lineTo(-largo/2, -ancho/2+c); shapePath.lineTo(-largo/2+c, -ancho/2);
        break;
      }
      case 'teardrop': {
        const l = largo; const w = ancho;
        shapePath.moveTo(0, -w/2); shapePath.bezierCurveTo(-l*0.8, -w/2, -l*0.8, w/2, 0, w/2); shapePath.absarc(0, 0, w/2, Math.PI/2, -Math.PI/2, true);
        break;
      }
      case 'eight': {
        const r1 = ancho/2; const r2 = ancho/2.5; const d = largo/4;
        shapePath.absarc(-d, 0, r1, Math.PI*0.15, Math.PI*1.85, false); shapePath.absarc(d, 0, r2, Math.PI*1.15, Math.PI*0.85, false); shapePath.lineTo(-d, -r1);
        break;
      }
      case 'yin_yang': {
        const r = diametro/2;
        shapePath.absarc(0, 0, r, Math.PI/2, -Math.PI/2, false); shapePath.absarc(0, -r/2, r/2, -Math.PI/2, Math.PI/2, false); shapePath.absarc(0, r/2, r/2, -Math.PI/2, Math.PI/2, true);
        break;
      }
      default:
        shapePath.moveTo(-largo/2, -ancho/2); shapePath.lineTo(largo/2, -ancho/2); shapePath.lineTo(largo/2, ancho/2); shapePath.lineTo(-largo/2, ancho/2); shapePath.lineTo(-largo/2, -ancho/2);
        break;
    }

    const shellGeo = new ExtrudeGeometry(shapePath, { depth: d, bevelEnabled: false });
    const waterGeo = new ExtrudeGeometry(shapePath, { depth: d - 0.05, bevelEnabled: false });
    return { waterGeometry: waterGeo, shellGeometry: shellGeo };
  }, [shape, dimensions]);

  return (
    <group rotation={[-Math.PI / 2, 0, 0]}>
      <mesh geometry={shellGeometry} position={[0, 0, -(dimensions.profundidad_maxima ?? dimensions.profundidadMax ?? 1.6)]}>
        <meshStandardMaterial color="#ffffff" side={2} />
      </mesh>
      <mesh geometry={waterGeometry} position={[0, 0, -(dimensions.profundidad_maxima ?? dimensions.profundidadMax ?? 1.6) + 0.05]}>
        <meshStandardMaterial color="#48cae4" transparent opacity={0.6} />
      </mesh>
    </group>
  );
};
