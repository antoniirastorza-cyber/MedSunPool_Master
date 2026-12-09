import React, { useEffect, useState } from 'react';
import { usePresupuestos } from '../context/PresupuestosContext';
// Componentes reutilizados del sistema de escaleras
import StairConfigurator from '../../../components/stairs/StairConfigurator';
import StairSelector from '../../../components/stairs/StairSelector';
// Servicios y Tipos
import { DEFAULT_STAIR_PARAMS } from '../../../services/escalerasCalculator';
import { getStairPricingConfig } from '../../../services/escalerasService';
import { StairParams, StairPricingConfig, StairQuoteLine, StairType } from '../../../types/stairs';
import { Escalera, TipoEscalera } from '../types/presupuestos';

const SelectorEscaleras: React.FC = () => {
  const { currentPresupuesto, updateEscalera, addItem, removeItem, nextStep, prevStep } =
    usePresupuestos();

  // Estado local para controlar el flujo
  const [view, setView] = useState<'selection' | 'configuration'>('selection');
  const [selectedType, setSelectedType] = useState<StairType | null>(null);
  const [pricingConfig, setPricingConfig] = useState<StairPricingConfig | null>(null);
  const [loading, setLoading] = useState(true);

  // Cargar configuración de precios al montar
  useEffect(() => {
    const loadConfig = async () => {
      try {
        const config = await getStairPricingConfig();
        setPricingConfig(config);
      } catch (error) {
        console.error('Error cargando configuración de precios de escaleras', error);
      } finally {
        setLoading(false);
      }
    };
    loadConfig();
  }, []);

  const clearPreviousStairItems = () => {
    const prevStairs = (currentPresupuesto.items || []).filter(
      i => i.categoria === 'escalera' || i.id.startsWith('escalera-')
    );
    prevStairs.forEach(i => removeItem(i.id));
  };

  // 1. Manejar selección del tipo
  const handleSelectType = (type: StairType | 'sin_escalera') => {
    if (type === 'sin_escalera') {
      clearPreviousStairItems();
      // Caso simple: Guardamos y avanzamos sin configurar
      updateEscalera({ tipo: 'sin_escalera' });
      nextStep();
      return;
    }

    // Caso complejo: Abrimos el configurador
    setSelectedType(type);
    setView('configuration');
  };

  // 2. Manejar guardado desde el configurador
  const handleSaveStair = (quoteLine: StairQuoteLine) => {
    clearPreviousStairItems();

    // A. Guardamos la definición técnica en el presupuesto (Escalera)
    const nuevaEscalera: Escalera = {
      tipo: quoteLine.tipo as TipoEscalera, // Casteo seguro pues los tipos coinciden mayormente
      nombre: quoteLine.nombre,
      peldaños:
        quoteLine.parametros?.numeroEscalones ||
        (quoteLine.nombre.includes('INOX')
          ? parseInt(quoteLine.nombre.match(/\d+/)?.[0] || '0')
          : 0),
      ancho: quoteLine.parametros?.largoEscalones || quoteLine.parametros?.diametro || 0,
      precio: quoteLine.subtotal,
      parametros: quoteLine.parametros,
    };
    updateEscalera(nuevaEscalera);

    // B. Añadimos el item económico al carrito del presupuesto (base imponible antes de IVA)
    const itemId = `escalera-${Date.now()}`;

    addItem({
      id: itemId,
      categoria: 'escalera',
      nombre: quoteLine.nombre,
      cantidad: 1,
      precioUnitario: quoteLine.subtotal,
      variante: quoteLine.recubrimiento
        ? `Con recubrimiento ${quoteLine.recubrimiento.material}`
        : undefined,
    });

    // Avanzamos
    nextStep();
  };

  // Preparar parámetros iniciales basados en la piscina seleccionada
  const getInitialParams = (): StairParams | undefined => {
    if (!currentPresupuesto.piscina?.dimensiones) return undefined;

    const { largo, ancho, profundidadMedia } = currentPresupuesto.piscina.dimensiones;
    const savedParams = currentPresupuesto.escalera?.parametros;

    return {
      ...DEFAULT_STAIR_PARAMS,
      ...(savedParams || {}),
      poolSide: savedParams?.poolSide || 'west',
      poolDimensions: {
        length: largo,
        width: ancho,
        depth: profundidadMedia,
        shape: currentPresupuesto.piscina.forma === 'rectangular' ? 'rectangular' : 'custom',
      },
    };
  };

  if (loading) {
    return <div className="p-12 text-center text-gray-500">Cargando catálogo de escaleras...</div>;
  }

  return (
    <div className="w-full">
      {view === 'selection' ? (
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl font-bold text-gray-800 mb-2 text-center">
            Elige el tipo de Escalera
          </h2>
          <p className="text-center text-gray-500 mb-8">
            Selecciona un modelo para configurarlo a medida.
          </p>

          <StairSelector onSelect={handleSelectType} hasPool={!!currentPresupuesto.piscina} />

          <div className="flex justify-center mt-12 gap-4">
            <button
              onClick={prevStep}
              className="px-6 py-2 text-gray-600 hover:text-gray-900 font-medium"
            >
              ← Atrás
            </button>
            <button
              onClick={() => handleSelectType('sin_escalera')}
              className="px-6 py-2 border border-gray-300 rounded-lg text-gray-500 hover:bg-gray-50"
            >
              Saltar / Sin Escalera
            </button>
          </div>
        </div>
      ) : (
        <div className="max-w-[1400px] mx-auto">
          {/* Header simple para volver */}
          <div className="mb-4">
            <button
              onClick={() => setView('selection')}
              className="text-sm text-gray-500 hover:text-navy flex items-center gap-1"
            >
              ← Volver a selección de tipos
            </button>
          </div>

          {/* Reutilización del Generador Potente */}
          {selectedType && pricingConfig && (
            <StairConfigurator
              type={selectedType}
              pricingConfig={pricingConfig}
              initialParams={getInitialParams()}
              poolShape={currentPresupuesto.piscina?.forma}
              poolDims={currentPresupuesto.piscina?.dimensiones}
              recubrimiento={currentPresupuesto.recubrimiento}
              impermeabilizacion={currentPresupuesto.impermeabilizacion}
              coronacion={currentPresupuesto.coronacion}
              onSave={handleSaveStair}
              onCancel={() => setView('selection')}
            />
          )}
        </div>
      )}
    </div>
  );
};

export default SelectorEscaleras;
