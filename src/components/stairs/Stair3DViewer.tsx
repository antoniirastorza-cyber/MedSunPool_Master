/* eslint-disable react/no-unknown-property */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { ContactShadows, Environment, Grid, OrbitControls } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import React, { useMemo } from 'react';
import { ExtrudeGeometry, Shape } from 'three';
import { StairParams, StairType } from '../../types/stairs';

interface Props {
  type: StairType;
  params: StairParams;
}

const Stair3DScene: React.FC<Props> = ({ type, params }) => {
  const poolDims = params.poolDimensions || {
    length: 8,
    width: 4,
    depth: 1.4,
    shape: 'rectangular',
  };
  const L = poolDims.length;
  const W = poolDims.width;
  const depth = poolDims.depth;
  const poolSide = params.poolSide || 'south'; // Default side

  // --- HEIGHTS & LEVELS REFERENCE ---
  // Y = 0 is the TOP of the Coping (Deck Level).
  // Water Level: Y = -0.05 (5cm below coping).
  // Pool Floor: Y = -depth

  const waterLevel = -0.1;
  const floorLevel = -depth;

  // --- POOL GEOMETRY GENERATION ---
  const { copingGeometry, waterGeometry } = useMemo(() => {
    // 1. Shape Definition (Base Outline centered at 0,0)
    const shapePath = new Shape();
    // Rectangular base
    shapePath.moveTo(-L / 2, -W / 2);
    shapePath.lineTo(L / 2, -W / 2);
    shapePath.lineTo(L / 2, W / 2);
    shapePath.lineTo(-L / 2, W / 2);
    shapePath.lineTo(-L / 2, -W / 2);

    // 2. Coping (The Frame)
    const copingWidth = 0.4;
    const copingThickness = 0.05;

    const outerPath = new Shape();
    outerPath.moveTo(-L / 2 - copingWidth, -W / 2 - copingWidth);
    outerPath.lineTo(L / 2 + copingWidth, -W / 2 - copingWidth);
    outerPath.lineTo(L / 2 + copingWidth, W / 2 + copingWidth);
    outerPath.lineTo(-L / 2 - copingWidth, W / 2 + copingWidth);
    outerPath.lineTo(-L / 2 - copingWidth, -W / 2 - copingWidth);

    // Hole for the pool interior
    const holePath = new Shape();
    holePath.moveTo(-L / 2, -W / 2);
    holePath.lineTo(L / 2, -W / 2);
    holePath.lineTo(L / 2, W / 2);
    holePath.lineTo(-L / 2, W / 2);
    holePath.lineTo(-L / 2, -W / 2);
    outerPath.holes.push(holePath);

    const copingGeo = new ExtrudeGeometry(outerPath, {
      depth: copingThickness,
      bevelEnabled: false,
    });

    // 3. Water Volume
    const waterHeight = Math.abs(floorLevel - waterLevel);
    const waterGeo = new ExtrudeGeometry(shapePath, { depth: waterHeight, bevelEnabled: false });

    return { copingGeometry: copingGeo, waterGeometry: waterGeo };
  }, [L, W, depth, floorLevel, waterLevel]);

  // --- STAIR PLACEMENT ---
  const { rotation, position, localOffset, isCorner, isCornerLeft } = useMemo(() => {
    let pos: [number, number, number] = [0, 0, 0];
    let rot: [number, number, number] = [0, 0, 0];

    switch (poolSide) {
      case 'north':
        pos = [0, floorLevel, -W / 2];
        rot = [0, 0, 0];
        break;
      case 'south':
        pos = [0, floorLevel, W / 2];
        rot = [0, Math.PI, 0];
        break;
      case 'east':
        pos = [L / 2, floorLevel, 0];
        rot = [0, -Math.PI / 2, 0];
        break;
      case 'west':
        pos = [-L / 2, floorLevel, 0];
        rot = [0, Math.PI / 2, 0];
        break;
    }

    // Effective Len Calculation
    let effectiveLen = params.largoEscalones || 2;
    if (type === 'interior_circular') {
      effectiveLen = params.diametro || 2;
    } else if (type === 'exterior') {
      const numSteps = params.numeroEscalones || 3;
      const tread = params.profundidadHuella || 0.3;
      const totalRun = numSteps * tread;
      const stairWidth = params.largoEscalones || 2;
      const isPosCorner = params.position === 'corner_left' || params.position === 'corner_right';

      effectiveLen = params.exteriorBoxWidth || (isPosCorner ? totalRun : stairWidth);
    }

    const wallLen = poolSide === 'north' || poolSide === 'south' ? L : W;

    let offsetX = 0;
    let isCornerVal = false;
    let isCornerLeftVal = false;

    if (params.position === 'corner_left') {
      isCornerVal = true;
      isCornerLeftVal = false;
      if (type === 'interior_circular') {
        offsetX = wallLen / 2;
      } else {
        offsetX = wallLen / 2 - effectiveLen / 2;
      }
    } else if (params.position === 'corner_right') {
      isCornerVal = true;
      isCornerLeftVal = true;
      if (type === 'interior_circular') {
        offsetX = -wallLen / 2;
      } else {
        offsetX = -wallLen / 2 + effectiveLen / 2;
      }
    }

    return {
      rotation: rot,
      position: pos,
      localOffset: offsetX,
      isCorner: isCornerVal,
      isCornerLeft: isCornerLeftVal,
    };
  }, [
    poolSide,
    L,
    W,
    depth,
    floorLevel,
    params.position,
    params.largoEscalones,
    params.diametro,
    type,
    params.numeroEscalones,
    params.profundidadHuella,
    params.exteriorBoxWidth,
  ]);

  // --- STEP GENERATION HELPERS ---
  const renderSteps = () => {
    const numSteps = params.numeroEscalones || 3;
    const stepHeight = Math.abs(floorLevel) / numSteps;
    const treadDepth = params.profundidadHuella || 0.3;

    const stepsItems = [];

    if (type === 'interior_recta') {
      const stairWidth = params.largoEscalones || 2;
      for (let i = 0; i < numSteps; i++) {
        const layerWidth = stairWidth;
        const layerHeight = stepHeight;
        const layerDepth = (numSteps - i) * treadDepth;

        stepsItems.push(
          <mesh key={i} position={[0, i * stepHeight + stepHeight / 2, layerDepth / 2]}>
            <boxGeometry args={[layerWidth, layerHeight, layerDepth]} />
            <meshStandardMaterial color="#fdd835" roughness={0.4} />
          </mesh>
        );
      }
    } else if (type === 'interior_circular') {
      const diam = params.diametro || 2;
      const maxRadius = diam / 2;

      for (let i = 0; i < numSteps; i++) {
        const layerRadius = maxRadius - i * treadDepth;
        if (layerRadius <= 0) continue;

        let localRot: [number, number, number] = [0, 0, 0];

        if (isCorner) {
          let tStart = 0;
          let tLength = Math.PI / 2;
          if (isCornerLeft) {
            tStart = 0;
            tLength = Math.PI / 2;
            localRot = [0, 0, 0];
          } else {
            tStart = Math.PI / 2;
            tLength = Math.PI / 2;
            localRot = [0, Math.PI, 0];
          }
          stepsItems.push(
            <mesh key={i} position={[0, i * stepHeight + stepHeight / 2, 0]} rotation={localRot}>
              <cylinderGeometry
                args={[layerRadius, layerRadius, stepHeight, 32, 1, false, tStart, tLength]}
              />
              <meshStandardMaterial color="#fdd835" roughness={0.4} />
            </mesh>
          );
        } else {
          localRot = [0, -Math.PI / 2, 0];
          stepsItems.push(
            <mesh key={i} position={[0, i * stepHeight + stepHeight / 2, 0]} rotation={localRot}>
              <cylinderGeometry
                args={[layerRadius, layerRadius, stepHeight, 32, 1, false, 0, Math.PI]}
              />
              <meshStandardMaterial color="#fdd835" roughness={0.4} />
            </mesh>
          );
        }
      }
    } else if (type === 'exterior') {
      // BOX DIMENSIONS
      const stairWidth = params.largoEscalones || 2;
      const totalRun = numSteps * treadDepth;
      const boxPar = params.exteriorBoxWidth || (isCorner ? totalRun : stairWidth);
      const boxPerp = params.exteriorBoxLength || (isCorner ? stairWidth : totalRun);
      const heightOffset = Math.abs(floorLevel);
      const wallThick = 0.2; // Exterior Wall thickness
      const copingW = 0.4;
      const copingH = 0.05;

      // 1. MINI-POOL STRUCTURE (Walls & Floor)
      // Placed relative to Stair Group Origin (Z=0 is Pool Wall).
      // Box extends to -boxPerp.

      const boxMat = <meshStandardMaterial color="#e0e0e0" roughness={0.5} />; // Exterior wall color (white/grey)
      // User requested "Same material/color as interior pool walls". Pool Floor is #ccc.
      const innerMat = <meshStandardMaterial color="#ccc" roughness={0.5} side={2} />; // Double side for walls

      // Floor
      stepsItems.push(
        <mesh key="ext-floor" position={[0, 0.05, -boxPerp / 2]}>
          {/* Y=0.05 relative to Group (which is at floorLevel). So Global Y = floorLevel + 0.05 */}
          <boxGeometry args={[boxPar, 0.1, boxPerp]} />
          {innerMat}
        </mesh>
      );

      // Far Wall (Back)
      stepsItems.push(
        <mesh key="ext-wall-back" position={[0, heightOffset / 2, -boxPerp - wallThick / 2]}>
          <boxGeometry args={[boxPar + 2 * wallThick, heightOffset, wallThick]} />
          {boxMat}
        </mesh>
      );

      // Side Walls (Left/Right)
      stepsItems.push(
        <mesh
          key="ext-wall-left"
          position={[-boxPar / 2 - wallThick / 2, heightOffset / 2, -boxPerp / 2]}
        >
          <boxGeometry args={[wallThick, heightOffset, boxPerp]} />
          {boxMat}
        </mesh>
      );
      stepsItems.push(
        <mesh
          key="ext-wall-right"
          position={[boxPar / 2 + wallThick / 2, heightOffset / 2, -boxPerp / 2]}
        >
          <boxGeometry args={[wallThick, heightOffset, boxPerp]} />
          {boxMat}
        </mesh>
      );

      // 2. COPING (Top Edge)
      const copingMat = <meshStandardMaterial color="#e0e0e0" roughness={0.5} />;
      const copingY = heightOffset; // Top of the wall (Global 0)

      // Far Coping
      stepsItems.push(
        <mesh key="ext-coping-back" position={[0, copingY, -boxPerp - copingW / 2]}>
          {/* Center X=0. Z = -boxPerp - copingWidth/2 */}
          <boxGeometry args={[boxPar + 2 * copingW, copingH, copingW]} />
          {copingMat}
        </mesh>
      );
      // Side Copings
      stepsItems.push(
        <mesh key="ext-coping-left" position={[-boxPar / 2 - copingW / 2, copingY, -boxPerp / 2]}>
          <boxGeometry args={[copingW, copingH, boxPerp]} />
          {copingMat}
        </mesh>
      );
      stepsItems.push(
        <mesh key="ext-coping-right" position={[boxPar / 2 + copingW / 2, copingY, -boxPerp / 2]}>
          <boxGeometry args={[copingW, copingH, boxPerp]} />
          {copingMat}
        </mesh>
      );

      // 3. WATER EXTENSION
      // Extends from 0 to -boxPerp.
      // Height = abs(floorLevel - waterLevel).
      // Bottom at floor + epsilon.
      const waterH = Math.abs(floorLevel - waterLevel);
      // Group is at floorLevel.
      // Water starts at 0 relative (bottom).
      stepsItems.push(
        <mesh key="ext-water" position={[0, waterH / 2, -boxPerp / 2]}>
          <boxGeometry args={[boxPar, waterH, boxPerp]} />
          <meshPhysicalMaterial
            color="#00CED1"
            transmission={0.6}
            roughness={0}
            opacity={0.6}
            transparent
          />
        </mesh>
      );

      // 4. STEPS (Standard logic)
      for (let i = 0; i < numSteps; i++) {
        // Step Y.
        const stepY = heightOffset - (i + 1) * stepHeight + stepHeight / 2;

        if (isCorner) {
          let posX = 0;
          if (isCornerLeft) {
            posX = boxPar / 2 - i * treadDepth - treadDepth / 2;
          } else {
            posX = -boxPar / 2 + i * treadDepth + treadDepth / 2;
          }
          stepsItems.push(
            <mesh key={`ext-${i}`} position={[posX, stepY, -boxPerp / 2]}>
              <boxGeometry args={[treadDepth, stepHeight, boxPerp]} />
              <meshStandardMaterial color="#fdd835" />
            </mesh>
          );
        } else {
          const dist = (numSteps - i) * treadDepth;
          const posZ = -dist + treadDepth / 2;
          stepsItems.push(
            <mesh key={`ext-${i}`} position={[0, stepY, posZ]}>
              <boxGeometry args={[boxPar, stepHeight, treadDepth]} />
              <meshStandardMaterial color="#fdd835" />
            </mesh>
          );
        }
      }
    }

    return stepsItems;
  };

  return (
    <group>
      {/* WATER */}
      <mesh geometry={waterGeometry} rotation={[-Math.PI / 2, 0, 0]} position={[0, floorLevel, 0]}>
        <meshPhysicalMaterial
          color="#00CED1"
          transmission={0.6}
          roughness={0}
          opacity={0.6}
          transparent
        />
      </mesh>

      {/* COPING */}
      <mesh geometry={copingGeometry} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <meshStandardMaterial color="#e0e0e0" roughness={0.5} />
      </mesh>

      {/* POOL FLOOR (Visual Cue) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, floorLevel - 0.01, 0]}>
        <planeGeometry args={[L + 2, W + 2]} />
        <meshStandardMaterial color="#ccc" />
      </mesh>

      {/* STAIR GROUP */}
      <group position={position} rotation={rotation}>
        <group position={[localOffset, 0, 0]}>{renderSteps()}</group>
      </group>
    </group>
  );
};

const Stair3DViewer: React.FC<Props> = props => {
  return (
    <div className="w-full h-[300px] bg-gradient-to-b from-blue-50 to-white rounded-xl overflow-hidden shadow-inner relative">
      <Canvas camera={{ position: [6, 8, 8], fov: 50 }}>
        <ambientLight intensity={0.7} />
        <directionalLight position={[10, 10, 5]} intensity={1} castShadow />
        <Environment preset="city" />

        <Stair3DScene {...props} />

        <Grid position={[0, -0.1, 0]} args={[20, 20]} cellColor="#ccc" sectionColor="#888" />
        <ContactShadows
          position={[0, -props.params.poolDimensions?.depth || -1.4, 0]}
          opacity={0.5}
          scale={20}
          blur={2}
          far={4.5}
        />
        <OrbitControls makeDefault minPolarAngle={0} maxPolarAngle={Math.PI / 2} />
      </Canvas>
      <div className="absolute bottom-2 right-2 bg-white/80 px-2 py-1 rounded text-[10px] text-gray-500 font-bold">
        Vista 3D Interactiva
      </div>
    </div>
  );
};

export default Stair3DViewer;
