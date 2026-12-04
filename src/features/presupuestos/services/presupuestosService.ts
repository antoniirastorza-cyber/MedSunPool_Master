import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { FIRESTORE_COLLECTIONS } from '../../../constants/firestore';
import { catalogService } from '../../../services/catalogService';
import { climatizacionService } from '../../../services/climatizacionService';
import { getConfig } from '../../../services/configuracionService';
import { db } from '../../../services/firebase';
import { iluminacionService } from '../../../services/iluminacionService';
import { limpiezaService } from '../../../services/limpiezaService';
import { generateQuotePDF } from '../../../services/pdfService';
import { getPreciosBase } from '../../../services/preciosBaseService';
import { getProducts } from '../../../services/productosService';
import { getTratamientoAguaItems } from '../../../services/tratamientoAguaService';
import {
  AnalisisTerreno,
  ComponentePresupuesto,
  Dimensiones,
  EstadoPresupuesto,
  Presupuesto,
  PresupuestoDesglose,
} from '../types/presupuestos';
import { presupuestoToQuotePayload } from '../utils/presupuestoAdapter';
import { calcularDesglosePresupuesto } from '../utils/presupuestoCalculator';

// --- FUNCIONES DE CÁLCULO (FASE 3, 4, 5) ---
export const calcularMetrosPiscina = (
  largo: number,
  ancho: number,
  profundidadMedia: number
): { metrosCuadrados: number; metrosLineales: number; volumen: number } => {
  if (!largo || !ancho || !profundidadMedia) {
    return { metrosCuadrados: 0, metrosLineales: 0, volumen: 0 };
  }
  const areaFondo = largo * ancho;
  const areaParedes = largo * profundidadMedia * 2 + ancho * profundidadMedia * 2;
  const metrosCuadrados = areaFondo + areaParedes;
  const metrosLineales = (largo + ancho) * 2;
  const volumen = largo * ancho * profundidadMedia;

  return {
    metrosCuadrados: Number(metrosCuadrados.toFixed(2)),
    metrosLineales: Number(metrosLineales.toFixed(2)),
    volumen: Number(volumen.toFixed(2)),
  };
};

export const recalculateMetrics = (dims: Dimensiones) => {
  return calcularMetrosPiscina(dims.largo, dims.ancho, dims.profundidadMedia);
};

export const calcularCostePlaya = (superficie: number, precioM2: number): number => {
  return Number((superficie * precioM2).toFixed(2));
};

export const analizarTerrenoSimulado = async (
  presupuestoId: string,
  imageUrl: string
): Promise<AnalisisTerreno> => {
  console.log(`Analizando ${imageUrl} para ${presupuestoId}`);
  // Simulación de IA (Gemini Vision) - Esto se mantendrá simulado hasta integración real de IA
  await new Promise(resolve => setTimeout(resolve, 2000));
  return {
    id: `analisis_${Date.now()}`,
    presupuestoId,
    desnivelDetectado: true,
    tipoSueloEstimado: 'Rocoso/Compacto',
    accesoMaquinaria: 'regular',
    observacionesIA: 'Se detecta un desnivel del 10%. Acceso limitado.',
    costesExtraSugeridos: [
      { concepto: 'Plus Desnivel', importe: 450 },
      { concepto: 'Picado extra', importe: 800 },
    ],
  };
};

/**
 * Obtiene el catálogo unificado de componentes desde todos los servicios
 */
export const getCatalogoComponentes = async (): Promise<ComponentePresupuesto[]> => {
  const catalogo: ComponentePresupuesto[] = [];

  // 1. Limpieza (Robots)
  try {
    const robots = await limpiezaService.getRobots();
    robots.forEach(r => {
      if (r.activo) {
        catalogo.push({
          id: r.id,
          categoria: 'limpieza',
          nombre: r.nombre, // ej: "Robot Dolphin X55"
          cantidad: 1,
          precioUnitario: r.precio,
          variante: r.gama,
        });
      }
    });
  } catch (e) {
    console.error('Err loading robots', e);
  }

  // 2. Climatización (Auxiliares: Bomba Calor, Mantas)
  try {
    // Auxiliares
    const auxClima = await climatizacionService.getComponentesAuxiliares();
    auxClima.forEach(c => {
      catalogo.push({
        id: c.id,
        categoria: 'climatizacion',
        nombre: c.nombre,
        cantidad: 1,
        precioUnitario: c.precio,
        variante: c.tipo,
      });
    });

    // Sistemas (Bombas de Calor / Solar) como productos únicos
    const sistemasClima = await climatizacionService.getSistemas();
    sistemasClima.forEach(s => {
      if (s.activo) {
        const precioEstimado = s.precio_base_por_kw
          ? s.precio_base_por_kw * 10
          : s.precio_base_por_m2
            ? s.precio_base_por_m2 * 20
            : 0;
        catalogo.push({
          id: s.id,
          categoria: 'climatizacion',
          nombre: `Sistema ${s.nombre}`,
          cantidad: 1,
          precioUnitario: precioEstimado,
          variante: s.gama,
        });
      }
    });
  } catch (e) {
    console.error('Err loading clima', e);
  }

  // 3. Iluminación (Componentes sueltos como Focos extra)
  try {
    const sistemasIlum = await iluminacionService.getSistemas();
    sistemasIlum.forEach(s => {
      if (s.activo) {
        catalogo.push({
          id: s.id,
          categoria: 'iluminacion',
          nombre: `Foco ${s.nombre}`,
          cantidad: 1,
          precioUnitario: s.precio_por_foco,
          variante: s.tipo,
        });
      }
    });
  } catch (e) {
    console.error('Err loading iluminacion', e);
  }

  // 4. Tratamiento de Agua
  try {
    const tratamientos = await getTratamientoAguaItems();
    tratamientos.forEach(t => {
      if (t.activo !== false) {
        catalogo.push({
          id: t.id,
          categoria: 'tratamiento',
          nombre: t.nombre,
          cantidad: 1,
          precioUnitario: Number(t.precio || 0),
          variante: t.tipo,
        });
      }
    });
  } catch (e) {
    console.error('Err loading tratamiento agua', e);
  }

  // 5. Productos Generales
  try {
    const productos = await getProducts(true);
    productos.forEach(p => {
      catalogo.push({
        id: p.id!,
        categoria: 'otro',
        nombre: p.nombre,
        cantidad: 1,
        precioUnitario: p.precioConIVA || p.precioBase,
        variante: p.categoria,
      });
    });
  } catch (e) {
    console.error('Err loading productos', e);
  }

  return catalogo;
};

