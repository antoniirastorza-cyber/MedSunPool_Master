import {
  AlertTriangle,
  ArrowLeft,
  BadgePercent,
  CheckCircle,
  ChevronRight,
  Clock,
  Download,
  Edit,
  FileText,
  History,
  Info,
  Send,
  XCircle,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import FilterPanel from '../../components/search/FilterPanel';
import { useAuth } from '../../contexts/AuthContext';
import { filterQuotes } from '../../services/busquedaService';
import { catalogService } from '../../services/catalogService';
import { getConfig, getMetodosPago } from '../../services/configuracionService';
import {
  exportQuotesToCSV,
  exportQuotesToXLSX,
  exportSummaryPDF,
} from '../../services/exportService';
import { crearEventoHistorial } from '../../services/historialPresupuestosService';
import { generateQuotePDF } from '../../services/pdfService';
import { getQuotes, saveCustomQuote } from '../../services/presupuestosService';
import {
  ConfiguracionGeneral,
  DiscountLog,
  MetodoPago,
  PiscinaPersonalizadaPayload,
  SearchFilters,
  TipoEventoPresupuesto,
  UnifiedCatalogItem,
  UserRole,
} from '../../types';

const QuoteManager: React.FC = () => {
  // --- UI Helpers for Audit History ---
  const getEventIcon = (tipo: TipoEventoPresupuesto | string) => {
    switch (tipo) {
      case 'CREACION':
        return FileText;
      case 'CAMBIO_ESTADO':
        return Info;
      case 'SOLICITUD_DESCUENTO':
        return BadgePercent;
      case 'APROBACION_DESCUENTO':
        return CheckCircle;
      case 'RECHAZO_DESCUENTO':
        return XCircle;
      case 'ACTUALIZACION_DATOS':
        return Edit;
      case 'ENVIO_CLIENTE':
        return Send;
      default:
        return History;
    }
  };

  const getEventColor = (tipo: TipoEventoPresupuesto | string) => {
    switch (tipo) {
      case 'CREACION':
        return 'bg-blue-500';
      case 'CAMBIO_ESTADO':
        return 'bg-navy';
      case 'SOLICITUD_DESCUENTO':
        return 'bg-orange-500';
      case 'APROBACION_DESCUENTO':
        return 'bg-green-600';
      case 'RECHAZO_DESCUENTO':
        return 'bg-red-600';
      case 'ACTUALIZACION_DATOS':
        return 'bg-cyan';
      case 'ENVIO_CLIENTE':
        return 'bg-purple-600';
      default:
        return 'bg-gray-500';
    }
  };

  const { currentUser } = useAuth();
  const isAdmin = currentUser?.role === UserRole.ADMIN;
  const isSales = currentUser?.role === UserRole.VENDEDOR;

  const [quotes, setQuotes] = useState<PiscinaPersonalizadaPayload[]>([]);
  // Derived state with useMemo instead of effect to avoid sync setState warning
  // const [filteredQuotes, setFilteredQuotes] = useState<PiscinaPersonalizadaPayload[]>([]);
  const [selectedQuote, setSelectedQuote] = useState<PiscinaPersonalizadaPayload | null>(null);
  const [loading, setLoading] = useState(true);

  // Advanced Filters State
  const [filters, setFilters] = useState<SearchFilters>({});

  // Dependencies
  const [catalogItems, setCatalogItems] = useState<UnifiedCatalogItem[]>([]);
  const [config, setConfig] = useState<ConfiguracionGeneral | null>(null);
  const [metodosPago, setMetodosPago] = useState<MetodoPago[]>([]);

  // Discount Modal State
  const [isDiscountModalOpen, setIsDiscountModalOpen] = useState(false);
  const [discountForm, setDiscountForm] = useState({
    type: '%' as '%' | '€',
    value: 0,
    reason: '',
  });

  // Export State
  const [isExportDropdownOpen, setIsExportDropdownOpen] = useState(false);

  /* Safe date fallback */
  const fallbackDate = new Date();

  const loadData = async () => {
    // setLoading(true); // Initial state is true, avoid sync render
    // Increased limit to fetch more data for client-side filtering
    const [qData, items, cData, mpData] = await Promise.all([
      getQuotes(100),
      catalogService.getUnifiedCatalog(),
      getConfig(),
      getMetodosPago().catch(() => []),
    ]);
    setQuotes(qData);
    // setFilteredQuotes(qData); // No need, derived
    setCatalogItems(items);
    setConfig(cData);
    setMetodosPago(mpData);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredQuotes = React.useMemo(() => {
    return filterQuotes(quotes, filters);
  }, [quotes, filters]);

  // --- Status Handlers (Existing logic) ---
  const handleUpdateStatus = async (status: any) => {
    if (!selectedQuote) return;
    try {
      const oldStatus = selectedQuote.estado;

      const statusEvent = crearEventoHistorial(
        {
          tipo: 'CAMBIO_ESTADO',
          descripcion: `Estado cambiado de ${oldStatus} a ${status}`,
          metadata: {
            estadoAnterior: oldStatus,
            estadoNuevo: status,
          },
        },
        currentUser?.uid || 'unknown',
        currentUser?.nombreMostrado || 'Usuario'
      );

      const updated = {
        ...selectedQuote,
        estado: status,
        historial: [...(selectedQuote.historial || []), statusEvent],
      };
      await saveCustomQuote(updated);
      setSelectedQuote(updated);
      loadData();
    } catch (e) {
      alert('Error actualizando estado');
    }
  };

  // --- Discount Handlers (Existing logic) ---
  const handleOpenDiscountModal = () => {
    setDiscountForm({ type: '%', value: 0, reason: '' });
    setIsDiscountModalOpen(true);
  };

  const handleRequestDiscount = async () => {
    if (!selectedQuote || !discountForm.value || !discountForm.reason)
      return alert('Complete todos los campos');

    const newLog: DiscountLog = {
      fecha: new Date(),
      usuarioId: currentUser?.uid || 'unknown',
      usuarioNombre: currentUser?.nombreMostrado || 'Usuario',
      accion: 'Solicitado',
      valor: discountForm.value,
      tipo: discountForm.type,
      motivo: discountForm.reason,
    };

    const discountReqEvent = crearEventoHistorial(
      {
        tipo: 'SOLICITUD_DESCUENTO',
        descripcion: `Solicitud de descuento: ${discountForm.value}${discountForm.type}`,
        metadata: {
          valorDescuento: discountForm.value,
          tipoDescuento: discountForm.type,
          motivo: discountForm.reason,
        },
      },
      currentUser?.uid || 'unknown',
      currentUser?.nombreMostrado || 'Usuario'
    );

    const updated: PiscinaPersonalizadaPayload = {
      ...selectedQuote,
      descuentoSolicitado: {
        valor: discountForm.value,
        tipo: discountForm.type,
        motivo: discountForm.reason,
        usuarioId: currentUser?.uid || '',
        usuarioNombre: currentUser?.nombreMostrado,
        fecha: new Date(),
      },
      historialDescuentos: [...(selectedQuote.historialDescuentos || []), newLog],
      historial: [...(selectedQuote.historial || []), discountReqEvent],
    };

    await saveCustomQuote(updated);
    setSelectedQuote(updated);
    setIsDiscountModalOpen(false);
    // TODO: Integrate with notifyEvent for discount requests
    alert('Solicitud enviada a administración.');
    loadData();
  };

  const handleResolveDiscount = async (approved: boolean) => {
    if (!selectedQuote || !selectedQuote.descuentoSolicitado) return;
    const requested = selectedQuote.descuentoSolicitado;
    let newLog: DiscountLog;
    let updatedQuote: PiscinaPersonalizadaPayload;

    const resolveEvent = crearEventoHistorial(
      {
        tipo: approved ? 'APROBACION_DESCUENTO' : 'RECHAZO_DESCUENTO',
        descripcion: approved
          ? `Descuento aprobado: ${requested.valor}${requested.tipo}`
          : `Descuento rechazado`,
        metadata: {
          valorDescuento: requested.valor,
          tipoDescuento: requested.tipo,
          motivo: approved ? requested.motivo : 'Rechazado por administración',
        },
      },
      currentUser?.uid || 'admin',
      currentUser?.nombreMostrado || 'Admin'
    );

    if (approved) {
      newLog = {
        fecha: new Date(),
        usuarioId: currentUser?.uid || 'admin',
        usuarioNombre: currentUser?.nombreMostrado || 'Admin',
        accion: 'Aprobado',
        valor: requested.valor,
        tipo: requested.tipo,
        motivo: requested.motivo,
      };
      updatedQuote = {
        ...selectedQuote,
        descuentoSolicitado: undefined,
        descuentoAprobado: {
          valor: requested.valor,
          tipo: requested.tipo,
          aprobadoPor: currentUser?.uid || 'admin',
          fecha: new Date(),
          motivo: requested.motivo,
        },
        historialDescuentos: [...(selectedQuote.historialDescuentos || []), newLog],
        historial: [...(selectedQuote.historial || []), resolveEvent],
      };
    } else {
      newLog = {
        fecha: new Date(),
        usuarioId: currentUser?.uid || 'admin',
        usuarioNombre: currentUser?.nombreMostrado || 'Admin',
        accion: 'Rechazado',
        valor: requested.valor,
        tipo: requested.tipo,
        motivo: 'Rechazado por administración',
      };
      updatedQuote = {
        ...selectedQuote,
        descuentoSolicitado: undefined,
        historialDescuentos: [...(selectedQuote.historialDescuentos || []), newLog],
        historial: [...(selectedQuote.historial || []), resolveEvent],
      };
    }

    await saveCustomQuote(updatedQuote);
    setSelectedQuote(updatedQuote);
    loadData();
  };

  const handleEditPendingDiscount = async (newValue: number) => {
    if (!selectedQuote || !selectedQuote.descuentoSolicitado) return;
    const updated = {
      ...selectedQuote,
      descuentoSolicitado: { ...selectedQuote.descuentoSolicitado, valor: newValue },
    };
    setSelectedQuote(updated);
  };

  const handleDownloadPDF = async () => {
    if (selectedQuote && config) {
      generateQuotePDF(selectedQuote, config, catalogItems, metodosPago);
    }
  };

  if (selectedQuote) {
    // (Keeping Detail View Code same as before mostly)
    const maxDiscount = config?.maxDescuento || 5;
    const discountVal = selectedQuote.descuentoAprobado
      ? selectedQuote.descuentoAprobado.tipo === '%'
        ? selectedQuote.costes.totalNeto * (selectedQuote.descuentoAprobado.valor / 100)
        : selectedQuote.descuentoAprobado.valor
      : 0;

    return (
      <div className="max-w-6xl mx-auto">
        <button
          onClick={() => setSelectedQuote(null)}
          className="mb-4 flex items-center gap-2 text-gray-500 hover:text-navy"
        >
          <ArrowLeft size={16} /> Volver al listado
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-[12px] shadow-soft p-6">
            <div className="flex justify-between items-start mb-6 border-b pb-6">
              <div>
                <h1 className="text-2xl font-bold text-navy">{selectedQuote.clienteNombre}</h1>
                <p className="text-gray-500 text-sm">
                  ID: {selectedQuote.id} •{' '}
                  {new Date(
                    selectedQuote.fecha?.seconds * 1000 || fallbackDate.getTime()
                  ).toLocaleDateString()}
                </p>
                <div className="mt-2 inline-flex px-3 py-1 rounded-full text-xs font-bold bg-gray-100 text-gray-600 border border-gray-200">
                  {selectedQuote.estado}
                </div>
              </div>
              <button
                onClick={handleDownloadPDF}
                className="bg-navy text-white px-4 py-2 rounded flex items-center gap-2 hover:bg-[#152e4d] shadow-md"
              >
                <Download size={18} /> PDF
              </button>
            </div>

            <div className="bg-gray-50 p-4 rounded-lg mb-6 flex flex-wrap gap-2 items-center">
              {isAdmin && selectedQuote.estado === 'Pendiente' && (
                <>
                  <button
                    onClick={() => handleUpdateStatus('Aprobado')}
                    className="bg-green-600 text-white px-3 py-1.5 rounded text-sm font-bold flex gap-1 hover:bg-green-700"
                  >
                    <CheckCircle size={16} /> Aprobar
                  </button>
                  <button
                    onClick={() => handleUpdateStatus('Rechazado')}
                    className="bg-red-600 text-white px-3 py-1.5 rounded text-sm font-bold flex gap-1 hover:bg-red-700"
                  >
                    <XCircle size={16} /> Rechazar
                  </button>
                </>
              )}
              {(isAdmin || isSales) && (
                <>
                  {selectedQuote.estado === 'Aprobado' && (
                    <button
                      onClick={() => handleUpdateStatus('Enviado')}
                      className="bg-blue-600 text-white px-3 py-1.5 rounded text-sm font-bold flex gap-1 hover:bg-blue-700"
                    >
                      <Send size={16} /> Enviado
                    </button>
                  )}
                  {selectedQuote.estado === 'Enviado' && (
                    <>
                      <button
                        onClick={() => handleUpdateStatus('Aceptado Cliente')}
                        className="bg-green-600 text-white px-3 py-1.5 rounded text-sm font-bold flex gap-1 hover:bg-green-700"
                      >
                        <CheckCircle size={16} /> Aceptado
                      </button>
                      <button
                        onClick={() => handleUpdateStatus('Rechazado Cliente')}
                        className="bg-red-600 text-white px-3 py-1.5 rounded text-sm font-bold flex gap-1 hover:bg-red-700"
                      >
                        <XCircle size={16} /> Rechazado
                      </button>
                    </>
                  )}
                </>
              )}
              <div className="flex-1"></div>
              {!selectedQuote.descuentoAprobado && !selectedQuote.descuentoSolicitado && (
                <button
                  onClick={handleOpenDiscountModal}
                  className="bg-orange-500 text-white px-3 py-1.5 rounded text-sm font-bold flex gap-1 hover:bg-orange-600 shadow-sm"
                >
                  <BadgePercent size={16} /> Solicitar Descuento
                </button>
              )}
            </div>

            {isAdmin && selectedQuote.descuentoSolicitado && (
              <div className="bg-orange-50 border border-orange-200 rounded-lg p-4 mb-6 animate-fadeIn">
                <h3 className="text-orange-800 font-bold flex items-center gap-2 mb-2">
                  <AlertTriangle size={18} /> Solicitud de Descuento Pendiente
                </h3>
                <div className="flex flex-col md:flex-row justify-between items-center gap-4 bg-white p-3 rounded border border-orange-100">
                  <div className="text-sm">
                    <p>
                      <span className="font-bold text-navy">Solicitado por:</span>{' '}
                      {selectedQuote.descuentoSolicitado.usuarioNombre || 'Comercial'}
                    </p>
                    <p>
                      <span className="font-bold text-navy">Motivo:</span>{' '}
                      {selectedQuote.descuentoSolicitado.motivo}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="font-bold">Valor:</span>
                      <input
                        type="number"
                        value={selectedQuote.descuentoSolicitado.valor}
                        onChange={e => handleEditPendingDiscount(parseFloat(e.target.value))}
                        className="w-20 p-1 border rounded text-center font-bold"
                      />
                      <span className="font-bold">{selectedQuote.descuentoSolicitado.tipo}</span>
                      {selectedQuote.descuentoSolicitado.tipo === '%' &&
                        selectedQuote.descuentoSolicitado.valor > maxDiscount && (
                          <span className="text-xs text-red-500 font-bold ml-2">
                            (Excede límite {maxDiscount}%)
                          </span>
                        )}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleResolveDiscount(true)}
                      className="bg-green-600 text-white px-4 py-2 rounded font-bold text-sm hover:bg-green-700"
                    >
                      Aprobar
                    </button>
                    <button
                      onClick={() => handleResolveDiscount(false)}
                      className="bg-red-500 text-white px-4 py-2 rounded font-bold text-sm hover:bg-red-600"
                    >
                      Rechazar
                    </button>
                  </div>
                </div>
              </div>
            )}

            {isSales && selectedQuote.descuentoSolicitado && (
              <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-lg mb-6 text-sm text-yellow-800 flex items-center gap-2">
                <Clock size={18} />
                <span>
                  Descuento del{' '}
                  <b>
                    {selectedQuote.descuentoSolicitado.valor}
                    {selectedQuote.descuentoSolicitado.tipo}
                  </b>{' '}
                  solicitado. Pendiente de aprobación.
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div>
                <h3 className="font-bold text-navy mb-2 border-b pb-1">Detalles Técnicos</h3>
                <ul className="space-y-2 text-sm text-gray-700 mt-2">
                  <li>
                    <span className="font-bold">Dimensiones:</span> {selectedQuote.largo}x
                    {selectedQuote.ancho}m ({selectedQuote.volumen} m³)
                  </li>
                  <li>
                    <span className="font-bold">Calidad:</span> {selectedQuote.calidad}
                  </li>
                  <li>
                    <span className="font-bold">Sup. Vaso:</span> {selectedQuote.superficie} m²
                  </li>
                </ul>
                <div className="mt-4 text-sm bg-gray-50 p-3 rounded border">
                  <span className="font-bold text-navy block mb-1">Comentarios Internos:</span>
                  {selectedQuote.comentarios || 'Sin comentarios'}
                </div>
              </div>

              <div className="bg-gray-50 p-6 rounded-xl border border-gray-200">
                <h3 className="font-bold text-navy mb-4">Resumen Económico</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>Subtotal Neto</span>{' '}
                    <span>{selectedQuote.costes.totalNeto.toFixed(2)} €</span>
                  </div>
                  {selectedQuote.descuentoAprobado && (
                    <div className="flex justify-between text-red-600 font-medium bg-red-50 px-2 py-1 rounded">
                      <span>
                        Descuento Aplicado ({selectedQuote.descuentoAprobado.valor}
                        {selectedQuote.descuentoAprobado.tipo})
                      </span>
                      <span>- {discountVal.toFixed(2)} €</span>
                    </div>
                  )}
                  <div className="flex justify-between text-gray-500">
                    <span>IVA ({config?.iva}%)</span>{' '}
                    <span>
                      {(
                        (selectedQuote.costes.totalNeto - discountVal) *
                        ((config?.iva || 21) / 100)
                      ).toFixed(2)}{' '}
                      €
                    </span>
                  </div>
                  <div className="border-t border-gray-300 pt-3 mt-2 flex justify-between font-bold text-xl text-navy">
                    <span>TOTAL</span>
                    <span>
                      {(
                        (selectedQuote.costes.totalNeto - discountVal) *
                        (1 + (config?.iva || 21) / 100)
                      ).toFixed(2)}{' '}
                      €
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-1">
            <div className="bg-white rounded-[12px] shadow-soft p-6 sticky top-24">
              <h3 className="font-bold text-navy mb-4 flex items-center gap-2">
                <History size={18} /> Historial de Auditoría
              </h3>
              <div className="space-y-4 relative before:absolute before:inset-0 before:ml-2.5 before:-translate-x-px before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-gray-200 before:to-transparent">
                {/* Renderizar nuevo historial si existe */}
                {selectedQuote.historial && selectedQuote.historial.length > 0
                  ? [...selectedQuote.historial]
                      .sort((a, b) => b.fecha?.seconds - a.fecha?.seconds)
                      .map((event, i) => {
                        const Icon = getEventIcon(event.tipo);
                        return (
                          <div
                            key={event.id || i}
                            className="relative flex items-center justify-between md:justify-normal group is-active"
                          >
                            <div
                              className={`flex items-center justify-center w-6 h-6 rounded-full border border-white ${getEventColor(event.tipo)} text-white shadow shrink-0 z-10`}
                            >
                              <Icon size={12} />
                            </div>
                            <div className="w-[calc(100%-2rem)] ml-4 p-3 rounded border border-gray-100 bg-gray-50 shadow-sm">
                              <div className="flex items-center justify-between space-x-2 mb-1">
                                <span className="font-bold text-navy text-[10px] uppercase">
                                  {event.tipo.replace('_', ' ')}
                                </span>
                                <time className="font-mono text-[9px] text-gray-500">
                                  {event.fecha?.seconds
                                    ? new Date(event.fecha.seconds * 1000).toLocaleString()
                                    : 'Reciente'}
                                </time>
                              </div>
                              <p className="text-xs text-gray-700 font-medium">
                                {event.descripcion}
                              </p>
                              <div className="text-[10px] text-gray-500 mt-1">
                                Por: <span className="font-bold">{event.usuarioNombre}</span>
                              </div>
                              {event.metadata?.motivo && (
                                <div className="text-[10px] text-orange-600 italic mt-1 bg-white p-1 rounded border border-orange-50">
                                  "{event.metadata.motivo}"
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })
                  : /* Fallback a historial de descuentos antiguo */
                    selectedQuote.historialDescuentos?.map((log, i) => (
                      <div
                        key={i}
                        className="relative flex items-center justify-between md:justify-normal group is-active"
                      >
                        <div className="flex items-center justify-center w-6 h-6 rounded-full border border-white bg-gray-100 group-[.is-active]:bg-cyan text-white shadow shrink-0 z-10">
                          {log.accion === 'Solicitado' ? (
                            <BadgePercent size={12} />
                          ) : log.accion === 'Aprobado' ? (
                            <CheckCircle size={12} />
                          ) : (
                            <XCircle size={12} />
                          )}
                        </div>
                        <div className="w-[calc(100%-2rem)] ml-4 p-3 rounded border border-gray-100 bg-gray-50 shadow-sm">
                          <div className="flex items-center justify-between space-x-2 mb-1">
                            <span className="font-bold text-navy text-xs">{log.accion}</span>
                            <time className="font-mono text-[10px] text-gray-500">
                              {log.fecha?.seconds
                                ? new Date(log.fecha.seconds * 1000).toLocaleDateString()
                                : 'Reciente'}
                            </time>
                          </div>
                          <div className="text-xs text-gray-700">
                            <span className="font-bold">
                              {log.valor}
                              {log.tipo}
                            </span>{' '}
                            - {log.usuarioNombre}
                          </div>
                          <div className="text-[10px] text-gray-500 italic mt-1">
                            "{log.motivo}"
                          </div>
                        </div>
                      </div>
                    ))}
                {(!selectedQuote.historial || selectedQuote.historial.length === 0) &&
                  (!selectedQuote.historialDescuentos ||
                    selectedQuote.historialDescuentos.length === 0) && (
                    <p className="text-xs text-gray-400 text-center pl-6">
                      Sin actividad registrada.
                    </p>
                  )}
              </div>
            </div>
          </div>
        </div>

        {isDiscountModalOpen && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-md rounded-xl shadow-2xl p-6">
              <h3 className="text-lg font-bold text-navy mb-4 flex items-center gap-2">
                <BadgePercent className="text-orange-500" /> Solicitar Descuento
              </h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-bold mb-1">Tipo de Descuento</label>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setDiscountForm({ ...discountForm, type: '%' })}
                      className={`flex-1 py-2 rounded border font-bold ${discountForm.type === '%' ? 'bg-navy text-white border-navy' : 'bg-white text-gray-600'}`}
                    >
                      Porcentaje (%)
                    </button>
                    <button
                      onClick={() => setDiscountForm({ ...discountForm, type: '€' })}
                      className={`flex-1 py-2 rounded border font-bold ${discountForm.type === '€' ? 'bg-navy text-white border-navy' : 'bg-white text-gray-600'}`}
                    >
                      Importe Fijo (€)
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-bold mb-1">Valor</label>
                  <input
                    type="number"
                    value={discountForm.value}
                    onChange={e =>
                      setDiscountForm({ ...discountForm, value: parseFloat(e.target.value) })
                    }
                    className="w-full p-2 border rounded text-lg font-bold"
                    placeholder="0"
                  />
                  {discountForm.type === '%' &&
                    discountForm.value > (config?.maxDescuento || 5) && (
                      <p className="text-xs text-orange-600 mt-1 font-medium">
                        ⚠️ Este descuento excede el límite automático ({config?.maxDescuento}%).
                        Requerirá revisión exhaustiva.
                      </p>
                    )}
                </div>
                <div>
                  <label className="block text-sm font-bold mb-1">
                    Motivo / Justificación (Obligatorio)
                  </label>
                  <textarea
                    value={discountForm.reason}
                    onChange={e => setDiscountForm({ ...discountForm, reason: e.target.value })}
                    className="w-full p-2 border rounded"
                    rows={3}
                    placeholder="Ej. Igualar oferta de competencia, cliente recurrente..."
                  />
                </div>
                <div className="flex gap-2 pt-4">
                  <button
                    onClick={() => setIsDiscountModalOpen(false)}
                    className="flex-1 py-2 text-gray-600 hover:bg-gray-100 rounded"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={handleRequestDiscount}
                    className="flex-1 py-2 bg-orange-500 text-white font-bold rounded hover:bg-orange-600"
                  >
                    Enviar Solicitud
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy flex items-center gap-2">
            <FileText className="text-cyan" /> Gestión de Presupuestos
          </h1>
          <p className="text-sm text-gray-500">Historial completo, estados y aprobaciones.</p>
        </div>
        <div className="flex gap-2">
          {/* Export Dropdown */}
          <div className="relative">
            <button
              onClick={() => setIsExportDropdownOpen(!isExportDropdownOpen)}
              className="bg-white border border-gray-200 text-navy px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-gray-50 shadow-sm font-bold text-sm"
            >
              <Download size={18} /> Exportar{' '}
              <ChevronRight
                size={16}
                className={
                  isExportDropdownOpen ? 'rotate-90 transition-transform' : 'transition-transform'
                }
              />
            </button>

            {isExportDropdownOpen && (
              <div className="absolute right-0 mt-2 w-48 bg-white border border-gray-100 rounded-xl shadow-2xl z-50 overflow-hidden animate-fadeIn">
                <button
                  onClick={() => {
                    exportQuotesToCSV(filteredQuotes);
                    setIsExportDropdownOpen(false);
                  }}
                  className="w-full text-left px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2 border-b border-gray-50"
                >
                  <FileText size={16} className="text-blue-500" /> Exportar CSV
                </button>
                <button
                  onClick={() => {
                    exportQuotesToXLSX(filteredQuotes);
                    setIsExportDropdownOpen(false);
                  }}
                  className="w-full text-left px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2 border-b border-gray-50"
                >
                  <FileText size={16} className="text-green-600" /> Exportar Excel
                </button>
                <button
                  onClick={() => {
                    exportSummaryPDF(filteredQuotes);
                    setIsExportDropdownOpen(false);
                  }}
                  className="w-full text-left px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                >
                  <Download size={16} className="text-red-500" /> PDF Resumen
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* NEW ADVANCED FILTERS */}
      <FilterPanel context="quotes" currentFilters={filters} onApplyFilters={setFilters}>
        <div>
          <label className="block text-xs font-bold text-gray-500 mb-1">Búsqueda Texto</label>
          <input
            placeholder="Cliente o ID..."
            value={filters.texto || ''}
            onChange={e => setFilters({ ...filters, texto: e.target.value })}
            className="w-full p-2 border rounded text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-gray-500 mb-1">Estado</label>
          <select
            value={filters.estado || 'all'}
            onChange={e => setFilters({ ...filters, estado: e.target.value })}
            className="w-full p-2 border rounded text-sm"
          >
            <option value="all">Todos</option>
            <option value="Pendiente">Pendiente</option>
            <option value="Aprobado">Aprobado</option>
            <option value="Enviado">Enviado</option>
            <option value="Aceptado Cliente">Aceptado</option>
            <option value="Rechazado">Rechazado</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold text-gray-500 mb-1">Fecha Desde</label>
          <input
            type="date"
            value={filters.fechaInicio || ''}
            onChange={e => setFilters({ ...filters, fechaInicio: e.target.value })}
            className="w-full p-2 border rounded text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-gray-500 mb-1">Fecha Hasta</label>
          <input
            type="date"
            value={filters.fechaFin || ''}
            onChange={e => setFilters({ ...filters, fechaFin: e.target.value })}
            className="w-full p-2 border rounded text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-gray-500 mb-1">Precio Mín (€)</label>
          <input
            type="number"
            value={filters.precioMin || ''}
            onChange={e => setFilters({ ...filters, precioMin: parseFloat(e.target.value) })}
            className="w-full p-2 border rounded text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-gray-500 mb-1">Precio Máx (€)</label>
          <input
            type="number"
            value={filters.precioMax || ''}
            onChange={e => setFilters({ ...filters, precioMax: parseFloat(e.target.value) })}
            className="w-full p-2 border rounded text-sm"
          />
        </div>
      </FilterPanel>

      {loading ? (
        <div className="text-center py-10">Cargando...</div>
      ) : (
        <div className="bg-white rounded-[12px] shadow-soft overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="bg-navy text-white uppercase">
              <tr>
                <th className="p-4">ID / Fecha</th>
                <th className="p-4">Cliente</th>
                <th className="p-4">Detalles</th>
                <th className="p-4 text-right">Total</th>
                <th className="p-4 text-center">Estado</th>
                <th className="p-4"></th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {filteredQuotes.map(q => (
                <tr
                  key={q.id}
                  onClick={() => setSelectedQuote(q)}
                  className="hover:bg-gray-50 cursor-pointer transition-colors"
                >
                  <td className="p-4">
                    <div className="font-bold">{q.id?.substring(0, 6)}</div>
                    <div className="text-xs text-gray-500">
                      {new Date(q.fecha?.seconds * 1000).toLocaleDateString()}
                    </div>
                  </td>
                  <td className="p-4 font-bold text-navy">{q.clienteNombre}</td>
                  <td className="p-4 text-xs text-gray-600">
                    {q.largo}x{q.ancho}m • {q.calidad}
                  </td>
                  <td className="p-4 text-right font-mono font-bold">
                    {q.costes.total.toFixed(0)} €
                  </td>
                  <td className="p-4 text-center">
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-bold border ${
                        q.estado === 'Aprobado'
                          ? 'bg-green-50 text-green-600 border-green-200'
                          : q.estado === 'Rechazado'
                            ? 'bg-red-50 text-red-600 border-red-200'
                            : 'bg-orange-50 text-orange-600 border-orange-200'
                      }`}
                    >
                      {q.estado}
                    </span>
                    {q.descuentoSolicitado && (
                      <span className="block mt-1 text-[10px] bg-orange-100 text-orange-700 px-1 rounded border border-orange-200 w-fit mx-auto">
                        Dto. Pendiente
                      </span>
                    )}
                    {q.descuentoAprobado && (
                      <span className="block mt-1 text-[10px] text-green-600 font-bold">
                        -{q.descuentoAprobado.valor}
                        {q.descuentoAprobado.tipo}
                      </span>
                    )}
                  </td>
                  <td className="p-4 text-right">
                    <ChevronRight size={16} className="text-gray-400" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredQuotes.length === 0 && (
            <div className="p-8 text-center text-gray-400">No se encontraron presupuestos.</div>
          )}
        </div>
      )}
    </div>
  );
};

export default QuoteManager;
