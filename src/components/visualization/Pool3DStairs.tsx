import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Escalera } from '../../features/presupuestos/types/presupuestos';
import {
  PoolBounds2D,
  SanitizedPoolDims3D,
  getFloorDepthAtX,
} from '../../features/presupuestos/utils/pool3DGeometry';
import {
  CoatingMaterialDescriptor,
  CopingMaterialDescriptor,
} from '../../features/presupuestos/utils/pool3DMaterials';

interface Pool3DStairsProps {
  escalera?: Escalera | null;
  bounds: PoolBounds2D;
  dims: SanitizedPoolDims3D;
  coatingDesc: CoatingMaterialDescriptor;
  copingDesc: CopingMaterialDescriptor;
  coatingTexture: THREE.Texture | null;
  copingTexture: THREE.Texture | null;
}

export const Pool3DStairs: React.FC<Pool3DStairsProps> = ({
  escalera,
  bounds,
  dims,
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
  const stairWidth = Math.max(
    0.8,
    Math.min(bounds.height * 0.75, escalera?.ancho || params?.largoEscalones || Math.min(2.0, bounds.height * 0.45))
  );
  const treadDepth = Math.max(0.24, Math.min(0.45, params?.profundidadHuella || 0.32));

  // Desplazamiento en esquina si el usuario eligió esquina
  const isCornerLeft = params?.position === 'corner_left';
  const isCornerRight = params?.position === 'corner_right';
  const zOffset = useMemo(() => {
    const maxShift = Math.max(0, bounds.height / 2 - stairWidth / 2 - 0.15);
    if (isCornerLeft) return -maxShift;
    if (isCornerRight) return maxShift;
    return 0;
  }, [bounds.height, stairWidth, isCornerLeft, isCornerRight]);

  // Profundidad real bajo la zona de la escalera (extremo somero minX)
  const shallowDepth = useMemo(
    () => getFloorDepthAtX(bounds.minX, bounds.minX, bounds.maxX, dims.profMin, dims.profMax),
    [bounds.minX, bounds.maxX, dims.profMin, dims.profMax]
  );

  if (!escalera || !tipo || tipo === 'sin_escalera') {
    return null;
  }

  // Geometría de cada peldaño apoyada en el extremo somero (x = bounds.minX) avanzando hacia +X
  if (tipo === 'interior_recta' || tipo === 'interior_doble') {
    const stepHeight = shallowDepth / numSteps;
    const widthEff = tipo === 'interior_doble' ? Math.min(bounds.height * 0.85, stairWidth * 1.35) : stairWidth;

    return (
      <group name="pool-stairs-interior-recta" position={[bounds.minX, 0, zOffset]}>
        {Array.from({ length: numSteps }).map((_, i) => {
          const depthLen = (numSteps - i) * treadDepth;
          const yCenter = -shallowDepth + i * stepHeight + stepHeight / 2;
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
    const maxRadius = Math.max(0.8, Math.min(bounds.height * 0.48, (params?.diametro || stairWidth) / 2 + 0.3));
    const stepHeight = shallowDepth / numSteps;

    return (
      <group
        name="pool-stairs-interior-circular"
        position={[bounds.minX, 0, zOffset]}
        rotation={[0, -Math.PI / 2, 0]}
      >
        {Array.from({ length: numSteps }).map((_, i) => {
          const radius = Math.max(0.35, maxRadius - i * treadDepth * 0.85);
          const yCenter = -shallowDepth + i * stepHeight + stepHeight / 2;
          return (
            <mesh key={i} position={[0, yCenter, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[radius, radius, stepHeight, 32, 1, false, -Math.PI / 2, Math.PI]} />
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
    const totalRun = numSteps * treadDepth;
    const stepHeight = shallowDepth / numSteps;
    const wallThick = 0.2;

    return (
      <group name="pool-stairs-exterior" position={[bounds.minX, 0, zOffset]}>
        {/* Suelo del cajón exterior */}
        <mesh position={[-totalRun / 2, -shallowDepth + 0.05, 0]} receiveShadow>
          <boxGeometry args={[totalRun, 0.1, stairWidth]} />
          <meshStandardMaterial
            color={coatingTexture ? '#ffffff' : coatingDesc.baseColor}
            map={coatingTexture || undefined}
            roughness={coatingDesc.roughness}
          />
        </mesh>

        {/* Pared trasera y laterales del cajón */}
        <mesh position={[-totalRun - wallThick / 2, -shallowDepth / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[wallThick, shallowDepth, stairWidth + wallThick * 2]} />
          <meshStandardMaterial
            color={copingTexture ? '#ffffff' : copingDesc.baseColor}
            map={copingTexture || undefined}
            roughness={copingDesc.roughness}
          />
        </mesh>
        <mesh position={[-totalRun / 2, -shallowDepth / 2, -stairWidth / 2 - wallThick / 2]} castShadow receiveShadow>
          <boxGeometry args={[totalRun, shallowDepth, wallThick]} />
          <meshStandardMaterial
            color={copingTexture ? '#ffffff' : copingDesc.baseColor}
            map={copingTexture || undefined}
            roughness={copingDesc.roughness}
          />
        </mesh>
        <mesh position={[-totalRun / 2, -shallowDepth / 2, stairWidth / 2 + wallThick / 2]} castShadow receiveShadow>
          <boxGeometry args={[totalRun, shallowDepth, wallThick]} />
          <meshStandardMaterial
            color={copingTexture ? '#ffffff' : copingDesc.baseColor}
            map={copingTexture || undefined}
            roughness={copingDesc.roughness}
          />
        </mesh>

        {/* Coronación superior del cajón exterior */}
        <mesh position={[-totalRun - 0.18, 0.03, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.36, 0.06, stairWidth + 0.72]} />
          <meshStandardMaterial
            color={copingTexture ? '#ffffff' : copingDesc.baseColor}
            map={copingTexture || undefined}
            roughness={copingDesc.roughness}
          />
        </mesh>

        {/* Peldaños exteriores bajando hacia el interior */}
        {Array.from({ length: numSteps }).map((_, i) => {
          const depthLen = (numSteps - i) * treadDepth;
          const yCenter = -shallowDepth + i * stepHeight + stepHeight / 2;
          return (
            <mesh key={i} position={[-totalRun + depthLen / 2, yCenter, 0]} castShadow receiveShadow>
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

  // Tipo INOX: escalera tubular de acero inoxidable con pasamanos y peldaños antideslizantes
  const inoxSteps = Math.max(3, Math.min(5, numSteps));
  const railSpanZ = 0.48;
  const railHeight = Math.min(shallowDepth - 0.15, 1.15);

  return (
    <group name="pool-stairs-inox" position={[bounds.minX, 0, zOffset]}>
      {[-railSpanZ / 2, railSpanZ / 2].map((rz, idx) => (
        <group key={idx} position={[0, 0, rz]}>
          {/* Montante vertical interior sumergido */}
          <mesh position={[0.09, 0.32 - railHeight / 2, 0]} castShadow>
            <cylinderGeometry args={[0.024, 0.024, railHeight + 0.65, 16]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.92} roughness={0.16} />
          </mesh>
          {/* Arco superior sobre la coronación */}
          <mesh position={[-0.08, 0.64, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.024, 0.024, 0.34, 16]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.92} roughness={0.16} />
          </mesh>
          {/* Apoyo en la piedra de coronación */}
          <mesh position={[-0.24, 0.35, 0]} castShadow>
            <cylinderGeometry args={[0.024, 0.024, 0.58, 16]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.92} roughness={0.16} />
          </mesh>
          {/* Florón base */}
          <mesh position={[-0.24, 0.065, 0]}>
            <cylinderGeometry args={[0.055, 0.06, 0.02, 16]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.22} />
          </mesh>
        </group>
      ))}

      {/* Peldaños INOX */}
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

export default Pool3DStairs;
