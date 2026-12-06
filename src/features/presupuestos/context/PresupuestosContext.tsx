import React, { createContext, useContext, useEffect, useMemo, useState, ReactNode } from 'react';
import { getConfig } from '../../../services/configuracionService';
import { auth } from '../../../services/firebase';
import { getPreciosBase } from '../../../services/preciosBaseService';
import { ConfiguracionGeneral, PrecioBaseVaso } from '../../../types';
import { crearPresupuesto, actualizarPresupuesto } from '../services/presupuestosService';
import {
  AnalisisTerreno,
  CalidadPresupuesto,
  ComponentePresupuesto,
  Cubierta,
  DescuentoPresupuesto,
  Escalera,
  EstadoPresupuesto,
  ImpermeabilizacionSeleccion,
  Jacuzzi,
  Material,
  ModoPresupuesto,
  ObraCivilConfig,
  Piscina,
  Playa,
  Presupuesto,
  PresupuestoDesglose,
  TipoTerrenoExcavacion,
} from '../types/presupuestos';
import { stripUndefinedDeep } from '../utils/presupuestoAdapter';
import { calcularDesglosePresupuesto } from '../utils/presupuestoCalculator';

export const WIZARD_STEPS_PISCINA = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14] as const;
export const WIZARD_STEPS_PRODUCTO = [1, 11, 14] as const;

interface PresupuestosContextType {
  currentPresupuesto: Partial<Presupuesto>;
  desglose: PresupuestoDesglose;
  analisisTerreno: AnalisisTerreno | null;
  config: ConfiguracionGeneral | null;
  preciosBase: PrecioBaseVaso[];
  step: number;
  activeSteps: readonly number[];
  currentStepIndex: number;

  setStep: (step: number) => void;
  nextStep: () => void;
  prevStep: () => void;
  setModoPresupuesto: (modo: ModoPresupuesto) => void;
  setCalidad: (calidad: CalidadPresupuesto) => void;
  setDescuento: (descuento?: DescuentoPresupuesto) => void;

  updatePiscina: (piscina: Piscina) => void;
  updateObraCivil: (partial: Partial<ObraCivilConfig>) => void;
  updateImpermeabilizacion: (imp?: ImpermeabilizacionSeleccion) => void;
  updateEscalera: (escalera: Escalera) => void;
  updateCubierta: (cubierta: Cubierta) => void;
  updateRecubrimiento: (material: Material) => void;
  updateCoronacion: (material: Material) => void;

  addPlaya: (playa: Playa) => void;
  removePlaya: (index: number) => void;
  addJacuzzi: (jacuzzi: Jacuzzi) => void;
  removeJacuzzi: (index: number) => void;

  addItem: (item: ComponentePresupuesto) => void;
  removeItem: (itemId: string) => void;
  updateItemQuantity: (itemId: string, quantity: number) => void;

  setAnalisisTerreno: (analisis: AnalisisTerreno | null) => void;
  aplicarDiagnosticoTerreno: (opts: {
    tipoTerreno?: TipoTerrenoExcavacion;
    sobrecostes?: { concepto: string; importe: number }[];
  }) => void;
  setFotoTerrenoUrl: (url: string) => void;
  setCaptura3dUrl: (url?: string) => void;
  setComposicion3dUrl: (url?: string) => void;
  setRenderIaUrl: (url?: string, modelo?: string) => void;
  setStorageWarning: (warning?: string) => void;

  saveDraft: () => Promise<string | undefined>;
  submitForReview: () => Promise<string | undefined>;

  updatePresupuesto: (data: Partial<Presupuesto>) => void;
  resetPresupuesto: () => void;
}

const PresupuestosContext = createContext<PresupuestosContextType | undefined>(undefined);

export const usePresupuestos = () => {
  const context = useContext(PresupuestosContext);
  if (!context) {
    throw new Error('usePresupuestos debe usarse dentro de un PresupuestosProvider');
  }
  return context;
};

interface PresupuestosProviderProps {
  children: ReactNode;
}

const DEFAULT_OBRA_CIVIL: ObraCivilConfig = {
  tipoObra: 'nueva',
  incluirExcavacion: true,
  incluirVasoEstructura: true,
  tipoTerreno: 'normal',
};

