import React, { useState } from 'react';
import { usePresupuestos } from '../context/PresupuestosContext';
import DescargarPDF from './DescargarPDF';

const RevisionPresupuesto: React.FC = () => {
  const { currentPresupuesto, saveDraft, submitForReview, prevStep } = usePresupuestos();
  const [status, setStatus] = useState<'idle' | 'saving' | 'success' | 'error'>('idle');

  const { piscina, items, playas, jacuzzis, total } = currentPresupuesto;

  const handleSave = async (submit: boolean) => {
    setStatus('saving');
    try {
      if (submit) {
        await submitForReview();
        alert('¡Presupuesto enviado a revisión correctamente!');
      } else {
        await saveDraft();
        alert('Borrador guardado.');
      }
      setStatus('success');
    } catch (e) {
      console.error(e);
      setStatus('error');
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <h2 className="text-3xl font-bold text-gray-800 mb-6 text-center">Resumen Final</h2>

      <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden mb-8">
        {/* Header */}
        <div className="bg-gray-800 text-white p-6 flex justify-between items-center">
          <div>
            <h3 className="font-bold text-xl">Presupuesto #{currentPresupuesto.id || 'NUEVO'}</h3>
            <p className="text-gray-400 text-sm">
              Creado el {currentPresupuesto.fechaCreacion?.toLocaleDateString()}
            </p>
          </div>
          <div className="bg-yellow-500 text-black px-3 py-1 rounded font-bold text-sm">
            {currentPresupuesto.estado}
          </div>
        </div>

        <div className="p-8 space-y-8">
          {/* Sección Piscina */}
          <section>
            <h4 className="text-lg font-bold text-gray-800 border-b pb-2 mb-4">
              Piscina y Estructura
            </h4>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-500 block">Dimensiones</span>
                <span className="font-semibold">
                  {piscina?.dimensiones.largo}x{piscina?.dimensiones.ancho}m
                </span>
              </div>
              <div>
                <span className="text-gray-500 block">Tipo</span>
                <span className="font-semibold capitalize">{piscina?.tipo}</span>
              </div>
              <div>
                <span className="text-gray-500 block">Recubrimiento</span>
                <span className="font-semibold">
                  {currentPresupuesto.recubrimiento?.nombre || '-'}
                </span>
              </div>
              <div>
                <span className="text-gray-500 block">Coronación</span>
                <span className="font-semibold">
                  {currentPresupuesto.coronacion?.nombre || '-'}
                </span>
              </div>
            </div>
          </section>

          {/* Sección Extras */}
          <section>
            <h4 className="text-lg font-bold text-gray-800 border-b pb-2 mb-4">
              Extras y Equipamiento
            </h4>

            {playas && playas.length > 0 && (
              <div className="mb-4">
                <p className="font-semibold text-gray-700 mb-2">Playas:</p>
                <ul className="list-disc list-inside text-gray-600 text-sm pl-2">
                  {playas.map((p, i) => (
                    <li key={i}>
                      {p.tipo} ({p.superficie}m²)
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {jacuzzis && jacuzzis.length > 0 && (
              <div className="mb-4">
                <p className="font-semibold text-gray-700 mb-2">Wellness:</p>
                <ul className="list-disc list-inside text-gray-600 text-sm pl-2">
                  {jacuzzis.map((j, i) => (
                    <li key={i}>{j.nombre}</li>
                  ))}
                </ul>
              </div>
            )}

            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-500 border-b">
                  <th className="pb-2">Concepto</th>
                  <th className="pb-2 text-right">Cant.</th>
                  <th className="pb-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {items?.map(item => (
                  <tr key={item.id} className="border-b border-gray-50">
                    <td className="py-2 text-gray-700">{item.nombre}</td>
                    <td className="py-2 text-right text-gray-600">{item.cantidad}</td>
                    <td className="py-2 text-right font-medium">
                      {item.cantidad * item.precioUnitario}€
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          {/* Totales */}
          <section className="bg-gray-50 p-6 rounded-xl flex flex-col items-end">
            <div className="w-full max-w-xs space-y-2">
              <div className="flex justify-between text-gray-600">
                <span>Subtotal Estimado</span>
                <span>{(currentPresupuesto.subtotal || 0).toFixed(2)}€</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>IVA (21%)</span>
                <span>{(currentPresupuesto.iva || 0).toFixed(2)}€</span>
              </div>
              <div className="flex justify-between text-xl font-bold text-blue-900 border-t border-gray-200 pt-2 mt-2">
                <span>TOTAL</span>
                <span>{(currentPresupuesto.total || 0).toFixed(2)}€</span>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Action Bar */}
      <div className="flex justify-between items-center bg-white p-4 rounded-xl shadow border border-gray-100 sticky bottom-4">
        <button
          onClick={prevStep}
          className="px-6 py-2 text-gray-600 hover:text-gray-900 font-medium"
        >
          ← Volver
        </button>

        <div className="flex gap-4">
          <DescargarPDF />
          <button
            onClick={() => handleSave(false)}
            disabled={status === 'saving'}
            className="px-6 py-2 bg-gray-200 text-gray-700 font-bold rounded-lg hover:bg-gray-300"
          >
            Guardar Borrador
          </button>
          <button
            onClick={() => handleSave(true)}
            disabled={status === 'saving'}
            className="px-8 py-2 bg-green-600 text-white font-bold rounded-lg shadow-md hover:bg-green-700 animate-pulse"
          >
            {status === 'saving' ? 'Enviando...' : 'FINALIZAR Y ENVIAR 🚀'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default RevisionPresupuesto;
