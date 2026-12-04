import {
  AlertTriangle,
  BarChart3,
  BrainCircuit,
  Download,
  Loader2,
  TrendingUp,
} from 'lucide-react';
import React, { useState } from 'react';
import { generateBusinessInsights } from '../../services/gemini';
import { generateInsightsPDF } from '../../services/pdfService';
import { getQuotes } from '../../services/presupuestosService';
import { getProducts } from '../../services/productosService';
import { BusinessInsights, PiscinaPersonalizadaPayload } from '../../types';

const AdminInsights: React.FC = () => {
  const [insights, setInsights] = useState<BusinessInsights | null>(null);
  const [loading, setLoading] = useState(false);
  const [quotes, setQuotes] = useState<PiscinaPersonalizadaPayload[]>([]);

  const handleGenerate = async () => {
    setLoading(true);
    try {
      const [qData, pData] = await Promise.all([getQuotes(50), getProducts()]);
      setQuotes(qData);

      const result = await generateBusinessInsights(qData, pData);
      setInsights({
        ...result,
        generatedAt: new Date(),
      });
    } catch (e) {
      console.error(e);
      alert('Error generando análisis. Inténtalo más tarde.');
    } finally {
      setLoading(false);
    }
  };

  const handleExport = () => {
    if (insights) generateInsightsPDF(insights);
  };

  return (
    <div className="bg-gradient-to-br from-white to-indigo-50/30 p-6 rounded-[12px] shadow-soft border border-indigo-100 mb-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
        <div>
          <h2 className="text-xl font-bold text-navy flex items-center gap-2">
            <BrainCircuit className="text-purple-600" />
            Panel Estratégico 'Think More'
            <span className="bg-purple-100 text-purple-700 text-[10px] px-2 py-0.5 rounded-full uppercase tracking-wide border border-purple-200">
              Beta AI
            </span>
          </h2>
          <p className="text-sm text-gray-600 mt-1">
            Análisis profundo de precios, predicción de cierre y detección de anomalías usando
            Gemini 2.5 Thinking.
          </p>
        </div>
        <div className="flex gap-2">
          {insights && (
            <button
              onClick={handleExport}
              className="bg-white text-navy border border-gray-200 px-4 py-2 rounded-lg font-medium flex items-center gap-2 hover:bg-gray-50"
            >
              <Download size={18} /> Exportar PDF
            </button>
          )}
          <button
            onClick={handleGenerate}
            disabled={loading}
            className="bg-purple-600 text-white px-6 py-2 rounded-lg font-bold flex items-center gap-2 hover:bg-purple-700 disabled:opacity-70 shadow-md shadow-purple-200"
          >
            {loading ? <Loader2 className="animate-spin" /> : <BarChart3 size={18} />}
            {loading ? 'Analizando Datos...' : 'Generar Insights'}
          </button>
        </div>
      </div>

      {insights ? (
        <div className="animate-fadeIn space-y-6">
          {/* Summary */}
          <div className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm">
            <h3 className="font-bold text-navy mb-2 text-sm uppercase">Resumen Ejecutivo</h3>
            <p className="text-gray-700 text-sm leading-relaxed">{insights.summary}</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* 1. Pricing Optimization */}
            <div className="bg-white p-5 rounded-xl shadow-sm border-t-4 border-green-500">
              <h3 className="font-bold text-navy mb-4 flex items-center gap-2">
                <TrendingUp className="text-green-600" /> Optimización Precios
              </h3>
              <div className="space-y-3">
                {insights.optimizations?.map((opt, i) => (
                  <div key={i} className="p-3 bg-green-50/50 rounded border border-green-100">
                    <div className="flex justify-between items-start mb-1">
                      <span className="font-bold text-sm text-navy">{opt.productCategory}</span>
                      <span
                        className={`text-xs font-bold px-2 py-0.5 rounded ${
                          opt.suggestedAction === 'Increase'
                            ? 'bg-green-200 text-green-800'
                            : opt.suggestedAction === 'Decrease'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-gray-200 text-gray-700'
                        }`}
                      >
                        {opt.suggestedAction === 'Increase'
                          ? 'Subir'
                          : opt.suggestedAction === 'Decrease'
                            ? 'Bajar'
                            : 'Mantener'}
                      </span>
                    </div>
                    <p className="text-xs text-gray-600 mb-1">{opt.reasoning}</p>
                    <div className="text-[10px] text-gray-400 font-medium uppercase">
                      Impacto: {opt.potentialRevenueImpact}
                    </div>
                  </div>
                ))}
                {insights.optimizations?.length === 0 && (
                  <p className="text-gray-400 text-sm">Sin sugerencias de precio.</p>
                )}
              </div>
            </div>

            {/* 2. Predictions */}
            <div className="bg-white p-5 rounded-xl shadow-sm border-t-4 border-blue-500">
              <h3 className="font-bold text-navy mb-4 flex items-center gap-2">
                <BrainCircuit className="text-blue-600" /> Predicción Cierre
              </h3>
              <div className="space-y-3">
                {insights.predictions?.map((pred, i) => (
                  <div key={i} className="p-3 bg-blue-50/50 rounded border border-blue-100">
                    <div className="flex justify-between mb-1">
                      <span className="font-bold text-sm text-navy">
                        ID: {pred.quoteId.substring(0, 6)}
                      </span>
                      <span
                        className={`font-bold text-xs ${pred.closeProbability > 70 ? 'text-green-600' : pred.closeProbability > 40 ? 'text-orange-500' : 'text-red-500'}`}
                      >
                        {pred.closeProbability}% Prob.
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {pred.keyFactors.slice(0, 2).map((f, idx) => (
                        <span
                          key={idx}
                          className="text-[10px] bg-white border px-1.5 py-0.5 rounded text-gray-500"
                        >
                          {f}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
                {insights.predictions?.length === 0 && (
                  <p className="text-gray-400 text-sm">
                    No hay presupuestos pendientes suficientes.
                  </p>
                )}
              </div>
            </div>

            {/* 3. Anomalies */}
            <div className="bg-white p-5 rounded-xl shadow-sm border-t-4 border-red-500">
              <h3 className="font-bold text-navy mb-4 flex items-center gap-2">
                <AlertTriangle className="text-red-600" /> Anomalías Detectadas
              </h3>
              <div className="space-y-3">
                {insights.anomalies?.map((ano, i) => (
                  <div key={i} className="p-3 bg-red-50/50 rounded border border-red-100">
                    <div className="flex justify-between mb-1">
                      <span className="font-bold text-sm text-red-800">{ano.type}</span>
                      <span className="text-[10px] bg-red-200 text-red-800 px-1.5 rounded font-bold">
                        {ano.severity}
                      </span>
                    </div>
                    <p className="text-xs text-gray-700">{ano.description}</p>
                    <div className="mt-1 text-[10px] text-gray-400">Ref: {ano.id}</div>
                  </div>
                ))}
                {insights.anomalies?.length === 0 && (
                  <p className="text-gray-400 text-sm">Todo parece normal.</p>
                )}
              </div>
            </div>
          </div>

          <div className="text-center">
            <p className="text-xs text-gray-400 italic">
              * Este análisis es generado por IA y tiene carácter informativo. No se han modificado
              datos reales.
            </p>
          </div>
        </div>
      ) : (
        <div className="text-center py-8 bg-white/50 rounded-lg border-2 border-dashed border-indigo-100">
          <BrainCircuit size={48} className="mx-auto text-indigo-200 mb-2" />
          <p className="text-gray-500 text-sm">
            Haz clic en 'Generar Insights' para que Gemini analice tus ventas.
          </p>
        </div>
      )}
    </div>
  );
};

export default AdminInsights;
