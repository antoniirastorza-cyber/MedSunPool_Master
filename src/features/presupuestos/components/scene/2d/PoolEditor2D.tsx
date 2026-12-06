import React, { useMemo } from 'react';
import { Stage, Layer, Rect, Group, Path } from 'react-konva';
import { PoolSceneData, PoolObjectState, PoolObjectType } from '../types';
import { buildCenteredPoolSvgPath } from '../../../utils/pool3DGeometry';

interface PoolEditor2DProps {
  data: PoolSceneData;
  readonly?: boolean;
  width?: number;
  height?: number;
  activeObjectType?: PoolObjectType | null;
  onUpdateElement: (id: string, updates: Partial<PoolObjectState>) => void;
  onSelectElement: (id: string | null) => void;
  selectedElementId: string | null;
}

const PoolEditor2D: React.FC<PoolEditor2DProps> = ({
  data, width = 400, height = 300
}) => {
  const { shape, dimensions } = data;
  const { svgPath, contour } = useMemo(
    () => buildCenteredPoolSvgPath(shape, dimensions),
    [shape, dimensions]
  );

  const SCALE = useMemo(() => {
    const scaleX = (width * 0.72) / Math.max(contour.bounds.width, 0.5);
    const scaleY = (height * 0.72) / Math.max(contour.bounds.height, 0.5);
    return Math.min(scaleX, scaleY);
  }, [width, height, contour.bounds]);

  const centerX = width / 2;
  const centerY = height / 2;

  return (
    <div className='w-full h-full bg-slate-50 overflow-hidden flex items-center justify-center'>
      <Stage width={width} height={height}>
        <Layer>
            <Rect width={width} height={height} fill='#f1f5f9' />
            <Group x={centerX} y={centerY} scaleX={SCALE} scaleY={SCALE}>
                 <Path 
                    data={svgPath}
                    fill='#e0f2fe' 
                    stroke='#0ea5e9' 
                    strokeWidth={2 / SCALE} 
                 />
            </Group>
        </Layer>
        <Layer>
            {data.elements.map((el) => (
                <Group
                    key={el.id}
                    x={centerX + el.position.x * SCALE}
                    y={centerY + el.position.y * SCALE}
                >
                    <Rect
                        width={el.dimensions.width * SCALE}
                        height={el.dimensions.height * SCALE}
                        fill='#94a3b8'
                        offsetX={(el.dimensions.width * SCALE) / 2}
                        offsetY={(el.dimensions.height * SCALE) / 2}
                    />
                </Group>
            ))}
        </Layer>
      </Stage>
    </div>
  );
};

export default PoolEditor2D;
