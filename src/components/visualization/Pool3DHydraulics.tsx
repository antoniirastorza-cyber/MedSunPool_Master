/* eslint-disable react/no-unknown-property */
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { computeHydraulicLayout2D } from '../../features/presupuestos/services/hidraulicaCalculator';
import { HidraulicaCalculo } from '../../features/presupuestos/types/presupuestos';
import {
  PoolBounds2D,
  SanitizedPoolDims3D,
  getFloorDepthAtX,
} from '../../features/presupuestos/utils/pool3DGeometry';

interface Pool3DHydraulicsProps {
  hidraulica: HidraulicaCalculo;
  bounds: PoolBounds2D;
  dims: SanitizedPoolDims3D;
}

const PipeSegment: React.FC<{
  from: [number, number, number];
  to: [number, number, number];
  radius?: number;
  color: string;
}> = ({ from, to, radius = 0.032, color }) => {
  const { mid, length, quaternion } = useMemo(() => {
    const start = new THREE.Vector3(...from);
    const end = new THREE.Vector3(...to);
    const dir = new THREE.Vector3().subVectors(end, start);
    const len = Math.max(0.01, dir.length());
    const midpoint = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
    const quat = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      dir.clone().normalize()
    );
    return { mid: midpoint, length: len, quaternion: quat };
  }, [from, to]);

  return (
    <mesh position={mid} quaternion={quaternion} castShadow>
      <cylinderGeometry args={[radius, radius, length, 10]} />
      <meshStandardMaterial color={color} roughness={0.45} metalness={0.1} />
    </mesh>
  );
};

