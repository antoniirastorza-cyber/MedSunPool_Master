import { AuditLog, PiscinaPersonalizadaPayload } from '../../../types';

export type NormalizedReportStatus =
  | 'BORRADOR'
  | 'EN_REVISION'
  | 'APROBADO'
  | 'RECHAZADO'
  | 'ENVIADO';

export interface ReportingQuote {
  id: string;
  clienteNombre: string;
  clienteEmail?: string;
  clienteTelefono?: string;
  vendedorId?: string;
  modo: 'piscina_completa' | 'producto_suelto' | 'personalizada';
  estadoRaw: string;
  estadoNormalizado: NormalizedReportStatus;
  dimensionesLabel: string;
  largo: number;
  ancho: number;
  calidad: string;
  vaso: number;
  equipamiento: number;
  extras: number;
  baseImponible: number;
  iva: number;
  total: number;
  fechaDate: Date;
}

export interface ReportingKPIs {
  total: number;
  enviados: number;
  aprobados: number;
  rechazados: number;
  borradores: number;
  pendientesRevision: number;
  valorTotalPresupuestado: number;
  valorAceptado: number;
  acceptanceRate: number;
  statusBreakdown: Record<string, number>;
  modoBreakdown: {
    piscinaCompleta: number;
    productoSuelto: number;
    personalizada: number;
  };
}

