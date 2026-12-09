/* eslint-disable react/no-unknown-property */
import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { Escalera } from '../../features/presupuestos/types/presupuestos';
import {
  CenteredPoolContour,
  PoolBounds2D,
  SanitizedPoolDims3D,
  createCenteredPoolContour,
} from '../../features/presupuestos/utils/pool3DGeometry';
import {
  CoatingMaterialDescriptor,
  CopingMaterialDescriptor,
} from '../../features/presupuestos/utils/pool3DMaterials';
import {
  buildExtrudedPolygonGeometry,
  buildStairLayout2D,
  buildWallSegmentsGeometry,
} from '../../features/presupuestos/utils/stairGeometry';

interface Pool3DStairsProps {
  escalera?: Escalera | null;
  bounds: PoolBounds2D;
  dims: SanitizedPoolDims3D;
  contour?: ReadonlyArray<{ x: number; y: number }>;
  contourData?: CenteredPoolContour;
  copingWidth?: number;
  showWater?: boolean;
  coatingDesc: CoatingMaterialDescriptor;
  copingDesc: CopingMaterialDescriptor;
  coatingTexture: THREE.Texture | null;
  copingTexture: THREE.Texture | null;
}

export const Pool3DStairs: React.FC<Pool3DStairsProps> = ({
  escalera,
  bounds,
  dims,
  contour,
  contourData,
  copingWidth = 0.36,
  showWater = true,
  coatingDesc,
  copingDesc,
  coatingTexture,
  copingTexture,
}) => {
  const effectiveContourData = useMemo<CenteredPoolContour>(() => {
    if (contourData) return contourData;
    if (contour && contour.length >= 3) {
      const vecs = contour.map(p => new THREE.Vector2(p.x, p.y));
      const shape = new THREE.Shape();
      shape.moveTo(vecs[0].x, vecs[0].y);
      for (let i = 1; i < vecs.length; i++) shape.lineTo(vecs[i].x, vecs[i].y);
      shape.closePath();
      return { shapeName: 'rectangular', shape, contour: vecs, bounds };
    }
    return createCenteredPoolContour('rectangular', {
      largo: dims.largo,
      ancho: dims.ancho,
      profundidadMin: dims.profMin,
      profundidadMax: dims.profMax,
    });
  }, [contourData, contour, bounds, dims]);

  const layout = useMemo(
    () =>
      buildStairLayout2D({
        escalera,
        contourData: effectiveContourData,
        dims,
        copingWidth,
      }),
    [escalera, effectiveContourData, dims, copingWidth]
  );

  const builtGeometries = useMemo(() => {
    if (!layout || layout.tipo === 'inox') return null;

    const stepGeos = layout.steps.map(step =>
      buildExtrudedPolygonGeometry(step.polygons, step.yBottom, step.yTop)
    );

    const bay = layout.exteriorBay;
    if (!bay) {
      return { stepGeos, bayGeos: null };
    }

    const floorGeo = buildExtrudedPolygonGeometry(
      bay.floorPolygons,
      -bay.wallHeight - 0.14,
      -bay.wallHeight
    );
    const innerWallsGeo = buildWallSegmentsGeometry(bay.innerWallSegments, -bay.wallHeight, 0);
    const outerShellGeo = buildExtrudedPolygonGeometry(
      bay.outerShellPolygons,
      -bay.wallHeight - 0.14,
      0
    );
    const copingGeo = buildExtrudedPolygonGeometry(bay.copingPolygons, 0, 0.052);
    const waterSurfaceGeo = buildExtrudedPolygonGeometry(bay.waterPolygons, -0.105, -0.095);

    return {
      stepGeos,
      bayGeos: {
        floorGeo,
        innerWallsGeo,
        outerShellGeo,
        copingGeo,
        waterSurfaceGeo,
      },
    };
  }, [layout]);

  useEffect(() => {
    return () => {
      if (!builtGeometries) return;
      builtGeometries.stepGeos.forEach(g => g.dispose());
      if (builtGeometries.bayGeos) {
        builtGeometries.bayGeos.floorGeo.dispose();
        builtGeometries.bayGeos.innerWallsGeo.dispose();
        builtGeometries.bayGeos.outerShellGeo.dispose();
        builtGeometries.bayGeos.copingGeo.dispose();
        builtGeometries.bayGeos.waterSurfaceGeo.dispose();
      }
    };
  }, [builtGeometries]);

  if (!layout || !escalera || escalera.tipo === 'sin_escalera') {
    return null;
  }

  if (layout.tipo === 'inox') {
    const yaw = Math.atan2(layout.inward.y, layout.inward.x);
    const inoxSteps = Math.max(3, Math.min(5, layout.numSteps));
    const railSpanZ = 0.48;
    const railHeight = Math.min(layout.localDepth - 0.15, 1.15);

    return (
      <group position={[layout.anchor.x, 0, -layout.anchor.y]} rotation={[0, yaw, 0]}>
        <group name="pool-stairs-inox">
          {[-railSpanZ / 2, railSpanZ / 2].map((rz, idx) => (
            <group key={idx} position={[0, 0, rz]}>
              <mesh position={[0.09, 0.32 - railHeight / 2, 0]} castShadow>
                <cylinderGeometry args={[0.024, 0.024, railHeight + 0.65, 16]} />
                <meshStandardMaterial color="#e2e8f0" metalness={0.92} roughness={0.16} />
              </mesh>
              <mesh position={[-0.08, 0.64, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
                <cylinderGeometry args={[0.024, 0.024, 0.34, 16]} />
                <meshStandardMaterial color="#e2e8f0" metalness={0.92} roughness={0.16} />
              </mesh>
              <mesh position={[-0.24, 0.35, 0]} castShadow>
                <cylinderGeometry args={[0.024, 0.024, 0.58, 16]} />
                <meshStandardMaterial color="#e2e8f0" metalness={0.92} roughness={0.16} />
              </mesh>
              <mesh position={[-0.24, 0.065, 0]}>
                <cylinderGeometry args={[0.055, 0.06, 0.02, 16]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.22} />
              </mesh>
            </group>
          ))}

          {Array.from({ length: inoxSteps }).map((_, i) => {
            const yStep = -0.25 - i * ((railHeight - 0.25) / Math.max(1, inoxSteps - 1));
            return (
              <mesh key={i} position={[0.09, yStep, 0]} castShadow>
                <boxGeometry args={[0.085, 0.028, railSpanZ - 0.04]} />
                <meshStandardMaterial color="#f1f5f9" metalness={0.8} roughness={0.25} />
              </mesh>
            );
          })}
        </group>
      </group>
    );
  }

  if (!builtGeometries) return null;

  return (
    <group name={`pool-stairs-${layout.tipo}-${layout.circularStyle}`}>
      {/* Peldaños recortados exactamente al contorno real del vaso */}
      {builtGeometries.stepGeos.map((geo, idx) => (
        <mesh key={idx} geometry={geo} castShadow receiveShadow>
          <meshStandardMaterial
            key={`step-${coatingDesc.textureKey}`}
            color={coatingTexture ? '#ffffff' : coatingDesc.baseColor}
            map={coatingTexture || undefined}
            roughness={coatingDesc.roughness}
            metalness={coatingDesc.metalness}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}

      {/* Vaso exterior adosado para escaleras exteriores (recta o circular) */}
      {builtGeometries.bayGeos && (
        <group name="pool-stairs-exterior-bay">
          <mesh geometry={builtGeometries.bayGeos.floorGeo} receiveShadow>
            <meshStandardMaterial
              key={`bay-floor-${coatingDesc.textureKey}`}
              color={coatingTexture ? '#ffffff' : coatingDesc.baseColor}
              map={coatingTexture || undefined}
              roughness={coatingDesc.roughness}
              metalness={coatingDesc.metalness}
              side={THREE.DoubleSide}
            />
          </mesh>

          <mesh geometry={builtGeometries.bayGeos.innerWallsGeo} receiveShadow>
            <meshStandardMaterial
              key={`bay-walls-${coatingDesc.textureKey}`}
              color={coatingTexture ? '#ffffff' : coatingDesc.baseColor}
              map={coatingTexture || undefined}
              roughness={coatingDesc.roughness}
              metalness={coatingDesc.metalness}
              side={THREE.DoubleSide}
            />
          </mesh>

          <mesh geometry={builtGeometries.bayGeos.outerShellGeo} castShadow receiveShadow>
            <meshStandardMaterial
              color="#64748b"
              roughness={0.85}
              metalness={0.05}
              side={THREE.DoubleSide}
            />
          </mesh>

          <mesh geometry={builtGeometries.bayGeos.copingGeo} castShadow receiveShadow>
            <meshStandardMaterial
              key={`bay-coping-${copingDesc.textureKey}`}
              color={copingTexture ? '#ffffff' : copingDesc.baseColor}
              map={copingTexture || undefined}
              roughness={copingDesc.roughness}
              metalness={copingDesc.metalness}
              side={THREE.DoubleSide}
            />
          </mesh>

          {showWater && (
            <mesh geometry={builtGeometries.bayGeos.waterSurfaceGeo}>
              <meshPhysicalMaterial
                color={coatingDesc.waterTint}
                transparent
                opacity={0.56}
                roughness={0.1}
                metalness={0.02}
                clearcoat={1}
                depthWrite={false}
                side={THREE.DoubleSide}
              />
            </mesh>
          )}
        </group>
      )}
    </group>
  );
};

export default Pool3DStairs;