export const Pool3DHydraulics: React.FC<Pool3DHydraulicsProps> = ({
  hidraulica,
  bounds,
  dims,
}) => {
  const layout = useMemo(
    () => computeHydraulicLayout2D(bounds, hidraulica),
    [bounds, hidraulica]
  );

  const colectorPos: [number, number, number] = [layout.colector.x, -0.32, -layout.colector.y];
  const casetaPos: [number, number, number] = [
    layout.casetaSalida.x,
    -0.32,
    -layout.casetaSalida.y,
  ];

  const aspRadius = hidraulica.diametroAspiracionMm === 63 ? 0.038 : 0.03;
  const impRadius = hidraulica.diametroImpulsionMm === 63 ? 0.036 : 0.028;

  return (
    <group name="pool-3d-hydraulics">
      {/* Skimmers en borde profundo */}
      {layout.skimmers.map((sk, idx) => {
        const skPos: [number, number, number] = [sk.x + 0.14, -0.04, -sk.y];
        const skPipeStart: [number, number, number] = [sk.x + 0.14, -0.32, -sk.y];
        return (
          <group key={`sk3d-${idx}`}>
            {/* Tapa superior en coronación */}
            <mesh position={[sk.x + 0.16, 0.065, -sk.y]} castShadow>
              <boxGeometry args={[0.24, 0.025, 0.24]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.4} />
            </mesh>
            {/* Boca de skimmer en pared interior */}
            <mesh position={[sk.x - 0.01, -0.1, -sk.y]}>
              <boxGeometry args={[0.04, 0.16, 0.24]} />
              <meshStandardMaterial color="#0284c7" roughness={0.35} />
            </mesh>
            <PipeSegment from={skPos} to={skPipeStart} radius={aspRadius} color="#0284c7" />
            <PipeSegment from={skPipeStart} to={colectorPos} radius={aspRadius} color="#0284c7" />
          </group>
        );
      })}

      {/* Boquillas de impulsión en pared somera + conos de flujo */}
      {layout.impulsores.map((imp, idx) => {
        const nozzlePos: [number, number, number] = [imp.x + 0.02, -0.32, -imp.y];
        const pipeAnchor: [number, number, number] = [imp.x - 0.18, -0.32, -imp.y];
        return (
          <group key={`imp3d-${idx}`}>
            <mesh position={nozzlePos} rotation={[0, 0, -Math.PI / 2]}>
              <cylinderGeometry args={[0.045, 0.045, 0.04, 14]} />
              <meshStandardMaterial color="#10b981" roughness={0.35} />
            </mesh>
            {/* Flecha / cono de impulsión hacia el interior */}
            <mesh position={[imp.x + 0.24, -0.32, -imp.y]} rotation={[0, 0, -Math.PI / 2]}>
              <coneGeometry args={[0.075, 0.22, 12]} />
              <meshStandardMaterial color="#34d399" transparent opacity={0.85} />
            </mesh>
            <PipeSegment from={nozzlePos} to={pipeAnchor} radius={impRadius} color="#10b981" />
            <PipeSegment from={pipeAnchor} to={colectorPos} radius={impRadius} color="#10b981" />
          </group>
        );
      })}

      {/* Sumidero(s) de fondo sobre la pendiente real */}
      {layout.sumideros.map((sum, idx) => {
        const floorDepth = getFloorDepthAtX(
          sum.x,
          bounds.minX,
          bounds.maxX,
          dims.profMin,
          dims.profMax
        );
        const drainPos: [number, number, number] = [sum.x, -floorDepth + 0.025, -sum.y];
        const underFloor: [number, number, number] = [sum.x, -floorDepth - 0.14, -sum.y];
        return (
          <group key={`sum3d-${idx}`}>
            <mesh position={drainPos}>
              <cylinderGeometry args={[0.14, 0.14, 0.04, 18]} />
              <meshStandardMaterial color="#4f46e5" roughness={0.35} />
            </mesh>
            <PipeSegment from={drainPos} to={underFloor} radius={aspRadius} color="#4f46e5" />
            <PipeSegment from={underFloor} to={colectorPos} radius={aspRadius} color="#4f46e5" />
          </group>
        );
      })}

      {/* Toma de limpiafondos lateral */}
      <group>
        <mesh
          position={[layout.limpiafondos.x, -0.32, -layout.limpiafondos.y + 0.02]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <cylinderGeometry args={[0.05, 0.05, 0.04, 14]} />
          <meshStandardMaterial color="#f59e0b" roughness={0.35} />
        </mesh>
        <PipeSegment
          from={[layout.limpiafondos.x, -0.32, -layout.limpiafondos.y - 0.12]}
          to={colectorPos}
          radius={0.028}
          color="#f59e0b"
        />
      </group>

      {/* Colector y haz de tuberías hacia caseta depuradora */}
      <group>
        <mesh position={colectorPos} castShadow>
          <boxGeometry args={[0.26, 0.14, 0.26]} />
          <meshStandardMaterial color="#1e293b" roughness={0.5} />
        </mesh>

        {[-0.09, -0.03, 0.03, 0.09].map((offset, idx) => {
          const isVertical =
            layout.ladoCaseta === 'extremo_profundo' || layout.ladoCaseta === 'extremo_somero';
          const fromPt: [number, number, number] = isVertical
            ? [colectorPos[0], colectorPos[1], colectorPos[2] + offset]
            : [colectorPos[0] + offset, colectorPos[1], colectorPos[2]];
          const toPt: [number, number, number] = isVertical
            ? [casetaPos[0], casetaPos[1], casetaPos[2] + offset]
            : [casetaPos[0] + offset, casetaPos[1], casetaPos[2]];
          const colors = ['#0284c7', '#4f46e5', '#f59e0b', '#10b981'];
          return (
            <PipeSegment
              key={`out-pipe-${idx}`}
              from={fromPt}
              to={toPt}
              radius={idx < 2 ? aspRadius : impRadius}
              color={colors[idx]}
            />
          );
        })}

        {/* Caja de acometida / Caseta depuradora */}
        <mesh position={[casetaPos[0], 0.15, casetaPos[2]]} castShadow receiveShadow>
          <boxGeometry args={[0.45, 0.45, 0.55]} />
          <meshStandardMaterial color="#334155" roughness={0.65} />
        </mesh>
      </group>
    </group>
  );
};

export default Pool3DHydraulics;
