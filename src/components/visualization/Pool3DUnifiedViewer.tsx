/* eslint-disable react/no-unknown-property */
import { Grid, OrbitControls } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Camera, Compass, Droplets, Eye, EyeOff, Layers, Maximize2 } from 'lucide-react';
import React, { Component, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { PoolDimensions } from '../../features/presupuestos/components/scene/types';
import {
  Escalera,
  ImpermeabilizacionSeleccion,
  Material,
} from '../../features/presupuestos/types/presupuestos';
import { buildPool3DGeometries } from '../../features/presupuestos/utils/pool3DGeometry';
import {
  createWaterBumpTexture,
  resolveCoatingMaterialDescriptor,
  resolveCopingMaterialDescriptor,
  useSafeCoatingTexture,
  useSafeCopingTexture,
} from '../../features/presupuestos/utils/pool3DMaterials';
import Pool3DStairs from './Pool3DStairs';

export type PoolCameraPreset = 'perspectiva' | 'planta' | 'perfil';

export interface Pool3DCaptureBridge {
  capturePng: () => string | null;
  captureTransparentPool: () => string | null;
}

export interface Pool3DUnifiedViewerProps {
  shape?: string;
  dims?: Partial<PoolDimensions> | null;
  textureUrl?: string;
  copingUrl?: string;
  recubrimiento?: Material | null;
  impermeabilizacion?: ImpermeabilizacionSeleccion | null;
  coronacion?: Material | null;
  escalera?: Escalera | null;
  initialShowWater?: boolean;
  compact?: boolean;
  hideToolbar?: boolean;
  transparentBackground?: boolean;
  onCapture?: (dataUrl: string) => void;
  captureBridgeRef?: React.MutableRefObject<Pool3DCaptureBridge | null>;
  extraChildren?: React.ReactNode;
}

class WebGLErrorBoundary extends Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message || 'Error al inicializar WebGL' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="w-full h-full flex flex-col items-center justify-center bg-slate-900 text-slate-300 p-6 text-center rounded-xl">
          <p className="font-bold text-white mb-1">Visor 3D no disponible en este dispositivo</p>
          <p className="text-xs text-slate-400">{this.state.message}</p>
        </div>
      );
    }
    return this.props.children;
  }
}

interface CameraControllerProps {
  preset: PoolCameraPreset;
  presetVersion: number;
  span: number;
  maxDepth: number;
}

const CameraController: React.FC<CameraControllerProps> = ({
  preset,
  presetVersion,
  span,
  maxDepth,
}) => {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { camera } = useThree();

  useEffect(() => {
    const dist = Math.max(6.5, span * 1.15);
    const centerY = -maxDepth * 0.45;

    if (preset === 'planta') {
      camera.position.set(0, Math.max(8, span * 1.35), 0.01);
      controlsRef.current?.target.set(0, -0.2, 0);
    } else if (preset === 'perfil') {
      camera.position.set(0, 0.35, dist * 1.12);
      controlsRef.current?.target.set(0, centerY, 0);
    } else {
      camera.position.set(dist * 0.72, dist * 0.56, dist * 0.78);
      controlsRef.current?.target.set(0, centerY * 0.7, 0);
    }

    camera.updateProjectionMatrix();
    controlsRef.current?.update();
  }, [preset, presetVersion, span, maxDepth, camera]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      minDistance={3}
      maxDistance={Math.max(25, span * 3)}
      minPolarAngle={0.02}
      maxPolarAngle={preset === 'perfil' ? Math.PI / 2 + 0.22 : Math.PI / 2 - 0.03}
    />
  );
};

interface PoolSceneProps {
  shape?: string;
  dims?: Partial<PoolDimensions> | null;
  textureUrl?: string;
  copingUrl?: string;
  recubrimiento?: Material | null;
  impermeabilizacion?: ImpermeabilizacionSeleccion | null;
  coronacion?: Material | null;
  escalera?: Escalera | null;
  showWater: boolean;
  transparentBackground?: boolean;
  preset: PoolCameraPreset;
  presetVersion: number;
  captureRef: React.MutableRefObject<Pool3DCaptureBridge | null>;
  extraChildren?: React.ReactNode;
}

