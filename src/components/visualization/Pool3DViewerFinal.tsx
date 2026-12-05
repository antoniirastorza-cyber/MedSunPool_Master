import React from 'react';
import { PoolDimensions, PoolShapeType } from '../../features/presupuestos/components/scene/types';
import {
  Escalera,
  ImpermeabilizacionSeleccion,
  Material,
} from '../../features/presupuestos/types/presupuestos';
import Pool3DUnifiedViewer from './Pool3DUnifiedViewer';

interface Props {
  shape: PoolShapeType;
  dims: PoolDimensions;
  textureUrl?: string;
  copingUrl?: string;
  recubrimiento?: Material | null;
  impermeabilizacion?: ImpermeabilizacionSeleccion | null;
  coronacion?: Material | null;
  escalera?: Escalera | null;
  compact?: boolean;
  initialShowWater?: boolean;
  onCapture?: (dataUrl: string) => void;
}

const Pool3DViewerFinal: React.FC<Props> = ({
  shape,
  dims,
  textureUrl,
  copingUrl,
  recubrimiento,
  impermeabilizacion,
  coronacion,
  escalera,
  compact,
  initialShowWater,
  onCapture,
}) => {
  return (
    <Pool3DUnifiedViewer
      shape={shape}
      dims={dims}
      textureUrl={textureUrl}
      copingUrl={copingUrl}
      recubrimiento={recubrimiento}
      impermeabilizacion={impermeabilizacion}
      coronacion={coronacion}
      escalera={escalera}
      compact={compact}
      initialShowWater={initialShowWater}
      onCapture={onCapture}
    />
  );
};

export default Pool3DViewerFinal;