const toJsDate = (value: any): Date => {
  if (!value) return new Date();
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? new Date() : value;
  if (typeof value?.toDate === 'function') {
    const d = value.toDate();
    return d instanceof Date && !Number.isNaN(d.getTime()) ? d : new Date();
  }
  if (typeof value?.seconds === 'number') {
    return new Date(value.seconds * 1000);
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
};

export const normalizeReportStatus = (estado?: string): NormalizedReportStatus => {
  const clean = (estado || 'BORRADOR').trim().toUpperCase();
  if (clean === 'APROBADO' || clean === 'ACEPTADO CLIENTE' || clean === 'ACEPTADO') {
    return 'APROBADO';
  }
  if (clean === 'RECHAZADO' || clean === 'RECHAZADO CLIENTE') {
    return 'RECHAZADO';
  }
  if (clean === 'EN_REVISION' || clean === 'EN REVISIÓN' || clean === 'PENDIENTE') {
    return 'EN_REVISION';
  }
  if (clean === 'ENVIADO' || clean === 'DESCARGADO') {
    return 'ENVIADO';
  }
  return 'BORRADOR';
};

export const normalizeQuoteForReporting = (raw: any, docId?: string): ReportingQuote => {
  const id = docId || raw?.id || 'SIN_ID';
  const estadoRaw = String(raw?.estado || 'BORRADOR');
  const estadoNormalizado = normalizeReportStatus(estadoRaw);

  const isProductoSuelto = raw?.modo === 'producto_suelto';
  const modo: ReportingQuote['modo'] = isProductoSuelto
    ? 'producto_suelto'
    : raw?.piscina || raw?.modo === 'piscina_completa'
      ? 'piscina_completa'
      : 'personalizada';

  const largo = Number(
    raw?.piscina?.dimensiones?.largo ?? raw?.largo ?? 0
  ) || 0;
  const ancho = Number(
    raw?.piscina?.dimensiones?.ancho ?? raw?.ancho ?? 0
  ) || 0;

  const dimensionesLabel = isProductoSuelto
    ? `Producto suelto (${raw?.items?.length || raw?.lineasDetalle?.length || 0} ítems)`
    : `${largo}×${ancho} m`;

  const vaso = Number(raw?.costes?.vaso ?? 0) || 0;
  const equipamiento =
    Number(
      raw?.costes?.equipamiento ??
        ((raw?.costes?.filtracion || 0) +
          (raw?.costes?.climatizacion || 0) +
          (raw?.costes?.iluminacion || 0) +
          (raw?.costes?.limpieza || 0) +
          (raw?.costes?.tratamientoAgua || 0))
    ) || 0;
  const extras =
    Number(
      raw?.costes?.extras ??
        ((raw?.costes?.playas || 0) +
          (raw?.costes?.jacuzzis || 0) +
          (raw?.costes?.cubierta || 0) +
          (raw?.costes?.accesoriosOtros || 0))
    ) || 0;

  const baseImponible =
    typeof raw?.subtotal === 'number'
      ? raw.subtotal
      : typeof raw?.costes?.baseImponible === 'number'
        ? raw.costes.baseImponible
        : typeof raw?.costes?.totalNeto === 'number'
          ? raw.costes.totalNeto
          : 0;

  const iva =
    typeof raw?.iva === 'number'
      ? raw.iva
      : typeof raw?.costes?.iva === 'number'
        ? raw.costes.iva
        : 0;

  const total =
    typeof raw?.total === 'number'
      ? raw.total
      : typeof raw?.costes?.total === 'number'
        ? raw.costes.total
        : 0;

  const fechaDate = toJsDate(raw?.fechaActualizacion || raw?.fechaCreacion || raw?.fecha);

  return {
    id,
    clienteNombre:
      raw?.clienteNombre || raw?.cliente?.nombre || 'Cliente sin nombre',
    clienteEmail: raw?.clienteEmail || raw?.cliente?.email,
    clienteTelefono: raw?.clienteTelefono || raw?.cliente?.telefono,
    vendedorId: raw?.vendedorId || raw?.usuarioId || raw?.userId,
    modo,
    estadoRaw,
    estadoNormalizado,
    dimensionesLabel,
    largo,
    ancho,
    calidad: raw?.calidad || 'Estándar',
    vaso,
    equipamiento,
    extras,
    baseImponible,
    iva,
    total,
    fechaDate,
  };
};

export const reportingQuoteToLegacyPayload = (
  q: ReportingQuote
): PiscinaPersonalizadaPayload => ({
  id: q.id,
  tipo: 'Personalizada',
  modo: q.modo === 'producto_suelto' ? 'producto_suelto' : 'piscina_completa',
  forma: 'rectangular',
  largo: q.largo,
  ancho: q.ancho,
  profundidadMin: 1.2,
  profundidadMax: 1.6,
  superficie: q.largo * q.ancho,
  volumen: q.largo * q.ancho * 1.4,
  perimetro: 2 * (q.largo + q.ancho),
  recubrimientoId: '',
  coronacionId: '',
  extrasIds: [],
  comentarios: '',
  calidad: q.calidad as any,
  costes: {
    vaso: q.vaso,
    recubrimiento: 0,
    coronacion: 0,
    equipamiento: q.equipamiento,
    extras: q.extras,
    totalNeto: q.baseImponible,
    iva: q.iva,
    total: q.total,
  },
  fecha: { seconds: Math.floor(q.fechaDate.getTime() / 1000) },
  usuarioId: q.vendedorId || 'sistema',
  clienteNombre: q.clienteNombre,
  clienteEmail: q.clienteEmail,
  clienteTelefono: q.clienteTelefono,
  estado: q.estadoRaw as any,
});

export const computeReportingKPIs = (
  quotes: ReportingQuote[],
  filters?: { startDate?: string; endDate?: string }
): { filtered: ReportingQuote[]; kpis: ReportingKPIs } => {
  const start = filters?.startDate ? new Date(filters.startDate) : null;
  const end = filters?.endDate ? new Date(filters.endDate) : null;
  if (end) end.setHours(23, 59, 59, 999);

  const filtered = quotes.filter(q => {
    if (start && q.fechaDate < start) return false;
    if (end && q.fechaDate > end) return false;
    return true;
  });

  const total = filtered.length;
  const aprobados = filtered.filter(q => q.estadoNormalizado === 'APROBADO').length;
  const rechazados = filtered.filter(q => q.estadoNormalizado === 'RECHAZADO').length;
  const borradores = filtered.filter(q => q.estadoNormalizado === 'BORRADOR').length;
  const pendientesRevision = filtered.filter(
    q => q.estadoNormalizado === 'EN_REVISION'
  ).length;
  const enviados = filtered.filter(
    q => q.estadoNormalizado !== 'BORRADOR'
  ).length;

  const valorTotalPresupuestado = filtered.reduce((acc, q) => acc + (q.total || 0), 0);
  const valorAceptado = filtered
    .filter(q => q.estadoNormalizado === 'APROBADO')
    .reduce((acc, q) => acc + (q.total || 0), 0);

  const acceptanceRate = enviados > 0 ? (aprobados / enviados) * 100 : 0;

  const statusBreakdown: Record<string, number> = {};
  const modoBreakdown = { piscinaCompleta: 0, productoSuelto: 0, personalizada: 0 };

  filtered.forEach(q => {
    const label = q.estadoRaw || q.estadoNormalizado;
    statusBreakdown[label] = (statusBreakdown[label] || 0) + 1;
    if (q.modo === 'producto_suelto') modoBreakdown.productoSuelto += 1;
    else if (q.modo === 'piscina_completa') modoBreakdown.piscinaCompleta += 1;
    else modoBreakdown.personalizada += 1;
  });

  return {
    filtered,
    kpis: {
      total,
      enviados,
      aprobados,
      rechazados,
      borradores,
      pendientesRevision,
      valorTotalPresupuestado,
      valorAceptado,
      acceptanceRate,
      statusBreakdown,
      modoBreakdown,
    },
  };
};

const escapeCsvCell = (raw: unknown): string => {
  const str = raw === null || raw === undefined ? '' : String(raw);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

export const buildAuditLogsCsv = (logs: AuditLog[]): string => {
  const headers = ['Fecha/Hora', 'Usuario', 'Accion', 'Entidad', 'ID Entidad', 'Detalles'];
  const rows = (logs || []).map(log => {
    const dateStr = log.fecha?.seconds
      ? new Date(log.fecha.seconds * 1000).toLocaleString('es-ES')
      : log.fecha
        ? toJsDate(log.fecha).toLocaleString('es-ES')
        : 'N/A';

    return [
      dateStr,
      log.userEmail || log.userId || 'Sistema',
      log.accion || '',
      log.entidad || '',
      log.entidadId || '',
      log.detalles ? JSON.stringify(log.detalles) : '',
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  return `\uFEFF${[headers.map(escapeCsvCell).join(','), ...rows].join('\r\n')}`;
};
