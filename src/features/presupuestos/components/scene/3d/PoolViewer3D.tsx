/* eslint-disable react/no-unknown-property */
import React from 'react';
import Pool3DUnifiedViewer from '../../../../../components/visualization/Pool3DUnifiedViewer';
import { Escalera, ImpermeabilizacionSeleccion, Material } from '../../../types/presupuestos';
import { map2DPointTo3D, map2DRotationTo3D } from '../coords2Dto3D';
import { PoolObjectState, PoolSceneData } from '../types';

interface PoolViewer3DProps {
  data: PoolSceneData;
  showWater?: boolean;
  cameraPosition?: [number, number, number];
  recubrimiento?: Material | null;
  impermeabilizacion?: ImpermeabilizacionSeleccion | null;
  coronacion?: Material | null;
  escalera?: Escalera | null;
}

const Object3DParams: React.FC<{ element: PoolObjectState }> = ({ element }) => {
  const [x, , z] = map2DPointTo3D(element.position);
  const [rotX, rotY, rotZ] = map2DRotationTo3D(element.rotation);
  const h = element.dimensions.depth || 1;

  return (
    <group position={[x, 0.05, z]} rotation={[rotX, rotY, rotZ]}>
      <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[element.dimensions.width, h, element.dimensions.height]} />
        <meshStandardMaterial color={element.type === 'stair' ? '#94a3b8' : '#e2e8f0'} />
      </mesh>
    </group>
  );
};

const PoolViewer3D: React.FC<PoolViewer3DProps> = ({
  data,
  showWater = true,
  recubrimiento,
  impermeabilizacion,
  coronacion,
  escalera,
}) => {
  const fallbackCoating: Material | undefined =
    !recubrimiento && data.coating
      ? {
          id: 'scene-coating',
          nombre: data.coating.material || 'liner',
          tipo: data.coating.material || 'liner',
          precio: 0,
          color: data.coating.color,
        }
      : undefined;

  const fallbackCoping: Material | undefined =
    !coronacion && data.coping
      ? {
          id: 'scene-coping',
          nombre: data.coping.material || 'piedra',
          tipo: data.coping.material || 'piedra',
          precio: 0,
        }
      : undefined;

  const extraNodes =
    data.elements && data.elements.length > 0 ? (
      <>
        {data.elements.map(el => (
          <Object3DParams key={el.id} element={el} />
        ))}
      </>
    ) : undefined;

  return (
    <div className="w-full h-full min-h-[400px] rounded-xl overflow-hidden shadow-inner relative">
      <Pool3DUnifiedViewer
        shape={data.shape}
        dims={data.dimensions}
        recubrimiento={recubrimiento || fallbackCoating}
        impermeabilizacion={impermeabilizacion}
        coronacion={coronacion || fallbackCoping}
        escalera={escalera}
        initialShowWater={showWater}
        extraChildren={extraNodes}
      />
    </div>
  );
};

export default PoolViewer3D;
