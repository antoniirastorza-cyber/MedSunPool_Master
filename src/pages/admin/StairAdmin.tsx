import { doc, getDoc, setDoc, writeBatch } from 'firebase/firestore';
import { CheckCircle2, PlayCircle, Save, Settings } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DEFAULT_PRICING_CONFIG } from '../../services/escalerasCalculator';
import {
  ConfiguracionEscalerasGlobal,
  getConfiguracionEscalerasGlobal,
  saveConfiguracionEscalerasGlobal,
} from '../../services/escalerasService';
import { db } from '../../services/firebase';
import { StairPricingConfig } from '../../types/stairs';

const StairAdmin: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState<StairPricingConfig>(DEFAULT_PRICING_CONFIG);
  const [configGlobal, setConfigGlobal] = useState<ConfiguracionEscalerasGlobal | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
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
          loadedConfig.precios_base = pricesSnap.data().precios_base || loadedConfig.precios_base; // Careful merge
          // Or just override if structure matches exactly
          const data = pricesSnap.data() as Partial<StairPricingConfig>;
          if (data.precios_base) loadedConfig.precios_base = data.precios_base;
          if (data.iva) loadedConfig.iva = data.iva;
        }

        if (matsSnap.exists()) {
          const data = matsSnap.data();
          if (data.recubrimientos) {
            loadedConfig.materiales_recubrimiento = data.recubrimientos;
          }
        }

        setConfig(loadedConfig);

        // Load Global Config
        const globalConfig = await getConfiguracionEscalerasGlobal();
        setConfigGlobal(globalConfig);
      } catch (e) {
        console.error('Error loading config:', e);
      } finally {
        setLoading(false);
      }
    };
    loadConfig();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      // 1. Save Prices
      const pricesRef = doc(db, 'config_escaleras', 'precios');
      await setDoc(pricesRef, {
        precios_base: config.precios_base,
        iva: config.iva,
      });

      // 2. Save Materials
      const matsRef = doc(db, 'config_escaleras', 'recubrimientos');
      await setDoc(matsRef, {
        recubrimientos: config.materiales_recubrimiento,
      });

      // 3. Sync INOX Products to Catalog
      const batch = writeBatch(db);

      const inoxModels = [3, 4, 5, 6];
      for (const model of inoxModels) {
        const prodRef = doc(db, 'productos', `escalera_inox_${model}`);
        const price = config.precios_base.inox[model];

        batch.set(
          prodRef,
          {
            tipo: 'inox',
            nombre: `Escalera INOX ${model} escalones`,
            descripcion: 'Escalera prefabricada de acero inoxidable AISI 316 para piscina.',
            modelo: model,
            numero_escalones: model,
            precio: price,
            categoria: 'escaleras',
            categoria_id: 'escaleras',
            unidad: 'ud',
            active: true,
            visible: true,
            updatedAt: new Date().toISOString(),
          },
          { merge: true }
        );
      }

      await batch.commit();

      // Save Global Config
      if (configGlobal) {
        await saveConfiguracionEscalerasGlobal(configGlobal);
      }

      alert('Configuración guardada y Catálogo actualizado correctamente.');
    } catch (e) {
      console.error('Error saving:', e);
      alert('Error al guardar configuración.');
    } finally {
      setSaving(false);
    }
  };

  const handleChangeBase = (path: string, val: string) => {
    const numInfo = parseFloat(val);
    if (isNaN(numInfo)) return;

    // Deep update helper
    const newConfig = JSON.parse(JSON.stringify(config));
    const parts = path.split('.');
    let current = newConfig;
    for (let i = 0; i < parts.length - 1; i++) {
      current = current[parts[i]];
    }
    current[parts[parts.length - 1]] = numInfo;
    setConfig(newConfig);
  };

  const handleMaterialChange = (
    idx: number,
    field: 'precio_ml_default' | 'nombre',
    val: string | number
  ) => {
    const newConfig = { ...config };
    if (!newConfig.materiales_recubrimiento) return;

    const newMats = [...newConfig.materiales_recubrimiento];
    newMats[idx] = { ...newMats[idx], [field]: val };
    newConfig.materiales_recubrimiento = newMats;
    setConfig(newConfig);
  };

  if (loading)
    return <div className="p-8 text-center text-gray-500">Cargando configuración...</div>;

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-2xl font-bold text-navy flex items-center gap-2">
          <Settings className="text-cyan" />
          Administración de Escaleras
        </h1>
        <div className="flex gap-4">
          <button
            onClick={() => navigate('/stairs?mode=test')} // Opens in test mode
            className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg font-bold text-gray-600 hover:bg-gray-50"
          >
            <PlayCircle size={20} />
            Probar Configurador
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-2 px-6 py-2 bg-cyan text-white rounded-lg font-bold hover:bg-[#138496] disabled:opacity-50"
          >
            <Save size={20} />
            {saving ? 'Guardando...' : 'Guardar Cambios'}
          </button>
        </div>
      </div>

      {/* GLOBAL CONFIGURATION - STANDARD STAIR */}
      {configGlobal && (
        <div className="bg-gradient-to-r from-cyan-50 to-blue-50 p-6 rounded-xl shadow-soft mb-8 border-2 border-cyan-200">
          <h2 className="text-lg font-bold text-navy mb-4 flex items-center gap-2">
            <CheckCircle2 className="text-cyan" />
            Escalera Exterior Estándar (Piscinas Nuevas)
          </h2>

          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <input
                type="checkbox"
                checked={configGlobal.escalera_exterior_estandar.habilitada}
                onChange={e => {
                  setConfigGlobal({
                    ...configGlobal,
                    escalera_exterior_estandar: {
                      ...configGlobal.escalera_exterior_estandar,
                      habilitada: e.target.checked,
                    },
                  });
                }}
                className="w-5 h-5 cursor-pointer"
                id="stair-enabled"
              />
              <label htmlFor="stair-enabled" className="font-bold text-gray-700 cursor-pointer">
                Habilitar escalera exterior estándar
              </label>
            </div>

            <div className="flex items-center gap-4">
              <input
                type="checkbox"
                checked={configGlobal.escalera_exterior_estandar.aplicar_automaticamente_nuevas}
                onChange={e => {
                  setConfigGlobal({
                    ...configGlobal,
                    escalera_exterior_estandar: {
                      ...configGlobal.escalera_exterior_estandar,
                      aplicar_automaticamente_nuevas: e.target.checked,
                    },
                  });
                }}
                className="w-5 h-5 cursor-pointer"
                id="stair-auto"
                disabled={!configGlobal.escalera_exterior_estandar.habilitada}
              />
              <label
                htmlFor="stair-auto"
                className={`font-bold ${!configGlobal.escalera_exterior_estandar.habilitada ? 'text-gray-400' : 'text-gray-700'} cursor-pointer`}
              >
                Aplicar automáticamente en presupuestos de piscinas nuevas
              </label>
            </div>

            <div className="bg-white p-4 rounded-lg border border-cyan-100">
              <p className="text-sm text-gray-600 mb-2">
                <strong>Cálculo:</strong> Superficie del vaso (largo × ancho) × Precio m² + Coste
                obra base
              </p>
              <p className="text-sm text-cyan-600 font-mono bg-cyan-50 p-2 rounded">
                <strong>Ejemplo:</strong> 8m × 4m = 32m² × {config.precios_base.exterior.precio_m2}
                €/m² + {config.precios_base.exterior.coste_obra_base}€ ={' '}
                {(
                  32 * config.precios_base.exterior.precio_m2 +
                  config.precios_base.exterior.coste_obra_base
                ).toFixed(2)}
                €
              </p>
              {configGlobal.escalera_exterior_estandar.aplicar_automaticamente_nuevas && (
                <div className="mt-3 p-2 bg-green-50 border border-green-200 rounded text-sm text-green-700 flex items-center gap-2">
                  <CheckCircle2 size={16} />
                  <span>
                    Se añadirá automáticamente a todos los presupuestos de piscinas nuevas
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* INOX PRICING */}
        <div className="bg-white p-6 rounded-xl shadow-soft">
          <h2 className="text-lg font-bold text-navy mb-4 border-b pb-2">Precios Modelos INOX</h2>
          <p className="text-sm text-gray-400 mb-4">
            Estos precios se reflejarán directamente en el Catálogo de Productos.
          </p>

          <div className="space-y-4">
            {[3, 4, 5, 6].map(model => (
              <div key={model} className="flex justify-between items-center">
                <label className="font-bold text-gray-600">Modelo {model} Escalones</label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={config.precios_base.inox[model]}
                    onChange={e => handleChangeBase(`precios_base.inox.${model}`, e.target.value)}
                    className="w-24 p-2 border rounded text-right font-mono"
                  />
                  <span className="text-gray-500">€</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* INTERIOR / EXTERIOR BASE */}
        <div className="bg-white p-6 rounded-xl shadow-soft">
          <h2 className="text-lg font-bold text-navy mb-4 border-b pb-2">Precios Base Obra</h2>

          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <label className="font-bold text-gray-600">Interior Recta (Fijo)</label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  value={config.precios_base.interior_recta_base}
                  onChange={e =>
                    handleChangeBase('precios_base.interior_recta_base', e.target.value)
                  }
                  className="w-24 p-2 border rounded text-right font-mono"
                />
                <span className="text-gray-500">€</span>
              </div>
            </div>

            <div className="flex justify-between items-center">
              <label className="font-bold text-gray-600">Interior Circular (Fijo)</label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  value={config.precios_base.interior_circular_base}
                  onChange={e =>
                    handleChangeBase('precios_base.interior_circular_base', e.target.value)
                  }
                  className="w-24 p-2 border rounded text-right font-mono"
                />
                <span className="text-gray-500">€</span>
              </div>
            </div>

            <div className="border-t pt-4 mt-4">
              <h3 className="font-bold text-sm text-gray-400 uppercase mb-3">Exterior</h3>
              <div className="flex justify-between items-center mb-2">
                <label className="font-bold text-gray-600">Precio m² Superficie</label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={config.precios_base.exterior.precio_m2}
                    onChange={e =>
                      handleChangeBase('precios_base.exterior.precio_m2', e.target.value)
                    }
                    className="w-24 p-2 border rounded text-right font-mono"
                  />
                  <span className="text-gray-500">€/m²</span>
                </div>
              </div>
              <div className="flex justify-between items-center">
                <label className="font-bold text-gray-600">Coste Obra (Base)</label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={config.precios_base.exterior.coste_obra_base}
                    onChange={e =>
                      handleChangeBase('precios_base.exterior.coste_obra_base', e.target.value)
                    }
                    className="w-24 p-2 border rounded text-right font-mono"
                  />
                  <span className="text-gray-500">€</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* RECUBRIMIENTOS */}
        <div className="bg-white p-6 rounded-xl shadow-soft md:col-span-2">
          <h2 className="text-lg font-bold text-navy mb-4 border-b pb-2">
            Materiales Recubrimiento
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {config.materiales_recubrimiento?.map((mat, idx) => (
              <div
                key={mat.id}
                className="flex justify-between items-center p-3 bg-gray-50 rounded text-sm"
              >
                <span className="font-bold text-gray-700">{mat.nombre}</span>
                <div className="flex items-center gap-2">
                  <span className="text-gray-400 font-bold">Precio:</span>
                  <input
                    type="number"
                    value={mat.precio_ml_default || 0}
                    onChange={e =>
                      handleMaterialChange(idx, 'precio_ml_default', parseFloat(e.target.value))
                    }
                    className="w-20 p-1 border rounded text-right font-mono"
                  />
                  <span className="text-gray-500">€/ml</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default StairAdmin;
