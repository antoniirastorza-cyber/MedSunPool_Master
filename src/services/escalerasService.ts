import { doc, getDoc, setDoc } from 'firebase/firestore';
import type { StairPricingConfig } from '../types/stairs';
import { DEFAULT_PRICING_CONFIG } from './escalerasCalculator';
import { db } from './firebase';

/**
 * Configuración global de escaleras estándar
 */
export interface ConfiguracionEscalerasGlobal {
  id: string;
  escalera_exterior_estandar: {
    habilitada: boolean;
    aplicar_automaticamente_nuevas: boolean;
    nombre: string;
    descripcion: string;
    usar_precio_m2: boolean;
    precio_m2_override?: number;
  };
  updatedAt: any;
}

/**
 * Obtiene la configuración global de escaleras estándar
 */
export const getConfiguracionEscalerasGlobal =
  async (): Promise<ConfiguracionEscalerasGlobal | null> => {
    try {
      const docRef = doc(db, 'configuracion_general', 'escaleras_estandar');
      const docSnap = await getDoc(docRef);

      if (!docSnap.exists()) {
        // Retornar configuración por defecto si no existe
        return {
          id: 'escaleras_estandar',
          escalera_exterior_estandar: {
            habilitada: false,
            aplicar_automaticamente_nuevas: false,
            nombre: 'Escalera Exterior Estándar',
            descripcion: 'Escalera de obra exterior incluida en piscinas nuevas',
            usar_precio_m2: true,
          },
          updatedAt: new Date(),
        };
      }

      return { id: docSnap.id, ...docSnap.data() } as ConfiguracionEscalerasGlobal;
    } catch (error) {
      console.error('Error fetching escaleras config:', error);
      return null;
    }
  };

/**
 * Guarda la configuración global de escaleras estándar
 */
export const saveConfiguracionEscalerasGlobal = async (
  config: ConfiguracionEscalerasGlobal
): Promise<void> => {
  try {
    const docRef = doc(db, 'configuracion_general', 'escaleras_estandar');
    await setDoc(docRef, {
      escalera_exterior_estandar: config.escalera_exterior_estandar,
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Error saving escaleras config:', error);
    throw new Error('No se pudo guardar la configuración de escaleras');
  }
};

/**
 * Obtiene la configuración de precios de escaleras desde Firestore
 */
export const getStairPricingConfig = async (): Promise<StairPricingConfig> => {
  try {
    const pricesRef = doc(db, 'config_escaleras', 'precios');
    const matsRef = doc(db, 'config_escaleras', 'recubrimientos');

    const [pricesSnap, matsSnap] = await Promise.all([getDoc(pricesRef), getDoc(matsRef)]);

    const config = { ...DEFAULT_PRICING_CONFIG };

    if (pricesSnap.exists()) {
      const data = pricesSnap.data();
      if (data.precios_base) config.precios_base = data.precios_base;
      if (data.iva !== undefined) config.iva = data.iva;
    }

    if (matsSnap.exists()) {
      const data = matsSnap.data();
      if (data.recubrimientos) {
        config.materiales_recubrimiento = data.recubrimientos;
      }
    }

    return config;
  } catch (error) {
    console.error('Error loading stair pricing config:', error);
    return DEFAULT_PRICING_CONFIG;
  }
};

/**
 * Resultado del cálculo de escalera exterior estándar
 */
export interface EscaleraEstandarResult {
  aplicable: boolean;
  costeBase: number;
  costeObra: number;
  costeTotal: number;
  precioM2: number;
  superficieVaso: number;
  detalles: string;
}

/**
 * Calcula el coste de la escalera exterior estándar para una piscina nueva
 * @param superficieVaso - Superficie del vaso en m² (largo × ancho)
 * @returns Resultado del cálculo o null si no aplica
 */
export const calcularEscaleraExteriorEstandar = async (
  superficieVaso: number
): Promise<EscaleraEstandarResult | null> => {
  try {
    // 1. Obtener configuración global
    const configGlobal = await getConfiguracionEscalerasGlobal();

    if (!configGlobal?.escalera_exterior_estandar.habilitada) {
      return null;
    }

    if (!configGlobal.escalera_exterior_estandar.aplicar_automaticamente_nuevas) {
      return null;
    }

    // 2. Obtener configuración de precios
    const pricingConfig = await getStairPricingConfig();

    // 3. Determinar precio por m²
    const precioM2 =
      configGlobal.escalera_exterior_estandar.precio_m2_override ||
      pricingConfig.precios_base.exterior.precio_m2;

    // 4. Calcular costes
    const costeBase = superficieVaso * precioM2;
    const costeObra = pricingConfig.precios_base.exterior.coste_obra_base;
    const costeTotal = costeBase + costeObra;

    return {
      aplicable: true,
      costeBase,
      costeObra,
      costeTotal,
      precioM2,
      superficieVaso,
      detalles: `Escalera exterior estándar: ${superficieVaso.toFixed(2)}m² × ${precioM2}€/m² + ${costeObra}€ obra base`,
    };
  } catch (error) {
    console.error('Error calculando escalera estándar:', error);
    return null;
  }
};
