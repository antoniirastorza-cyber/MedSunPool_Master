import { PoolDimensions, PoolShapeType } from '../components/scene/types';
import { buildCenteredPoolSvgPath } from './pool3DGeometry';

export const generatePoolPath = (
  shape: PoolShapeType | string,
  dims: Partial<PoolDimensions>
): string => {
  return buildCenteredPoolSvgPath(shape, dims).svgPath;
};
