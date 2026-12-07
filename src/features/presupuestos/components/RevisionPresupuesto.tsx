import React, { useEffect, useState } from 'react';
import { getMetodosPago } from '../../../services/configuracionService';
import { MetodoPago } from '../../../types';
import {
  formatFormatoPiezaLabel,
  getDisposicionCoronacionLabel,
  getPerfilCoronacionLabel,
} from '../../../utils/acabadosHelpers';
import { usePresupuestos } from '../context/PresupuestosContext';
import { CalidadPresupuesto } from '../types/presupuestos';
import { normalizePoolDimensions } from '../utils/presupuestoAdapter';
import DescargarPDF from './DescargarPDF';

const fmt = (n: number) =>
  n.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const RevisionPresupuesto: React.FC = () => {
  const {
    currentPresupuesto,
    desglose,
    setCalidad,
    updatePresupuesto,
    saveDraft,
    submitForReview,
    prevStep,
  } = usePresupuestos();
  const [status, setStatus] = useState<'idle' | 'saving' | 'success' | 'error'>('idle');
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [metodosPago, setMetodosPago] = useState<MetodoPago[]>([]);

  useEffect(() => {
    getMetodosPago()
      .then(list => setMetodosPago(list.filter(m => m.activo !== false)))
      .catch(() => setMetodosPago([]));
  }, []);

  const {
    piscina,
    obraCivil,
    impermeabilizacion,
    playas,
    jacuzzis,
    cubierta,
    escalera,
    fotoTerrenoUrl,
    captura3dUrl,
    composicion3dUrl,
    renderIaUrl,
    renderIaModelo,
    storageWarning,
  } = currentPresupuesto;

  const projectViews = [
    renderIaUrl
      ? { id: 'ai', label: `Render Fotorrealista IA${renderIaModelo ? ` (${renderIaModelo})` : ''}`, url: renderIaUrl }
      : null,
    composicion3dUrl ? { id: 'comp', label: 'Encaje 3D sobre Terreno', url: composicion3dUrl } : null,
    captura3dUrl ? { id: '3d', label: 'Vista 3D del Proyecto', url: captura3dUrl } : null,
    fotoTerrenoUrl ? { id: 'foto', label: 'Fotografía del Terreno', url: fotoTerrenoUrl } : null,
  ].filter(Boolean) as { id: string; label: string; url: string }[];

  const [selectedViewIdx, setSelectedViewIdx] = useState(0);
  const activeProjectView = projectViews[selectedViewIdx] || projectViews[0];
  const isProductoSuelto = currentPresupuesto.modo === 'producto_suelto';
  const normalizedDims = normalizePoolDimensions(piscina?.dimensiones);

  const handleSave = async (submit: boolean) => {
    setStatus('saving');
    setSaveMessage(null);
    try {
      if (submit) {
        await submitForReview();
        setSaveMessage('¡Presupuesto enviado a revisión correctamente!');
      } else {
        await saveDraft();
        setSaveMessage('Borrador guardado correctamente.');
      }
      setStatus('success');
    } catch (e) {
      console.error(e);
      setStatus('error');
      setSaveMessage('No se pudo guardar en Firestore. Revisa permisos o conexión.');
    }
  };

  return (
    <div className="max-w-5xl mx-auto">
      <h2 className="text-3xl font-bold text-gray-800 mb-6 text-center">Resumen Final</h2>

      <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden mb-8">
        {/* Header */}
        <div className="bg-gray-800 text-white p-6 flex flex-wrap justify-between items-center gap-4">
          <div>
            <h3 className="font-bold text-xl">Presupuesto #{currentPresupuesto.id || 'NUEVO'}</h3>
            <p className="text-gray-400 text-sm">
              Creado el{' '}
              {currentPresupuesto.fechaCreacion
                ? new Date(currentPresupuesto.fechaCreacion).toLocaleDateString('es-ES')
                : new Date().toLocaleDateString('es-ES')}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="bg-blue-900/60 text-blue-100 px-3 py-1 rounded text-xs font-semibold uppercase">
              {isProductoSuelto ? 'Producto Suelto' : 'Piscina Completa'}
            </span>
            <div className="bg-yellow-500 text-black px-3 py-1 rounded font-bold text-sm">
              {currentPresupuesto.estado}
            </div>
          </div>
        </div>

        <div className="p-8 space-y-8">
          {/* Datos del cliente */}
          <section>
            <h4 className="text-lg font-bold text-gray-800 border-b pb-2 mb-4">Datos del Cliente</h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div>
                <label className="block text-gray-500 mb-1">Nombre / Razón Social</label>
                <input
                  type="text"
                  placeholder="Nombre del cliente"
                  value={currentPresupuesto.clienteNombre || ''}
                  onChange={e => updatePresupuesto({ clienteNombre: e.target.value })}
                  className="w-full p-2.5 border border-gray-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-gray-500 mb-1">Email</label>
                <input
                  type="email"
                  placeholder="cliente@correo.com"
                  value={currentPresupuesto.clienteEmail || ''}
                  onChange={e => updatePresupuesto({ clienteEmail: e.target.value })}
                  className="w-full p-2.5 border border-gray-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-gray-500 mb-1">Teléfono</label>
                <input
                  type="tel"
                  placeholder="+34 600 000 000"
                  value={currentPresupuesto.clienteTelefono || ''}
                  onChange={e => updatePresupuesto({ clienteTelefono: e.target.value })}
                  className="w-full p-2.5 border border-gray-300 rounded-lg"
                />
              </div>
            </div>
          </section>

          {/* Sección Piscina (solo en modo piscina_completa) */}
          {!isProductoSuelto && piscina && (
            <section>
              <h4 className="text-lg font-bold text-gray-800 border-b pb-2 mb-4">
                Piscina y Estructura
              </h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div>
                  <span className="text-gray-500 block">Forma y Tipo</span>
                  <span className="font-semibold capitalize">
                    {piscina.forma} ({piscina.tipo})
                  </span>
                </div>
                <div>
                  <span className="text-gray-500 block">Dimensiones</span>
                  <span className="font-semibold">
                    {normalizedDims.largo} × {normalizedDims.ancho} m
                  </span>
                </div>
                <div>
                  <span className="text-gray-500 block">Profundidad</span>
                  <span className="font-semibold">
                    {normalizedDims.profundidadMin}m – {normalizedDims.profundidadMax}m
                  </span>
                </div>
                <div>
                  <span className="text-gray-500 block">Superficie / Perímetro / Vol.</span>
                  <span className="font-semibold">
                    {piscina.metrosCuadrados.toFixed(2)} m² • {piscina.metrosLineales.toFixed(2)} ml •{' '}
                    {piscina.volumen.toFixed(2)} m³
                  </span>
                </div>
                <div>
                  <span className="text-gray-500 block">Tipo de Obra y Terreno</span>
                  <span className="font-semibold capitalize">
                    {obraCivil?.tipoObra === 'reforma' ? 'Reforma' : 'Obra Nueva'} •{' '}
                    {obraCivil?.tipoTerreno || 'normal'}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500 block">Excavación</span>
                  <span className="font-semibold">
                    {obraCivil?.incluirExcavacion && desglose.excavacionDetalle
                      ? `${desglose.excavacionDetalle.volumenBancoM3} m³ banco (${desglose.excavacionDetalle.volumenEsponjadoM3} m³ esponj.)`
                      : 'No incluida'}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500 block">Impermeabilización</span>
                  <span className="font-semibold">
                    {impermeabilizacion?.nombre || 'No seleccionada'}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500 block">Recubrimiento</span>
                  <span className="font-semibold flex items-center gap-1.5">
                    {!desglose.recubrimientoIncluidoEnImpermeabilizacion &&
                      (currentPresupuesto.recubrimiento?.colorHex ||
                        currentPresupuesto.recubrimiento?.color) && (
                        <span
                          className="inline-block w-3 h-3 rounded-full border border-slate-300 shrink-0"
                          style={{
                            backgroundColor:
                              currentPresupuesto.recubrimiento.colorHex ||
                              currentPresupuesto.recubrimiento.color,
                          }}
                        />
                      )}
                    <span>
                      {desglose.recubrimientoIncluidoEnImpermeabilizacion
                        ? 'Incluido en sistema integral'
                        : currentPresupuesto.recubrimiento?.nombre || 'No seleccionado'}
                      {!desglose.recubrimientoIncluidoEnImpermeabilizacion &&
                        currentPresupuesto.recubrimiento?.formatoPiezaCm && (
                          <span className="text-xs text-gray-500 font-normal ml-1">
                            ({formatFormatoPiezaLabel(currentPresupuesto.recubrimiento.formatoPiezaCm)})
                          </span>
                        )}
                    </span>
                  </span>
                </div>
                <div>
                  <span className="text-gray-500 block">Coronación</span>
                  <span className="font-semibold flex items-center gap-1.5">
                    {(currentPresupuesto.coronacion?.colorHex ||
                      currentPresupuesto.coronacion?.color) && (
                      <span
                        className="inline-block w-3 h-3 rounded-full border border-slate-300 shrink-0"
                        style={{
                          backgroundColor:
                            currentPresupuesto.coronacion.colorHex ||
                            currentPresupuesto.coronacion.color,
                        }}
                      />
                    )}
                    <span>
                      {currentPresupuesto.coronacion?.nombre || 'No seleccionada'}
                      {(currentPresupuesto.coronacion?.formatoPiezaCm ||
                        currentPresupuesto.coronacion?.disposicionCoronacion ||
                        currentPresupuesto.coronacion?.perfilCoronacion) && (
                        <span className="text-xs text-gray-500 font-normal ml-1">
                          (
                          {[
                            currentPresupuesto.coronacion?.formatoPiezaCm
                              ? formatFormatoPiezaLabel(currentPresupuesto.coronacion.formatoPiezaCm)
                              : '',
                            currentPresupuesto.coronacion?.disposicionCoronacion
                              ? getDisposicionCoronacionLabel(
                                  currentPresupuesto.coronacion.disposicionCoronacion
                                )
                              : '',
                            currentPresupuesto.coronacion?.perfilCoronacion
                              ? getPerfilCoronacionLabel(
                                  currentPresupuesto.coronacion.perfilCoronacion
                                )
                              : '',
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                          )
                        </span>
                      )}
                    </span>
                  </span>
                </div>
                <div>
                  <span className="text-gray-500 block">Escalera</span>
                  <span className="font-semibold capitalize">
                    {escalera?.nombre || escalera?.tipo?.replace('_', ' ') || 'Sin escalera'}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500 block">Cubierta</span>
                  <span className="font-semibold capitalize">
                    {cubierta?.nombre || cubierta?.tipo || 'Sin cubierta'}
                  </span>
                </div>
                {desglose.hidraulicaCalculo && (
                  <div className="sm:col-span-2 bg-slate-50 border border-slate-200 rounded-lg p-3">
                    <span className="text-gray-500 block text-xs">
                      Esquema Hidráulico y Acometida a Caseta
                    </span>
                    <span className="font-semibold text-gray-800 text-xs sm:text-sm">
                      Caseta a {desglose.hidraulicaCalculo.distanciaCasetaM} m · Tubería PVC Ø
                      {desglose.hidraulicaCalculo.diametroAspiracionMm} mm aspiración / Ø
                      {desglose.hidraulicaCalculo.diametroImpulsionMm} mm impulsión (
                      {desglose.hidraulicaCalculo.metrosTotalesM} m totales) ·{' '}
                      {desglose.hidraulicaCalculo.numSkimmers} skimmers ·{' '}
                      {desglose.hidraulicaCalculo.numImpulsores} impulsores ·{' '}
                      {desglose.hidraulicaCalculo.numSumideros} sumidero(s)
                    </span>
                  </div>
                )}
              </div>

              {/* Gama de calidad */}
              <div className="mt-6 pt-4 border-t border-gray-100 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className="text-sm font-bold text-gray-700 block">Gama de Calidad</span>
                  <span className="text-xs text-gray-500">
                    Ajusta el coeficiente global de acabados y ejecución.
                  </span>
                </div>
                <div className="flex gap-2">
                  {(['Económica', 'Estándar', 'Premium'] as CalidadPresupuesto[]).map(cal => (
                    <button
                      key={cal}
                      type="button"
                      onClick={() => setCalidad(cal)}
                      className={`px-4 py-1.5 rounded-lg text-sm font-semibold border transition-all ${
                        desglose.calidad === cal
                          ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                          : 'bg-white text-gray-700 border-gray-200 hover:border-blue-300'
                      }`}
                    >
                      {cal}
                    </button>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* Visualización del Proyecto (Render IA / Encaje 3D / Captura / Foto) */}
          {activeProjectView && (
            <section>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2 mb-4">
                <h4 className="text-lg font-bold text-gray-800">Visualización del Proyecto</h4>
                <span className="text-xs font-semibold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-full">
                  {activeProjectView.label}
                </span>
              </div>

              <div className="bg-slate-900 rounded-xl overflow-hidden border border-slate-200 flex items-center justify-center max-h-[360px]">
                <img
                  src={activeProjectView.url}
                  alt={activeProjectView.label}
                  className="w-full max-h-[360px] object-contain"
                />
              </div>

              {projectViews.length > 1 && (
                <div className="flex flex-wrap gap-2 mt-3">
                  {projectViews.map((v, idx) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setSelectedViewIdx(idx)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                        (selectedViewIdx < projectViews.length ? selectedViewIdx : 0) === idx
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-gray-700 border-gray-200 hover:border-blue-300'
                      }`}
                    >
                      {v.label}
                    </button>
                  ))}
                </div>
              )}

              {storageWarning && (
                <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mt-3">
                  Nota: Las imágenes se conservan en sesión local para su descarga en PDF (Firebase Storage reportó: {storageWarning}).
                </p>
              )}
            </section>
          )}

          {/* Desglose Económico Completo por Partidas */}
          <section>
            <h4 className="text-lg font-bold text-gray-800 border-b pb-2 mb-4">
              Desglose de Partidas
            </h4>

            {playas && playas.length > 0 && (
              <div className="mb-3 text-xs text-gray-600">
                <span className="font-semibold text-gray-700">Playas incluidas: </span>
                {playas.map(p => `${p.nombre || p.tipo} (${p.superficie} m²)`).join(', ')}
              </div>
            )}

            {jacuzzis && jacuzzis.length > 0 && (
              <div className="mb-4 text-xs text-gray-600">
                <span className="font-semibold text-gray-700">Wellness incluido: </span>
                {jacuzzis.map(j => j.nombre).join(', ')}
              </div>
            )}

            {desglose.lineasDetalle.length === 0 ? (
              <div className="p-6 text-center text-gray-400 bg-gray-50 rounded-xl border border-dashed border-gray-200">
                No hay partidas añadidas todavía.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-gray-500 border-b">
                      <th className="pb-2">Concepto</th>
                      <th className="pb-2 text-right">Cantidad / Medida</th>
                      <th className="pb-2 text-right">Precio Unit.</th>
                      <th className="pb-2 text-right">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {desglose.lineasDetalle.map((linea, index) => (
                      <tr key={`${linea.tipo}-${index}`} className="border-b border-gray-50">
                        <td className="py-2.5 text-gray-800 font-medium">
                          {linea.concepto}
                          {linea.descripcion && (
                            <span className="block text-xs text-gray-400 font-normal">
                              {linea.descripcion}
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 text-right text-gray-600">
                          {linea.cantidad} {linea.unidad}
                        </td>
                        <td className="py-2.5 text-right text-gray-600">
                          {fmt(linea.precioUnitario)}€
                        </td>
                        <td className="py-2.5 text-right font-semibold text-gray-900">
                          {fmt(linea.subtotal)}€
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Totales */}
          <section className="bg-gray-50 p-6 rounded-xl flex flex-col items-end">
            <div className="w-full max-w-sm space-y-2 text-sm">
              <div className="flex justify-between text-gray-600">
                <span>Subtotal Partidas</span>
                <span>{fmt(desglose.subtotalPartidas)}€</span>
              </div>
              {desglose.ajusteCalidad !== 0 && (
                <div className="flex justify-between text-gray-600">
                  <span>Ajuste Calidad ({desglose.calidad})</span>
                  <span>
                    {desglose.ajusteCalidad > 0 ? '+' : ''}
                    {fmt(desglose.ajusteCalidad)}€
                  </span>
                </div>
              )}
              {desglose.importeDescuento > 0 && (
                <div className="flex justify-between text-red-600">
                  <span>Descuento aplicado</span>
                  <span>-{fmt(desglose.importeDescuento)}€</span>
                </div>
              )}
              <div className="flex justify-between text-gray-700 font-medium border-t border-gray-200 pt-2">
                <span>Base Imponible</span>
                <span>{fmt(desglose.baseImponible)}€</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>IVA ({desglose.ivaPorcentaje}%)</span>
                <span>{fmt(desglose.iva)}€</span>
              </div>
              <div className="flex justify-between text-xl font-bold text-blue-900 border-t border-gray-300 pt-3 mt-2">
                <span>TOTAL</span>
                <span>{fmt(desglose.total)}€</span>
              </div>
            </div>
          </section>

          {metodosPago.length > 0 && (
            <section className="bg-blue-50/50 border border-blue-100 rounded-xl p-5">
              <h4 className="text-sm font-bold text-gray-800 mb-3">
                Condiciones y Métodos de Pago
              </h4>
              <ol className="space-y-1.5 text-sm text-gray-700 list-decimal list-inside">
                {metodosPago.map((mp, idx) => (
                  <li key={mp.id || `${mp.nombre}-${idx}`}>
                    <span className="font-semibold text-navy">{mp.nombre}</span>
                    {mp.porcentaje ? (
                      <span className="ml-1 text-xs font-medium text-cyan-800">
                        ({mp.porcentaje}%)
                      </span>
                    ) : null}
                    {mp.descripcion ? (
                      <span className="text-gray-500"> — {mp.descripcion}</span>
                    ) : null}
                  </li>
                ))}
              </ol>
            </section>
          )}

          {saveMessage && (
            <div
              className={`p-3 rounded-lg text-sm font-medium ${
                status === 'error'
                  ? 'bg-red-50 text-red-700 border border-red-200'
                  : 'bg-green-50 text-green-700 border border-green-200'
              }`}
            >
              {saveMessage}
            </div>
          )}
        </div>
      </div>

      {/* Action Bar */}
      <div className="flex flex-wrap justify-between items-center gap-4 bg-white p-4 rounded-xl shadow border border-gray-100 sticky bottom-4">
        <button
          onClick={prevStep}
          className="px-6 py-2 text-gray-600 hover:text-gray-900 font-medium"
        >
          ← Volver
        </button>

        <div className="flex flex-wrap gap-3">
          <DescargarPDF />
          <button
            onClick={() => handleSave(false)}
            disabled={status === 'saving'}
            className="px-6 py-2 bg-gray-200 text-gray-700 font-bold rounded-lg hover:bg-gray-300 disabled:opacity-50"
          >
            Guardar Borrador
          </button>
          <button
            onClick={() => handleSave(true)}
            disabled={status === 'saving'}
            className="px-8 py-2 bg-green-600 text-white font-bold rounded-lg shadow-md hover:bg-green-700 disabled:opacity-50"
          >
            {status === 'saving' ? 'Enviando...' : 'FINALIZAR Y ENVIAR 🚀'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default RevisionPresupuesto;
