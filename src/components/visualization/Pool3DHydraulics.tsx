/* eslint-disable react/no-unknown-property */
import React, { useMemo } from 'react';
import * as THREE from 'three';
import {
  HydraulicPoint2D,
  computeHydraulicLayout2D,
} from '../../features/presupuestos/services/hidraulicaCalculator';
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
  contour?: ReadonlyArray<{ x: number; y: number }>;
}

const Y_SKIMMER = -0.42;
const Y_LIMPIA = -0.46;
const Y_IMPULSOR = -0.5;
const Y_SUMIDERO_EXT = -0.54;

const PipeSegment: React.FC<{
  from: [number, number, number];
  to: [number, number, number];
  radius?: number;
  color: string;
}> = ({ from, to, radius = 0.03, color }) => {
  const { mid, length, quaternion } = useMemo(() => {
    const start = new THREE.Vector3(...from);
    const end = new THREE.Vector3(...to);
    const dir = new THREE.Vector3().subVectors(end, start);
    const len = dir.length();
    if (len < 1e-4) {
      return { mid: start, length: 0, quaternion: new THREE.Quaternion() };
    }
    const midpoint = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
    const quat = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      dir.clone().normalize()
    );
    return { mid: midpoint, length: len, quaternion: quat };
  }, [from, to]);

  if (length < 1e-4) return null;

  return (
    <mesh position={mid} quaternion={quaternion} castShadow>
      <cylinderGeometry args={[radius, radius, length, 10]} />
      <meshStandardMaterial color={color} roughness={0.42} metalness={0.12} />
    </mesh>
  );
};

const PipePolyline3D: React.FC<{
  points: [number, number, number][];
  radius?: number;
  color: string;
  showElbows?: boolean;
}> = ({ points, radius = 0.03, color, showElbows = true }) => {
  if (points.length < 2) return null;
  return (
    <group>
      {points.slice(0, -1).map((pt, idx) => (
        <PipeSegment
          key={`seg-${idx}`}
          from={pt}
          to={points[idx + 1]}
          radius={radius}
          color={color}
        />
      ))}
      {showElbows &&
        points.slice(1, -1).map((pt, idx) => (
          <mesh key={`elbow-${idx}`} position={pt}>
            <sphereGeometry args={[radius * 1.18, 10, 10]} />
            <meshStandardMaterial color={color} roughness={0.4} metalness={0.12} />
          </mesh>
        ))}
    </group>
  );
};

const to3D = (pt: HydraulicPoint2D, yElev: number): [number, number, number] => [
  pt.x,
  yElev,
  -pt.y,
];

