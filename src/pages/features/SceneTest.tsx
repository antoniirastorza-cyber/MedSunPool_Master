import { useState } from 'react';
import PoolEditor2D from '../../features/presupuestos/components/scene/2d/PoolEditor2D';
import PoolViewer3D from '../../features/presupuestos/components/scene/3d/PoolViewer3D';
import { PoolObjectState, PoolSceneData } from '../../features/presupuestos/components/scene/types';

const INITIAL_DATA: PoolSceneData = {
  shape: 'rectangular',
  dimensions: {
    largo: 8,
    ancho: 4,
    profundidadMin: 1.2,
    profundidadMax: 1.6,
    profundidad_minima: 1.2,
    profundidad_maxima: 1.6,
  },
  coping: { material: 'stone', width: 0.3 },
  coating: { material: 'liner', color: 'blue' },
  elements: [
    {
      id: 'obj-1',
      type: 'stair',
      variantId: 'stair-romana',
      position: { x: 1, y: 1 },
      rotation: 0,
      dimensions: { width: 1.5, height: 1, depth: 1 },
    },
    {
      id: 'obj-2',
      type: 'feature',
      variantId: 'cube-test',
      position: { x: -2, y: -0.5 },
      rotation: 45,
      dimensions: { width: 0.5, height: 0.5, depth: 0.5 },
    },
  ],
};

const SceneTest = () => {
  const [sceneData, setSceneData] = useState<PoolSceneData>(INITIAL_DATA);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const handleUpdateElement = (id: string, updates: Partial<PoolObjectState>) => {
    setSceneData(prev => ({
      ...prev,
      elements: prev.elements.map(el => (el.id === id ? { ...el, ...updates } : el)),
    }));
  };

  return (
    <div className="p-4 h-screen flex flex-col gap-4">
      <h1 className="text-xl font-bold">Prueba de Arquitectura 2D/3D</h1>
      <div className="flex flex-1 gap-4 h-full">
        <div className="flex-1 flex flex-col border p-2 rounded bg-white">
          <h2 className="mb-2 font-semibold">Editor 2D</h2>
          <PoolEditor2D
            data={sceneData}
            onUpdateElement={handleUpdateElement}
            onSelectElement={setSelectedId}
            selectedElementId={selectedId}
          />
        </div>
        <div className="flex-1 flex flex-col border p-2 rounded bg-white">
          <h2 className="mb-2 font-semibold">Visor 3D</h2>
          <PoolViewer3D data={sceneData} />
        </div>
      </div>
    </div>
  );
};
export default SceneTest;
