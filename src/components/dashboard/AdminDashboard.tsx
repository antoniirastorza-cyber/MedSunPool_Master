import React, { useEffect, useState } from 'react';
import {
  getAdminData,
  DashboardMetric,
  DashboardAlert,
  ActivityLog,
} from '../../services/dashboardService';
import AdminInsights from './AdminInsights';
import {
  FileText,
  DollarSign,
  Users,
  Package,
  UserPlus,
  Percent,
  AlertTriangle,
  CheckCircle,
  Info,
  Plus,
  Settings,
  FileBarChart,
} from 'lucide-react';
import { Link } from 'react-router-dom';

const AdminDashboard: React.FC = () => {
  const [data, setData] = useState<{
    metrics: DashboardMetric[];
    alerts: DashboardAlert[];
    activity: ActivityLog[];
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      const res = await getAdminData();
      setData(res);
      setLoading(false);
    };
    fetch();
  }, []);

  if (loading)
    return <div className="p-8 text-center text-gray-500">Cargando Dashboard Admin...</div>;
  if (!data) return null;

  const getIcon = (key: string) => {
    switch (key) {
      case 'file':
        return <FileText size={20} />;
      case 'euro':
        return <DollarSign size={20} />;
      case 'users':
        return <Users size={20} />;
      case 'box':
        return <Package size={20} />;
      case 'user-plus':
        return <UserPlus size={20} />;
      case 'percent':
        return <Percent size={20} />;
      default:
        return <FileText size={20} />;
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* AI Insights Panel (New) */}
      <AdminInsights />

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {data.metrics.map((metric, idx) => (
          <div
            key={idx}
            className="bg-white p-6 rounded-[12px] shadow-soft border border-gray-100 flex justify-between items-start"
          >
            <div>
              <p className="text-sm text-gray-500 mb-1">{metric.label}</p>
              <h3 className="text-2xl font-bold text-navy">{metric.value}</h3>
              {metric.trend && (
                <span
                  className={`text-xs font-medium flex items-center mt-1 ${metric.trendUp === true ? 'text-green-600' : metric.trendUp === false ? 'text-red-500' : 'text-gray-400'}`}
                >
                  {metric.trend} {metric.trendUp !== undefined && (metric.trendUp ? '↑' : '↓')}
                </span>
              )}
            </div>
            <div className="p-3 bg-bgLight rounded-lg text-cyan">{getIcon(metric.icon || '')}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Alerts Section */}
        <div className="lg:col-span-1 bg-white rounded-[12px] shadow-soft border border-gray-100 p-6">
          <h3 className="text-lg font-bold text-navy mb-4 flex items-center gap-2">
            <AlertTriangle size={20} className="text-orange-500" /> Alertas del Sistema
          </h3>
          <div className="space-y-4">
            {data.alerts.map(alert => (
              <div
                key={alert.id}
                className={`p-3 rounded-lg border-l-4 text-sm ${
                  alert.type === 'critical'
                    ? 'bg-red-50 border-red-500'
                    : alert.type === 'warning'
                      ? 'bg-orange-50 border-orange-500'
                      : 'bg-blue-50 border-blue-500'
                }`}
              >
                <p className="text-gray-800 font-medium">{alert.message}</p>
                <span className="text-xs text-gray-500 mt-1 block">{alert.date}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Activity & Quick Actions */}
        <div className="lg:col-span-2 space-y-6">
          {/* Quick Actions */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Link
              to="/presupuestos"
              className="bg-navy text-white p-4 rounded-xl flex flex-col items-center justify-center gap-2 hover:bg-[#152e4d] transition-colors shadow-sm"
            >
              <Plus size={24} />
              <span className="text-sm font-medium">Nuevo Presupuesto</span>
            </Link>
            <Link
              to="/catalog"
              className="bg-white text-navy border border-gray-200 p-4 rounded-xl flex flex-col items-center justify-center gap-2 hover:border-cyan hover:text-cyan transition-colors shadow-sm"
            >
              <Package size={24} />
              <span className="text-sm font-medium">Gestionar Productos</span>
            </Link>
            <Link
              to="/admin/users"
              className="bg-white text-navy border border-gray-200 p-4 rounded-xl flex flex-col items-center justify-center gap-2 hover:border-cyan hover:text-cyan transition-colors shadow-sm"
            >
              <Users size={24} />
              <span className="text-sm font-medium">Ver Usuarios</span>
            </Link>
            <Link
              to="/admin/reports"
              className="bg-white text-navy border border-gray-200 p-4 rounded-xl flex flex-col items-center justify-center gap-2 hover:border-cyan hover:text-cyan transition-colors shadow-sm"
            >
              <FileBarChart size={24} />
              <span className="text-sm font-medium">Reportes</span>
            </Link>
          </div>

          {/* Recent Activity Table */}
          <div className="bg-white rounded-[12px] shadow-soft border border-gray-100 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h3 className="text-lg font-bold text-navy">Actividad Reciente</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 text-gray-500 uppercase font-medium text-xs">
                  <tr>
                    <th className="px-6 py-3">Usuario</th>
                    <th className="px-6 py-3">Acción</th>
                    <th className="px-6 py-3">Documento</th>
                    <th className="px-6 py-3">Hora</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {data.activity.map(log => (
                    <tr key={log.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 font-medium text-navy">{log.user}</td>
                      <td className="px-6 py-4 text-gray-600">{log.action}</td>
                      <td className="px-6 py-4 text-cyan">{log.target}</td>
                      <td className="px-6 py-4 text-gray-400">{log.date}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
