import {
  ConfiguracionGeneral,
  PiscinaPersonalizadaPayload,
  PoolShapeType,
  QuoteStatus,
} from '../../../types';
import {
  Dimensiones,
  EstadoPresupuesto,
  Presupuesto,
  PresupuestoDesglose,
} from '../types/presupuestos';

const round2 = (n: number): number => Math.round((n + Number.EPSILON) * 100) / 100;

const toValidPositiveNumber = (value: unknown): number | undefined => {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
    return value;
  }
  return undefined;
};

/**
 * Normaliza profundidades entre camelCase (`profundidadMin`/`profundidadMax`),
 * snake_case (`profundidad_minima`/`profundidad_maxima`) y `profundidadMedia`.
 */
export const normalizePoolDimensions = (
  dims?: Partial<Dimensiones> | Record<string, any> | null
): Dimensiones => {
  const source = dims || {};
  const mediaFallback = toValidPositiveNumber(source.profundidadMedia);

  const rawMin =
    toValidPositiveNumber(source.profundidadMin) ??
    toValidPositiveNumber(source.profundidad_minima) ??
    mediaFallback ??
    1.2;

  const rawMax =
    toValidPositiveNumber(source.profundidadMax) ??
    toValidPositiveNumber(source.profundidad_maxima) ??
    mediaFallback ??
    Math.max(rawMin, 1.6);

  const profundidadMin = round2(Math.min(rawMin, rawMax));
  const profundidadMax = round2(Math.max(rawMin, rawMax));
  const profundidadMedia = round2((profundidadMin + profundidadMax) / 2);

  const largo = toValidPositiveNumber(source.largo) ?? toValidPositiveNumber(source.largo1) ?? toValidPositiveNumber(source.lado) ?? toValidPositiveNumber(source.diametro) ?? 0;
  const ancho = toValidPositiveNumber(source.ancho) ?? toValidPositiveNumber(source.ancho1) ?? toValidPositiveNumber(source.lado) ?? toValidPositiveNumber(source.diametro) ?? 0;

  return {
    ...source,
    largo,
    ancho,
    profundidadMin,
    profundidadMax,
    profundidad_minima: profundidadMin,
    profundidad_maxima: profundidadMax,
    profundidadMedia,
  };
};

export const mapEstadoPresupuestoToQuoteStatus = (
  estado?: EstadoPresupuesto
): QuoteStatus => {
  switch (estado) {
    case 'EN_REVISION':
      return 'En Revisión';
    case 'APROBADO':
      return 'Aprobado';
    case 'ENVIADO':
    case 'DESCARGADO':
      return 'Enviado';
    case 'RECHAZADO':
      return 'Rechazado';
    case 'BORRADOR':
    default:
      return 'Borrador';
  }
};

/**
 * Elimina recursivamente claves con valor `undefined` (necesario antes de escribir en Firestore).
 */
export const stripUndefinedDeep = <T>(value: T): T => {
  if (Array.isArray(value)) {
    return value.map(item => stripUndefinedDeep(item)) as unknown as T;
  }
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    const result: Record<string, any> = {};
    Object.entries(value as Record<string, any>).forEach(([key, val]) => {
      if (val !== undefined) {
        result[key] = stripUndefinedDeep(val);
      }
    });
    return result as T;
  }
  return value;
};

/**
 * Convierte un Presupuesto del wizard y su desglose económico verificado
 * al contrato PiscinaPersonalizadaPayload requerido por `pdfService` y `QuoteManager`.
 */
