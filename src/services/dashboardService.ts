import { collection, getCountFromServer, getDocs, query, where } from 'firebase/firestore';
import { FIRESTORE_COLLECTIONS } from '../constants/firestore';
import {
  computeReportingKPIs,
  normalizeQuoteForReporting,
} from '../features/presupuestos/utils/kpiHelpers';
import { getAuditLogs } from './auditoriaService';
import { auth, db } from './firebase';

const getCurrentUserId = () => auth.currentUser?.uid;
const getCurrentUserEmail = () => auth.currentUser?.email;

export interface DashboardMetric {
  label: string;
  value: string | number;
  trend?: string;
  trendUp?: boolean;
  icon?: string;
  color?: string;
}

export interface DashboardAlert {
  id: string;
  type: 'critical' | 'warning' | 'info';
  message: string;
  date: string;
}

export interface ActivityLog {
  id: string;
  user: string;
  action: string;
  target: string;
  date: string;
}

export interface QuoteSummary {
  id: string;
  clientName: string;
  date: string;
  total?: string;
  status: string;
}

// --- REAL DATA GENERATORS (V3 + Legacy Compatible) ---

export const getAdminData = async () => {
  try {
    const quotesSnap = await getDocs(collection(db, FIRESTORE_COLLECTIONS.PRESUPUESTOS));
    const normalizedQuotes = quotesSnap.docs.map(d =>
      normalizeQuoteForReporting(d.data(), d.id)
    );
    const { kpis } = computeReportingKPIs(normalizedQuotes);

    const usersSnap = await getCountFromServer(collection(db, FIRESTORE_COLLECTIONS.USUARIOS));
    const activeUsers = usersSnap.data().count;

    const prodsCount = (
      await getCountFromServer(collection(db, FIRESTORE_COLLECTIONS.PRODUCTOS))
    ).data().count;
    const coatingsCount = (
      await getCountFromServer(collection(db, FIRESTORE_COLLECTIONS.RECUBRIMIENTOS))
    ).data().count;
    const copingsCount = (
      await getCountFromServer(collection(db, FIRESTORE_COLLECTIONS.CORONACIONES))
    ).data().count;

    const totalCatalogItems = prodsCount + coatingsCount + copingsCount;

    const alerts: DashboardAlert[] = [];
    if (kpis.pendientesRevision > 0) {
      alerts.push({
        id: 'pending-review',
        type: 'warning',
        message: `${kpis.pendientesRevision} Presupuesto(s) pendientes de revisión/aprobación`,
        date: 'Hoy',
      });
    }

    const auditLogs = await getAuditLogs(5);
    const activity: ActivityLog[] = auditLogs.map(log => {
      let dateStr = 'N/A';
      if (log.fecha && typeof log.fecha.seconds === 'number') {
        const d = new Date(log.fecha.seconds * 1000);
        dateStr = `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
      }
      return {
        id: log.id || '0',
        user: log.userEmail || 'Sistema',
        action: log.accion,
        target: `${log.entidad}`,
        date: dateStr,
      };
    });

    return {
      metrics: [
        { label: 'Presupuestos', value: kpis.total, icon: 'file' },
        {
          label: 'Valor Total',
          value: `${kpis.valorTotalPresupuestado.toLocaleString('es-ES', {
            maximumFractionDigits: 0,
          })}€`,
          trend: 'Acumulado V3',
          trendUp: true,
          icon: 'euro',
        },
        { label: 'Usuarios', value: activeUsers, icon: 'users' },
        { label: 'Productos', value: totalCatalogItems, icon: 'box' },
        {
          label: 'Tasa Aprob.',
          value: kpis.enviados > 0 ? `${kpis.acceptanceRate.toFixed(0)}%` : '0%',
          icon: 'percent',
        },
      ],
      alerts,
      activity,
    };
  } catch (error) {
    console.error('Error fetching admin dashboard:', error);
    return null;
  }
};

export const getManagerData = async () => {
  try {
    const snap = await getDocs(collection(db, FIRESTORE_COLLECTIONS.PRESUPUESTOS));
    const normalized = snap.docs
      .map(d => normalizeQuoteForReporting(d.data(), d.id))
      .sort((a, b) => b.fechaDate.getTime() - a.fechaDate.getTime());

    const pendingNormalized = normalized.filter(q => q.estadoNormalizado === 'EN_REVISION');
    const approvedNormalized = normalized.filter(q => q.estadoNormalizado === 'APROBADO');

    const pendingQuotes: QuoteSummary[] = pendingNormalized.map(q => ({
      id: q.id,
      clientName: q.clienteNombre,
      date: q.fechaDate.toLocaleDateString('es-ES'),
      total: `${q.total.toLocaleString('es-ES', { maximumFractionDigits: 0 })}€`,
      status: q.estadoRaw,
    }));

    return {
      metrics: [
        {
          label: 'Total Presupuestos',
          value: normalized.length,
          icon: 'file-text',
        },
        {
          label: 'Pend. Revisión',
          value: pendingQuotes.length,
          color: pendingQuotes.length > 0 ? 'orange' : 'green',
          icon: 'alert-circle',
        },
        {
          label: 'Aprobados',
          value: approvedNormalized.length,
          color: 'green',
          icon: 'check-circle',
        },
        { label: 'Equipo Ventas', value: 'Ver', icon: 'users' },
      ],
      pendingQuotes,
    };
  } catch (error) {
    console.error(error);
    return null;
  }
};

export const getSalesData = async () => {
  const uid = getCurrentUserId();
  if (!uid) return null;

  try {
    const snap = await getDocs(collection(db, FIRESTORE_COLLECTIONS.PRESUPUESTOS));
    const myQuotes = snap.docs
      .map(d => ({ id: d.id, raw: d.data() as any }))
      .filter(
        ({ raw }) =>
          raw.vendedorId === uid || raw.usuarioId === uid || raw.userId === uid
      )
      .map(({ id, raw }) => normalizeQuoteForReporting(raw, id))
      .sort((a, b) => b.fechaDate.getTime() - a.fechaDate.getTime());

    const totalSales = myQuotes
      .filter(q => ['APROBADO', 'ENVIADO'].includes(q.estadoNormalizado))
      .reduce((acc, q) => acc + q.total, 0);

    const recentQuotes: QuoteSummary[] = myQuotes.slice(0, 5).map(q => ({
      id: q.id,
      clientName: q.clienteNombre,
      date: q.fechaDate.toLocaleDateString('es-ES'),
      total: `${q.total.toLocaleString('es-ES', { maximumFractionDigits: 0 })}€`,
      status: q.estadoRaw,
    }));

    return {
      target: {
        current: totalSales,
        goal: 50000,
        percent: Math.min(100, Math.round((totalSales / 50000) * 100)),
      },
      metrics: [
        { label: 'Mis Presupuestos', value: myQuotes.length, icon: 'file' },
        {
          label: 'Cerrados',
          value: myQuotes.filter(q => q.estadoNormalizado === 'APROBADO').length,
          icon: 'check-circle',
        },
      ],
      recentQuotes,
    };
  } catch (error) {
    console.error(error);
    return null;
  }
};

export const getClientData = async () => {
  const email = getCurrentUserEmail();
  if (!email) return null;

  try {
    const qQuotes = query(
      collection(db, FIRESTORE_COLLECTIONS.PRESUPUESTOS),
      where('clienteEmail', '==', email)
    );
    const snapQuotes = await getDocs(qQuotes);

    const quotes: QuoteSummary[] = snapQuotes.docs.map(d => {
      const nq = normalizeQuoteForReporting(d.data(), d.id);
      return {
        id: nq.id,
        clientName: nq.clienteNombre,
        date: nq.fechaDate.toLocaleDateString('es-ES'),
        status: nq.estadoRaw,
      };
    });

    const salesRep = { name: 'MedSunPool', email: 'info@medsunpool.com', phone: '' };
    return {
      quotes,
      salesRep,
    };
  } catch (error) {
    console.error(error);
    return null;
  }
};
