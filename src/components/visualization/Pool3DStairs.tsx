/* eslint-disable react/no-unknown-property */
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Escalera } from '../../features/presupuestos/types/presupuestos';
import {
  PoolBounds2D,
  SanitizedPoolDims3D,
  getFloorDepthAtX,
  intersectContourHorizontal,
  intersectContourVertical,
} from '../../features/presupuestos/utils/pool3DGeometry';
import {
  CoatingMaterialDescriptor,
  CopingMaterialDescriptor,
} from '../../features/presupuestos/utils/pool3DMaterials';

interface Pool3DStairsProps {
  escalera?: Escalera | null;
  bounds: PoolBounds2D;
  dims: SanitizedPoolDims3D;
  contour?: ReadonlyArray<{ x: number; y: number }>;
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
  coatingDesc,
  copingDesc,
  coatingTexture,
  copingTexture,
}) => {
  const tipo = escalera?.tipo;
  const params = escalera?.parametros;

  const numSteps = Math.max(
    2,
    Math.min(8, escalera?.peldaños || params?.numeroEscalones || 4)
  );
  const side = params?.poolSide || 'west';
  const position = params?.position || 'center';
  const isNorthSouth = side === 'north' || side === 'south';
  const wallSpan = isNorthSouth ? bounds.width : bounds.height;

  const rawRequestedWidth =
    tipo === 'interior_circular'
      ? params?.diametro || escalera?.ancho || Math.min(2.2, wallSpan * 0.55)
      : escalera?.ancho || params?.largoEscalones || Math.min(2.0, wallSpan * 0.45);
  const stairWidth = Math.max(0.8, Math.min(wallSpan * 0.85, rawRequestedWidth));
  const treadDepth = Math.max(0.24, Math.min(0.45, params?.profundidadHuella || 0.32));

  // Calcula anclaje sobre el muro real (siguiendo contorno curvo si aplica) y orientación hacia el interior
  const { anchorPos, rotY, localDepth } = useMemo(() => {
    const cx = (bounds.minX + bounds.maxX) / 2;
    const cy = (bounds.minY + bounds.maxY) / 2;
    const maxShift = Math.max(0, wallSpan / 2 - stairWidth / 2 - 0.15);
    const shift =
      position === 'corner_left' ? -maxShift : position === 'corner_right' ? maxShift : 0;

    let x2d = bounds.minX;
    let y2d = cy;
    let yaw = 0;

    if (side === 'east') {
      y2d = cy + shift;
      const edgeX = contour ? intersectContourHorizontal(contour, y2d, 'maxX') : null;
      x2d = edgeX ?? bounds.maxX;
      yaw = Math.PI;
    } else if (side === 'north') {
      x2d = cx + shift;
      const edgeY = contour ? intersectContourVertical(contour, x2d, 'maxY') : null;
      y2d = edgeY ?? bounds.maxY;
      yaw = -Math.PI / 2;
    } else if (side === 'south') {
      x2d = cx + shift;
      const edgeY = contour ? intersectContourVertical(contour, x2d, 'minY') : null;
      y2d = edgeY ?? bounds.minY;
      yaw = Math.PI / 2;
    } else {
      // 'west' (extremo somero por defecto)
      y2d = cy + shift;
      const edgeX = contour ? intersectContourHorizontal(contour, y2d, 'minX') : null;
      x2d = edgeX ?? bounds.minX;
      yaw = 0;
    }

    const depth = getFloorDepthAtX(x2d, bounds.minX, bounds.maxX, dims.profMin, dims.profMax);
    return {
      anchorPos: [x2d, 0, -y2d] as [number, number, number],
      rotY: yaw,
      localDepth: depth,
    };
  }, [bounds, contour, dims.profMin, dims.profMax, position, side, stairWidth, wallSpan]);

  if (!escalera || !tipo || tipo === 'sin_escalera') {
    return null;
  }

  // Geometría en coordenadas locales donde (0,0,0) está sobre el muro interior y +X avanza hacia el agua
  const renderStairContent = () => {
    if (tipo === 'interior_recta' || tipo === 'interior_doble') {
      const stepHeight = localDepth / numSteps;
      const widthEff =
        tipo === 'interior_doble' ? Math.min(wallSpan * 0.85, stairWidth * 1.35) : stairWidth;

      return (
        <group name="pool-stairs-interior-recta">
          {Array.from({ length: numSteps }).map((_, i) => {
            const depthLen = (numSteps - i) * treadDepth;
            const yCenter = -localDepth + i * stepHeight + stepHeight / 2;
            return (
              <mesh
                key={i}
                position={[depthLen / 2, yCenter, 0]}
                castShadow
                receiveShadow
              >
                <boxGeometry args={[depthLen, stepHeight, widthEff]} />
                <meshStandardMaterial
                  color={coatingTexture ? '#ffffff' : coatingDesc.baseColor}
                  map={coatingTexture || undefined}
                  roughness={coatingDesc.roughness}
                  metalness={coatingDesc.metalness}
                />
              </mesh>
            );
          })}
        </group>
      );
    }

    if (tipo === 'interior_circular') {
      const maxRadius = Math.max(
        0.75,
        Math.min(wallSpan * 0.48, (params?.diametro || stairWidth) / 2 + 0.15)
      );
      const stepHeight = localDepth / numSteps;

      return (
        <group name="pool-stairs-interior-circular" rotation={[0, -Math.PI / 2, 0]}>
          {Array.from({ length: numSteps }).map((_, i) => {
            const radius = Math.max(0.32, maxRadius - i * treadDepth * 0.82);
            const yCenter = -localDepth + i * stepHeight + stepHeight / 2;
            return (
              <mesh key={i} position={[0, yCenter, 0]} castShadow receiveShadow>
                <cylinderGeometry
                  args={[radius, radius, stepHeight, 32, 1, false, -Math.PI / 2, Math.PI]}
                />
                <meshStandardMaterial
                  color={coatingTexture ? '#ffffff' : coatingDesc.baseColor}
                  map={coatingTexture || undefined}
                  roughness={coatingDesc.roughness}
                  metalness={coatingDesc.metalness}
                />
              </mesh>
            );
          })}
        </group>
      );
    }

    if (tipo === 'exterior') {
      const totalRun = Math.max(0.8, params?.exteriorBoxLength || numSteps * treadDepth);
      const stepHeight = localDepth / numSteps;
      const boxWidth = Math.max(stairWidth, params?.exteriorBoxWidth || stairWidth);
      const wallThick = 0.2;

      return (
        <group name="pool-stairs-exterior">
          <mesh position={[-totalRun / 2, -localDepth + 0.05, 0]} receiveShadow>
            <boxGeometry args={[totalRun, 0.1, boxWidth]} />
            <meshStandardMaterial
              color={coatingTexture ? '#ffffff' : coatingDesc.baseColor}
              map={coatingTexture || undefined}
              roughness={coatingDesc.roughness}
            />
          </mesh>

          <mesh position={[-totalRun - wallThick / 2, -localDepth / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[wallThick, localDepth, boxWidth + wallThick * 2]} />
            <meshStandardMaterial
              color={copingTexture ? '#ffffff' : copingDesc.baseColor}
              map={copingTexture || undefined}
              roughness={copingDesc.roughness}
            />
          </mesh>
          <mesh
            position={[-totalRun / 2, -localDepth / 2, -boxWidth / 2 - wallThick / 2]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[totalRun, localDepth, wallThick]} />
            <meshStandardMaterial
              color={copingTexture ? '#ffffff' : copingDesc.baseColor}
              map={copingTexture || undefined}
              roughness={copingDesc.roughness}
            />
          </mesh>
          <mesh
            position={[-totalRun / 2, -localDepth / 2, boxWidth / 2 + wallThick / 2]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[totalRun, localDepth, wallThick]} />
            <meshStandardMaterial
              color={copingTexture ? '#ffffff' : copingDesc.baseColor}
              map={copingTexture || undefined}
              roughness={copingDesc.roughness}
            />
          </mesh>

          <mesh position={[-totalRun - 0.18, 0.03, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.36, 0.06, boxWidth + 0.72]} />
            <meshStandardMaterial
              color={copingTexture ? '#ffffff' : copingDesc.baseColor}
              map={copingTexture || undefined}
              roughness={copingDesc.roughness}
            />
          </mesh>

          {Array.from({ length: numSteps }).map((_, i) => {
            const depthLen = (numSteps - i) * treadDepth;
            const yCenter = -localDepth + i * stepHeight + stepHeight / 2;
            return (
              <mesh
                key={i}
                position={[-totalRun + depthLen / 2, yCenter, 0]}
                castShadow
                receiveShadow
              >
                <boxGeometry args={[depthLen, stepHeight, stairWidth]} />
                <meshStandardMaterial
                  color={coatingTexture ? '#ffffff' : coatingDesc.baseColor}
                  map={coatingTexture || undefined}
                  roughness={coatingDesc.roughness}
                />
              </mesh>
            );
          })}
        </group>
      );
    }

    // Tipo INOX
    const inoxSteps = Math.max(3, Math.min(5, numSteps));
    const railSpanZ = 0.48;
    const railHeight = Math.min(localDepth - 0.15, 1.15);

    return (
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
    );
  };

  return (
    <group position={anchorPos} rotation={[0, rotY, 0]}>
      {renderStairContent()}
    </group>
  );
};

export default Pool3DStairs;
