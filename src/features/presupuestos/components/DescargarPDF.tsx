import React from 'react';
import { usePresupuestos } from '../context/PresupuestosContext'; // Asumimos que podemos acceder al presupuesto para pasarlo
import { generarPdfPresupuesto } from '../services/presupuestosService';
import { Presupuesto } from '../types/presupuestos';

const DescargarPDF: React.FC = () => {
  const { currentPresupuesto } = usePresupuestos();

  const handleDownload = () => {
    // Necesitamos asegurar que es un Presupuesto completo o hacer casting seguro
    generarPdfPresupuesto(currentPresupuesto as Presupuesto);
  };

  return (
    <button
      onClick={handleDownload}
      className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 border border-red-200 rounded-lg font-bold hover:bg-red-100 transition-colors"
    >
      <span>📄</span> Descargar PDF
    </button>
  );
};

export default DescargarPDF;
