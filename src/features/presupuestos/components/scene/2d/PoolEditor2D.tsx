import React, { useMemo } from 'react';
import { Stage, Layer, Rect, Group, Path } from 'react-konva';
import { PoolSceneData, PoolObjectState, PoolObjectType } from '../types';
import { generatePoolPath } from '../../../utils/poolShapeGenerators';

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
  const svgPath = generatePoolPath(shape, dimensions);
  
  const SCALE = useMemo(() => {
    const l = dimensions.largo || dimensions.largo_total || dimensions.diametro || dimensions.lado || 10;
    const w = dimensions.ancho || dimensions.ancho_externo || dimensions.diametro || dimensions.lado || 5;
    const maxDim = Math.max(l, w);
    return (Math.min(width, height) * 0.6) / (maxDim || 1);
  }, [width, height, dimensions]);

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