export const Pool3DHydraulics: React.FC<Pool3DHydraulicsProps> = ({
  hidraulica,
  bounds,
  dims,
  contour,
}) => {
  const layout = useMemo(
    () => computeHydraulicLayout2D(bounds, hidraulica, contour),
    [bounds, hidraulica, contour]
  );

  const aspRadius = hidraulica.diametroAspiracionMm === 63 ? 0.036 : 0.028;
  const impRadius = hidraulica.diametroImpulsionMm === 63 ? 0.034 : 0.026;
  const underSlabY = -dims.profMax - 0.28;

  const { routes } = layout;

  const riserIdxInExt = routes.sumidero.exteriorTrunk.findIndex(
    p =>
      Math.hypot(p.x - routes.sumidero.riserPoint.x, p.y - routes.sumidero.riserPoint.y) <
      1e-4
  );
  const sumideroExtAtTrench =
    riserIdxInExt >= 0
      ? routes.sumidero.exteriorTrunk.slice(riserIdxInExt)
      : routes.sumidero.exteriorTrunk;

  const isVerticalCaseta =
    layout.ladoCaseta === 'extremo_profundo' || layout.ladoCaseta === 'extremo_somero';

  const manifoldSlots = [
    { pt: routes.skimmers.manifoldSlot, y: Y_SKIMMER, color: '#0284c7' },
    { pt: routes.sumidero.manifoldSlot, y: Y_SUMIDERO_EXT, color: '#4f46e5' },
    { pt: routes.limpiafondos.manifoldSlot, y: Y_LIMPIA, color: '#d97706' },
    { pt: routes.impulsores.manifoldSlot, y: Y_IMPULSOR, color: '#10b981' },
  ];

  return (
    <group name="pool-3d-hydraulics">
      {/* 1. Skimmers + bajantes exteriores + colector único perimetral */}
      {layout.skimmers.map((sk, idx) => {
        const stub = routes.skimmers.stubs[idx];
        const lanePt = stub ? stub[1] : { x: sk.x + 0.44, y: sk.y };
        const throatX = sk.x + 0.16;
        return (
          <group key={`sk3d-${idx}`}>
            <mesh position={[throatX, 0.065, -sk.y]} castShadow>
              <boxGeometry args={[0.24, 0.025, 0.24]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.4} />
            </mesh>
            <mesh position={[sk.x - 0.01, -0.1, -sk.y]}>
              <boxGeometry args={[0.04, 0.16, 0.24]} />
              <meshStandardMaterial color="#0284c7" roughness={0.35} />
            </mesh>
            <PipePolyline3D
              points={[
                [throatX, -0.06, -sk.y],
                [throatX, Y_SKIMMER, -sk.y],
                to3D(lanePt, Y_SKIMMER),
              ]}
              radius={aspRadius}
              color="#0284c7"
            />
          </group>
        );
      })}
      {routes.skimmers.tees.map((t, idx) => (
        <mesh key={`sk-tee-${idx}`} position={to3D(t, Y_SKIMMER)}>
          <sphereGeometry args={[aspRadius * 1.38, 12, 12]} />
          <meshStandardMaterial color="#0369a1" roughness={0.35} />
        </mesh>
      ))}
      <PipePolyline3D
        points={routes.skimmers.header.map(p => to3D(p, Y_SKIMMER))}
        radius={aspRadius}
        color="#0284c7"
      />
      <PipePolyline3D
        points={[...routes.skimmers.trunk, routes.skimmers.casetaRun[1]].map(p =>
          to3D(p, Y_SKIMMER)
        )}
        radius={aspRadius}
        color="#0284c7"
      />

      {/* 2. Boquillas de impulsión + paso exterior por pared + colector común */}
      {layout.impulsores.map((imp, idx) => {
        const stub = routes.impulsores.stubs[idx];
        const lanePt = stub ? stub[1] : { x: imp.x - 0.44, y: imp.y };
        const wallOutX = imp.x - 0.28;
        return (
          <group key={`imp3d-${idx}`}>
            <mesh position={[imp.x + 0.02, -0.32, -imp.y]} rotation={[0, 0, -Math.PI / 2]}>
              <cylinderGeometry args={[0.045, 0.045, 0.04, 14]} />
              <meshStandardMaterial color="#10b981" roughness={0.35} />
            </mesh>
            <mesh position={[imp.x + 0.24, -0.32, -imp.y]} rotation={[0, 0, -Math.PI / 2]}>
              <coneGeometry args={[0.075, 0.22, 12]} />
              <meshStandardMaterial color="#34d399" transparent opacity={0.85} />
            </mesh>
            <PipePolyline3D
              points={[
                [imp.x, -0.32, -imp.y],
                [wallOutX, -0.32, -imp.y],
                [wallOutX, Y_IMPULSOR, -imp.y],
                to3D(lanePt, Y_IMPULSOR),
              ]}
              radius={impRadius}
              color="#10b981"
            />
          </group>
        );
      })}
      {routes.impulsores.tees.map((t, idx) => (
        <mesh key={`imp-tee-${idx}`} position={to3D(t, Y_IMPULSOR)}>
          <sphereGeometry args={[impRadius * 1.38, 12, 12]} />
          <meshStandardMaterial color="#047857" roughness={0.35} />
        </mesh>
      ))}
      <PipePolyline3D
        points={routes.impulsores.header.map(p => to3D(p, Y_IMPULSOR))}
        radius={impRadius}
        color="#10b981"
      />
      <PipePolyline3D
        points={[...routes.impulsores.trunk, routes.impulsores.casetaRun[1]].map(p =>
          to3D(p, Y_IMPULSOR)
        )}
        radius={impRadius}
        color="#10b981"
      />

      {/* 3. Toma de limpiafondos lateral + recorrido perimetral exterior */}
      <group>
        <mesh
          position={[layout.limpiafondos.x, -0.32, -layout.limpiafondos.y + 0.02]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <cylinderGeometry args={[0.05, 0.05, 0.04, 14]} />
          <meshStandardMaterial color="#f59e0b" roughness={0.35} />
        </mesh>
        {routes.limpiafondos.stubs.map(([wallPt, lanePt], idx) => (
          <PipePolyline3D
            key={`lf-stub-${idx}`}
            points={[
              [wallPt.x, -0.32, -wallPt.y],
              [wallPt.x, -0.32, -(wallPt.y - 0.28)],
              [wallPt.x, Y_LIMPIA, -(wallPt.y - 0.28)],
              to3D(lanePt, Y_LIMPIA),
            ]}
            radius={0.028}
            color="#f59e0b"
          />
        ))}
        <PipePolyline3D
          points={[...routes.limpiafondos.trunk, routes.limpiafondos.casetaRun[1]].map(p =>
            to3D(p, Y_LIMPIA)
          )}
          radius={0.028}
          color="#f59e0b"
        />
      </group>

      {/* 4. Sumidero(s) de fondo: conducción bajo losa -> remonte en carril exterior -> caseta */}
      {layout.sumideros.map((sum, idx) => {
        const floorDepth = getFloorDepthAtX(
          sum.x,
          bounds.minX,
          bounds.maxX,
          dims.profMin,
          dims.profMax
        );
        const drainPos: [number, number, number] = [sum.x, -floorDepth + 0.025, -sum.y];
        const underPos: [number, number, number] = [sum.x, underSlabY, -sum.y];
        return (
          <group key={`sum3d-${idx}`}>
            <mesh position={drainPos}>
              <cylinderGeometry args={[0.14, 0.14, 0.04, 18]} />
              <meshStandardMaterial color="#4f46e5" roughness={0.35} />
            </mesh>
            <PipeSegment from={drainPos} to={underPos} radius={aspRadius} color="#4f46e5" />
          </group>
        );
      })}
      {routes.sumidero.underSlabBranches.map((br, idx) => (
        <PipePolyline3D
          key={`sum-br-${idx}`}
          points={br.map(p => to3D(p, underSlabY))}
          radius={aspRadius}
          color="#4f46e5"
        />
      ))}
      <PipePolyline3D
        points={[...routes.sumidero.underSlabMain, routes.sumidero.riserPoint].map(p =>
          to3D(p, underSlabY)
        )}
        radius={aspRadius}
        color="#4f46e5"
      />
      {/* Remonte vertical desde cota bajo solera hasta zanja perimetral exterior */}
      <PipeSegment
        from={to3D(routes.sumidero.riserPoint, underSlabY)}
        to={to3D(routes.sumidero.riserPoint, Y_SUMIDERO_EXT)}
        radius={aspRadius}
        color="#4f46e5"
      />
      <mesh position={to3D(routes.sumidero.riserPoint, Y_SUMIDERO_EXT)}>
        <sphereGeometry args={[aspRadius * 1.25, 12, 12]} />
        <meshStandardMaterial color="#4338ca" roughness={0.35} />
      </mesh>
      <PipePolyline3D
        points={[...sumideroExtAtTrench, routes.sumidero.casetaRun[1]].map(p =>
          to3D(p, Y_SUMIDERO_EXT)
        )}
        radius={aspRadius}
        color="#4f46e5"
      />

      {/* Colector de válvulas y Caseta depuradora */}
      <group>
        <mesh position={[layout.colector.x, -0.48, -layout.colector.y]} castShadow>
          <boxGeometry args={isVerticalCaseta ? [0.16, 0.24, 0.62] : [0.62, 0.24, 0.16]} />
          <meshStandardMaterial color="#1e293b" roughness={0.5} />
        </mesh>

        {manifoldSlots.map((slot, idx) => (
          <mesh key={`valve-${idx}`} position={to3D(slot.pt, slot.y)}>
            <sphereGeometry args={[0.048, 12, 12]} />
            <meshStandardMaterial color={slot.color} roughness={0.35} />
          </mesh>
        ))}

        {/* Caja / Caseta depuradora recibiendo los 4 tubos */}
        <mesh position={[layout.casetaSalida.x, -0.15, -layout.casetaSalida.y]} castShadow receiveShadow>
          <boxGeometry args={isVerticalCaseta ? [0.5, 0.88, 0.68] : [0.68, 0.88, 0.5]} />
          <meshStandardMaterial color="#334155" roughness={0.65} />
        </mesh>
      </group>
    </group>
  );
};

export default Pool3DHydraulics;
