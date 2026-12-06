import Konva from 'konva';
import {
  CheckCircle2,
  Move,
  RefreshCw,
  RotateCcw,
  Sliders,
} from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Image as KonvaImage, Layer, Stage, Transformer } from 'react-konva';
import useImage from 'use-image';
import {
  PoolOverlayTransform,
  clampComposerTransform,
} from '../utils/aiVisualization';

interface CompositorTerreno3DProps {
  terrainPhotoUrl: string;
  poolOverlayUrl: string | null;
  savingComposite?: boolean;
  existingCompositeUrl?: string;
  onRefreshFrom3D: () => void;
  onConfirmComposite: (compositeDataUrl: string) => void | Promise<void>;
}

const STAGE_W = 760;
const STAGE_H = 440;

const CompositorTerreno3D: React.FC<CompositorTerreno3DProps> = ({
  terrainPhotoUrl,
  poolOverlayUrl,
  savingComposite = false,
  existingCompositeUrl,
  onRefreshFrom3D,
  onConfirmComposite,
}) => {
  const stageRef = useRef<Konva.Stage | null>(null);
  const poolNodeRef = useRef<Konva.Image | null>(null);
  const trRef = useRef<Konva.Transformer | null>(null);

  const [terrainImg] = useImage(
    terrainPhotoUrl,
    terrainPhotoUrl.startsWith('http') ? 'anonymous' : undefined
  );
  const [poolImg] = useImage(
    poolOverlayUrl || '',
    poolOverlayUrl?.startsWith('http') ? 'anonymous' : undefined
  );

  const [isSelected, setIsSelected] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [confirmedBadge, setConfirmedBadge] = useState(false);

  const [transform, setTransform] = useState<PoolOverlayTransform>(() =>
    clampComposerTransform({
      x: STAGE_W / 2,
      y: STAGE_H * 0.62,
      scaleX: 0.56,
      scaleY: 0.56,
      rotationDeg: 0,
      opacity: 0.94,
    })
  );

  useEffect(() => {
    if (isSelected && trRef.current && poolNodeRef.current) {
      trRef.current.nodes([poolNodeRef.current]);
      trRef.current.getLayer()?.batchDraw();
    } else if (trRef.current) {
      trRef.current.nodes([]);
      trRef.current.getLayer()?.batchDraw();
    }
  }, [isSelected, poolImg]);

  // Dimensiones cover del fondo para llenar STAGE_W x STAGE_H manteniendo proporción
  const bgLayout = useMemo(() => {
    if (!terrainImg) {
      return { x: 0, y: 0, width: STAGE_W, height: STAGE_H };
    }
    const iw = terrainImg.naturalWidth || terrainImg.width || STAGE_W;
    const ih = terrainImg.naturalHeight || terrainImg.height || STAGE_H;
    const scale = Math.max(STAGE_W / iw, STAGE_H / ih);
    const width = iw * scale;
    const height = ih * scale;
    return {
      x: (STAGE_W - width) / 2,
      y: (STAGE_H - height) / 2,
      width,
      height,
    };
  }, [terrainImg]);

  // Tamaño base lógico de la piscina sobre el canvas (respetando su aspect ratio)
  const overlayBaseSize = useMemo(() => {
    if (!poolImg) return { width: 420, height: 280 };
    const iw = poolImg.naturalWidth || poolImg.width || 420;
    const ih = poolImg.naturalHeight || poolImg.height || 280;
    const maxBase = 480;
    const factor = maxBase / Math.max(iw, ih);
    return {
      width: Math.max(120, Math.round(iw * factor)),
      height: Math.max(90, Math.round(ih * factor)),
    };
  }, [poolImg]);

  const handleResetCenter = () => {
    setTransform(
      clampComposerTransform({
        x: STAGE_W / 2,
        y: STAGE_H * 0.62,
        scaleX: 0.56,
        scaleY: 0.56,
        rotationDeg: 0,
        opacity: 0.94,
      })
    );
    setConfirmedBadge(false);
  };

  const handleConfirm = async () => {
    if (!stageRef.current || !poolOverlayUrl) return;
    setExporting(true);
    const wasSelected = isSelected;
    setIsSelected(false);

    // Esperar un frame para que Konva oculte los controles del Transformer antes de exportar
    await new Promise<void>(resolve =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
    );

    try {
      const compositeDataUrl = stageRef.current.toDataURL({
        pixelRatio: 2,
        mimeType: 'image/jpeg',
        quality: 0.9,
      });
      await onConfirmComposite(compositeDataUrl);
      setConfirmedBadge(true);
    } catch (err) {
      console.error('Error exportando composición Konva:', err);
    } finally {
      setIsSelected(wasSelected);
      setExporting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
        {/* Lienzo Konva interactivo */}
        <div className="lg:col-span-2 bg-slate-900 rounded-xl overflow-hidden border border-slate-700 shadow-lg">
          <div className="px-3 py-2 bg-slate-800 border-b border-slate-700 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
            <span className="flex items-center gap-1.5 font-medium">
              <Move size={13} className="text-cyan-400" />
              Arrastra, escala o rota la piscina 3D directamente sobre tu terreno
            </span>
            <button
              type="button"
              onClick={onRefreshFrom3D}
              className="px-2.5 py-1 rounded-md bg-slate-700 hover:bg-slate-600 text-white font-semibold flex items-center gap-1 transition-colors"
            >
              <RefreshCw size={12} />
              Actualizar desde vista 3D
            </button>
          </div>

          <div className="flex justify-center items-center bg-slate-950 p-2">
            <Stage
              ref={stageRef}
              width={STAGE_W}
              height={STAGE_H}
              className="max-w-full h-auto rounded-lg overflow-hidden shadow-inner"
              style={{ maxWidth: '100%', height: 'auto' }}
              onMouseDown={e => {
                if (e.target === e.target.getStage()) {
                  setIsSelected(false);
                }
              }}
              onTouchStart={e => {
                if (e.target === e.target.getStage()) {
                  setIsSelected(false);
                }
              }}
            >
              <Layer>
                {terrainImg && (
                  <KonvaImage
                    image={terrainImg}
                    x={bgLayout.x}
                    y={bgLayout.y}
                    width={bgLayout.width}
                    height={bgLayout.height}
                    onClick={() => setIsSelected(false)}
                    onTap={() => setIsSelected(false)}
                  />
                )}

                {poolImg && (
                  <KonvaImage
                    ref={poolNodeRef}
                    image={poolImg}
                    x={transform.x}
                    y={transform.y}
                    width={overlayBaseSize.width}
                    height={overlayBaseSize.height}
                    offsetX={overlayBaseSize.width / 2}
                    offsetY={overlayBaseSize.height / 2}
                    scaleX={transform.scaleX}
                    scaleY={transform.scaleY}
                    rotation={transform.rotationDeg}
                    opacity={transform.opacity}
                    draggable
                    onClick={() => setIsSelected(true)}
                    onTap={() => setIsSelected(true)}
                    onDragEnd={e => {
                      setConfirmedBadge(false);
                      setTransform(prev =>
                        clampComposerTransform({
                          ...prev,
                          x: e.target.x(),
                          y: e.target.y(),
                        })
                      );
                    }}
                    onTransformEnd={() => {
                      const node = poolNodeRef.current;
                      if (!node) return;
                      setConfirmedBadge(false);
                      setTransform(prev =>
                        clampComposerTransform({
                          ...prev,
                          x: node.x(),
                          y: node.y(),
                          scaleX: node.scaleX(),
                          scaleY: node.scaleY(),
                          rotationDeg: node.rotation(),
                        })
                      );
                    }}
                  />
                )}

                {isSelected && poolImg && (
                  <Transformer
                    ref={trRef}
                    rotateEnabled
                    keepRatio={false}
                    borderStroke="#38bdf8"
                    anchorStroke="#0284c7"
                    anchorFill="#ffffff"
                    anchorSize={9}
                    boundBoxFunc={(oldBox, newBox) => {
                      if (Math.abs(newBox.width) < 40 || Math.abs(newBox.height) < 30) {
                        return oldBox;
                      }
                      return newBox;
                    }}
                  />
                )}
              </Layer>
            </Stage>
          </div>
        </div>

        {/* Controles precisos de encaje */}
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-4 space-y-4 text-slate-200">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-white flex items-center gap-1.5">
              <Sliders size={15} className="text-cyan-400" />
              Ajuste de Perspectiva y Escala
            </h4>
            <button
              type="button"
              onClick={handleResetCenter}
              className="text-xs text-slate-400 hover:text-white flex items-center gap-1"
            >
              <RotateCcw size={12} />
              Centrar
            </button>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <div className="flex justify-between mb-1">
                <span>Escala de piscina</span>
                <span className="font-mono font-bold text-cyan-300">
                  {Math.round(transform.scaleX * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={20}
                max={180}
                value={Math.round(transform.scaleX * 100)}
                onChange={e => {
                  const s = Number(e.target.value) / 100;
                  setConfirmedBadge(false);
                  setTransform(prev =>
                    clampComposerTransform({ ...prev, scaleX: s, scaleY: s })
                  );
                }}
                className="w-full accent-cyan-400"
              />
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span>Rotación</span>
                <span className="font-mono font-bold text-cyan-300">
                  {Math.round(transform.rotationDeg)}°
                </span>
              </div>
              <input
                type="range"
                min={-180}
                max={180}
                value={Math.round(transform.rotationDeg)}
                onChange={e => {
                  const deg = Number(e.target.value);
                  setConfirmedBadge(false);
                  setTransform(prev =>
                    clampComposerTransform({ ...prev, rotationDeg: deg })
                  );
                }}
                className="w-full accent-cyan-400"
              />
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span>Opacidad de encaje</span>
                <span className="font-mono font-bold text-cyan-300">
                  {Math.round(transform.opacity * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={35}
                max={100}
                value={Math.round(transform.opacity * 100)}
                onChange={e => {
                  const op = Number(e.target.value) / 100;
                  setConfirmedBadge(false);
                  setTransform(prev =>
                    clampComposerTransform({ ...prev, opacity: op })
                  );
                }}
                className="w-full accent-cyan-400"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-slate-700 space-y-2">
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Consejo: gira primero la cámara en el visor 3D hasta igualar la perspectiva de tu foto y pulsa &ldquo;Actualizar desde vista 3D&rdquo;.
            </p>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={!poolOverlayUrl || exporting || savingComposite}
              className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold text-xs shadow-lg flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <CheckCircle2 size={15} />
              {exporting || savingComposite
                ? 'Guardando encaje...'
                : 'Confirmar encaje sobre terreno'}
            </button>

            {(confirmedBadge || existingCompositeUrl) && (
              <div className="text-[11px] text-emerald-300 bg-emerald-950/60 border border-emerald-700/50 rounded-lg px-2.5 py-1.5 flex items-center gap-1.5">
                <CheckCircle2 size={13} />
                Encaje 3D listo para fotorrealismo IA y PDF.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CompositorTerreno3D;
