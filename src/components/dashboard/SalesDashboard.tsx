import React, { useEffect, useState } from 'react';
import { getSalesData, DashboardMetric, QuoteSummary } from '../../services/dashboardService';
import { File, UserPlus, Award, Percent, ChevronRight, MoreHorizontal } from 'lucide-react';

const SalesDashboard: React.FC = () => {
  const [data, setData] = useState<{
    target: any;
    metrics: DashboardMetric[];
    recentQuotes: QuoteSummary[];
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      const res = await getSalesData();
      setData(res);
      setLoading(false);
    };
    fetch();
  }, []);

  if (loading)
    return <div className="p-8 text-center text-gray-500">Cargando Dashboard Ventas...</div>;
  if (!data) return null;

  const getIcon = (key: string) => {
    switch (key) {
      case 'file':
        return <File size={24} />;
      case 'percent':
        return <Percent size={24} />;
      case 'user-plus':
        return <UserPlus size={24} />;
      case 'award':
        return <Award size={24} />;
      default:
        return <File size={24} />;
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Sales Target Progress */}
      <div className="bg-white p-6 rounded-[12px] shadow-soft border border-gray-100">
        <div className="flex justify-between items-end mb-2">
          <div>
            <h3 className="text-lg font-bold text-navy">Objetivo Mensual</h3>
            <p className="text-sm text-gray-500">Progreso de ventas cerrado vs. meta</p>
          </div>
          <div className="text-right">
            <span className="text-2xl font-bold text-cyan">
              {data.target.current.toLocaleString()}€
            </span>
            <span className="text-gray-400 text-sm"> / {data.target.goal.toLocaleString()}€</span>
          </div>
        </div>
        <div className="w-full bg-gray-100 rounded-full h-4 overflow-hidden">
          <div
            className="bg-cyan h-full rounded-full transition-all duration-1000 ease-out relative"
            style={{ width: `${data.target.percent}%` }}
          >
            <div className="absolute inset-0 bg-white/20 animate-pulse"></div>
          </div>
        </div>
        <div className="mt-2 text-right text-xs font-medium text-cyan">
          {data.target.percent}% Completado
        </div>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {data.metrics.map((metric, idx) => (
          <div
            key={idx}
            className="bg-white p-6 rounded-[12px] shadow-soft flex items-center gap-4"
          >
            <div className="w-12 h-12 rounded-full bg-navy/5 flex items-center justify-center text-navy">
              {getIcon(metric.icon || '')}
            </div>
            <div>
              <p className="text-sm text-gray-500">{metric.label}</p>
              <div className="flex items-baseline gap-2">
                <h4 className="text-2xl font-bold text-navy">{metric.value}</h4>
                {metric.trend && (
                  <span
                    className={`text-xs font-medium ${metric.trendUp ? 'text-green-500' : 'text-red-500'}`}
                  >
                    {metric.trend}
                  </span>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Recent Quotes Table */}
      <div className="bg-white rounded-[12px] shadow-soft overflow-hidden border border-gray-100">
        <div className="px-6 py-5 border-b border-gray-100 flex justify-between items-center">
          <h3 className="font-bold text-navy">Presupuestos Recientes</h3>
          <button className="text-cyan text-sm font-medium hover:underline flex items-center">
            Ver Todos <ChevronRight size={16} />
          </button>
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
              {data.recentQuotes.map(quote => (
                <tr key={quote.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 font-mono text-gray-600">{quote.id}</td>
                  <td className="px-6 py-4 font-medium text-navy">{quote.clientName}</td>
                  <td className="px-6 py-4 text-gray-500">{quote.date}</td>
                  <td className="px-6 py-4 font-bold text-navy">{quote.total}</td>
                  <td className="px-6 py-4">
                    <span
                      className={`px-2 py-1 rounded text-xs font-medium border ${
                        quote.status === 'Aprobado'
                          ? 'bg-green-50 text-green-600 border-green-100'
                          : quote.status === 'Enviado'
                            ? 'bg-blue-50 text-blue-600 border-blue-100'
                            : 'bg-orange-50 text-orange-600 border-orange-100'
                      }`}
                    >
                      {quote.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button className="text-gray-400 hover:text-navy">
                      <MoreHorizontal size={20} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default SalesDashboard;
