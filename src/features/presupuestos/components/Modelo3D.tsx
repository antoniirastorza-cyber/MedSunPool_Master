import React from 'react';
import { usePresupuestos } from '../context/PresupuestosContext';

const Modelo3D: React.FC = () => {
  const { currentPresupuesto } = usePresupuestos();
  const dims = currentPresupuesto.piscina?.dimensiones;

  return (
    <div className="w-full h-full bg-gray-900 rounded-xl overflow-hidden relative flex flex-col items-center justify-center text-white">
      {/* Placeholder Gráfico 3D */}
      <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-blue-500 via-gray-900 to-black"></div>

      <div className="z-10 text-center p-8">
        <span className="text-6xl mb-4 block">🧊</span>
        <h3 className="text-2xl font-bold mb-2">Visor 3D Interactivo</h3>
        <p className="text-gray-400 max-w-md mx-auto">
          Aquí se renderizará el modelo Three.js de la piscina de {dims?.largo}x{dims?.ancho}m.
        </p>
        <div className="mt-6 flex justify-center gap-4">
          <button className="px-4 py-2 bg-gray-800 rounded hover:bg-gray-700">⟳ Rotar</button>
          <button className="px-4 py-2 bg-gray-800 rounded hover:bg-gray-700">🔍 Zoom</button>
        </div>
      </div>

      {/* Info Overlay */}
      <div className="absolute bottom-4 left-4 bg-black/50 p-2 rounded text-xs backdrop-blur-sm">
        W: {dims?.ancho}m | L: {dims?.largo}m | D: {dims?.profundidadMedia}m
      </div>
    </div>
  );
};

export default Modelo3D;