export const presupuestoToQuotePayload = (
  presupuesto: Partial<Presupuesto>,
  desglose: PresupuestoDesglose,
  _config?: ConfiguracionGeneral
): PiscinaPersonalizadaPayload => {
  const dims = normalizePoolDimensions(presupuesto.piscina?.dimensiones);
  const isProductoSuelto = presupuesto.modo === 'producto_suelto';

  const equipamientoTotal = round2(
    desglose.filtracion +
      desglose.climatizacion +
      desglose.iluminacion +
      desglose.limpieza +
      desglose.tratamientoAgua
  );

  const extrasTotal = round2(
    desglose.playas +
      desglose.jacuzzis +
      desglose.cubierta +
      desglose.accesoriosOtros +
      desglose.sobrecostesTerreno
  );

  return {
    id: presupuesto.id,
    tipo: 'Personalizada',
    modo: presupuesto.modo ?? 'piscina_completa',
    desgloseCompleto: true,
    forma: (presupuesto.piscina?.forma as PoolShapeType) || 'rectangular',
    largo: isProductoSuelto ? 0 : dims.largo,
    ancho: isProductoSuelto ? 0 : dims.ancho,
    largo2: dims.largo2,
    ancho2: dims.ancho2,
    profundidadMin: isProductoSuelto ? 0 : dims.profundidadMin ?? 1.2,
    profundidadMax: isProductoSuelto ? 0 : dims.profundidadMax ?? 1.6,
    superficie: isProductoSuelto ? 0 : round2(presupuesto.piscina?.metrosCuadrados ?? 0),
    volumen: isProductoSuelto ? 0 : round2(presupuesto.piscina?.volumen ?? 0),
    perimetro: isProductoSuelto ? 0 : round2(presupuesto.piscina?.metrosLineales ?? 0),
    impermeabilizacionId: presupuesto.impermeabilizacion?.id,
    recubrimientoId: presupuesto.recubrimiento?.id || '',
    coronacionId: presupuesto.coronacion?.id || '',
    extrasIds: (presupuesto.items || []).map(i => i.id),
    calidad: desglose.calidad,
    tipoPresupuesto: presupuesto.obraCivil?.tipoObra,
    lineasDetalle: desglose.lineasDetalle,
    costes: {
      excavacion: desglose.excavacion,
      vaso: desglose.vaso,
      impermeabilizacion: desglose.impermeabilizacion,
      recubrimiento: desglose.recubrimiento,
      coronacion: desglose.coronacion,
      equipamiento: equipamientoTotal,
      escalera: desglose.escaleras,
      filtracion: desglose.filtracion,
      hidraulica: desglose.hidraulica,
      iluminacion: desglose.iluminacion,
      climatizacion: desglose.climatizacion,
      limpieza: desglose.limpieza,
      tratamientoAgua: desglose.tratamientoAgua,
      playas: desglose.playas,
      jacuzzis: desglose.jacuzzis,
      cubierta: desglose.cubierta,
      terreno: desglose.sobrecostesTerreno,
      subtotalPartidas: desglose.subtotalPartidas,
      ajusteCalidad: desglose.ajusteCalidad,
      descuento: desglose.importeDescuento,
      extras: extrasTotal,
      totalNeto: desglose.baseImponible,
      iva: desglose.iva,
      total: desglose.total,
    },
    descuentoAprobado:
      desglose.importeDescuento > 0 && presupuesto.descuento
        ? {
            valor: presupuesto.descuento.valor,
            tipo: presupuesto.descuento.tipo,
            aprobadoPor: 'Configurador',
            fecha: new Date(),
            motivo: presupuesto.descuento.motivo,
          }
        : undefined,
    comentarios: presupuesto.comentarios || '',
    imagenProyectoUrl:
      presupuesto.renderIaUrl ||
      presupuesto.composicion3dUrl ||
      presupuesto.captura3dUrl ||
      presupuesto.fotoTerrenoUrl,
    imagenProyectoEtiqueta: presupuesto.renderIaUrl
      ? 'Render Fotorrealista IA'
      : presupuesto.composicion3dUrl
        ? 'Encaje 3D sobre Terreno'
        : presupuesto.captura3dUrl
          ? 'Vista 3D del Proyecto'
          : presupuesto.fotoTerrenoUrl
            ? 'Fotografía del Terreno'
            : undefined,
    fecha: presupuesto.fechaCreacion || new Date(),
    updatedAt: presupuesto.fechaActualizacion,
    usuarioId: presupuesto.userId || '',
    clienteNombre: presupuesto.clienteNombre,
    clienteEmail: presupuesto.clienteEmail,
    clienteTelefono: presupuesto.clienteTelefono,
    estado: mapEstadoPresupuestoToQuoteStatus(presupuesto.estado),
  };
};