const PoolScene: React.FC<PoolSceneProps> = ({
  shape,
  dims,
  textureUrl,
  copingUrl,
  recubrimiento,
  impermeabilizacion,
  coronacion,
  escalera,
  showWater,
  transparentBackground,
  preset,
  presetVersion,
  captureRef,
  extraChildren,
}) => {
  const { gl, scene, camera } = useThree();
  const gridGroupRef = useRef<THREE.Group | null>(null);

  const geometries = useMemo(() => buildPool3DGeometries(shape, dims, 0.36), [shape, dims]);

  useEffect(() => {
    return () => {
      geometries.floorGeo.dispose();
      geometries.innerWallsGeo.dispose();
      geometries.outerShellGeo.dispose();
      geometries.copingGeo.dispose();
      geometries.waterSurfaceGeo.dispose();
      geometries.waterVolumeGeo.dispose();
    };
  }, [geometries]);

  const coatingDesc = useMemo(
    () => resolveCoatingMaterialDescriptor({ recubrimiento, impermeabilizacion, textureUrl }),
    [recubrimiento, impermeabilizacion, textureUrl]
  );

  const copingDesc = useMemo(
    () => resolveCopingMaterialDescriptor({ coronacion, copingUrl }),
    [coronacion, copingUrl]
  );

  const coatingTexture = useSafeCoatingTexture(coatingDesc);
  const copingTexture = useSafeCopingTexture(copingDesc);
  const waterBumpTexture = useMemo(() => createWaterBumpTexture(), []);

  useEffect(() => {
    return () => {
      waterBumpTexture?.dispose();
    };
  }, [waterBumpTexture]);

  useEffect(() => {
    captureRef.current = {
      capturePng: () => {
        gl.render(scene, camera);
        return gl.domElement.toDataURL('image/png');
      },
      captureTransparentPool: () => {
        const gridGroup = gridGroupRef.current;
        const prevGridVisible = gridGroup ? gridGroup.visible : true;
        const prevBackground = scene.background;
        const prevClearColor = gl.getClearColor(new THREE.Color()).clone();
        const prevClearAlpha = gl.getClearAlpha();

        try {
          if (gridGroup) gridGroup.visible = false;
          scene.background = null;
          gl.setClearColor(0x000000, 0);
          gl.clear(true, true, true);
          gl.render(scene, camera);
          return gl.domElement.toDataURL('image/png');
        } finally {
          if (gridGroup) gridGroup.visible = prevGridVisible;
          scene.background = prevBackground;
          gl.setClearColor(prevClearColor, prevClearAlpha);
          gl.render(scene, camera);
        }
      },
    };
    return () => {
      captureRef.current = null;
    };
  }, [gl, scene, camera, captureRef]);

  useFrame((_, delta) => {
    if (waterBumpTexture && showWater) {
      waterBumpTexture.offset.x = (waterBumpTexture.offset.x + delta * 0.025) % 1;
      waterBumpTexture.offset.y = (waterBumpTexture.offset.y + delta * 0.015) % 1;
    }
  });

  const span = Math.max(geometries.contourData.bounds.width, geometries.contourData.bounds.height);
  const isProfile = preset === 'perfil';

  return (
    <>
      {/* Iluminación 100% local (cero dependencias CDN externas) */}
      <hemisphereLight args={['#e0f2fe', '#94a3b8', 0.85]} />
      <ambientLight intensity={0.42} />
      <directionalLight
        position={[10, 14, 8]}
        intensity={1.25}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={1}
        shadow-camera-far={45}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
      />
      <directionalLight position={[-8, 6, -6]} intensity={0.4} color="#bae6fd" />

      <group name="unified-pool-assembly">
        {/* Suelo con pendiente real profMin -> profMax */}
        <mesh geometry={geometries.floorGeo} receiveShadow>
          <meshStandardMaterial
            color={coatingTexture ? '#ffffff' : coatingDesc.baseColor}
            map={coatingTexture || undefined}
            roughness={coatingDesc.roughness}
            metalness={coatingDesc.metalness}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Paredes interiores adaptadas a la pendiente */}
        <mesh geometry={geometries.innerWallsGeo} receiveShadow>
          <meshStandardMaterial
            color={coatingTexture ? '#ffffff' : coatingDesc.baseColor}
            map={coatingTexture || undefined}
            roughness={coatingDesc.roughness}
            metalness={coatingDesc.metalness}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Vaso exterior estructural de gunita/hormigón (ligeramente translúcido en modo Perfil para ver pendiente) */}
        <mesh geometry={geometries.outerShellGeo} castShadow receiveShadow>
          <meshStandardMaterial
            color="#64748b"
            roughness={0.85}
            metalness={0.05}
            transparent={isProfile}
            opacity={isProfile ? 0.35 : 1}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Coronación hueca perimetral */}
        <mesh geometry={geometries.copingGeo} castShadow receiveShadow>
          <meshStandardMaterial
            color={copingTexture ? '#ffffff' : copingDesc.baseColor}
            map={copingTexture || undefined}
            roughness={copingDesc.roughness}
            metalness={copingDesc.metalness}
          />
        </mesh>

        {/* Escaleras 3D integradas */}
        <Pool3DStairs
          escalera={escalera}
          bounds={geometries.contourData.bounds}
          dims={geometries.dims}
          coatingDesc={coatingDesc}
          copingDesc={copingDesc}
          coatingTexture={coatingTexture}
          copingTexture={copingTexture}
        />

        {/* Lámina y volumen de agua */}
        {showWater && (
          <group name="pool-water-group">
            <mesh geometry={geometries.waterSurfaceGeo}>
              <meshPhysicalMaterial
                color={coatingDesc.waterTint}
                transparent
                opacity={0.72}
                roughness={0.08}
                metalness={0.02}
                clearcoat={1}
                clearcoatRoughness={0.08}
                bumpMap={waterBumpTexture || undefined}
                bumpScale={0.025}
                depthWrite={false}
                side={THREE.DoubleSide}
              />
            </mesh>
            <mesh geometry={geometries.waterVolumeGeo}>
              <meshPhysicalMaterial
                color={coatingDesc.waterTint}
                transparent
                opacity={0.28}
                roughness={0.15}
                depthWrite={false}
                side={THREE.DoubleSide}
              />
            </mesh>
          </group>
        )}

        {extraChildren}
      </group>

      {!transparentBackground && !isProfile && (
        <group ref={gridGroupRef}>
          <Grid
            position={[0, -geometries.dims.profMax - 0.18, 0]}
            args={[36, 36]}
            cellSize={1}
            cellThickness={0.5}
            cellColor="#cbd5e1"
            sectionSize={4}
            sectionThickness={1}
            sectionColor="#94a3b8"
            fadeDistance={30}
          />
        </group>
      )}

      <CameraController
        preset={preset}
        presetVersion={presetVersion}
        span={span}
        maxDepth={geometries.dims.profMax}
      />
    </>
  );
};