// --- FASE 6: CRUD FIRESTORE REAL ---

/**
 * Crea un nuevo presupuesto en la colección 'presupuestos'
 */
export const crearPresupuesto = async (presupuesto: Presupuesto): Promise<string> => {
  try {
    const dataToSave = {
      ...presupuesto,
      fechaCreacion: serverTimestamp(),
      fechaActualizacion: serverTimestamp(),
    };

    const ref = await addDoc(collection(db, FIRESTORE_COLLECTIONS.PRESUPUESTOS), dataToSave);
    console.log('🔥 [Firestore] Presupuesto creado con ID:', ref.id);
    return ref.id;
  } catch (error) {
    console.error('Error creando presupuesto:', error);
    throw error;
  }
};

/**
 * Actualiza un presupuesto existente
 */
export const actualizarPresupuesto = async (
  id: string,
  data: Partial<Presupuesto>
): Promise<void> => {
  try {
    const ref = doc(db, FIRESTORE_COLLECTIONS.PRESUPUESTOS, id);
    const dataToUpdate = {
      ...data,
      fechaActualizacion: serverTimestamp(),
    };

    await updateDoc(ref, dataToUpdate);
    console.log(`🔥 [Firestore] Presupuesto ${id} actualizado`);
  } catch (error) {
    console.error(`Error actualizando presupuesto ${id}:`, error);
    throw error;
  }
};

/**
 * Obtiene un presupuesto por ID
 */
export const obtenerPresupuestoPorId = async (id: string): Promise<Presupuesto | null> => {
  try {
    const snap = await getDoc(doc(db, FIRESTORE_COLLECTIONS.PRESUPUESTOS, id));
    if (snap.exists()) {
      const data = snap.data();
      // Convertir timestamps de Firestore a Date js si es necesario
      return {
        id: snap.id,
        ...data,
        fechaCreacion: data.fechaCreacion?.toDate ? data.fechaCreacion.toDate() : new Date(),
        fechaActualizacion: data.fechaActualizacion?.toDate
          ? data.fechaActualizacion.toDate()
          : new Date(),
      } as Presupuesto;
    }
    return null;
  } catch (error) {
    console.error(`Error obteniendo presupuesto ${id}:`, error);
    return null;
  }
};

/**
 * Obtiene presupuestos filtrados por estado (Para AdminPanel)
 */
export const obtenerPresupuestosPorEstado = async (
  estado: EstadoPresupuesto
): Promise<Presupuesto[]> => {
  try {
    const q = query(
      collection(db, FIRESTORE_COLLECTIONS.PRESUPUESTOS),
      where('estado', '==', estado),
      orderBy('fechaActualizacion', 'desc')
    );

    const snap = await getDocs(q);

    return snap.docs.map(d => {
      const data = d.data();
      return {
        id: d.id,
        ...data,
        fechaCreacion: data.fechaCreacion?.toDate ? data.fechaCreacion.toDate() : new Date(),
        fechaActualizacion: data.fechaActualizacion?.toDate
          ? data.fechaActualizacion.toDate()
          : new Date(),
      } as Presupuesto;
    });
  } catch (error) {
    console.error('Error obteniendo presupuestos por estado:', error);
    return []; // Retornar vacío en error para no romper UI
  }
};

/**
 * Genera un PDF del presupuesto usando pdfService, catálogo y desglose económico real
 */
export const generarPdfPresupuesto = async (
  presupuesto: Partial<Presupuesto>,
  desglose?: PresupuestoDesglose
): Promise<void> => {
  try {
    console.log('📄 Generando PDF real para:', presupuesto.id || 'BORRADOR');

    const [config, catalogoItems] = await Promise.all([
      getConfig(),
      catalogService.getUnifiedCatalog().catch(err => {
        console.warn('No se pudo cargar el catálogo completo para el PDF:', err);
        return [];
      }),
    ]);

    const desgloseFinal =
      desglose ||
      calcularDesglosePresupuesto(presupuesto, {
        preciosBase: await getPreciosBase().catch(() => []),
        config,
      });

    const payload = presupuestoToQuotePayload(presupuesto, desgloseFinal, config);
    await generateQuotePDF(payload, config, catalogoItems);
  } catch (e) {
    console.error('Error generando PDF:', e);
    throw e;
  }
};
// End of file