export const PresupuestosProvider: React.FC<PresupuestosProviderProps> = ({ children }) => {
  const [rawPresupuesto, setRawPresupuesto] = useState<Partial<Presupuesto>>({
    fechaCreacion: new Date(),
    estado: 'BORRADOR',
    modo: null,
    calidad: 'Estándar',
    obraCivil: { ...DEFAULT_OBRA_CIVIL },
    playas: [],
    jacuzzis: [],
    items: [],
  });

  const [analisisTerreno, setAnalisisTerrenoState] = useState<AnalisisTerreno | null>(null);
  const [step, setStep] = useState(1);
  const [config, setConfig] = useState<ConfiguracionGeneral | null>(null);
  const [preciosBase, setPreciosBase] = useState<PrecioBaseVaso[]>([]);

  useEffect(() => {
    let active = true;
    const loadPricingMasterData = async () => {
      try {
        const [loadedConfig, loadedBases] = await Promise.all([getConfig(), getPreciosBase()]);
        if (active) {
          setConfig(loadedConfig);
          setPreciosBase(loadedBases);
        }
      } catch (err) {
        console.error('Error loading pricing config/bases in PresupuestosProvider:', err);
      }
    };
    loadPricingMasterData();
    return () => {
      active = false;
    };
  }, []);

  const activeSteps: readonly number[] = useMemo(() => {
    return rawPresupuesto.modo === 'producto_suelto'
      ? WIZARD_STEPS_PRODUCTO
      : WIZARD_STEPS_PISCINA;
  }, [rawPresupuesto.modo]);

  const currentStepIndex = useMemo(() => {
    const idx = activeSteps.indexOf(step);
    return idx >= 0 ? idx : 0;
  }, [activeSteps, step]);

  const nextStep = () => {
    setStep(prev => {
      const idx = activeSteps.indexOf(prev);
      if (idx === -1) return activeSteps[0];
      return activeSteps[Math.min(activeSteps.length - 1, idx + 1)];
    });
  };

  const prevStep = () => {
    setStep(prev => {
      const idx = activeSteps.indexOf(prev);
      if (idx <= 0) return activeSteps[0];
      return activeSteps[idx - 1];
    });
  };

  const setModoPresupuesto = (modo: ModoPresupuesto) =>
    setRawPresupuesto(prev => ({ ...prev, modo, fechaActualizacion: new Date() }));

  const setCalidad = (calidad: CalidadPresupuesto) =>
    setRawPresupuesto(prev => ({ ...prev, calidad, fechaActualizacion: new Date() }));

  const setDescuento = (descuento?: DescuentoPresupuesto) =>
    setRawPresupuesto(prev => ({ ...prev, descuento, fechaActualizacion: new Date() }));

  const updatePiscina = (piscina: Piscina) =>
    setRawPresupuesto(prev => ({ ...prev, piscina, fechaActualizacion: new Date() }));
  const updateObraCivil = (partial: Partial<ObraCivilConfig>) =>
    setRawPresupuesto(prev => {
      const current = prev.obraCivil || DEFAULT_OBRA_CIVIL;
      let next: ObraCivilConfig = { ...current, ...partial };
      if (partial.tipoObra && partial.tipoObra !== current.tipoObra) {
        if (partial.tipoObra === 'reforma') {
          next = {
            ...next,
            incluirExcavacion: partial.incluirExcavacion ?? false,
            incluirVasoEstructura: partial.incluirVasoEstructura ?? false,
          };
        } else {
          next = {
            ...next,
            incluirExcavacion: partial.incluirExcavacion ?? true,
            incluirVasoEstructura: partial.incluirVasoEstructura ?? true,
          };
        }
      }
      return { ...prev, obraCivil: next, fechaActualizacion: new Date() };
    });
  const updateImpermeabilizacion = (impermeabilizacion?: ImpermeabilizacionSeleccion) =>
    setRawPresupuesto(prev => ({ ...prev, impermeabilizacion, fechaActualizacion: new Date() }));
  const updateEscalera = (escalera: Escalera) =>
    setRawPresupuesto(prev => ({ ...prev, escalera, fechaActualizacion: new Date() }));
  const updateCubierta = (cubierta: Cubierta) =>
    setRawPresupuesto(prev => ({ ...prev, cubierta, fechaActualizacion: new Date() }));
  const updateRecubrimiento = (recubrimiento: Material) =>
    setRawPresupuesto(prev => ({ ...prev, recubrimiento, fechaActualizacion: new Date() }));
  const updateCoronacion = (coronacion: Material) =>
    setRawPresupuesto(prev => ({ ...prev, coronacion, fechaActualizacion: new Date() }));

  const addPlaya = (playa: Playa) =>
    setRawPresupuesto(prev => ({
      ...prev,
      playas: [...(prev.playas || []), playa],
      fechaActualizacion: new Date(),
    }));
  const removePlaya = (index: number) =>
    setRawPresupuesto(prev => {
      const list = [...(prev.playas || [])];
      list.splice(index, 1);
      return { ...prev, playas: list, fechaActualizacion: new Date() };
    });

  const addJacuzzi = (jacuzzi: Jacuzzi) =>
    setRawPresupuesto(prev => ({
      ...prev,
      jacuzzis: [...(prev.jacuzzis || []), jacuzzi],
      fechaActualizacion: new Date(),
    }));
  const removeJacuzzi = (index: number) =>
    setRawPresupuesto(prev => {
      const list = [...(prev.jacuzzis || [])];
      list.splice(index, 1);
      return { ...prev, jacuzzis: list, fechaActualizacion: new Date() };
    });

  const addItem = (item: ComponentePresupuesto) => {
    setRawPresupuesto(prev => {
      const existing = prev.items?.find(i => i.id === item.id);
      if (existing) {
        return {
          ...prev,
          items: prev.items?.map(i => (i.id === item.id ? { ...i, cantidad: i.cantidad + 1 } : i)),
          fechaActualizacion: new Date(),
        };
      }
      return { ...prev, items: [...(prev.items || []), item], fechaActualizacion: new Date() };
    });
  };

  const removeItem = (itemId: string) => {
    setRawPresupuesto(prev => ({
      ...prev,
      items: prev.items?.filter(i => i.id !== itemId),
      fechaActualizacion: new Date(),
    }));
  };

  const updateItemQuantity = (itemId: string, quantity: number) => {
    if (quantity <= 0) {
      removeItem(itemId);
      return;
    }
    setRawPresupuesto(prev => ({
      ...prev,
      items: prev.items?.map(i => (i.id === itemId ? { ...i, cantidad: quantity } : i)),
      fechaActualizacion: new Date(),
    }));
  };

  const setAnalisisTerreno = (analisis: AnalisisTerreno | null) => {
    setAnalisisTerrenoState(analisis);
    setRawPresupuesto(prev => ({
      ...prev,
      analisisTerrenoId: analisis?.id,
      fechaActualizacion: new Date(),
    }));
  };

  const aplicarDiagnosticoTerreno = (opts: {
    tipoTerreno?: TipoTerrenoExcavacion;
    sobrecostes?: { concepto: string; importe: number }[];
  }) => {
    setRawPresupuesto(prev => ({
      ...prev,
      obraCivil: opts.tipoTerreno
        ? { ...(prev.obraCivil || DEFAULT_OBRA_CIVIL), tipoTerreno: opts.tipoTerreno }
        : prev.obraCivil,
      sobrecostesTerreno: opts.sobrecostes ?? [],
      fechaActualizacion: new Date(),
    }));
    setAnalisisTerrenoState(prev =>
      prev ? { ...prev, aplicadoAlPresupuesto: true } : prev
    );
  };

  const setFotoTerrenoUrl = (url: string) => {
    setRawPresupuesto(prev => ({ ...prev, fotoTerrenoUrl: url, fechaActualizacion: new Date() }));
  };

  const setCaptura3dUrl = (url?: string) => {
    setRawPresupuesto(prev => ({ ...prev, captura3dUrl: url, fechaActualizacion: new Date() }));
  };

  const setComposicion3dUrl = (url?: string) => {
    setRawPresupuesto(prev => ({ ...prev, composicion3dUrl: url, fechaActualizacion: new Date() }));
  };

  const setRenderIaUrl = (url?: string, modelo?: string) => {
    setRawPresupuesto(prev => ({
      ...prev,
      renderIaUrl: url,
      renderIaModelo: modelo,
      fechaActualizacion: new Date(),
    }));
  };

  const setStorageWarning = (storageWarning?: string) => {
    setRawPresupuesto(prev => ({ ...prev, storageWarning }));
  };

  const updatePresupuesto = (data: Partial<Presupuesto>) => {
    setRawPresupuesto(prev => ({ ...prev, ...data, fechaActualizacion: new Date() }));
  };

  const desglose = useMemo(
    () =>
      calcularDesglosePresupuesto(rawPresupuesto, {
        preciosBase,
        config,
        analisisTerreno: undefined,
      }),
    [rawPresupuesto, preciosBase, config]
  );

  const currentPresupuesto: Partial<Presupuesto> = useMemo(
    () => ({
      ...rawPresupuesto,
      userId: rawPresupuesto.userId || auth.currentUser?.uid,
      sobrecostesTerreno: rawPresupuesto.sobrecostesTerreno,
      costes: {
        excavacion: desglose.excavacion,
        vaso: desglose.vaso,
        impermeabilizacion: desglose.impermeabilizacion,
        recubrimiento: desglose.recubrimiento,
        coronacion: desglose.coronacion,
        filtracion: desglose.filtracion,
        escaleras: desglose.escaleras,
        climatizacion: desglose.climatizacion,
        iluminacion: desglose.iluminacion,
        limpieza: desglose.limpieza,
        tratamientoAgua: desglose.tratamientoAgua,
        playas: desglose.playas,
        jacuzzis: desglose.jacuzzis,
        cubierta: desglose.cubierta,
        accesoriosOtros: desglose.accesoriosOtros,
        sobrecostesTerreno: desglose.sobrecostesTerreno,
        subtotalPartidas: desglose.subtotalPartidas,
        ajusteCalidad: desglose.ajusteCalidad,
        descuento: desglose.importeDescuento,
        baseImponible: desglose.baseImponible,
        iva: desglose.iva,
        total: desglose.total,
      },
      lineasDetalle: desglose.lineasDetalle,
      subtotal: desglose.baseImponible,
      iva: desglose.iva,
      total: desglose.total,
    }),
    [rawPresupuesto, analisisTerreno, desglose]
  );

  const buildPersistablePresupuesto = (estado: EstadoPresupuesto): Presupuesto => {
    const uid = rawPresupuesto.userId || auth.currentUser?.uid;
    return stripUndefinedDeep({
      ...(currentPresupuesto as Presupuesto),
      userId: uid,
      fechaCreacion: rawPresupuesto.fechaCreacion || new Date(),
      fechaActualizacion: new Date(),
      estado,
      playas: currentPresupuesto.playas || [],
      jacuzzis: currentPresupuesto.jacuzzis || [],
      items: currentPresupuesto.items || [],
      subtotal: desglose.baseImponible,
      iva: desglose.iva,
      total: desglose.total,
    });
  };

  const saveDraft = async () => {
    const presupuestoCompleto = buildPersistablePresupuesto('BORRADOR');

    try {
      if (presupuestoCompleto.id) {
        await actualizarPresupuesto(presupuestoCompleto.id, presupuestoCompleto);
        setRawPresupuesto(prev => ({ ...prev, estado: 'BORRADOR' }));
        return presupuestoCompleto.id;
      } else {
        const id = await crearPresupuesto(presupuestoCompleto);
        setRawPresupuesto(prev => ({ ...prev, id, estado: 'BORRADOR' }));
        return id;
      }
    } catch (err) {
      console.error('Error saving draft', err);
      throw err;
    }
  };

  const submitForReview = async () => {
    const presupuestoCompleto = buildPersistablePresupuesto('EN_REVISION');

    try {
      if (presupuestoCompleto.id) {
        await actualizarPresupuesto(presupuestoCompleto.id, presupuestoCompleto);
        setRawPresupuesto(prev => ({ ...prev, estado: 'EN_REVISION' }));
        return presupuestoCompleto.id;
      } else {
        const id = await crearPresupuesto(presupuestoCompleto);
        setRawPresupuesto(prev => ({ ...prev, id, estado: 'EN_REVISION' }));
        return id;
      }
    } catch (err) {
      console.error('Error submitting', err);
      throw err;
    }
  };

  const resetPresupuesto = () => {
    setRawPresupuesto({
      fechaCreacion: new Date(),
      estado: 'BORRADOR',
      modo: null,
      calidad: 'Estándar',
      obraCivil: { ...DEFAULT_OBRA_CIVIL },
      playas: [],
      jacuzzis: [],
      items: [],
    });
    setAnalisisTerrenoState(null);
    setStep(1);
  };

  return (
    <PresupuestosContext.Provider
      value={{
        currentPresupuesto,
        desglose,
        analisisTerreno,
        config,
        preciosBase,
        step,
        activeSteps,
        currentStepIndex,
        setStep,
        nextStep,
        prevStep,
        setModoPresupuesto,
        setCalidad,
        setDescuento,
        updatePiscina,
        updateObraCivil,
        updateImpermeabilizacion,
        updateEscalera,
        updateCubierta,
        updateRecubrimiento,
        updateCoronacion,
        addPlaya,
        removePlaya,
        addJacuzzi,
        removeJacuzzi,
        addItem,
        removeItem,
        updateItemQuantity,
        setAnalisisTerreno,
        aplicarDiagnosticoTerreno,
        setFotoTerrenoUrl,
        setCaptura3dUrl,
        setComposicion3dUrl,
        setRenderIaUrl,
        setStorageWarning,
        saveDraft,
        submitForReview,
        updatePresupuesto,
        resetPresupuesto,
      }}
    >
      {children}
    </PresupuestosContext.Provider>
  );
};
