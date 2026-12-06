import { Download, Loader2, Search, ShieldCheck } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { buildAuditLogsCsv } from '../../features/presupuestos/utils/kpiHelpers';
import { getAuditLogs } from '../../services/auditoriaService';
import { AuditLog, UserRole } from '../../types';

const AuditLogPage: React.FC = () => {
  const { currentUser } = useAuth();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const fetchLogs = async () => {
      const data = await getAuditLogs(100);
      setLogs(data);
      setLoading(false);
    };

    fetchLogs();
  }, []);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return logs;
    return logs.filter(log =>
      [log.userEmail, log.accion, log.entidad, log.entidadId, JSON.stringify(log.detalles || {})]
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }, [logs, searchQuery]);

  const handleExportCsv = () => {
    const csvContent = buildAuditLogsCsv(filteredLogs);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute(
      'download',
      `Auditoria_MedSunPool_${new Date().toISOString().split('T')[0]}.csv`
    );
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (currentUser?.role !== UserRole.ADMIN)
    return <div className="p-10 text-center">Acceso Denegado</div>;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy flex items-center gap-2">
            <ShieldCheck className="text-cyan" /> Auditoría y Logs
          </h1>
          <p className="text-sm text-gray-500">Registro inmutable de actividad del sistema.</p>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          disabled={loading || filteredLogs.length === 0}
          className="border border-gray-300 bg-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-gray-50 text-sm font-bold text-navy shadow-sm disabled:opacity-40"
        >
          <Download size={16} /> Exportar CSV
        </button>
      </div>

      <div className="bg-white rounded-[12px] shadow-soft p-6 overflow-hidden space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b pb-3">
          <h3 className="font-bold text-navy">
            Últimos Movimientos ({filteredLogs.length})
          </h3>
          <div className="relative w-full sm:w-72">
            <Search size={15} className="absolute left-3 top-2.5 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Filtrar por usuario, acción o entidad..."
              className="w-full pl-9 pr-3 py-1.5 border border-gray-200 rounded-lg text-xs"
            />
          </div>
        </div>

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
                {filteredLogs.map(log => (
                  <tr key={log.id} className="hover:bg-gray-50">
                    <td className="p-3 whitespace-nowrap text-gray-500">
                      {log.fecha?.seconds
                        ? new Date(log.fecha.seconds * 1000).toLocaleString('es-ES')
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
