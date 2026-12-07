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
import { stripUndefinedDeep } from '../features/presupuestos/utils/presupuestoAdapter';
import { PiscinaPersonalizadaPayload } from '../types';
import { calcularEscaleraExteriorEstandar } from './escalerasService';
import { getGrupoFiltracionParaVolumen } from './filtracionService';
import { auth, db } from './firebase';
import { crearEventoHistorial } from './historialPresupuestosService';
import { iluminacionService } from './iluminacionService';
import { notifyEvent } from './notificacionesService';

const toFiniteNonNeg = (val: unknown, fallback = 0): number => {
  const num = Number(val);
  if (typeof val === 'number' && Number.isFinite(val) && val >= 0) {
    return Math.round((val + Number.EPSILON) * 100) / 100;
  }
  if (typeof val === 'string' && val.trim() !== '' && Number.isFinite(num) && num >= 0) {
    return Math.round((num + Number.EPSILON) * 100) / 100;
  }
  return fallback;
};

export const saveCustomQuote = async (quote: PiscinaPersonalizadaPayload): Promise<string> => {
  const workingQuote: PiscinaPersonalizadaPayload = {
    ...quote,
    costes: { ...(quote.costes || ({} as PiscinaPersonalizadaPayload['costes'])) },
    lineasDetalle: quote.lineasDetalle ? [...quote.lineasDetalle] : undefined,
  };

  try {
    const skipLegacyAutoEnrichment = workingQuote.desgloseCompleto === true;
    const isNewPoolQuote =
      !workingQuote.id &&
      !skipLegacyAutoEnrichment &&
      (workingQuote.tipoPresupuesto === 'nueva' || !workingQuote.tipoPresupuesto);

    // Calculate standard exterior stair for new pools only if not already itemized
    const hasStairAlready =
      workingQuote.costes.escalera !== undefined ||
      (workingQuote.lineasDetalle || []).some(l => l.tipo === 'ESCALERA');
    if (isNewPoolQuote && !hasStairAlready) {
      const superficieVaso = toFiniteNonNeg(workingQuote.largo) * toFiniteNonNeg(workingQuote.ancho);
      const escaleraEstandar = await calcularEscaleraExteriorEstandar(superficieVaso);

      if (
        escaleraEstandar?.aplicable &&
        Number.isFinite(escaleraEstandar.costeTotal) &&
        escaleraEstandar.costeTotal >= 0
      ) {
        const escaleraCost = toFiniteNonNeg(escaleraEstandar.costeTotal);
        workingQuote.costes.escalera = escaleraCost;
        workingQuote.costes.totalNeto = toFiniteNonNeg(workingQuote.costes.totalNeto) + escaleraCost;
        workingQuote.costes.total = toFiniteNonNeg(workingQuote.costes.total) + escaleraCost;

        if (!workingQuote.lineasDetalle) workingQuote.lineasDetalle = [];
        workingQuote.lineasDetalle.push({
          concepto: 'Escalera Exterior Estándar',
          tipo: 'ESCALERA',
          cantidad: 1,
          unidad: 'm²',
          base: superficieVaso,
          precioUnitario: toFiniteNonNeg(escaleraEstandar.precioM2),
          subtotal: escaleraCost,
          descripcion: escaleraEstandar.detalles,
          metadata: {
            costeBase: toFiniteNonNeg(escaleraEstandar.costeBase),
            costeObra: toFiniteNonNeg(escaleraEstandar.costeObra),
          },
        });
      }
    }

    // Calculate filtration group ONLY if caller did not already include filtration
    const hasFiltrationAlready =
      Boolean(workingQuote.grupoFiltracionId) || Number(workingQuote.costes.filtracion || 0) > 0;
    if (isNewPoolQuote && !hasFiltrationAlready) {
      const volumen =
        toFiniteNonNeg(workingQuote.volumen) ||
        toFiniteNonNeg(workingQuote.largo) *
          toFiniteNonNeg(workingQuote.ancho) *
          toFiniteNonNeg(workingQuote.profundidadMax);
      const grupoFiltracion = await getGrupoFiltracionParaVolumen(volumen);

      if (
        grupoFiltracion &&
        Number.isFinite(grupoFiltracion.precio) &&
        grupoFiltracion.precio >= 0
      ) {
        const filtracionCost = toFiniteNonNeg(grupoFiltracion.precio);
        workingQuote.costes.filtracion = filtracionCost;
        workingQuote.costes.equipamiento =
          toFiniteNonNeg(workingQuote.costes.equipamiento) + filtracionCost;
        workingQuote.costes.totalNeto = toFiniteNonNeg(workingQuote.costes.totalNeto) + filtracionCost;
        workingQuote.costes.total = toFiniteNonNeg(workingQuote.costes.total) + filtracionCost;

        if (!workingQuote.lineasDetalle) workingQuote.lineasDetalle = [];
        workingQuote.lineasDetalle.push({
          concepto: `Grupo Filtración ${grupoFiltracion.nombre}`,
          tipo: 'FILTRACION',
          cantidad: 1,
          unidad: 'ud',
          base: volumen,
          precioUnitario: filtracionCost,
          subtotal: filtracionCost,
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

        workingQuote.grupoFiltracionId = grupoFiltracion.id;
      } else {
        console.warn(
          `[saveCustomQuote] No se encontró grupo de filtración para volumen ${volumen.toFixed(1)}m³`
        );
      }
    }

    // Calculate lighting for new pools only if not already itemized
    const hasLightingAlready =
      workingQuote.costes.iluminacion !== undefined ||
      Boolean(workingQuote.lineaIluminacion) ||
      (workingQuote.lineasDetalle || []).some(l => l.tipo === 'ILUMINACION');
    if (isNewPoolQuote && !hasLightingAlready) {
      const lineaIluminacion = await iluminacionService.getIluminacionParaPiscina(
        workingQuote.largo,
        workingQuote.ancho,
        workingQuote.calidad
      );

      if (
        lineaIluminacion &&
        Number.isFinite(lineaIluminacion.calculos?.coste_total_con_iva) &&
        lineaIluminacion.calculos.coste_total_con_iva >= 0
      ) {
        const costeIluminacion = toFiniteNonNeg(lineaIluminacion.calculos.coste_total_con_iva);

        workingQuote.costes.iluminacion = costeIluminacion;
        workingQuote.costes.equipamiento =
          toFiniteNonNeg(workingQuote.costes.equipamiento) + costeIluminacion;
        workingQuote.costes.totalNeto =
          toFiniteNonNeg(workingQuote.costes.totalNeto) + costeIluminacion;
        workingQuote.costes.total = toFiniteNonNeg(workingQuote.costes.total) + costeIluminacion;

        if (!workingQuote.lineasDetalle) workingQuote.lineasDetalle = [];
        workingQuote.lineasDetalle.push({
          concepto: `Iluminación LED ${lineaIluminacion.focos_led.tipo.toUpperCase()} ${lineaIluminacion.focos_led.gama}`,
          tipo: 'ILUMINACION',
          cantidad: lineaIluminacion.focos_led.cantidad_seleccionada,
          unidad: 'focos',
          base: lineaIluminacion.piscina_superficie_m2,
          precioUnitario: toFiniteNonNeg(lineaIluminacion.focos_led.precio_por_foco),
          subtotal: costeIluminacion,
          descripcion: `${lineaIluminacion.focos_led.cantidad_seleccionada} focos LED ${lineaIluminacion.focos_led.tipo} + componentes auxiliares + instalación`,
          metadata: {
            sistema_id: lineaIluminacion.focos_led.sistema_id,
            tipo: lineaIluminacion.focos_led.tipo,
            gama: lineaIluminacion.focos_led.gama,
            cantidad_focos: lineaIluminacion.focos_led.cantidad_seleccionada,
            potencia_unitaria_w: toFiniteNonNeg(lineaIluminacion.focos_led.potencia_unitaria_w),
            potencia_total_w:
              toFiniteNonNeg(lineaIluminacion.focos_led.potencia_unitaria_w) *
              toFiniteNonNeg(lineaIluminacion.focos_led.cantidad_seleccionada),
            coste_focos: toFiniteNonNeg(lineaIluminacion.calculos.coste_focos),
            coste_auxiliares: toFiniteNonNeg(lineaIluminacion.calculos.coste_auxiliares_obligatorios),
            coste_instalacion: toFiniteNonNeg(lineaIluminacion.calculos.coste_instalacion),
            componentes_auxiliares: lineaIluminacion.componentes_auxiliares.map(c => ({
              nombre: c.nombre,
              cantidad: toFiniteNonNeg(c.cantidad),
              precio: toFiniteNonNeg(c.precio),
            })),
          },
        });

        workingQuote.lineaIluminacion = lineaIluminacion;
      } else {
        console.warn(
          `[saveCustomQuote] No se pudo generar iluminación para piscina ${workingQuote.largo}m × ${workingQuote.ancho}m`
        );
      }
    }

    // Sanitize numeric geometry & cost fields so Firestore rules never reject NaN or negative values
    workingQuote.largo = toFiniteNonNeg(workingQuote.largo);
    workingQuote.ancho = toFiniteNonNeg(workingQuote.ancho);
    workingQuote.profundidadMin = toFiniteNonNeg(workingQuote.profundidadMin);
    workingQuote.profundidadMax = toFiniteNonNeg(workingQuote.profundidadMax);
    workingQuote.superficie = toFiniteNonNeg(workingQuote.superficie);
    workingQuote.volumen = toFiniteNonNeg(workingQuote.volumen);
    workingQuote.perimetro = toFiniteNonNeg(workingQuote.perimetro);

    const sanitizedCostes: Record<string, number> = {};
    Object.entries(workingQuote.costes).forEach(([key, val]) => {
      if (val !== undefined && val !== null) {
        sanitizedCostes[key] = toFiniteNonNeg(val);
      }
    });
    workingQuote.costes = sanitizedCostes as PiscinaPersonalizadaPayload['costes'];

    // --- Audit History Logic ---
    const isNewQuote = !workingQuote.id;
    const historyEvents = [...(workingQuote.historial || [])];

    if (isNewQuote) {
      const creationEvent = {
        ...crearEventoHistorial(
          {
            tipo: 'CREACION',
            descripcion: 'Presupuesto creado',
            metadata: {
              totalDespues: toFiniteNonNeg(workingQuote.costes.total),
            },
          },
          workingQuote.usuarioId || 'system',
          'Sistema'
        ),
        fecha: new Date(),
      };
      historyEvents.push(creationEvent);
    } else {
      const updateEvent = {
        ...crearEventoHistorial(
          {
            tipo: 'ACTUALIZACION_DATOS',
            descripcion: 'Datos del presupuesto actualizados',
            metadata: {
              totalDespues: toFiniteNonNeg(workingQuote.costes.total),
            },
          },
          workingQuote.usuarioId || 'system',
          'Sistema'
        ),
        fecha: new Date(),
      };
      historyEvents.push(updateEvent);
    }

    const effectiveUid = workingQuote.usuarioId || auth.currentUser?.uid || '';

    const sanitizedQuote = stripUndefinedDeep({
      ...workingQuote,
      ...(effectiveUid ? { usuarioId: effectiveUid, userId: effectiveUid } : {}),
      subtotal: toFiniteNonNeg(workingQuote.costes.totalNeto),
      iva: toFiniteNonNeg(workingQuote.costes.iva),
      total: toFiniteNonNeg(workingQuote.costes.total),
      historial: historyEvents,
    });

    const data = {
      ...sanitizedQuote,
      fecha: isNewQuote
        ? serverTimestamp()
        : workingQuote.fecha instanceof Date
          ? workingQuote.fecha
          : serverTimestamp(),
      fechaCreacion: isNewQuote
        ? serverTimestamp()
        : workingQuote.fecha instanceof Date
          ? workingQuote.fecha
          : serverTimestamp(),
      fechaActualizacion: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    let quoteId: string;

    if (workingQuote.id) {
      const ref = doc(db, FIRESTORE_COLLECTIONS.PRESUPUESTOS, workingQuote.id);
      const { id, ...updateData } = data;
      await updateDoc(ref, updateData);
      quoteId = workingQuote.id;
    } else {
      const docRef = await addDoc(collection(db, FIRESTORE_COLLECTIONS.PRESUPUESTOS), data);
      quoteId = docRef.id;
    }

    // Notify only on new quote creation (never block quote save if notification fails)
    if (isNewQuote) {
      try {
        await notifyEvent('presupuesto_creado', {
          titulo: 'Nuevo Presupuesto Creado',
          mensaje: `Cliente: ${workingQuote.clienteNombre || 'Sin nombre'}, Total: ${toFiniteNonNeg(workingQuote.costes?.total).toFixed(2)}€`,
          link: `/quotes/${quoteId}`,
          metadata: {
            presupuestoId: quoteId,
            clienteNombre: workingQuote.clienteNombre,
            monto: toFiniteNonNeg(workingQuote.costes?.total),
          },
        });
      } catch (notifyErr) {
        console.warn('[saveCustomQuote] Notificación omitida:', notifyErr);
      }
    }

    return quoteId;
  } catch (error) {
    console.error(
      'Error saving quote:',
      error,
      JSON.stringify({
        keys: Object.keys(workingQuote),
        costes: workingQuote.costes,
        hasAuthUser: Boolean(auth?.currentUser),
        uidMatch: Boolean(
          auth?.currentUser?.uid &&
            (workingQuote.usuarioId || auth.currentUser.uid) === auth.currentUser.uid
        ),
        estado: workingQuote.estado,
      })
    );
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
