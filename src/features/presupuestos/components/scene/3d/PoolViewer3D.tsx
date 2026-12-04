import React from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Grid, Environment, ContactShadows } from '@react-three/drei';
import { PoolSceneData, PoolObjectState } from '../types';
import { map2DPointTo3D, map2DRotationTo3D } from '../coords2Dto3D';
import { PoolShell } from './PoolShell';

interface PoolViewer3DProps {
  data: PoolSceneData;
  showWater?: boolean;
  cameraPosition?: [number, number, number];
}

const Object3DParams: React.FC<{ element: PoolObjectState }> = ({ element }) => {
    const [x, y, z] = map2DPointTo3D(element.position);
    const [rotX, rotY, rotZ] = map2DRotationTo3D(element.rotation);
    
    return (
        <group position={[x, 0.1, z]} rotation={[rotX, rotY, rotZ]}>
            <mesh position={[0, element.dimensions.depth ? element.dimensions.depth/2 : 0.5, 0]}>
                <boxGeometry args={[
                    element.dimensions.width,
                    element.dimensions.depth || 1, 
                    element.dimensions.height 
                ]} />
                <meshStandardMaterial color={element.type === 'stair' ? '#94a3b8' : '#e2e8f0'} />
            </mesh>
        </group>
    );
};

const PoolViewer3D: React.FC<PoolViewer3DProps> = ({ 
    data, 
    showWater = true, 
    cameraPosition = [10, 10, 10] 
}) => {
  return (
    <div className='w-full h-full min-h-[400px] bg-slate-100 rounded-xl overflow-hidden shadow-inner relative'>
       <Canvas camera={{ position: cameraPosition, fov: 45 }}>
            <ambientLight intensity={0.7} />
            <pointLight position={[10, 10, 10]} intensity={1} />
            <directionalLight position={[-10, 10, 5]} intensity={1} castShadow />
            <Environment preset='city' />
            
            {/* PoolShell ya maneja su rotación interna para estar plana en el suelo */}
            <PoolShell shape={data.shape} dimensions={data.dimensions} />

            {data.elements.map(el => (
                <Object3DParams key={el.id} element={el} />
            ))}

            <Grid 
                position={[0, -0.01, 0]} 
                args={[40, 40]} 
                cellColor='#cbd5e1' 
                sectionColor='#94a3b8' 
                fadeDistance={50}
                infiniteGrid
            />
            <ContactShadows opacity={0.4} scale={30} blur={2.5} far={10} color='#000000' />
            <OrbitControls makeDefault minPolarAngle={0} maxPolarAngle={Math.PI / 2.1} />
       </Canvas>
       <div className='absolute top-4 right-4 bg-navy/80 backdrop-blur px-3 py-1.5 rounded-full text-[10px] font-bold text-white uppercase tracking-widest shadow-lg'>
          Vista 3D Interactiva
       </div>
    </div>
  );
};
export default PoolViewer3D;
