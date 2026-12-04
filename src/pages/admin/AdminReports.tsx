import { BarChart3, Calendar, Download, FileText, PieChart, TrendingUp, Users } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { exportQuotesToXLSX, exportSummaryPDF } from '../../services/exportService';
import { getQuotes } from '../../services/presupuestosService';
import { PiscinaPersonalizadaPayload } from '../../types';

const AdminReports: React.FC = () => {
  const [quotes, setQuotes] = useState<PiscinaPersonalizadaPayload[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    startDate: '',
    endDate: '',
  });

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        // Pedimos 500 para tener una muestra estadística buena si no se especifica rango
        const data = await getQuotes(500);
        setQuotes(data);
      } catch (e) {
        console.error('Error loading quotes for reports', e);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const filteredQuotes = useMemo(() => {
    return quotes.filter(q => {
      const qDate = q.fecha?.seconds ? new Date(q.fecha.seconds * 1000) : new Date();
      if (filters.startDate && qDate < new Date(filters.startDate)) return false;
      if (filters.endDate) {
        const end = new Date(filters.endDate);
        end.setHours(23, 59, 59, 999);
        if (qDate > end) return false;
      }
      return true;
    });
  }, [quotes, filters]);

  const kpis = useMemo(() => {
    const total = filteredQuotes.length;
    const accepted = filteredQuotes.filter(q => q.estado === 'Aceptado Cliente').length;
    const sent = filteredQuotes.filter(
      q =>
        q.estado === 'Enviado' ||
        q.estado === 'Aceptado Cliente' ||
        q.estado === 'Rechazado Cliente'
    ).length;

    // Total value of accepted quotes
    const totalValueAccepted = filteredQuotes
      .filter(q => q.estado === 'Aceptado Cliente')
      .reduce((sum, q) => sum + (q.costes?.total || 0), 0);

    const acceptanceRate = sent > 0 ? (accepted / sent) * 100 : 0;

    return {
      total,
      accepted,
      sent,
      totalValueAccepted,
      acceptanceRate,
    };
  }, [filteredQuotes]);

  const statusBreakdown = useMemo(() => {
    const counts: Record<string, number> = {};
    filteredQuotes.forEach(q => {
      counts[q.estado] = (counts[q.estado] || 0) + 1;
    });
    return counts;
  }, [filteredQuotes]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-navy"></div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy flex items-center gap-2">
            <BarChart3 className="text-cyan" /> Reportes y Estadísticas
          </h1>
          <p className="text-sm text-gray-500">
            Métricas de rendimiento y exportación de datos agregados.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => exportQuotesToXLSX(filteredQuotes)}
            className="bg-white border border-gray-200 text-navy px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-gray-50 shadow-sm font-bold text-sm"
          >
            <Download size={18} /> Excel
          </button>
          <button
            onClick={() => exportSummaryPDF(filteredQuotes)}
            className="bg-navy text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-[#152e4d] shadow-md font-bold text-sm"
          >
            <FileText size={18} /> PDF Resumen
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-6 rounded-xl shadow-soft border border-gray-100">
        <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4 flex items-center gap-2">
          <Calendar size={16} /> Filtros de Período
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-bold text-gray-500 mb-1">Desde</label>
            <input
              type="date"
              className="w-full p-2 border rounded-lg text-sm"
              value={filters.startDate}
              onChange={e => setFilters({ ...filters, startDate: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-500 mb-1">Hasta</label>
            <input
              type="date"
              className="w-full p-2 border rounded-lg text-sm"
              value={filters.endDate}
              onChange={e => setFilters({ ...filters, endDate: e.target.value })}
            />
          </div>
          <div className="lg:col-span-2 flex items-end">
            <button
              onClick={() => setFilters({ startDate: '', endDate: '' })}
              className="text-xs text-navy font-bold hover:underline mb-2"
            >
              Borrar filtros
            </button>
          </div>
        </div>
      </div>

      {/* KPIs Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-xl shadow-soft border-l-4 border-l-blue-500">
          <div className="flex justify-between items-start mb-2">
            <span className="text-gray-500 text-sm font-medium">Total Presupuestos</span>
            <div className="p-2 bg-blue-50 rounded-lg text-blue-500">
              <FileText size={20} />
            </div>
          </div>
          <div className="text-2xl font-bold text-navy">{kpis.total}</div>
          <div className="text-xs text-gray-400 mt-1">En el período seleccionado</div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-soft border-l-4 border-l-purple-500">
          <div className="flex justify-between items-start mb-2">
            <span className="text-gray-500 text-sm font-medium">Enviados</span>
            <div className="p-2 bg-purple-50 rounded-lg text-purple-500">
              <TrendingUp size={20} />
            </div>
          </div>
          <div className="text-2xl font-bold text-navy">{kpis.sent}</div>
          <div className="text-xs text-gray-400 mt-1">Propuestas presentadas</div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-soft border-l-4 border-l-green-500">
          <div className="flex justify-between items-start mb-2">
            <span className="text-gray-500 text-sm font-medium">Tasa Aceptación</span>
            <div className="p-2 bg-green-50 rounded-lg text-green-500">
              <TrendingUp size={20} />
            </div>
          </div>
          <div className="text-2xl font-bold text-navy">{kpis.acceptanceRate.toFixed(1)}%</div>
          <div className="text-xs text-gray-400 mt-1">
            {kpis.accepted} de {kpis.sent} aceptados
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-soft border-l-4 border-l-cyan">
          <div className="flex justify-between items-start mb-2">
            <span className="text-gray-500 text-sm font-medium">Volumen Aceptado</span>
            <div className="p-2 bg-cyan/10 rounded-lg text-cyan">
              <TrendingUp size={20} />
            </div>
          </div>
          <div className="text-2xl font-bold text-navy">
            {kpis.totalValueAccepted.toLocaleString('es-ES')}€
          </div>
          <div className="text-xs text-gray-400 mt-1">Suma de presupuestos cerrados</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Status Chart-like Table */}
        <div className="bg-white p-6 rounded-xl shadow-soft border border-gray-100">
          <h3 className="font-bold text-navy mb-6 flex items-center gap-2">
            <PieChart size={18} className="text-cyan" /> Desglose por Estado
          </h3>
          <div className="space-y-4">
            {Object.entries(statusBreakdown)
              .sort((a, b) => b[1] - a[1])
              .map(([status, count]) => {
                const percentage = (count / kpis.total) * 100;
                return (
                  <div key={status} className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span className="font-medium text-gray-700">{status}</span>
                      <span className="text-gray-500 font-bold">
                        {count} ({percentage.toFixed(0)}%)
                      </span>
                    </div>
                    <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-cyan rounded-full"
                        style={{ width: `${percentage}%` }}
                      ></div>
                    </div>
                  </div>
                );
              })}
            {Object.keys(statusBreakdown).length === 0 && (
              <p className="text-sm text-gray-400 text-center py-8">
                No hay datos para mostrar con los filtros actuales.
              </p>
            )}
          </div>
        </div>

        {/* Top Reps / Users Info Placeholder */}
        <div className="bg-white p-6 rounded-xl shadow-soft border border-gray-100">
          <h3 className="font-bold text-navy mb-6 flex items-center gap-2">
            <Users size={18} className="text-cyan" /> Actividad Reciente
          </h3>
          <div className="text-sm text-gray-500 italic text-center py-8">
            <p>
              Sección en desarrollo: Aquí se mostrarán los comerciales con mayor tasa de cierre y
              volumen.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminReports;
