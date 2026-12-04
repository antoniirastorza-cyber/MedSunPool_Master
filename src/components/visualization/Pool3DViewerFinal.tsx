import { ContactShadows, Environment, Grid, OrbitControls } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import React, { useMemo } from 'react';
import { ExtrudeGeometry, Shape } from 'three';
import { PoolDimensions, PoolShapeType } from '../../features/presupuestos/components/scene/types';

interface Props {
  shape: PoolShapeType;
  dims: PoolDimensions;
  textureUrl?: string;
  copingUrl?: string;
}

const getSafeDims = (shape: PoolShapeType, dims: PoolDimensions): { l: number; w: number } => {
  const {
      largo = 8, ancho = 4, 
      largo1 = 8, ancho1 = 4, largo2 = 4, ancho2 = 3,
      ancho_externo = 6, largo_total = 12,
      diametro = 4, lado = 5, base = 6, altura = 4
  } = dims;

  switch (shape) {
    case 'cuadrada': return { l: lado, w: lado };
    case 'circular': return { l: diametro, w: diametro };
    case 'triangulo': return { l: base, w: altura };
    case 'l_shape': return { l: largo1, w: ancho1 + largo2 };
    case 'forma_t': return { l: largo1, w: ancho1 + largo2 };
    case 'u_shape': return { l: ancho_externo, w: largo_total };
    case 'eight': return { l: largo, w: ancho };
    default: return { l: largo, w: ancho };
  }
};

