import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import { FIRESTORE_COLLECTIONS } from '../constants/firestore';
import { PiscinaPersonalizadaPayload } from '../types';
import { calcularEscaleraExteriorEstandar } from './escalerasService';
import { getGrupoFiltracionParaVolumen } from './filtracionService';
import { db } from './firebase';
import { crearEventoHistorial } from './historialPresupuestosService';
import { iluminacionService } from './iluminacionService';
import { notifyEvent } from './notificacionesService';

export const saveCustomQuote = async (quote: PiscinaPersonalizadaPayload): Promise<string> => {
  try {
    // Calculate standard exterior stair for new pools
    if (!quote.id && (quote.tipoPresupuesto === 'nueva' || !quote.tipoPresupuesto)) {
      const superficieVaso = quote.largo * quote.ancho;
      const escaleraEstandar = await calcularEscaleraExteriorEstandar(superficieVaso);

      if (escaleraEstandar?.aplicable) {
        // Add stair cost to quote
        quote.costes.escalera = escaleraEstandar.costeTotal;
        quote.costes.totalNeto += escaleraEstandar.costeTotal;
        quote.costes.total += escaleraEstandar.costeTotal;

        // Add detail line
        if (!quote.lineasDetalle) quote.lineasDetalle = [];
        quote.lineasDetalle.push({
          concepto: 'Escalera Exterior Estándar',
          tipo: 'ESCALERA',
          cantidad: 1,
          unidad: 'm²',
          base: superficieVaso,
          precioUnitario: escaleraEstandar.precioM2,
          subtotal: escaleraEstandar.costeTotal,
          descripcion: escaleraEstandar.detalles,
          metadata: {
            costeBase: escaleraEstandar.costeBase,
            costeObra: escaleraEstandar.costeObra,
          },
        });
      }

      // Calculate filtration group for new pools
      const volumen = quote.volumen || quote.largo * quote.ancho * quote.profundidadMax;
      const grupoFiltracion = await getGrupoFiltracionParaVolumen(volumen);

      if (grupoFiltracion) {
        // Add filtration cost to quote
        quote.costes.filtracion = grupoFiltracion.precio;
        quote.costes.equipamiento = (quote.costes.equipamiento || 0) + grupoFiltracion.precio;
        quote.costes.totalNeto += grupoFiltracion.precio;
        quote.costes.total += grupoFiltracion.precio;

        // Add detail line
        if (!quote.lineasDetalle) quote.lineasDetalle = [];
        quote.lineasDetalle.push({
          concepto: `Grupo Filtración ${grupoFiltracion.nombre}`,
          tipo: 'FILTRACION',
          cantidad: 1,
          unidad: 'ud',
          base: volumen,
          precioUnitario: grupoFiltracion.precio,
          subtotal: grupoFiltracion.precio,
          descripcion: `${grupoFiltracion.descripcion || ''} (${volumen.toFixed(1)}m³)`.trim(),
          metadata: {
            grupoId: grupoFiltracion.id,
            referencia: grupoFiltracion.numero,
            volumen: volumen,
            volumenMin: grupoFiltracion.volumenMin,
            volumenMax: grupoFiltracion.volumenMax,
            recomendado: grupoFiltracion.recomendado,
            componentes: grupoFiltracion.componentes.map(c => ({
              tipo: c.tipo,
              cantidad: c.cantidad,
              componente_id: c.componente_id,
              coleccion: c.coleccion,
            })),
          },
        });

        // Save reference to filtration group
        quote.grupoFiltracionId = grupoFiltracion.id;
      } else {
        console.warn(
          `[saveCustomQuote] No se encontró grupo de filtración para volumen ${volumen.toFixed(1)}m³`
        );
      }
    }

    // Calculate lighting for new pools
    if (!quote.id && (quote.tipoPresupuesto === 'nueva' || !quote.tipoPresupuesto)) {
      const lineaIluminacion = await iluminacionService.getIluminacionParaPiscina(
        quote.largo,
        quote.ancho,
        quote.calidad
      );

      if (lineaIluminacion) {
        const costeIluminacion = lineaIluminacion.calculos.coste_total_con_iva;

        // Add lighting cost to quote
        quote.costes.iluminacion = costeIluminacion;
        quote.costes.equipamiento = (quote.costes.equipamiento || 0) + costeIluminacion;
        quote.costes.totalNeto += costeIluminacion;
        quote.costes.total += costeIluminacion;

        // Add detail line
        if (!quote.lineasDetalle) quote.lineasDetalle = [];
        quote.lineasDetalle.push({
          concepto: `Iluminación LED ${lineaIluminacion.focos_led.tipo.toUpperCase()} ${lineaIluminacion.focos_led.gama}`,
          tipo: 'ILUMINACION',
          cantidad: lineaIluminacion.focos_led.cantidad_seleccionada,
          unidad: 'focos',
          base: lineaIluminacion.piscina_superficie_m2,
          precioUnitario: lineaIluminacion.focos_led.precio_por_foco,
          subtotal: costeIluminacion,
          descripcion: `${lineaIluminacion.focos_led.cantidad_seleccionada} focos LED ${lineaIluminacion.focos_led.tipo} + componentes auxiliares + instalación`,
          metadata: {
            sistema_id: lineaIluminacion.focos_led.sistema_id,
            tipo: lineaIluminacion.focos_led.tipo,
            gama: lineaIluminacion.focos_led.gama,
            cantidad_focos: lineaIluminacion.focos_led.cantidad_seleccionada,
            potencia_unitaria_w: lineaIluminacion.focos_led.potencia_unitaria_w,
            potencia_total_w:
              lineaIluminacion.focos_led.potencia_unitaria_w *
              lineaIluminacion.focos_led.cantidad_seleccionada,
            coste_focos: lineaIluminacion.calculos.coste_focos,
            coste_auxiliares: lineaIluminacion.calculos.coste_auxiliares_obligatorios,
            coste_instalacion: lineaIluminacion.calculos.coste_instalacion,
            componentes_auxiliares: lineaIluminacion.componentes_auxiliares.map(c => ({
              nombre: c.nombre,
              cantidad: c.cantidad,
              precio: c.precio,
            })),
          },
        });

        // Save full lighting line reference
        quote.lineaIluminacion = lineaIluminacion;
      } else {
        console.warn(
          `[saveCustomQuote] No se pudo generar iluminación para piscina ${quote.largo}m × ${quote.ancho}m`
        );
      }
    }

    // --- Audit History Logic ---
    const isNewQuote = !quote.id;
    const historyEvents = [...(quote.historial || [])];

    if (isNewQuote) {
      // Add CREATION event
      const creationEvent = crearEventoHistorial(
        {
          tipo: 'CREACION',
          descripcion: 'Presupuesto creado',
          metadata: {
            totalDespues: quote.costes.total,
          },
        },
        quote.usuarioId || 'system',
        'Sistema' // Fallback if name not available here
      );
      historyEvents.push(creationEvent);
    } else {
      // Check for significant changes if editing
      // In a real scenario, we might want to fetch the existing doc to compare
      // For now, if quote.id exists, we assume an update event is relevant
      const updateEvent = crearEventoHistorial(
        {
          tipo: 'ACTUALIZACION_DATOS',
          descripcion: 'Datos del presupuesto actualizados',
          metadata: {
            totalDespues: quote.costes.total,
            // cambios: [...] // Logic to populate changes would go here if we had oldData
          },
        },
        quote.usuarioId || 'system',
        'Sistema'
      );
      historyEvents.push(updateEvent);
    }

    const data = {
      ...quote,
      historial: historyEvents,
      fecha: quote.fecha || serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    let quoteId: string;

    if (quote.id) {
      const ref = doc(db, FIRESTORE_COLLECTIONS.PRESUPUESTOS, quote.id);
      const { id, ...updateData } = data;
      await updateDoc(ref, updateData);
      quoteId = quote.id;
    } else {
      const docRef = await addDoc(collection(db, FIRESTORE_COLLECTIONS.PRESUPUESTOS), data);
      quoteId = docRef.id;
    }

    // Notify only on new quote creation
    if (isNewQuote) {
      await notifyEvent('presupuesto_creado', {
        titulo: 'Nuevo Presupuesto Creado',
        mensaje: `Cliente: ${quote.clienteNombre || 'Sin nombre'}, Total: ${quote.costes?.total?.toFixed(2) || '0.00'}€`,
        link: `/quotes/${quoteId}`,
        metadata: {
          presupuestoId: quoteId,
          clienteNombre: quote.clienteNombre,
          monto: quote.costes?.total || 0,
        },
      });
    }

    return quoteId;
  } catch (error) {
    console.error('Error saving quote:', error);
    throw error;
  }
};

export const getQuotes = async (
  limitCount: number = 100
): Promise<PiscinaPersonalizadaPayload[]> => {
  try {
    const q = query(collection(db, FIRESTORE_COLLECTIONS.PRESUPUESTOS), limit(limitCount));
    const snapshot = await getDocs(q);

    const quotes = snapshot.docs.map(doc => {
      const data = doc.data() as any;
      return {
        id: doc.id,
        ...data,
        fecha: data.fecha || { seconds: Date.now() / 1000, nanoseconds: 0 },
        costes: data.costes || {
          total: 0,
          totalNeto: 0,
          iva: 0,
          vaso: 0,
          equipamiento: 0,
          recubrimiento: 0,
          coronacion: 0,
          extras: 0,
        },
      } as PiscinaPersonalizadaPayload;
    });

    return quotes.sort((a, b) => {
      const timeA = a.fecha?.seconds || 0;
      const timeB = b.fecha?.seconds || 0;
      return timeB - timeA;
    });
  } catch (error) {
    return [];
  }
};

export const getQuoteWithDetails = async (
  id: string
): Promise<PiscinaPersonalizadaPayload | null> => {
  try {
    const docRef = doc(db, FIRESTORE_COLLECTIONS.PRESUPUESTOS, id);
    const docSnap = await getDoc(docRef);

    if (!docSnap.exists()) return null;

    const data = docSnap.data() as PiscinaPersonalizadaPayload;

    // Resolve Filtracion references if they exist
    if (data.linea_filtracion?.componentes) {
      const resolvedComponents = await Promise.all(
        data.linea_filtracion.componentes.map(async comp => {
          if (comp.coleccion && comp.componente_id) {
            try {
              const compRef = doc(db, comp.coleccion, comp.componente_id);
              const compSnap = await getDoc(compRef);
              if (compSnap.exists()) {
                const compData = compSnap.data();
                return {
                  ...comp,
                  nombre: comp.nombre || compData?.nombre,
                  precio_snapshot: compData?.precio_base || compData?.precio || 0,
                };
              }
            } catch (e) {
              console.warn(`Error resolving component ${comp.componente_id}`, e);
            }
          }
          return comp;
        })
      );
      data.linea_filtracion.componentes = resolvedComponents;
    }

    return { ...data, id: docSnap.id };
  } catch (error) {
    console.error('Error fetching quote details:', error);
    return null;
  }
};

/**
 * Accepts a quote and notifies relevant users.
 */
export const acceptQuote = async (quoteId: string, vendedorId?: string): Promise<void> => {
  try {
    const quoteRef = doc(db, FIRESTORE_COLLECTIONS.PRESUPUESTOS, quoteId);

    await updateDoc(quoteRef, {
      estado: 'Aceptado',
      fechaAceptacion: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // Notify about quote acceptance
    await notifyEvent('presupuesto_aceptado', {
      titulo: '¡Presupuesto Aceptado!',
      mensaje: `El presupuesto #${quoteId.substring(0, 8)} ha sido aceptado por el cliente`,
      link: `/quotes/${quoteId}`,
      targetUserId: vendedorId,
      metadata: {
        presupuestoId: quoteId,
      },
    });
  } catch (error) {
    console.error('Error accepting quote:', error);
    throw new Error('No se pudo aceptar el presupuesto');
  }
};

/**
 * Rejects a quote and notifies relevant users.
 */
export const rejectQuote = async (quoteId: string, razon?: string): Promise<void> => {
  try {
    const quoteRef = doc(db, FIRESTORE_COLLECTIONS.PRESUPUESTOS, quoteId);

    await updateDoc(quoteRef, {
      estado: 'Rechazado',
      fechaRechazo: serverTimestamp(),
      razonRechazo: razon || '',
      updatedAt: serverTimestamp(),
    });

    // Notify about quote rejection
    await notifyEvent('presupuesto_rechazado', {
      titulo: 'Presupuesto Rechazado',
      mensaje: `El presupuesto #${quoteId.substring(0, 8)} ha sido rechazado${razon ? `: ${razon}` : ''}`,
      link: `/quotes/${quoteId}`,
      metadata: {
        presupuestoId: quoteId,
        razon,
      },
    });
  } catch (error) {
    console.error('Error rejecting quote:', error);
    throw new Error('No se pudo rechazar el presupuesto');
  }
};
