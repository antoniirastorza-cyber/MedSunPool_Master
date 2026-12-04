import React from 'react';
import { usePresupuestos } from '../context/PresupuestosContext';

const BifurcacionSelector: React.FC = () => {
  const { setModoPresupuesto, setStep } = usePresupuestos();

  const handleSelect = (modo: 'producto_suelto' | 'piscina_completa') => {
    setModoPresupuesto(modo);
    if (modo === 'producto_suelto') {
      // Salto directo al Carrito de Componentes (paso 11)
      setStep(11);
    } else {
      // Flujo completo de piscina (paso 2)
      setStep(2);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto">
      <h2 className="text-2xl font-bold text-center text-gray-800 mb-8">
        ¿Qué tipo de presupuesto necesitas?
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Opción 1: Piscina Completa */}
        <button
          onClick={() => handleSelect('piscina_completa')}
          className="group relative flex flex-col items-center p-8 bg-white border-2 border-transparent hover:border-blue-500 rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300"
        >
          <div className="w-24 h-24 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mb-6 text-4xl group-hover:scale-110 transition-transform">
            🏊‍♂️
          </div>
          <h3 className="text-xl font-bold text-gray-800 mb-2">Piscina Nueva / Reforma</h3>
          <p className="text-gray-500 text-center">
            Configura una piscina completa: vaso, escaleras, equipo, materiales y extras.
          </p>
        </button>

        {/* Opción 2: Producto Suelto */}
        <button
          onClick={() => handleSelect('producto_suelto')}
          className="group relative flex flex-col items-center p-8 bg-white border-2 border-transparent hover:border-green-500 rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300"
        >
          <div className="w-24 h-24 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-6 text-4xl group-hover:scale-110 transition-transform">
            📦
          </div>
          <h3 className="text-xl font-bold text-gray-800 mb-2">Producto Suelto</h3>
          <p className="text-gray-500 text-center">
            Añade componentes individuales: bombas, robots, química, sin configurar una piscina.
          </p>
        </button>
      </div>
    </div>
  );
};

export default BifurcacionSelector;
