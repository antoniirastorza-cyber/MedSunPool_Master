import React, { createContext, useContext, useState, ReactNode } from 'react';
import {
  Presupuesto,
  Piscina,
  ModoPresupuesto,
  Escalera,
  Cubierta,
  Material,
  Playa,
  Jacuzzi,
  ComponentePresupuesto,
  AnalisisTerreno,
  EstadoPresupuesto,
} from '../types/presupuestos';
import { crearPresupuesto, actualizarPresupuesto } from '../services/presupuestosService';

interface PresupuestosContextType {
  currentPresupuesto: Partial<Presupuesto>;
  analisisTerreno: AnalisisTerreno | null;
  step: number;

  setStep: (step: number) => void;
  nextStep: () => void;
  prevStep: () => void;
  setModoPresupuesto: (modo: ModoPresupuesto) => void;

  updatePiscina: (piscina: Piscina) => void;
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
  setFotoTerrenoUrl: (url: string) => void;

  // FASE 6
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

export const PresupuestosProvider: React.FC<PresupuestosProviderProps> = ({ children }) => {
  const [currentPresupuesto, setCurrentPresupuesto] = useState<Partial<Presupuesto>>({
    fechaCreacion: new Date(),
    estado: 'BORRADOR',
    modo: null,
    playas: [],
    jacuzzis: [],
    items: [],
  });

  const [analisisTerreno, setAnalisisTerrenoState] = useState<AnalisisTerreno | null>(null);
  const [step, setStep] = useState(1);

  // ... (vuelvo a copiar lógica previa para mantener integridad)
  const nextStep = () => setStep(prev => prev + 1);
  const prevStep = () => setStep(prev => Math.max(1, prev - 1));
  const setModoPresupuesto = (modo: ModoPresupuesto) =>
    setCurrentPresupuesto(prev => ({ ...prev, modo }));
  const updatePiscina = (piscina: Piscina) => setCurrentPresupuesto(prev => ({ ...prev, piscina }));
  const updateEscalera = (escalera: Escalera) =>
    setCurrentPresupuesto(prev => ({ ...prev, escalera }));
  const updateCubierta = (cubierta: Cubierta) =>
    setCurrentPresupuesto(prev => ({ ...prev, cubierta }));
  const updateRecubrimiento = (recubrimiento: Material) =>
    setCurrentPresupuesto(prev => ({ ...prev, recubrimiento }));
  const updateCoronacion = (coronacion: Material) =>
    setCurrentPresupuesto(prev => ({ ...prev, coronacion }));

  const addPlaya = (playa: Playa) =>
    setCurrentPresupuesto(prev => ({ ...prev, playas: [...(prev.playas || []), playa] }));
  const removePlaya = (index: number) =>
    setCurrentPresupuesto(prev => {
      const list = [...(prev.playas || [])];
      list.splice(index, 1);
      return { ...prev, playas: list };
    });

  const addJacuzzi = (jacuzzi: Jacuzzi) =>
    setCurrentPresupuesto(prev => ({ ...prev, jacuzzis: [...(prev.jacuzzis || []), jacuzzi] }));
  const removeJacuzzi = (index: number) =>
    setCurrentPresupuesto(prev => {
      const list = [...(prev.jacuzzis || [])];
      list.splice(index, 1);
      return { ...prev, jacuzzis: list };
    });

  const addItem = (item: ComponentePresupuesto) => {
    setCurrentPresupuesto(prev => {
      const existing = prev.items?.find(i => i.id === item.id);
      if (existing) {
        return {
          ...prev,
          items: prev.items?.map(i => (i.id === item.id ? { ...i, cantidad: i.cantidad + 1 } : i)),
        };
      }
      return { ...prev, items: [...(prev.items || []), item] };
    });
  };

  const removeItem = (itemId: string) => {
    setCurrentPresupuesto(prev => ({ ...prev, items: prev.items?.filter(i => i.id !== itemId) }));
  };

  const updateItemQuantity = (itemId: string, quantity: number) => {
    if (quantity <= 0) {
      removeItem(itemId);
      return;
    }
    setCurrentPresupuesto(prev => ({
      ...prev,
      items: prev.items?.map(i => (i.id === itemId ? { ...i, cantidad: quantity } : i)),
    }));
  };

  const setAnalisisTerreno = (analisis: AnalisisTerreno | null) => {
    setAnalisisTerrenoState(analisis);
    if (analisis) {
      setCurrentPresupuesto(prev => ({ ...prev, analisisTerrenoId: analisis.id }));
    }
  };

  const setFotoTerrenoUrl = (url: string) => {
    setCurrentPresupuesto(prev => ({ ...prev, fotoTerrenoUrl: url }));
  };

  const updatePresupuesto = (data: Partial<Presupuesto>) => {
    setCurrentPresupuesto(prev => ({ ...prev, ...data, fechaActualizacion: new Date() }));
  };

  // --- FASE 6 ACTIONS ---

  const calculateTotal = (): number => {
    // Implementación simple del total (se podría refinar)
    let total = 0;
    // Añadir items
    total += (currentPresupuesto.items || []).reduce(
      (acc, i) => acc + i.precioUnitario * i.cantidad,
      0
    );
    // Añadir extras materiales/playas seria necesario si estuvieran costeados numéricamente
    // Por simplicidad de la demo, sumamos coste playas
    total += (currentPresupuesto.playas || []).reduce((acc, p) => acc + p.costeTotal, 0);
    return total;
  };

  const saveDraft = async () => {
    const total = calculateTotal();
    const presupuestoCompleto = {
      ...currentPresupuesto,
      subtotal: total,
      iva: total * 0.21,
      total: total * 1.21,
      estado: 'BORRADOR' as EstadoPresupuesto,
    };

    try {
      if (presupuestoCompleto.id) {
        await actualizarPresupuesto(presupuestoCompleto.id, presupuestoCompleto);
        return presupuestoCompleto.id;
      } else {
        const id = await crearPresupuesto(presupuestoCompleto as Presupuesto);
        setCurrentPresupuesto(prev => ({ ...prev, id }));
        return id;
      }
    } catch (err) {
      console.error('Error saving draft', err);
      throw err;
    }
  };

  const submitForReview = async () => {
    const total = calculateTotal();
    const presupuestoCompleto = {
      ...currentPresupuesto,
      subtotal: total,
      iva: total * 0.21,
      total: total * 1.21,
      estado: 'EN_REVISION' as EstadoPresupuesto,
    };

    try {
      // Si ya tiene ID actualizamos, si no creamos
      if (presupuestoCompleto.id) {
        await actualizarPresupuesto(presupuestoCompleto.id, presupuestoCompleto);
        setCurrentPresupuesto(presupuestoCompleto);
        return presupuestoCompleto.id;
      } else {
        const id = await crearPresupuesto(presupuestoCompleto as Presupuesto);
        setCurrentPresupuesto({ ...presupuestoCompleto, id });
        return id;
      }
    } catch (err) {
      console.error('Error submitting', err);
      throw err;
    }
  };

  const resetPresupuesto = () => {
    setCurrentPresupuesto({
      fechaCreacion: new Date(),
      estado: 'BORRADOR',
      modo: null,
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
        analisisTerreno,
        step,
        setStep,
        nextStep,
        prevStep,
        setModoPresupuesto,
        updatePiscina,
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
        setFotoTerrenoUrl,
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
