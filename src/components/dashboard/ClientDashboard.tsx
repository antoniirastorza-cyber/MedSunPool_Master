import React, { useEffect, useState } from 'react';
import { getClientData, QuoteSummary } from '../../services/dashboardService';
import { FileText, Plus, Phone, Mail, CheckCircle, Clock, Send } from 'lucide-react';
import { Link } from 'react-router-dom';

const ClientDashboard: React.FC = () => {
  const [data, setData] = useState<{ quotes: QuoteSummary[]; salesRep: any } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      const res = await getClientData();
      setData(res);
      setLoading(false);
    };
    fetch();
  }, []);

  if (loading) return <div className="p-8 text-center text-gray-500">Cargando información...</div>;
  if (!data) return null;

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Aprobado':
        return (
          <span className="flex items-center gap-1 text-green-600 bg-green-50 px-3 py-1 rounded-full text-xs font-bold border border-green-100">
            <CheckCircle size={12} /> Aprobado
          </span>
        );
      case 'Enviado':
        return (
          <span className="flex items-center gap-1 text-blue-600 bg-blue-50 px-3 py-1 rounded-full text-xs font-bold border border-blue-100">
            <Send size={12} /> Enviado
          </span>
        );
      default:
        return (
          <span className="flex items-center gap-1 text-orange-600 bg-orange-50 px-3 py-1 rounded-full text-xs font-bold border border-orange-100">
            <Clock size={12} /> En Revisión
          </span>
        );
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header Action */}
      <div className="flex flex-col md:flex-row justify-between items-center bg-navy text-white p-8 rounded-2xl shadow-lg">
        <div className="mb-4 md:mb-0">
          <h2 className="text-2xl font-bold mb-2">Mis Proyectos de Piscina</h2>
          <p className="text-white/80 text-sm">
            Gestiona tus solicitudes y visualiza el estado de tus presupuestos.
          </p>
        </div>
        <Link
          to="/designer"
          className="bg-cyan text-white px-6 py-3 rounded-xl font-bold shadow-md hover:bg-[#138496] transition-colors flex items-center gap-2"
        >
          <Plus size={20} />
          Solicitar Nuevo Presupuesto
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quotes List */}
        <div className="lg:col-span-2 bg-white rounded-[12px] shadow-soft border border-gray-100 overflow-hidden">
          <div className="px-6 py-5 border-b border-gray-100">
            <h3 className="font-bold text-navy">Historial de Solicitudes</h3>
          </div>
          <div className="divide-y divide-gray-100">
            {data.quotes.map(quote => (
              <div
                key={quote.id}
                className="p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-start gap-4">
                  <div className="bg-bgLight p-3 rounded-lg text-navy">
                    <FileText size={24} />
                  </div>
                  <div>
                    <h4 className="font-bold text-navy">{quote.clientName}</h4>
                    <p className="text-xs text-gray-500">
                      ID: {quote.id} • {quote.date}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end">
                  {getStatusBadge(quote.status)}
                  <button className="text-sm text-cyan font-medium hover:underline">
                    Ver Detalles
                  </button>
                </div>
              </div>
            ))}
            {data.quotes.length === 0 && (
              <div className="p-8 text-center text-gray-400">
                No tienes presupuestos activos. ¡Crea uno nuevo arriba!
              </div>
            )}
          </div>
        </div>

        {/* Contact Card */}
        <div className="bg-white rounded-[12px] shadow-soft border border-gray-100 p-6 h-fit">
          <h3 className="font-bold text-navy mb-4 text-sm uppercase tracking-wider">
            Tu Comercial Asignado
          </h3>
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 bg-navy rounded-full flex items-center justify-center text-white font-bold text-lg">
              {data.salesRep.name.charAt(0)}
            </div>
            <div>
              <p className="font-bold text-gray-800">{data.salesRep.name}</p>
              <p className="text-xs text-gray-500">Especialista en Piscinas</p>
            </div>
          </div>

          <div className="space-y-3">
            <a
              href={`mailto:${data.salesRep.email}`}
              className="flex items-center gap-3 p-3 rounded-lg bg-gray-50 text-gray-600 hover:bg-gray-100 transition-colors text-sm"
            >
              <Mail size={18} className="text-cyan" />
              {data.salesRep.email}
            </a>
            <a
              href={`tel:${data.salesRep.phone}`}
              className="flex items-center gap-3 p-3 rounded-lg bg-gray-50 text-gray-600 hover:bg-gray-100 transition-colors text-sm"
            >
              <Phone size={18} className="text-cyan" />
              {data.salesRep.phone}
            </a>
          </div>

          <div className="mt-6 pt-6 border-t border-gray-100 text-center">
            <p className="text-xs text-gray-400 mb-2">¿Necesitas ayuda urgente?</p>
            <Link
              to="/live"
              className="text-navy font-bold text-sm border-b-2 border-cyan hover:text-cyan transition-colors"
            >
              Hablar con Asistente IA
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ClientDashboard;
