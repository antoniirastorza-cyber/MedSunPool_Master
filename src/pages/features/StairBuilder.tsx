import { addDoc, collection, doc, getDoc } from 'firebase/firestore';
import { ArrowLeft } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import StairConfigurator from '../../components/stairs/StairConfigurator';
import StairSelector from '../../components/stairs/StairSelector';
import { FIRESTORE_COLLECTIONS } from '../../constants/firestore';
import { DEFAULT_PRICING_CONFIG, escalerasCalculator } from '../../services/escalerasCalculator';
import { db } from '../../services/firebase';
import { StairPricingConfig, StairQuoteLine, StairType } from '../../types/stairs';

const StairBuilder: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const presupuestoId = searchParams.get('presupuesto_id');
  const initialType = searchParams.get('type') as StairType | null;
  const modeParam = searchParams.get('mode'); // 'test', 'catalog'

  const [step, setStep] = useState<'select' | 'configure'>('select');
  const [selectedType, setSelectedType] = useState<StairType | null>(initialType);

  // Dynamic Config State
  const [pricingConfig, setPricingConfig] = useState<StairPricingConfig>(DEFAULT_PRICING_CONFIG);
  const [loadingConfig, setLoadingConfig] = useState(true);

  // Determine Mode
  // If presupuestoId exists -> Budget Mode
  // Else -> modeParam ('catalog' or 'test')
  const isCatalogMode = !presupuestoId && modeParam === 'catalog';
  const isTestMode = !presupuestoId && modeParam !== 'catalog';

  useEffect(() => {
    // Load Admin Config
    const loadConfig = async () => {
      try {
        // Load Prices
        const pricesRef = doc(db, 'config_escaleras', 'precios');
        const pricesSnap = await getDoc(pricesRef);

        // Load Materials
        const matsRef = doc(db, 'config_escaleras', 'recubrimientos');
        const matsSnap = await getDoc(matsRef);

        const loadedConfig = { ...DEFAULT_PRICING_CONFIG };

        if (pricesSnap.exists()) {
          loadedConfig.precios_base = pricesSnap.data().precios_base || loadedConfig.precios_base;
          const data = pricesSnap.data();
          if (data.iva) loadedConfig.iva = data.iva;
        }

        if (matsSnap.exists()) {
          const data = matsSnap.data();
          if (data.recubrimientos) {
            loadedConfig.materiales_recubrimiento = data.recubrimientos;
          }
        }
        setPricingConfig(loadedConfig);
      } catch (e) {
        console.warn('Could not load stairs config, using defaults', e);
      } finally {
        setLoadingConfig(false);
      }
    };
    loadConfig();

    escalerasCalculator.verifyCalculations();
  }, []);

  // Handle Initial Deep Link
  useEffect(() => {
    if (initialType) {
      setSelectedType(initialType);
      setStep('configure');
    }
  }, [initialType]);

  const handleSelect = (type: StairType) => {
    setSelectedType(type);
    setStep('configure');
  };

  const handleSave = async (line: StairQuoteLine) => {
    if (isCatalogMode) {
      // Should not happen as button should be hidden/disabled or different action
      alert('Modo Catálogo: Solo lectura.');
      return;
    }

    try {
      if (presupuestoId) {
        console.log('GUARDANDO LINEA EN PRESUPUESTO:', line);
        const ref = collection(db, FIRESTORE_COLLECTIONS.PRESUPUESTOS, presupuestoId, 'lineas');
        await addDoc(ref, line);
        // Show success logic or navigate back
        // alert('Escalera añadida al presupuesto correctamente.');
        navigate(-1); // Go back to budget
      } else {
        // TEST MODE
        console.log('--- MODO PRUEBA: JSON RESULTANTE ---');
        console.log(JSON.stringify(line, null, 2));
        alert(
          `[MODO PRUEBA] Simulación de guardado.\n\nTotal: ${line.total.toFixed(2)}€\n\nConsulta la consola (F12) para ver el JSON completo.`
        );
      }
    } catch (e) {
      console.error('Error guardando:', e);
      alert('Error al guardar la escalera.');
    }
  };

  if (loadingConfig) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-400">
        Cargando configuración...
      </div>
    );
  }

  const handleBack = () => {
    if (step === 'configure') {
      // If deep linked, maybe go back to catalog home or clear params?
      if (initialType) {
        // If we came from Catalog Page with deep link, going back should go to Catalog Page
        navigate('/catalog/stairs');
      } else {
        setStep('select');
        setSelectedType(null);
      }
    } else {
      navigate(-1);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col font-sans">
      {/* HEADER */}
      <div className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between sticky top-0 z-10 shadow-sm">
        <div className="flex items-center gap-4">
          <button
            onClick={handleBack}
            className="text-gray-500 hover:text-navy p-2 rounded-full hover:bg-gray-100 transition-all"
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-xl font-bold text-navy">
              {step === 'select' ? 'Nueva Escalera' : `Configurando ${selectedType}`}
            </h1>
            <p className="text-xs text-gray-400">
              {presupuestoId
                ? `Añadiendo a Presupuesto #${presupuestoId.slice(0, 6)}`
                : isCatalogMode
                  ? 'Catálogo de Productos'
                  : 'Modo Prueba / Configurador'}
            </p>
          </div>
        </div>
      </div>

      {/* CONTENT */}
      <div className="flex-1 w-full max-w-7xl mx-auto p-4 md:p-8">
        {step === 'select' ? (
          <div className="max-w-5xl mx-auto">
            {/* Banner Advice */}
            {isTestMode && (
              <div className="bg-blue-50 border border-blue-100 p-4 rounded-lg text-blue-800 text-sm mb-6 max-w-2xl mx-auto text-center">
                Estás en <strong>Modo Prueba</strong>. Puedes configurar y ver precios, pero no se
                guardará en ningún presupuesto.
              </div>
            )}

            <div className="mb-8 text-center">
              <h2 className="text-2xl font-bold text-navy mb-2">Selecciona el tipo de escalera</h2>
              <p className="text-gray-500">Elige entre modelos prefabricados o de obra integrada</p>
            </div>
            <StairSelector onSelect={handleSelect} hasPool={true} />
          </div>
        ) : (
          <div className="flex flex-col gap-8">
            <StairConfigurator
              type={selectedType!}
              // No initial params, Configurator sets defaults with StairPoolSelector
              pricingConfig={pricingConfig} // PASSED CONFIG FROM FIRESTORE
              onSave={handleSave}
              onCancel={handleBack}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default StairBuilder;
