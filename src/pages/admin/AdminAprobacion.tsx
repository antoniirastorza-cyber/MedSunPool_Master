import {
  CheckCircle,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Filter,
  Search,
  X,
  XCircle,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import {
  actualizarPresupuesto,
  generarPdfPresupuesto,
  obtenerTodosPresupuestos,
} from '../../features/presupuestos/services/presupuestosService';
import { Presupuesto } from '../../features/presupuestos/types/presupuestos';
import { normalizeQuoteForReporting } from '../../features/presupuestos/utils/kpiHelpers';
import { exportQuotesToCSV, exportQuotesToXLSX } from '../../services/exportService';

type StatusFilter = 'TODOS' | 'EN_REVISION' | 'APROBADO' | 'BORRADOR' | 'RECHAZADO';
type ModeFilter = 'TODOS' | 'piscina_completa' | 'producto_suelto';

const STATUS_BADGES: Record<string, string> = {
  EN_REVISION: 'bg-amber-100 text-amber-800 border-amber-200',
  APROBADO: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  BORRADOR: 'bg-slate-100 text-slate-700 border-slate-200',
  RECHAZADO: 'bg-red-100 text-red-700 border-red-200',
};

const fmt = (n: number) =>
  n.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const AdminAprobacion: React.FC = () => {
  const [presupuestos, setPresupuestos] = useState<Presupuesto[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('TODOS');
  const [modeFilter, setModeFilter] = useState<ModeFilter>('TODOS');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDetail, setSelectedDetail] = useState<Presupuesto | null>(null);
  const [downloadingPdfId, setDownloadingPdfId] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await obtenerTodosPresupuestos('TODOS');
      setPresupuestos(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const normalizedEntries = useMemo(
    () =>
      presupuestos.map(p => ({
        raw: p,
        report: normalizeQuoteForReporting(p, p.id),
      })),
    [presupuestos]
  );

  const counts = useMemo(() => {
    return {
      TODOS: normalizedEntries.length,
      EN_REVISION: normalizedEntries.filter(e => e.report.estadoNormalizado === 'EN_REVISION')
        .length,
      APROBADO: normalizedEntries.filter(e => e.report.estadoNormalizado === 'APROBADO').length,
      BORRADOR: normalizedEntries.filter(e => e.report.estadoNormalizado === 'BORRADOR').length,
      RECHAZADO: normalizedEntries.filter(e => e.report.estadoNormalizado === 'RECHAZADO').length,
    };
  }, [normalizedEntries]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return normalizedEntries.filter(({ raw, report }) => {
      if (statusFilter !== 'TODOS' && report.estadoNormalizado !== statusFilter) {
        return false;
      }
      if (modeFilter !== 'TODOS' && report.modo !== modeFilter) {
        return false;
      }
      if (q) {
        const hay = [
          raw.id || '',
          report.clienteNombre,
          report.clienteEmail || '',
          report.dimensionesLabel,
          report.estadoRaw,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [normalizedEntries, statusFilter, modeFilter, searchQuery]);

  const filteredRaw = useMemo(() => filteredEntries.map(e => e.raw), [filteredEntries]);

  const handleDecision = async (id: string, decision: 'APROBADO' | 'RECHAZADO') => {
    if (!window.confirm(`¿Estás seguro de marcar este presupuesto como ${decision}?`)) return;
    await actualizarPresupuesto(id, { estado: decision });
    if (selectedDetail?.id === id) {
      setSelectedDetail(prev => (prev ? { ...prev, estado: decision } : null));
    }
    await loadData();
  };

  const handleDownloadPdf = async (p: Presupuesto) => {
    const targetId = p.id || 'draft';
    setDownloadingPdfId(targetId);
    try {
      await generarPdfPresupuesto(p);
    } catch (err) {
      console.error('Error generando PDF:', err);
      alert('No se pudo generar el PDF de este presupuesto.');
    } finally {
      setDownloadingPdfId(null);
    }
  };

  const statusTabs: Array<{ id: StatusFilter; label: string }> = [
    { id: 'TODOS', label: 'Todos' },
    { id: 'EN_REVISION', label: 'En Revisión' },
    { id: 'APROBADO', label: 'Aprobados' },
    { id: 'BORRADOR', label: 'Borradores' },
    { id: 'RECHAZADO', label: 'Rechazados' },
  ];

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header + Export Actions */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy flex items-center gap-2">
            <FileText className="text-cyan" /> Gestión de Presupuestos V3
          </h1>
          <p className="text-sm text-gray-500">
            Bandeja unificada con filtros por estado, revisión/aprobación, PDF y exportación
            Excel/CSV.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => exportQuotesToXLSX(filteredRaw)}
            disabled={filteredRaw.length === 0}
            className="bg-emerald-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-emerald-700 font-bold text-sm shadow-sm disabled:opacity-40"
          >
            <FileSpreadsheet size={16} /> Exportar Excel
          </button>
          <button
            type="button"
            onClick={() => exportQuotesToCSV(filteredRaw)}
            disabled={filteredRaw.length === 0}
            className="bg-white border border-gray-300 text-navy px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-gray-50 font-bold text-sm shadow-sm disabled:opacity-40"
          >
            <Download size={16} /> Exportar CSV
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white rounded-xl shadow-soft border border-gray-100 p-4 space-y-4">
        <div className="flex flex-wrap gap-2">
          {statusTabs.map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition ${
                statusFilter === tab.id
                  ? 'bg-navy text-white border-navy'
                  : 'bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100'
              }`}
            >
              {tab.label} ({counts[tab.id]})
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="md:col-span-2 relative">
            <Search size={16} className="absolute left-3 top-2.5 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Buscar por ID, cliente o email..."
              className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-lg text-sm"
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter size={16} className="text-gray-400 shrink-0" />
            <select
              value={modeFilter}
              onChange={e => setModeFilter(e.target.value as ModeFilter)}
              className="w-full py-2 px-3 border border-gray-200 rounded-lg text-sm bg-white"
            >
              <option value="TODOS">Todas las modalidades</option>
              <option value="piscina_completa">Piscina Completa</option>
              <option value="producto_suelto">Producto Suelto</option>
            </select>
          </div>
        </div>
      </div>

      {/* Results List */}
      {loading ? (
        <div className="text-center py-20 text-gray-500">Cargando presupuestos...</div>
      ) : filteredEntries.length === 0 ? (
        <div className="bg-white p-10 rounded-xl shadow-soft text-center text-gray-500 border border-gray-100">
          No hay presupuestos que coincidan con los filtros seleccionados.
        </div>
      ) : (
        <div className="grid gap-4">
          {filteredEntries.map(({ raw: p, report }) => {
            const badgeClass =
              STATUS_BADGES[report.estadoNormalizado] ||
              'bg-blue-100 text-blue-800 border-blue-200';
            const isPendingReview = report.estadoNormalizado === 'EN_REVISION';

            return (
              <div
                key={p.id}
                className="bg-white p-5 rounded-xl shadow-soft border border-gray-100 border-l-4 border-l-cyan flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4"
              >
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-navy text-base">
                      #{p.id?.substring(0, 8).toUpperCase() || 'SIN-ID'}
                    </h3>
                    <span
                      className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${badgeClass}`}
                    >
                      {report.estadoRaw}
                    </span>
                    <span className="text-[11px] font-semibold bg-blue-50 text-blue-700 px-2 py-0.5 rounded">
                      {report.modo === 'producto_suelto'
                        ? 'Producto Suelto'
                        : report.modo === 'piscina_completa'
                          ? 'Piscina Completa'
                          : 'Personalizada'}
                    </span>
                  </div>

                  <p className="text-sm text-gray-700 font-medium">
                    {report.clienteNombre}
                    {report.clienteEmail ? ` · ${report.clienteEmail}` : ''}
                  </p>

                  <div className="text-xs text-gray-500 flex flex-wrap gap-3">
                    <span>Fecha: {report.fechaDate.toLocaleDateString('es-ES')}</span>
                    <span>•</span>
                    <span>{report.dimensionesLabel}</span>
                    <span>•</span>
                    <span className="font-bold text-navy">Total: {fmt(report.total)} €</span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setSelectedDetail(p)}
                    className="px-3.5 py-2 border border-gray-200 rounded-lg hover:bg-gray-50 text-xs font-bold text-navy inline-flex items-center gap-1.5"
                  >
                    <Eye size={14} /> Ver Detalle
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadPdf(p)}
                    disabled={downloadingPdfId === (p.id || 'draft')}
                    className="px-3.5 py-2 bg-red-50 text-red-700 border border-red-200 rounded-lg hover:bg-red-100 text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Download size={14} />
                    {downloadingPdfId === (p.id || 'draft') ? 'PDF...' : 'PDF'}
                  </button>
                  {isPendingReview && p.id && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleDecision(p.id!, 'RECHAZADO')}
                        className="px-3.5 py-2 bg-red-100 text-red-700 rounded-lg text-xs font-bold hover:bg-red-200 inline-flex items-center gap-1"
                      >
                        <XCircle size={14} /> Rechazar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDecision(p.id!, 'APROBADO')}
                        className="px-3.5 py-2 bg-green-600 text-white rounded-lg text-xs font-bold hover:bg-green-700 shadow-sm inline-flex items-center gap-1"
                      >
                        <CheckCircle size={14} /> Aprobar
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Detail Modal */}
      {selectedDetail && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-2xl">
            <div className="flex justify-between items-start border-b pb-3">
              <div>
                <h2 className="text-xl font-bold text-navy">
                  Detalle Presupuesto #{selectedDetail.id?.substring(0, 8).toUpperCase()}
                </h2>
                <p className="text-xs text-gray-500">
                  Cliente:{' '}
                  {selectedDetail.clienteNombre ||
                    (selectedDetail as any).cliente?.nombre ||
                    'Cliente sin nombre'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDetail(null)}
                className="p-1.5 text-gray-400 hover:text-gray-700 rounded-lg hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            {selectedDetail.lineasDetalle && selectedDetail.lineasDetalle.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
                    <tr>
                      <th className="p-2.5 text-left">Concepto</th>
                      <th className="p-2.5 text-right">Cantidad</th>
                      <th className="p-2.5 text-right">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {selectedDetail.lineasDetalle.map((line, i) => (
                      <tr key={`${line.tipo}-${i}`}>
                        <td className="p-2.5 font-medium text-gray-800">{line.concepto}</td>
                        <td className="p-2.5 text-right text-gray-600">
                          {line.cantidad} {line.unidad}
                        </td>
                        <td className="p-2.5 text-right font-bold text-navy">
                          {fmt(line.subtotal)} €
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-sm text-gray-500">
                Ítems registrados: {selectedDetail.items?.length || 0} · Modalidad:{' '}
                {selectedDetail.modo || 'personalizada'}
              </p>
            )}

            <div className="bg-gray-50 p-4 rounded-xl flex flex-wrap justify-between items-center gap-4">
              <div className="text-sm space-y-0.5">
                <div className="text-gray-600">
                  Base Imponible:{' '}
                  <b>
                    {fmt(
                      normalizeQuoteForReporting(selectedDetail, selectedDetail.id).baseImponible
                    )}{' '}
                    €
                  </b>
                </div>
                <div className="text-gray-600">
                  IVA:{' '}
                  <b>{fmt(normalizeQuoteForReporting(selectedDetail, selectedDetail.id).iva)} €</b>
                </div>
                <div className="text-lg font-bold text-navy">
                  TOTAL:{' '}
                  {fmt(normalizeQuoteForReporting(selectedDetail, selectedDetail.id).total)} €
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleDownloadPdf(selectedDetail)}
                  className="px-4 py-2 bg-navy text-white rounded-lg text-sm font-bold hover:bg-[#152e4d] inline-flex items-center gap-2"
                >
                  <Download size={16} /> Descargar PDF
                </button>
                {selectedDetail.id && selectedDetail.estado === 'EN_REVISION' && (
                  <button
                    type="button"
                    onClick={() => handleDecision(selectedDetail.id!, 'APROBADO')}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-bold hover:bg-green-700"
                  >
                    Aprobar
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminAprobacion;
