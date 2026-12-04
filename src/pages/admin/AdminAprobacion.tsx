import React, { useEffect, useState } from 'react';
import {
  actualizarPresupuesto,
  obtenerPresupuestosPorEstado,
} from '../../features/presupuestos/services/presupuestosService';
import { Presupuesto } from '../../features/presupuestos/types/presupuestos';

const AdminAprobacion: React.FC = () => {
  const [presupuestos, setPresupuestos] = useState<Presupuesto[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      const data = await obtenerPresupuestosPorEstado('EN_REVISION');
      setPresupuestos(data);
      setLoading(false);
    };
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    const data = await obtenerPresupuestosPorEstado('EN_REVISION');
    setPresupuestos(data);
    setLoading(false);
  };

  const handleDecision = async (id: string, decision: 'APROBADO' | 'RECHAZADO') => {
    if (!confirm(`¿Estás seguro de marcar como ${decision}?`)) return;

    await actualizarPresupuesto(id, { estado: decision });
    await loadData(); // Reload list
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Panel de Aprobación de Presupuestos</h1>

      {loading ? (
        <div className="text-center py-20">Cargando...</div>
      ) : presupuestos.length === 0 ? (
        <div className="bg-white p-8 rounded-lg shadow text-center text-gray-500">
          No hay presupuestos pendientes de revisión.
        </div>
      ) : (
        <div className="grid gap-6">
          {presupuestos.map(p => (
            <div
              key={p.id}
              className="bg-white p-6 rounded-lg shadow border-l-4 border-yellow-400 flex flex-col md:flex-row justify-between items-center gap-4"
            >
              <div>
                <h3 className="font-bold text-gray-900 text-lg">Presupuesto #{p.id}</h3>
                <p className="text-sm text-gray-500">
                  Cliente ID: {p.clienteId || 'Anónimo'} | {p.fechaCreacion.toLocaleDateString()}
                </p>
                <div className="mt-2 text-sm">
                  <span className="font-medium">Total: {(p.total || 0).toFixed(2)}€</span> •
                  <span className="ml-2 capitalize">
                    {p.modo === 'producto_suelto'
                      ? `Producto Suelto (${p.items?.length || 0} items)`
                      : `${p.piscina?.tipo || 'personalizada'} ${p.piscina?.dimensiones?.largo || 0}x${p.piscina?.dimensiones?.ancho || 0}m`}
                  </span>
                </div>
              </div>

              <div className="flex gap-3">
                <button className="px-4 py-2 border border-gray-300 rounded hover:bg-gray-50 text-sm">
                  Ver Detalle
                </button>
                <button
                  onClick={() => p.id && handleDecision(p.id, 'RECHAZADO')}
                  className="px-4 py-2 bg-red-100 text-red-700 rounded font-bold hover:bg-red-200"
                >
                  Rechazar
                </button>
                <button
                  onClick={() => p.id && handleDecision(p.id, 'APROBADO')}
                  className="px-4 py-2 bg-green-600 text-white rounded font-bold hover:bg-green-700 shadow"
                >
                  Aprobar
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AdminAprobacion;
