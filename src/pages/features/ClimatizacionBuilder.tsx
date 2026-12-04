import { ArrowLeft } from 'lucide-react';
import React from 'react';
import { useNavigate } from 'react-router-dom';
import ClimatizacionConfigurador from '../../components/climatizacion/ClimatizacionConfigurador';
import { LineaClimatizacion } from '../../types/climatizacion';

const ClimatizacionBuilder: React.FC = () => {
  const navigate = useNavigate();

  const handleSave = (linea: LineaClimatizacion) => {
    console.log('Guardando línea climatización:', linea);
    // Aquí iría la lógica para guardar en el Presupuesto activo (Context o Service)
    // Por ahora simulamos y volvemos
    alert('Climatización guardada (Simulación). Ver consola para objeto generado.');
    navigate(-1);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header Simple */}
      <div className="bg-white border-b border-gray-200 px-6 py-4 flex items-center gap-4">
        <button
          onClick={() => navigate(-1)}
          className="p-2 hover:bg-gray-100 rounded-full text-gray-500"
        >
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-xl font-bold text-navy">Configurador de Climatización</h1>
      </div>

      <div className="flex-1 p-6">
        <ClimatizacionConfigurador
          volumenInicialM3={48}
          onSave={handleSave}
          onCancel={() => navigate(-1)}
        />
      </div>
    </div>
  );
};

export default ClimatizacionBuilder;
