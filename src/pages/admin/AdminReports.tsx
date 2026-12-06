import { BarChart3, Calendar, Download, FileText, PieChart, TrendingUp, Layers } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { obtenerTodosPresupuestos } from '../../features/presupuestos/services/presupuestosService';
import {
  computeReportingKPIs,
  normalizeQuoteForReporting,
  ReportingQuote,
  reportingQuoteToLegacyPayload,
} from '../../features/presupuestos/utils/kpiHelpers';
import {
  exportQuotesToCSV,
  exportQuotesToXLSX,
  exportSummaryPDF,
} from '../../services/exportService';

const AdminReports: React.FC = () => {
  const [rawQuotes, setRawQuotes] = useState<ReportingQuote[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    startDate: '',
    endDate: '',
  });

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const docs = await obtenerTodosPresupuestos('TODOS');
        setRawQuotes(docs.map(d => normalizeQuoteForReporting(d, d.id)));
      } catch (e) {
        console.error('Error loading quotes for reports', e);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const { filtered: filteredQuotes, kpis } = useMemo(
    () => computeReportingKPIs(rawQuotes, filters),
    [rawQuotes, filters]
  );

  const exportPayloads = useMemo(
    () => filteredQuotes.map(reportingQuoteToLegacyPayload),
    [filteredQuotes]
  );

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
            <BarChart3 className="text-cyan" /> Reportes y Estadísticas (Presupuestos V3)
          </h1>
          <p className="text-sm text-gray-500">
            Métricas en tiempo real sobre presupuestos V3 y registros compatibles.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => exportQuotesToXLSX(exportPayloads)}
            className="bg-white border border-gray-200 text-navy px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-gray-50 shadow-sm font-bold text-sm"
          >
            <Download size={18} /> Excel
          </button>
          <button
            type="button"
            onClick={() => exportQuotesToCSV(exportPayloads)}
            className="bg-white border border-gray-200 text-navy px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-gray-50 shadow-sm font-bold text-sm"
          >
            <Download size={18} /> CSV
          </button>
          <button
            type="button"
            onClick={() => exportSummaryPDF(exportPayloads)}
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
              type="button"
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
          <div className="text-xs text-gray-400 mt-1">
            {kpis.pendientesRevision} en revisión · {kpis.borradores} borradores
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-soft border-l-4 border-l-purple-500">
          <div className="flex justify-between items-start mb-2">
            <span className="text-gray-500 text-sm font-medium">Enviados / Revisión</span>
            <div className="p-2 bg-purple-50 rounded-lg text-purple-500">
              <TrendingUp size={20} />
            </div>
          </div>
          <div className="text-2xl font-bold text-navy">{kpis.enviados}</div>
          <div className="text-xs text-gray-400 mt-1">Propuestas emitidas fuera de borrador</div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-soft border-l-4 border-l-green-500">
          <div className="flex justify-between items-start mb-2">
            <span className="text-gray-500 text-sm font-medium">Tasa Aprobación</span>
            <div className="p-2 bg-green-50 rounded-lg text-green-500">
              <TrendingUp size={20} />
            </div>
          </div>
          <div className="text-2xl font-bold text-navy">{kpis.acceptanceRate.toFixed(1)}%</div>
          <div className="text-xs text-gray-400 mt-1">
            {kpis.aprobados} aprobados de {kpis.enviados} emitidos
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-soft border-l-4 border-l-cyan">
          <div className="flex justify-between items-start mb-2">
            <span className="text-gray-500 text-sm font-medium">Volumen Presupuestado</span>
            <div className="p-2 bg-cyan/10 rounded-lg text-cyan">
              <TrendingUp size={20} />
            </div>
          </div>
          <div className="text-2xl font-bold text-navy">
            {kpis.valorTotalPresupuestado.toLocaleString('es-ES', {
              maximumFractionDigits: 2,
            })}
            €
          </div>
          <div className="text-xs text-gray-400 mt-1">
            Aprobado:{' '}
            {kpis.valorAceptado.toLocaleString('es-ES', { maximumFractionDigits: 2 })} €
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Status Chart-like Table */}
        <div className="bg-white p-6 rounded-xl shadow-soft border border-gray-100">
          <h3 className="font-bold text-navy mb-6 flex items-center gap-2">
            <PieChart size={18} className="text-cyan" /> Desglose por Estado
          </h3>
          <div className="space-y-4">
            {Object.entries(kpis.statusBreakdown)
              .sort((a, b) => b[1] - a[1])
              .map(([status, count]) => {
                const percentage = kpis.total > 0 ? (count / kpis.total) * 100 : 0;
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
            {Object.keys(kpis.statusBreakdown).length === 0 && (
              <p className="text-sm text-gray-400 text-center py-8">
                No hay datos para mostrar con los filtros actuales.
              </p>
            )}
          </div>
        </div>

        {/* Modality & Recent V3 Activity */}
        <div className="bg-white p-6 rounded-xl shadow-soft border border-gray-100 space-y-5">
          <h3 className="font-bold text-navy flex items-center gap-2">
            <Layers size={18} className="text-cyan" /> Modalidades y Actividad Reciente V3
          </h3>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="p-3 bg-blue-50 rounded-lg">
              <div className="text-xl font-bold text-navy">
                {kpis.modoBreakdown.piscinaCompleta}
              </div>
              <div className="text-[11px] font-semibold text-blue-700">Piscina Completa</div>
            </div>
            <div className="p-3 bg-emerald-50 rounded-lg">
              <div className="text-xl font-bold text-navy">
                {kpis.modoBreakdown.productoSuelto}
              </div>
              <div className="text-[11px] font-semibold text-emerald-700">Producto Suelto</div>
            </div>
            <div className="p-3 bg-slate-50 rounded-lg">
              <div className="text-xl font-bold text-navy">
                {kpis.modoBreakdown.personalizada}
              </div>
              <div className="text-[11px] font-semibold text-slate-600">Calc. Rápida</div>
            </div>
          </div>

          <div className="space-y-2 border-t pt-4">
            {filteredQuotes.slice(0, 5).map(q => (
              <div
                key={q.id}
                className="flex justify-between items-center text-xs py-1.5 border-b border-gray-50 last:border-0"
              >
                <div className="min-w-0 pr-2">
                  <span className="font-bold text-navy block truncate">{q.clienteNombre}</span>
                  <span className="text-gray-400">
                    {q.dimensionesLabel} · {q.fechaDate.toLocaleDateString('es-ES')}
                  </span>
                </div>
                <div className="text-right shrink-0">
                  <span className="font-bold text-navy block">
                    {q.total.toLocaleString('es-ES', { minimumFractionDigits: 2 })} €
                  </span>
                  <span className="text-[10px] font-semibold text-cyan">{q.estadoRaw}</span>
                </div>
              </div>
            ))}
            {filteredQuotes.length === 0 && (
              <p className="text-xs text-gray-400 text-center py-4">Sin actividad reciente.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminReports;
