import { Download, Loader2, ShieldCheck } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { getAuditLogs } from '../../services/auditoriaService';
import { AuditLog, UserRole } from '../../types';

const AuditLogPage: React.FC = () => {
  const { currentUser } = useAuth();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const fetchLogs = async () => {
      // setLoading(true); // Initial state is true
      const data = await getAuditLogs(100); // Fetch last 100 by default
      setLogs(data);
      setLoading(false);
    };

    fetchLogs();
  }, []);

  if (currentUser?.role !== UserRole.ADMIN)
    return <div className="p-10 text-center">Acceso Denegado</div>;

  return (
    <div className="max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-navy flex items-center gap-2">
            <ShieldCheck className="text-cyan" /> Auditoría y Logs
          </h1>
          <p className="text-sm text-gray-500">Registro inmutable de actividad del sistema.</p>
        </div>
        <button className="border border-gray-300 px-4 py-2 rounded flex items-center gap-2 hover:bg-gray-50 text-sm font-bold text-navy">
          <Download size={16} /> Exportar CSV
        </button>
      </div>

      <div className="bg-white rounded-[12px] shadow-soft p-6 overflow-hidden">
        <h3 className="font-bold text-navy mb-4 border-b pb-2">Últimos Movimientos</h3>

        {loading ? (
          <div className="text-center py-10">
            <Loader2 className="animate-spin mx-auto" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-gray-500 uppercase">
                <tr>
                  <th className="p-3">Fecha / Hora</th>
                  <th className="p-3">Usuario</th>
                  <th className="p-3">Acción</th>
                  <th className="p-3">Entidad</th>
                  <th className="p-3">Detalles (JSON)</th>
                </tr>
              </thead>
              <tbody className="divide-y font-mono text-xs">
                {logs.map(log => (
                  <tr key={log.id} className="hover:bg-gray-50">
                    <td className="p-3 whitespace-nowrap text-gray-500">
                      {log.fecha?.seconds
                        ? new Date(log.fecha.seconds * 1000).toLocaleString()
                        : 'N/A'}
                    </td>
                    <td className="p-3 font-bold text-navy">{log.userEmail}</td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-0.5 rounded ${
                          log.accion.includes('Eliminar')
                            ? 'bg-red-100 text-red-700'
                            : log.accion.includes('Crear')
                              ? 'bg-green-100 text-green-700'
                              : 'bg-blue-50 text-blue-700'
                        }`}
                      >
                        {log.accion}
                      </span>
                    </td>
                    <td className="p-3 text-gray-600">
                      {log.entidad}{' '}
                      <span className="text-gray-300 text-[10px]">{log.entidadId}</span>
                    </td>
                    <td
                      className="p-3 text-gray-400 truncate max-w-xs"
                      title={JSON.stringify(log.detalles, null, 2)}
                    >
                      {JSON.stringify(log.detalles)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AuditLogPage;
