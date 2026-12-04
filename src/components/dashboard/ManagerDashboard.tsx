import React, { useEffect, useState } from 'react';
import { getManagerData, DashboardMetric, QuoteSummary } from '../../services/dashboardService';
import { FileText, AlertCircle, Calculator, CheckCircle, Eye, PenTool } from 'lucide-react';

const ManagerDashboard: React.FC = () => {
  const [data, setData] = useState<{
    metrics: DashboardMetric[];
    pendingQuotes: QuoteSummary[];
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      const res = await getManagerData();
      setData(res);
      setLoading(false);
    };
    fetch();
  }, []);

  if (loading)
    return <div className="p-8 text-center text-gray-500">Cargando Dashboard Manager...</div>;
  if (!data) return null;

  const getIcon = (iconName: string) => {
    switch (iconName) {
      case 'file-text':
        return <FileText size={24} />;
      case 'alert-circle':
        return <AlertCircle size={24} />;
      case 'calculator':
        return <Calculator size={24} />;
      case 'check-circle':
        return <CheckCircle size={24} />;
      default:
        return <FileText size={24} />;
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {data.metrics.map((metric, idx) => (
          <div
            key={idx}
            className="bg-white p-6 rounded-[12px] shadow-soft border-l-4 border-transparent hover:border-cyan transition-all"
          >
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm text-gray-500 font-medium mb-1">{metric.label}</p>
                <h3
                  className={`text-3xl font-bold ${
                    metric.color === 'orange'
                      ? 'text-orange-500'
                      : metric.color === 'green'
                        ? 'text-green-600'
                        : 'text-navy'
                  }`}
                >
                  {metric.value}
                </h3>
              </div>
              <div
                className={`p-2 rounded-lg ${
                  metric.color === 'orange'
                    ? 'bg-orange-50 text-orange-500'
                    : metric.color === 'green'
                      ? 'bg-green-50 text-green-600'
                      : 'bg-bgLight text-cyan'
                }`}
              >
                {getIcon(metric.icon || '')}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Pending Review Table */}
      <div className="bg-white rounded-[12px] shadow-soft overflow-hidden">
        <div className="px-6 py-5 border-b border-gray-100 flex justify-between items-center">
          <h3 className="text-lg font-bold text-navy flex items-center gap-2">
            <AlertCircle className="text-orange-500" size={20} />
            Presupuestos Pendientes de Revisión Técnica
          </h3>
          <span className="bg-orange-100 text-orange-700 text-xs font-bold px-2 py-1 rounded-full">
            {data.pendingQuotes.length} Pendientes
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-gray-50 text-gray-500 uppercase font-medium text-xs">
              <tr>
                <th className="px-6 py-3">ID</th>
                <th className="px-6 py-3">Cliente</th>
                <th className="px-6 py-3">Fecha</th>
                <th className="px-6 py-3">Total</th>
                <th className="px-6 py-3">Estado</th>
                <th className="px-6 py-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data.pendingQuotes.map(quote => (
                <tr key={quote.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 font-mono text-gray-600">{quote.id}</td>
                  <td className="px-6 py-4 font-medium text-navy">{quote.clientName}</td>
                  <td className="px-6 py-4 text-gray-500">{quote.date}</td>
                  <td className="px-6 py-4 font-bold text-navy">{quote.total}</td>
                  <td className="px-6 py-4">
                    <span className="bg-orange-50 text-orange-600 border border-orange-100 px-2 py-1 rounded text-xs font-medium">
                      {quote.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button className="bg-navy text-white text-xs font-medium px-3 py-2 rounded-lg hover:bg-[#152e4d] transition-colors inline-flex items-center gap-1">
                      <PenTool size={12} /> Revisar Cálculos
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {data.pendingQuotes.length === 0 && (
            <div className="p-8 text-center text-gray-400">
              No hay presupuestos pendientes de revisión.
            </div>
          )}
        </div>
      </div>

      {/* Technical Alerts Stub */}
      <div className="bg-blue-50 border border-blue-100 p-4 rounded-lg flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-blue-100 p-2 rounded-full text-blue-600">
            <Eye size={20} />
          </div>
          <div>
            <h4 className="text-blue-900 font-medium">Actualización Técnica Requerida</h4>
            <p className="text-blue-700 text-sm">
              El catálogo de bombas AstralPool tiene nuevos precios base para 2025.
            </p>
          </div>
        </div>
        <button className="text-blue-600 text-sm font-medium hover:underline">Ver Detalles</button>
      </div>
    </div>
  );
};

export default ManagerDashboard;