const PoolMesh: React.FC<Props> = ({ shape, dims }) => {
  const { waterGeometry, copingGeometry, floorGeometry } = useMemo(() => {
    const shapePath = new Shape();
    const copingOuterPath = new Shape();
    const border = 0.3;
    const { l: L, w: W } = getSafeDims(shape, dims);
    
    const {
      largo1 = 8, ancho1 = 4, largo2 = 4, ancho2 = 3,
      ancho_externo = 6, ancho_interno = 3, altura_brazos = 5, largo_total = 12,
      radio_esquinas = 0.5, variante_triangulo = 'isosceles'
    } = dims;

    switch (shape) {
      case 'cuadrada':
      case 'rectangular':
        shapePath.moveTo(0, 0); shapePath.lineTo(L, 0); shapePath.lineTo(L, W); shapePath.lineTo(0, W); shapePath.lineTo(0, 0);
        break;
      case 'circular':
        shapePath.absarc(L / 2, L / 2, L / 2, 0, Math.PI * 2, false);
        break;
      case 'ovalada':
        shapePath.absellipse(L / 2, W / 2, L / 2, W / 2, 0, Math.PI * 2, false, 0);
        break;
      case 'triangulo':
        if (variante_triangulo === 'rectangulo') {
          shapePath.moveTo(0, 0); shapePath.lineTo(L, 0); shapePath.lineTo(0, W); shapePath.lineTo(0, 0);
        } else if (variante_triangulo === 'escaleno') {
          shapePath.moveTo(0, 0); shapePath.lineTo(L, 0); shapePath.lineTo(L * 0.7, W); shapePath.lineTo(0, 0);
        } else {
          shapePath.moveTo(0, 0); shapePath.lineTo(L, 0); shapePath.lineTo(L / 2, W); shapePath.lineTo(0, 0);
        }
        break;
      case 'l_shape':
        shapePath.moveTo(0, 0); shapePath.lineTo(largo1, 0); shapePath.lineTo(largo1, ancho1); shapePath.lineTo(largo1 - ancho2, ancho1); shapePath.lineTo(largo1 - ancho2, ancho1 + largo2); shapePath.lineTo(0, ancho1 + largo2); shapePath.lineTo(0, 0);
        break;
      case 'forma_t': {
        const offX = (largo1 - ancho2) / 2;
        shapePath.moveTo(0, 0); 
        shapePath.lineTo(largo1, 0); 
        shapePath.lineTo(largo1, ancho1); 
        shapePath.lineTo(largo1 - offX, ancho1); 
        shapePath.lineTo(largo1 - offX, ancho1 + largo2); 
        shapePath.lineTo(offX, ancho1 + largo2); 
        shapePath.lineTo(offX, ancho1); 
        shapePath.lineTo(0, ancho1); 
        shapePath.lineTo(0, 0);
        break;
      }
      case 'u_shape': {
        const sideW = (ancho_externo - ancho_interno) / 2;
        shapePath.moveTo(0, 0); shapePath.lineTo(ancho_externo, 0); shapePath.lineTo(ancho_externo, largo_total); shapePath.lineTo(ancho_externo - sideW, largo_total); shapePath.lineTo(ancho_externo - sideW, largo_total - altura_brazos); shapePath.lineTo(sideW, largo_total - altura_brazos); shapePath.lineTo(sideW, largo_total); shapePath.lineTo(0, largo_total); shapePath.lineTo(0, 0);
        break;
      }
      case 'rinon': {
        const h = W; const w = L;
        shapePath.moveTo(0, h/2);
        shapePath.bezierCurveTo(0, -h*0.3, w, -h*0.3, w, h/2);
        shapePath.bezierCurveTo(w, h*1.3, 0, h*1.3, 0, h/2);
        break;
      }
      case 'romana': {
        const r = W / 2;
        shapePath.moveTo(0, 0); shapePath.lineTo(L - r, 0); shapePath.absarc(L - r, r, r, -Math.PI / 2, Math.PI / 2, false); shapePath.lineTo(0, W); shapePath.lineTo(0, 0);
        break;
      }
      case 'grecian': {
        const c = radio_esquinas || 0.8;
        shapePath.moveTo(c, 0); shapePath.lineTo(L - c, 0); shapePath.lineTo(L, c); shapePath.lineTo(L, W - c); shapePath.lineTo(L - c, W); shapePath.lineTo(c, W); shapePath.lineTo(0, W - c); shapePath.lineTo(0, c); shapePath.lineTo(c, 0);
        break;
      }
      case 'teardrop': {
        const r = W / 2;
        shapePath.moveTo(L - r, 0); shapePath.bezierCurveTo(-L * 0.2, 0, -L * 0.2, W, L - r, W); shapePath.absarc(L - r, r, r, Math.PI / 2, -Math.PI / 2, true);
        break;
      }
      case 'yin_yang': {
        const r = L / 2;
        shapePath.absarc(r, r, r, Math.PI / 2, -Math.PI / 2, false); shapePath.absarc(r, r / 2, r / 2, -Math.PI / 2, Math.PI / 2, false); shapePath.absarc(r, 3 * r / 2, r / 2, -Math.PI / 2, Math.PI / 2, true);
        break;
      }
      case 'eight': {
        const r = W / 2;
        const centerX1 = r;
        const centerX2 = L - r;
        const pinchY = W * 0.3; // waist depth
        shapePath.moveTo(centerX1, 0);
        shapePath.absarc(centerX1, r, r, -Math.PI/2, Math.PI/2, false);
        shapePath.quadraticCurveTo(L/2, pinchY, centerX2, W);
        shapePath.absarc(centerX2, r, r, Math.PI/2, -Math.PI/2, false);
        shapePath.quadraticCurveTo(L/2, W - pinchY, centerX1, 0);
        break;
      }
      default:
        shapePath.moveTo(0, 0); shapePath.lineTo(L, 0); shapePath.lineTo(L, W); shapePath.lineTo(0, W); shapePath.lineTo(0, 0);
        break;
    }

    copingOuterPath.moveTo(-border, -border);
    copingOuterPath.lineTo(L + border, -border);
    copingOuterPath.lineTo(L + border, W + border);
    copingOuterPath.lineTo(-border, W + border);
    copingOuterPath.lineTo(-border, -border);
    copingOuterPath.holes.push(shapePath);

    const depth = (dims.profundidad_maxima ?? dims.profundidadMax ?? 1.5) as number;
    const waterGeo = new ExtrudeGeometry(shapePath, { depth: depth - 0.1, bevelEnabled: false });
    const copingGeo = new ExtrudeGeometry(copingOuterPath, { depth: 0.05, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02 });
    const floorGeo = new ExtrudeGeometry(shapePath, { depth: 0.02, bevelEnabled: false });

    return { waterGeometry: waterGeo, copingGeometry: copingGeo, floorGeometry: floorGeo };
  }, [shape, dims]);

  const { l: L, w: W } = getSafeDims(shape, dims);
  const depth = (dims.profundidad_maxima ?? dims.profundidadMax ?? 1.5) as number;

  return (
    <group rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.5, 0]}>
      <group position={[L / -2, W / -2, 0]}>
        <mesh geometry={waterGeometry} position={[0, 0, 0.1]}>
          <meshPhysicalMaterial color="#00CED1" transmission={0.9} opacity={0.8} transparent roughness={0} ior={1.33} />
        </mesh>
        <mesh geometry={copingGeometry} position={[0, 0, depth]}>
          <meshStandardMaterial color="#e0e0e0" roughness={0.8} />
        </mesh>
        <mesh geometry={floorGeometry} position={[0, 0, 0]}>
          <meshStandardMaterial color="#f0f8ff" />
        </mesh>
      </group>
    </group>
  );
};

const Pool3DViewerFinal: React.FC<Props> = props => {
  return (
    <div className="w-full h-full bg-gradient-to-b from-blue-50 to-white rounded-xl overflow-hidden shadow-inner relative">
      <Canvas camera={{ position: [10, 10, 10], fov: 45 }}>
        <ambientLight intensity={0.7} />
        <directionalLight position={[10, 10, 5]} intensity={1} castShadow />
        <Environment preset="city" />
        <group position={[0, 0, 0]}>
          <PoolMesh {...props} />
        </group>
        <Grid position={[0, -0.6, 0]} args={[40, 40]} cellColor="#ccc" sectionColor="#888" />
        <ContactShadows position={[0, -0.6, 0]} opacity={0.5} scale={20} blur={2} far={4.5} />
        <OrbitControls makeDefault minPolarAngle={0} maxPolarAngle={Math.PI / 2} />
      </Canvas>
      <div className="absolute bottom-4 right-4 bg-white/80 backdrop-blur p-2 rounded text-xs text-gray-500">
        Ratón: Rotar/Zoom
      </div>
    </div>
  );
};

export default Pool3DViewerFinal;
