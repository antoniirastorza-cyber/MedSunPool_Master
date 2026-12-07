import { RotateCcw, Save } from 'lucide-react';
import React, { useEffect, useRef } from 'react';
import {
  PresupuestosProvider,
  usePresupuestos,
} from '../../features/presupuestos/context/PresupuestosContext';
import { scrollContainersToTop } from '../../utils/scrollHelpers';

import BifurcacionSelector from '../../features/presupuestos/components/BifurcacionSelector';
import CalculosResumen from '../../features/presupuestos/components/CalculosResumen';
import CargadorFotoTerreno from '../../features/presupuestos/components/CargadorFotoTerreno';
import CarritoComponentes from '../../features/presupuestos/components/CarritoComponentes';
import GeneradorIA from '../../features/presupuestos/components/GeneradorIA';
import RevisionPresupuesto from '../../features/presupuestos/components/RevisionPresupuesto';
import SelectorCoronaciones from '../../features/presupuestos/components/SelectorCoronaciones';
import SelectorCubierta from '../../features/presupuestos/components/SelectorCubierta';
import SelectorEscaleras from '../../features/presupuestos/components/SelectorEscaleras';
import SelectorFiltracion from '../../features/presupuestos/components/SelectorFiltracion';
import SelectorJacuzzis from '../../features/presupuestos/components/SelectorJacuzzis';
import SelectorPiscina from '../../features/presupuestos/components/SelectorPiscina';
import SelectorPlayas from '../../features/presupuestos/components/SelectorPlayas';
import SelectorRecubrimientos from '../../features/presupuestos/components/SelectorRecubrimientos';

const STEP_LABELS: Record<number, string> = {
  1: 'Tipo de Presupuesto',
  2: 'Diseño y Medidas',
  3: 'Escaleras',
  4: 'Cubierta',
  5: 'Filtración',
  6: 'Resumen Técnico',
  7: 'Recubrimiento',
  8: 'Coronación',
  9: 'Zonas de Playa',
  10: 'Wellness & Jacuzzi',
  11: 'Equipamiento y Extras',
  12: 'Análisis del Terreno',
  13: 'Visualización IA',
  14: 'Revisión Final',
};

const PresupuestosFlow: React.FC = () => {
  const {
    step,
    currentPresupuesto,
    desglose,
    activeSteps,
    currentStepIndex,
    hasSavedDraft,
    lastSavedAt,
    clearDraft,
  } = usePresupuestos();

  const flowRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    scrollContainersToTop(flowRef.current);
  }, [step]);

  const totalSteps = activeSteps.length;
  const visibleStep = currentStepIndex + 1;
  const progressPct = totalSteps > 0 ? (visibleStep / totalSteps) * 100 : 0;
  const stepTitle =
    currentPresupuesto.modo === 'producto_suelto' && step === 11
      ? 'Configurador Técnico y Productos'
      : STEP_LABELS[step] || '';

  const formattedSavedTime = lastSavedAt
    ? new Date(lastSavedAt).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
    : null;

  const canClearDraft =
    hasSavedDraft ||
    step > 1 ||
    currentPresupuesto.modo !== null ||
    Boolean(currentPresupuesto.piscina);

  const handleClearDraft = async () => {
    if (
      window.confirm(
        '¿Deseas limpiar el borrador guardado e iniciar un presupuesto nuevo desde cero?'
      )
    ) {
      await clearDraft();
    }
  };

  return (
    <div ref={flowRef} className="py-2 pb-12">
      <div className="mb-8">
        <div className="flex flex-wrap justify-between items-center text-sm text-gray-500 mb-2 gap-2">
          <div className="flex flex-wrap items-center gap-3">
            <span>
              Paso {visibleStep} de {totalSteps}
            </span>
            {formattedSavedTime && (
              <span className="inline-flex items-center gap-1 text-[11px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 rounded-full font-medium">
                <Save size={11} />
                Borrador guardado · {formattedSavedTime}
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-medium text-blue-600">{stepTitle}</span>
            <span className="bg-blue-50 text-blue-900 border border-blue-100 px-3 py-0.5 rounded-full font-bold text-xs">
              Total est.: {desglose.total.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €
            </span>
            {canClearDraft && (
              <button
                type="button"
                onClick={handleClearDraft}
                className="inline-flex items-center gap-1 text-xs font-semibold text-gray-600 hover:text-red-600 bg-white border border-gray-200 hover:border-red-200 px-2.5 py-1 rounded-lg transition-colors"
                title="Descartar borrador local y empezar uno nuevo"
              >
                <RotateCcw size={12} />
                Nuevo / Limpiar borrador
              </button>
            )}
          </div>
        </div>
        <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-blue-600 transition-all duration-500 ease-out"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      <div className="transition-all duration-300">
        {step === 1 && <BifurcacionSelector />}

        {currentPresupuesto.modo === 'piscina_completa' && (
          <>
            {step === 2 && <SelectorPiscina />}
            {step === 3 && <SelectorEscaleras />}
            {step === 4 && <SelectorCubierta />}
            {step === 5 && <SelectorFiltracion />}
            {step === 6 && <CalculosResumen />}
            {step === 7 && <SelectorRecubrimientos />}
            {step === 8 && <SelectorCoronaciones />}
            {step === 9 && <SelectorPlayas />}
            {step === 10 && <SelectorJacuzzis />}
            {step === 11 && <CarritoComponentes />}
            {step === 12 && <CargadorFotoTerreno />}
            {step === 13 && <GeneradorIA />}
            {step === 14 && <RevisionPresupuesto />}
          </>
        )}

        {currentPresupuesto.modo === 'producto_suelto' && (
          <>
            {step === 11 && <CarritoComponentes />}
            {step === 14 && <RevisionPresupuesto />}
          </>
        )}
      </div>
    </div>
  );
};

const PresupuestosPage: React.FC = () => {
  return (
    <PresupuestosProvider>
      <div className="w-full">
        <h1 className="text-3xl font-bold text-gray-900 mb-1">Calculadora de Presupuestos</h1>
        <p className="text-gray-500 mb-6">Diseña tu piscina ideal paso a paso.</p>

        <PresupuestosFlow />
      </div>
    </PresupuestosProvider>
  );
};

export default PresupuestosPage;
