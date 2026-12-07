import React, { useState } from 'react';
import Pool3DUnifiedViewer, {
  Pool3DCaptureBridge,
} from '../../../components/visualization/Pool3DUnifiedViewer';
import { usePresupuestos } from '../context/PresupuestosContext';

interface Modelo3DProps {
  captureBridgeRef?: React.MutableRefObject<Pool3DCaptureBridge | null>;
  onCapture?: (dataUrl: string) => void;
  compact?: boolean;
  hidePreviewToast?: boolean;
}

const Modelo3D: React.FC<Modelo3DProps> = ({
  captureBridgeRef,
  onCapture,
  compact = false,
  hidePreviewToast = false,
}) => {
  const { currentPresupuesto, desglose, setCaptura3dUrl } = usePresupuestos();
  const [lastCapture, setLastCapture] = useState<string | null>(null);

  const piscina = currentPresupuesto.piscina;
  const shape = piscina?.forma || 'rectangular';
  const dims = piscina?.dimensiones || {
    largo: 8,
    ancho: 4,
    profundidadMin: 1.2,
    profundidadMax: 1.6,
    profundidadMedia: 1.4,
  };

  const handleCapture = (dataUrl: string) => {
    setLastCapture(dataUrl);
    setCaptura3dUrl(dataUrl);
    onCapture?.(dataUrl);
  };

  return (
    <div className="w-full h-full flex flex-col relative bg-slate-950">
      <div className={`flex-1 ${compact ? 'min-h-[260px]' : 'min-h-[420px]'} relative`}>
        <Pool3DUnifiedViewer
          shape={shape}
          dims={dims}
          recubrimiento={currentPresupuesto.recubrimiento}
          impermeabilizacion={currentPresupuesto.impermeabilizacion}
          coronacion={currentPresupuesto.coronacion}
          escalera={currentPresupuesto.escalera}
          hidraulica={desglose.hidraulicaCalculo}
          compact={compact}
          captureBridgeRef={captureBridgeRef}
          onCapture={handleCapture}
        />
      </div>

      {lastCapture && !hidePreviewToast && (
        <div className="absolute top-3 right-3 z-20 bg-white/95 backdrop-blur rounded-xl shadow-lg border border-slate-200 p-2 flex items-center gap-2">
          <img
            src={lastCapture}
            alt="Captura 3D"
            className="w-14 h-10 object-cover rounded border border-slate-200"
          />
          <div className="text-[11px] leading-tight pr-1">
            <p className="font-bold text-slate-800">Vista capturada</p>
            <button
              type="button"
              onClick={() => setLastCapture(null)}
              className="text-blue-600 hover:underline font-medium"
            >
              Ocultar
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Modelo3D;
