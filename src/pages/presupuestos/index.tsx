import React from 'react';
import {
  PresupuestosProvider,
  usePresupuestos,
} from '../../features/presupuestos/context/PresupuestosContext';

import BifurcacionSelector from '../../features/presupuestos/components/BifurcacionSelector';
import CalculosResumen from '../../features/presupuestos/components/CalculosResumen';
import CargadorFotoTerreno from '../../features/presupuestos/components/CargadorFotoTerreno';
import CarritoComponentes from '../../features/presupuestos/components/CarritoComponentes';
import SelectorCoronaciones from '../../features/presupuestos/components/SelectorCoronaciones';
import SelectorCubierta from '../../features/presupuestos/components/SelectorCubierta';
import SelectorEscaleras from '../../features/presupuestos/components/SelectorEscaleras';
import SelectorFiltracion from '../../features/presupuestos/components/SelectorFiltracion';
import SelectorJacuzzis from '../../features/presupuestos/components/SelectorJacuzzis';
import SelectorPiscina from '../../features/presupuestos/components/SelectorPiscina';
import SelectorPlayas from '../../features/presupuestos/components/SelectorPlayas';
import SelectorRecubrimientos from '../../features/presupuestos/components/SelectorRecubrimientos';
// FASE 6
import GeneradorIA from '../../features/presupuestos/components/GeneradorIA';
import RevisionPresupuesto from '../../features/presupuestos/components/RevisionPresupuesto';

const PresupuestosFlow: React.FC = () => {
  const { step, currentPresupuesto } = usePresupuestos();

  return (
    <div className="py-8 pb-24">
      <div className="mb-8">
        <div className="flex justify-between items-center text-sm text-gray-500 mb-2">
          <span>Paso {step} de 13</span>
          <span className="font-medium text-blue-600">
            {step === 12 && 'Visualización IA'}
            {step === 13 && 'Revisión Final'}
          </span>
        </div>
        <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-blue-600 transition-all duration-500 ease-out"
            style={{ width: `${(step / 13) * 100}%` }}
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
            {/* Si hubiera más pasos específicos de producto suelto, irían aquí */}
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
      <div className="container mx-auto px-4 min-h-screen bg-gray-50">
        <h1 className="text-3xl font-bold text-gray-900 pt-8 mb-2">Calculadora de Presupuestos</h1>
        <p className="text-gray-500 mb-8">Diseña tu piscina ideal paso a paso.</p>

        <PresupuestosFlow />
      </div>
    </PresupuestosProvider>
  );
};

export default PresupuestosPage;