const Pool3DUnifiedViewer: React.FC<Pool3DUnifiedViewerProps> = ({
  shape = 'rectangular',
  dims,
  textureUrl,
  copingUrl,
  recubrimiento,
  impermeabilizacion,
  coronacion,
  escalera,
  initialShowWater = true,
  compact = false,
  hideToolbar = false,
  transparentBackground = false,
  onCapture,
  captureBridgeRef,
  extraChildren,
}) => {
  const [preset, setPreset] = useState<PoolCameraPreset>('perspectiva');
  const [presetVersion, setPresetVersion] = useState(0);
  const [showWater, setShowWater] = useState(initialShowWater);
  const [capturedToast, setCapturedToast] = useState(false);
  const captureRef = useRef<Pool3DCaptureBridge | null>(null);

  const summary = useMemo(() => {
    const geoms = buildPool3DGeometries(shape, dims);
    const coating = resolveCoatingMaterialDescriptor({ recubrimiento, impermeabilizacion, textureUrl });
    const coping = resolveCopingMaterialDescriptor({ coronacion, copingUrl });
    const res = {
      largo: geoms.dims.largo,
      ancho: geoms.dims.ancho,
      profMin: geoms.dims.profMin,
      profMax: geoms.dims.profMax,
      shapeName: geoms.contourData.shapeName,
      coatingLabel: coating.label,
      copingLabel: coping.label,
    };
    geoms.floorGeo.dispose();
    geoms.innerWallsGeo.dispose();
    geoms.outerShellGeo.dispose();
    geoms.copingGeo.dispose();
    geoms.waterSurfaceGeo.dispose();
    geoms.waterVolumeGeo.dispose();
    return res;
  }, [shape, dims, recubrimiento, impermeabilizacion, textureUrl, coronacion, copingUrl]);

  const handleSelectPreset = useCallback((next: PoolCameraPreset) => {
    setPreset(next);
    setPresetVersion(v => v + 1);
  }, []);

  useEffect(() => {
    if (!captureBridgeRef) return;
    captureBridgeRef.current = {
      capturePng: () => captureRef.current?.capturePng() || null,
      captureTransparentPool: () => captureRef.current?.captureTransparentPool() || null,
    };
    return () => {
      captureBridgeRef.current = null;
    };
  }, [captureBridgeRef]);

  const handleCapture = useCallback(() => {
    if (!captureRef.current) return;
    const dataUrl = captureRef.current.capturePng();
    if (!dataUrl) return;

    if (onCapture) {
      onCapture(dataUrl);
    }

    if (typeof document !== 'undefined') {
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `piscina-3d-${summary.shapeName}.png`;
      a.click();
    }

    setCapturedToast(true);
    setTimeout(() => setCapturedToast(false), 2500);
  }, [onCapture, summary.shapeName]);

  const bgClass = transparentBackground
    ? 'bg-transparent'
    : 'bg-gradient-to-b from-sky-50 via-slate-50 to-slate-100';

  return (
    <div className={`w-full h-full relative rounded-xl overflow-hidden ${bgClass}`}>
      <WebGLErrorBoundary>
        <Canvas
          shadows
          dpr={[1, 2]}
          gl={{ preserveDrawingBuffer: true, antialias: true, alpha: true }}
          camera={{ position: [7, 6, 8], fov: 42, near: 0.1, far: 150 }}
        >
          <PoolScene
            shape={shape}
            dims={dims}
            textureUrl={textureUrl}
            copingUrl={copingUrl}
            recubrimiento={recubrimiento}
            impermeabilizacion={impermeabilizacion}
            coronacion={coronacion}
            escalera={escalera}
            showWater={showWater}
            transparentBackground={transparentBackground}
            preset={preset}
            presetVersion={presetVersion}
            captureRef={captureRef}
            extraChildren={extraChildren}
          />
        </Canvas>
      </WebGLErrorBoundary>

      {/* Badge superior izquierdo con info técnica en vivo */}
      {!compact && (
        <div className="pointer-events-none absolute top-3 left-3 z-10 flex flex-wrap gap-1.5 max-w-[65%]">
          <span className="bg-white/90 backdrop-blur-sm text-slate-800 px-2.5 py-1 rounded-lg text-[11px] font-bold shadow-sm border border-slate-200/70">
            {summary.largo}×{summary.ancho} m · Prof.{' '}
            {Math.abs(summary.profMax - summary.profMin) < 0.01
              ? `${summary.profMax.toFixed(2)} m`
              : `${summary.profMin.toFixed(2)}→${summary.profMax.toFixed(2)} m`}
          </span>
          <span className="bg-sky-950/80 backdrop-blur-sm text-sky-100 px-2.5 py-1 rounded-lg text-[11px] font-medium shadow-sm">
            {summary.coatingLabel} · {summary.copingLabel}
          </span>
          {escalera && escalera.tipo && escalera.tipo !== 'sin_escalera' && (
            <span className="bg-amber-50/95 text-amber-900 px-2.5 py-1 rounded-lg text-[11px] font-semibold shadow-sm border border-amber-200/80">
              🪜 {escalera.nombre || escalera.tipo}
            </span>
          )}
        </div>
      )}

      {/* Barra de controles interactivos */}
      {!hideToolbar && (
        <div
          className={`absolute ${compact ? 'bottom-2 left-2 right-2 justify-between' : 'bottom-3 left-3 right-3 justify-between'} z-10 flex flex-wrap items-center gap-2 pointer-events-none`}
        >
          <div className="flex flex-wrap items-center gap-1 bg-white/92 backdrop-blur-md p-1 rounded-xl shadow-md border border-slate-200/80 pointer-events-auto">
            <button
              type="button"
              onClick={() => handleSelectPreset('perspectiva')}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors ${
                preset === 'perspectiva'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
              title="Vista Perspectiva 3D"
            >
              <Compass size={13} />
              Perspectiva
            </button>
            <button
              type="button"
              onClick={() => handleSelectPreset('planta')}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors ${
                preset === 'planta'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
              title="Vista Superior (Planta)"
            >
              <Maximize2 size={13} />
              Planta
            </button>
            <button
              type="button"
              onClick={() => handleSelectPreset('perfil')}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors ${
                preset === 'perfil'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
              title="Vista Lateral (Pendiente de Fondo)"
            >
              <Layers size={13} />
              Perfil
            </button>
            <button
              type="button"
              onClick={() => setShowWater(w => !w)}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors ${
                showWater
                  ? 'bg-cyan-50 text-cyan-700 border border-cyan-200 hover:bg-cyan-100'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
              title="Mostrar u ocultar lámina de agua para inspeccionar fondo y pendiente"
            >
              {showWater ? <EyeOff size={13} /> : <Eye size={13} />}
              {showWater ? 'Ocultar agua' : 'Mostrar agua'}
            </button>
          </div>

          {!compact && (
            <div className="flex items-center gap-2 pointer-events-auto">
              {capturedToast && (
                <span className="bg-emerald-600 text-white text-xs font-bold px-2.5 py-1 rounded-lg shadow">
                  ✓ Captura PNG lista
                </span>
              )}
              <button
                type="button"
                onClick={handleCapture}
                className="bg-slate-900/90 hover:bg-slate-900 text-white px-3 py-1.5 rounded-xl text-xs font-bold shadow-md flex items-center gap-1.5 transition-colors border border-slate-700"
                title="Descargar vista 3D actual como PNG"
              >
                <Camera size={14} />
                Capturar vista 3D
              </button>
            </div>
          )}
        </div>
      )}

      {compact && (
        <div className="pointer-events-none absolute top-2 left-2 z-10 flex items-center gap-1.5 bg-white/90 px-2.5 py-1 rounded-lg text-[11px] font-bold text-slate-700 shadow-sm border border-slate-200">
          <Droplets size={12} className="text-cyan-600" />
          <span>{summary.coatingLabel}</span>
          <span className="text-slate-400">·</span>
          <span>{summary.copingLabel}</span>
        </div>
      )}
    </div>
  );
};

export default Pool3DUnifiedViewer;
