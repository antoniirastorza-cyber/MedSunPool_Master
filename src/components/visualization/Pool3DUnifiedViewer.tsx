/* eslint-disable react/no-unknown-property */
import { Grid, OrbitControls } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Camera, Compass, Droplets, Eye, EyeOff, Focus, Layers, Maximize2, Wrench, ZoomIn, ZoomOut } from 'lucide-react';
import React, { Component, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { PoolDimensions } from '../../features/presupuestos/components/scene/types';
import {
  Escalera,
  HidraulicaCalculo,
  ImpermeabilizacionSeleccion,
  Material,
} from '../../features/presupuestos/types/presupuestos';
import {
  StairOpeningSpec,
  buildPool3DGeometries,
  computeAutoFitCameraMetrics,
  createCenteredPoolContour,
  sanitizePoolDims3D,
} from '../../features/presupuestos/utils/pool3DGeometry';
import { buildStairLayout2D } from '../../features/presupuestos/utils/stairGeometry';
import {
  createWaterBumpTexture,
  resolveCoatingMaterialDescriptor,
  resolveCopingMaterialDescriptor,
  useSafeCoatingTexture,
  useSafeCopingTexture,
} from '../../features/presupuestos/utils/pool3DMaterials';
import { formatFormatoPiezaLabel, getCopingWidthMeters } from '../../utils/acabadosHelpers';
import Pool3DHydraulics from './Pool3DHydraulics';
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
  hidraulica?: HidraulicaCalculo | null;
  initialShowWater?: boolean;
  initialShowHydraulics?: boolean;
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

interface CameraActionsBridge {
  zoomIn: () => void;
  zoomOut: () => void;
}

interface CameraControllerProps {
  preset: PoolCameraPreset;
  presetVersion: number;
  shapeName: string;
  boundsWidth: number;
  boundsHeight: number;
  maxDepth: number;
  showHydraulics: boolean;
  cameraActionsRef: React.MutableRefObject<CameraActionsBridge | null>;
}

const CameraController: React.FC<CameraControllerProps> = ({
  preset,
  presetVersion,
  shapeName,
  boundsWidth,
  boundsHeight,
  maxDepth,
  showHydraulics,
  cameraActionsRef,
}) => {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { camera, size } = useThree();

  const aspect = size.width / Math.max(1, size.height);
  const metrics = useMemo(
    () =>
      computeAutoFitCameraMetrics({
        width: boundsWidth,
        height: boundsHeight,
        maxDepth,
        fovDeg: 42,
        aspect,
      }),
    [boundsWidth, boundsHeight, maxDepth, aspect]
  );

  useEffect(() => {
    const dist = metrics.fitDistance;
    const centerY = -maxDepth * 0.45;

    if (preset === 'planta') {
      camera.position.set(0, Math.max(8, dist * 0.96), 0.01);
      controlsRef.current?.target.set(0, -0.2, 0);
    } else if (preset === 'perfil') {
      camera.position.set(0, 0.35, dist * 0.95);
      controlsRef.current?.target.set(0, centerY, 0);
    } else {
      const dir = new THREE.Vector3(0.68, 0.52, 0.72).normalize();
      camera.position.copy(dir.multiplyScalar(dist));
      controlsRef.current?.target.set(0, centerY * 0.65, 0);
    }

    camera.updateProjectionMatrix();
    controlsRef.current?.update();
  }, [preset, presetVersion, shapeName, boundsWidth, boundsHeight, maxDepth, camera]);

  useEffect(() => {
    const scaleZoom = (factor: number) => {
      const controls = controlsRef.current;
      if (!controls) return;
      const offset = new THREE.Vector3().subVectors(camera.position, controls.target);
      const currentDist = offset.length();
      if (currentDist < 0.01) return;
      const targetDist = Math.min(
        metrics.maxDistance,
        Math.max(metrics.minDistance, currentDist * factor)
      );
      offset.normalize().multiplyScalar(targetDist);
      camera.position.copy(controls.target).add(offset);
      camera.updateProjectionMatrix();
      controls.update();
    };

    cameraActionsRef.current = {
      zoomIn: () => scaleZoom(0.8),
      zoomOut: () => scaleZoom(1.25),
    };
    return () => {
      cameraActionsRef.current = null;
    };
  }, [camera, metrics.minDistance, metrics.maxDistance, cameraActionsRef]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      minDistance={metrics.minDistance}
      maxDistance={metrics.maxDistance}
      minPolarAngle={0.02}
      maxPolarAngle={
        preset === 'perfil' || showHydraulics ? Math.PI / 2 + 0.35 : Math.PI / 2 - 0.03
      }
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
  hidraulica?: HidraulicaCalculo | null;
  showWater: boolean;
  showHydraulics: boolean;
  transparentBackground?: boolean;
  preset: PoolCameraPreset;
  presetVersion: number;
  captureRef: React.MutableRefObject<Pool3DCaptureBridge | null>;
  cameraActionsRef: React.MutableRefObject<CameraActionsBridge | null>;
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
  hidraulica,
  showWater,
  showHydraulics,
  transparentBackground,
  preset,
  presetVersion,
  captureRef,
  cameraActionsRef,
  extraChildren,
}) => {
  const { gl, scene, camera } = useThree();
  const gridGroupRef = useRef<THREE.Group | null>(null);

  const copingWidth = getCopingWidthMeters(coronacion?.formatoPiezaCm);
  const copingPerfil = coronacion?.perfilCoronacion || 'recto';

  const stairOpening = useMemo<StairOpeningSpec | null>(() => {
    if (escalera?.tipo !== 'exterior') return null;
    const sDims = sanitizePoolDims3D(dims);
    const contourData = createCenteredPoolContour(shape, sDims);
    const layout = buildStairLayout2D({
      escalera,
      contourData,
      dims: sDims,
      copingWidth,
    });
    if (!layout?.exteriorBay) return null;
    return {
      center: layout.exteriorBay.openingCenter,
      outward: layout.exteriorBay.outward,
      tangent: layout.exteriorBay.tangent,
      width: layout.exteriorBay.openingWidth,
    };
  }, [escalera, shape, dims, copingWidth]);

  const geometries = useMemo(
    () => buildPool3DGeometries(shape, dims, copingWidth, copingPerfil, stairOpening),
    [shape, dims, copingWidth, copingPerfil, stairOpening]
  );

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

  const floorMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const wallsMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const copingMatRef = useRef<THREE.MeshStandardMaterial | null>(null);

  useEffect(() => {
    [floorMatRef.current, wallsMatRef.current].forEach(mat => {
      if (!mat) return;
      mat.map = coatingTexture || null;
      mat.needsUpdate = true;
    });
  }, [coatingTexture, coatingDesc.textureKey]);

  useEffect(() => {
    if (!copingMatRef.current) return;
    copingMatRef.current.map = copingTexture || null;
    copingMatRef.current.needsUpdate = true;
  }, [copingTexture, copingDesc.textureKey]);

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
            key={`floor-${coatingDesc.textureKey}`}
            ref={floorMatRef}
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
            key={`walls-${coatingDesc.textureKey}`}
            ref={wallsMatRef}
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
            key={`coping-${copingDesc.textureKey}`}
            ref={copingMatRef}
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
          contour={geometries.contourData.contour}
          contourData={geometries.contourData}
          copingWidth={copingWidth}
          showWater={showWater}
          coatingDesc={coatingDesc}
          copingDesc={copingDesc}
          coatingTexture={coatingTexture}
          copingTexture={copingTexture}
        />

        {/* Esquema hidráulico 3D (skimmers, impulsores, sumidero, limpiafondos y salida a caseta) */}
        {showHydraulics && hidraulica && (
          <Pool3DHydraulics
            hidraulica={hidraulica}
            bounds={geometries.contourData.bounds}
            dims={geometries.dims}
            contour={geometries.contourData.contour}
          />
        )}

        {/* Lámina y volumen de agua */}
        {showWater && (
          <group name="pool-water-group">
            <mesh geometry={geometries.waterSurfaceGeo}>
              <meshPhysicalMaterial
                color={coatingDesc.waterTint}
                transparent
                opacity={0.58}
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
                opacity={0.22}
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
        shapeName={geometries.contourData.shapeName}
        boundsWidth={geometries.contourData.bounds.width}
        boundsHeight={geometries.contourData.bounds.height}
        maxDepth={geometries.dims.profMax}
        showHydraulics={showHydraulics}
        cameraActionsRef={cameraActionsRef}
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
  hidraulica,
  initialShowWater = true,
  initialShowHydraulics = false,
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
  const [showHydraulics, setShowHydraulics] = useState(initialShowHydraulics);
  const [capturedToast, setCapturedToast] = useState(false);
  const captureRef = useRef<Pool3DCaptureBridge | null>(null);
  const cameraActionsRef = useRef<CameraActionsBridge | null>(null);

  const summary = useMemo(() => {
    const copingWidth = getCopingWidthMeters(coronacion?.formatoPiezaCm);
    const copingPerfil = coronacion?.perfilCoronacion || 'recto';
    const geoms = buildPool3DGeometries(shape, dims, copingWidth, copingPerfil);
    const coating = resolveCoatingMaterialDescriptor({ recubrimiento, impermeabilizacion, textureUrl });
    const coping = resolveCopingMaterialDescriptor({ coronacion, copingUrl });
    const coatingFmt = formatFormatoPiezaLabel(coating.formatoPiezaCm);
    const copingFmt = formatFormatoPiezaLabel(coping.formatoPiezaCm);
    const res = {
      largo: Number(geoms.contourData.bounds.width.toFixed(2)),
      ancho: Number(geoms.contourData.bounds.height.toFixed(2)),
      profMin: geoms.dims.profMin,
      profMax: geoms.dims.profMax,
      shapeName: geoms.contourData.shapeName,
      coatingLabel: coatingFmt ? `${coating.label} (${coatingFmt})` : coating.label,
      copingLabel: copingFmt ? `${coping.label} (${copingFmt})` : coping.label,
      coatingColor: coating.baseColor,
      copingColor: coping.baseColor,
      waterColor: coating.waterTint,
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
    <div className="w-full h-full flex flex-col rounded-xl overflow-hidden border border-slate-200/80 bg-white">
      {/* Área Canvas 3D */}
      <div className={`flex-1 min-h-[240px] relative overflow-hidden ${bgClass}`}>
        <WebGLErrorBoundary>
          <Canvas
            shadows
            dpr={[1, 2]}
            gl={{ preserveDrawingBuffer: true, antialias: true, alpha: true }}
            camera={{ position: [10, 8, 11], fov: 42, near: 0.1, far: 180 }}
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
              hidraulica={hidraulica}
              showWater={showWater}
              showHydraulics={showHydraulics}
              transparentBackground={transparentBackground}
              preset={preset}
              presetVersion={presetVersion}
              captureRef={captureRef}
              cameraActionsRef={cameraActionsRef}
              extraChildren={extraChildren}
            />
          </Canvas>
        </WebGLErrorBoundary>

        {/* Badge superior izquierdo con info técnica en vivo */}
        {!compact && (
          <div className="pointer-events-none absolute top-3 left-3 z-10 flex flex-wrap gap-1.5 max-w-[78%]">
            <span className="bg-white/90 backdrop-blur-sm text-slate-800 px-2.5 py-1 rounded-lg text-[11px] font-bold shadow-sm border border-slate-200/70">
              {summary.largo}×{summary.ancho} m · Prof.{' '}
              {Math.abs(summary.profMax - summary.profMin) < 0.01
                ? `${summary.profMax.toFixed(2)} m`
                : `${summary.profMin.toFixed(2)}→${summary.profMax.toFixed(2)} m`}
            </span>
            <span className="bg-sky-950/80 backdrop-blur-sm text-sky-100 px-2.5 py-1 rounded-lg text-[11px] font-medium shadow-sm flex items-center gap-1.5">
              <span
                className="inline-block w-2.5 h-2.5 rounded-full border border-white/50 shrink-0"
                style={{ backgroundColor: summary.coatingColor }}
              />
              <span>{summary.coatingLabel}</span>
              <span className="opacity-50">·</span>
              <span
                className="inline-block w-2.5 h-2.5 rounded-full border border-white/50 shrink-0"
                style={{ backgroundColor: summary.copingColor }}
              />
              <span>{summary.copingLabel}</span>
            </span>
            {escalera && escalera.tipo && escalera.tipo !== 'sin_escalera' && (
              <span className="bg-amber-50/95 text-amber-900 px-2.5 py-1 rounded-lg text-[11px] font-semibold shadow-sm border border-amber-200/80">
                🪜 {escalera.nombre || escalera.tipo}
              </span>
            )}
            {showHydraulics && hidraulica && (
              <span className="bg-emerald-950/85 backdrop-blur-sm text-emerald-100 px-2.5 py-1 rounded-lg text-[11px] font-semibold shadow-sm">
                Caseta {hidraulica.distanciaCasetaM}m · Asp. Ø{hidraulica.diametroAspiracionMm} · Imp. Ø{hidraulica.diametroImpulsionMm}
              </span>
            )}
          </div>
        )}

        {compact && (
          <div className="pointer-events-none absolute top-2 left-2 z-10 flex items-center gap-1.5 bg-white/90 px-2.5 py-1 rounded-lg text-[11px] font-bold text-slate-700 shadow-sm border border-slate-200">
            <Droplets size={12} className="text-cyan-600" />
            <span
              className="inline-block w-2.5 h-2.5 rounded-full border border-slate-300 shrink-0"
              style={{ backgroundColor: summary.coatingColor }}
            />
            <span>{summary.coatingLabel}</span>
            <span className="text-slate-400">·</span>
            <span
              className="inline-block w-2.5 h-2.5 rounded-full border border-slate-300 shrink-0"
              style={{ backgroundColor: summary.copingColor }}
            />
            <span>{summary.copingLabel}</span>
          </div>
        )}
      </div>

      {/* Franja dedicada de controles (sin solapamientos sobre el Canvas) */}
      {!hideToolbar && (
        <div className="shrink-0 bg-white border-t border-slate-200 px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => handleSelectPreset('perspectiva')}
              className={`px-2 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-colors ${
                preset === 'perspectiva'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
              title="Vista Perspectiva 3D"
            >
              <Compass size={12} />
              Perspectiva
            </button>
            <button
              type="button"
              onClick={() => handleSelectPreset('planta')}
              className={`px-2 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-colors ${
                preset === 'planta'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
              title="Vista Superior (Planta)"
            >
              <Maximize2 size={12} />
              Planta
            </button>
            <button
              type="button"
              onClick={() => handleSelectPreset('perfil')}
              className={`px-2 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-colors ${
                preset === 'perfil'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
              title="Vista Lateral (Pendiente de Fondo)"
            >
              <Layers size={12} />
              Perfil
            </button>
            <button
              type="button"
              onClick={() => setShowWater(w => !w)}
              className={`px-2 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-colors ${
                showWater
                  ? 'bg-cyan-50 text-cyan-700 border border-cyan-200 hover:bg-cyan-100'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
              title="Mostrar u ocultar lámina de agua para inspeccionar fondo y pendiente"
            >
              {showWater ? <EyeOff size={12} /> : <Eye size={12} />}
              {showWater ? 'Ocultar agua' : 'Mostrar agua'}
            </button>
            {hidraulica && (
              <button
                type="button"
                onClick={() => setShowHydraulics(h => !h)}
                className={`px-2 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-colors ${
                  showHydraulics
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
                title="Mostrar u ocultar skimmers, impulsores, sumidero y salida a caseta en 3D"
              >
                <Wrench size={12} />
                Hidráulica
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <div className="inline-flex items-center bg-slate-100 rounded-lg p-0.5 border border-slate-200">
              <button
                type="button"
                onClick={() => cameraActionsRef.current?.zoomOut()}
                className="px-2 py-1 rounded-md text-[11px] font-bold text-slate-700 hover:bg-white transition-colors flex items-center gap-0.5"
                title="Alejar cámara (-)"
                aria-label="Alejar cámara"
              >
                <ZoomOut size={12} />
                <span className="hidden sm:inline">-</span>
              </button>
              <button
                type="button"
                onClick={() => cameraActionsRef.current?.zoomIn()}
                className="px-2 py-1 rounded-md text-[11px] font-bold text-slate-700 hover:bg-white transition-colors flex items-center gap-0.5"
                title="Acercar cámara (+)"
                aria-label="Acercar cámara"
              >
                <ZoomIn size={12} />
                <span className="hidden sm:inline">+</span>
              </button>
              <button
                type="button"
                onClick={() => setPresetVersion(v => v + 1)}
                className="px-2 py-1 rounded-md text-[11px] font-semibold text-blue-700 hover:bg-white transition-colors flex items-center gap-1"
                title="Re-encuadrar piscina completa"
              >
                <Focus size={12} />
                Encuadrar
              </button>
            </div>

            {!compact && (
              <>
                {capturedToast && (
                  <span className="bg-emerald-600 text-white text-[11px] font-bold px-2 py-1 rounded-lg shadow">
                    ✓ Captura PNG lista
                  </span>
                )}
                <button
                  type="button"
                  onClick={handleCapture}
                  className="bg-slate-900 hover:bg-slate-800 text-white px-2.5 py-1 rounded-lg text-[11px] font-bold shadow-sm flex items-center gap-1.5 transition-colors"
                  title="Descargar vista 3D actual como PNG"
                >
                  <Camera size={12} />
                  Capturar vista 3D
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Pool3DUnifiedViewer;
