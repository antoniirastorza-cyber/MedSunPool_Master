import React, { useState } from 'react';
import { usePresupuestos } from '../context/PresupuestosContext';
import { generarPdfPresupuesto } from '../services/presupuestosService';
import { Presupuesto } from '../types/presupuestos';

const DescargarPDF: React.FC = () => {
  const { currentPresupuesto, desglose } = usePresupuestos();
  const [generating, setGenerating] = useState(false);

  const handleDownload = async () => {
    setGenerating(true);
    try {
      await generarPdfPresupuesto(currentPresupuesto as Presupuesto, desglose);
    } catch (error) {
      console.error('Error descargando PDF:', error);
      alert('No se pudo generar el PDF. Revisa la consola para más detalles.');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <button
      onClick={handleDownload}
      disabled={generating}
      className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 border border-red-200 rounded-lg font-bold hover:bg-red-100 transition-colors disabled:opacity-50"
    >
      <span>📄</span> {generating ? 'Generando PDF...' : 'Descargar PDF'}
    </button>
  );
};

export default DescargarPDF;
