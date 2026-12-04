import { collection, getCountFromServer, getDocs, query, where } from 'firebase/firestore';
import { FIRESTORE_COLLECTIONS } from '../constants/firestore';
import { getAuditLogs } from './auditoriaService';
import { auth, db } from './firebase';

// Helper to get current user context if not passed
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

// --- REAL DATA GENERATORS ---

export const getAdminData = async () => {
  try {
    // 1. Fetch Quotes for metrics (collection 'presupuestos')
    const quotesSnap = await getDocs(collection(db, FIRESTORE_COLLECTIONS.PRESUPUESTOS));
    const quotes = quotesSnap.docs.map(d => d.data() as any);

    // Calcular valor total seguro
    const totalValue: number = quotes.reduce((acc: number, q: any) => {
      const val = q.costes && typeof q.costes.total === 'number' ? q.costes.total : 0;
      return acc + val;
    }, 0);

    // 2. Fetch Users count
    const usersSnap = await getCountFromServer(collection(db, FIRESTORE_COLLECTIONS.USUARIOS));
    const activeUsers = usersSnap.data().count;

    // 3. Fetch ALL Products count (Catalog + Coatings + Copings)
    // Usamos getCountFromServer para optimizar lecturas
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

    // 4. Alerts Logic
    const alerts: DashboardAlert[] = [];
    const pendingQuotes = quotes.filter((q: any) => q.estado === 'Pendiente').length;
    if (pendingQuotes > 0) {
      alerts.push({
        id: '1',
        type: 'warning',
        message: `${pendingQuotes} Presupuestos requieren aprobación`,
        date: 'Hoy',
      });
    }

    // 5. Activity from Auditoria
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
        { label: 'Presupuestos', value: quotes.length, icon: 'file' },
        {
          label: 'Valor Total',
          value: `${totalValue.toLocaleString('es-ES', { maximumFractionDigits: 0 })}€`,
          trend: 'Acumulado',
          trendUp: true,
          icon: 'euro',
        },
        { label: 'Usuarios', value: activeUsers, icon: 'users' },
        { label: 'Productos', value: totalCatalogItems, icon: 'box' }, // Suma total
        { label: 'Tasa Conv.', value: 'N/A', icon: 'percent' },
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
    // Fetch Pending Quotes
    const q = query(
      collection(db, FIRESTORE_COLLECTIONS.PRESUPUESTOS),
      where('estado', 'in', ['Pendiente', 'En Revisión'])
    );
    const snap = await getDocs(q);
    const pendingQuotes: QuoteSummary[] = snap.docs.map(d => {
      const data = d.data() as any;
      return {
        id: d.id,
        clientName: data.clienteNombre || 'Cliente',
        date: data.fecha?.seconds
          ? new Date(data.fecha.seconds * 1000).toLocaleDateString()
          : 'N/A',
        total: `${(data.costes?.total || 0).toLocaleString()}€`,
        status: data.estado,
      };
    });

    // Simple Metrics
    return {
      metrics: [
        {
          label: 'Pend. Revisión',
          value: pendingQuotes.length,
          color: pendingQuotes.length > 0 ? 'orange' : 'green',
          icon: 'alert-circle',
        },
        { label: 'Equipo Ventas', value: 'Ver', icon: 'users' }, // Placeholder link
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
    // Fetch My Quotes
    const q = query(
      collection(db, FIRESTORE_COLLECTIONS.PRESUPUESTOS),
      where('usuarioId', '==', uid)
    );
    const snap = await getDocs(q);
    const myQuotes = snap.docs.map(d => d.data() as any);

    const totalSales: number = myQuotes
      .filter((q: any) => ['Aprobado', 'Enviado', 'Aceptado Cliente'].includes(q.estado))
      .reduce((acc: number, q: any) => acc + (Number(q.costes?.total) || 0), 0);

    const recentQuotes: QuoteSummary[] = myQuotes
      .sort((a: any, b: any) => {
        const timeA = a.fecha && typeof a.fecha.seconds === 'number' ? Number(a.fecha.seconds) : 0;
        const timeB = b.fecha && typeof b.fecha.seconds === 'number' ? Number(b.fecha.seconds) : 0;
        return timeB - timeA;
      })
      .slice(0, 5)
      .map((data: any) => ({
        id: data.id || 'ID',
        clientName: data.clienteNombre,
        date: data.fecha?.seconds
          ? new Date(data.fecha.seconds * 1000).toLocaleDateString()
          : 'N/A',
        total: `${(data.costes?.total || 0).toLocaleString()}€`,
        status: data.estado,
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
          value: myQuotes.filter((q: any) => q.estado === 'Aceptado Cliente').length,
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
    // Simple match by email for now. In prod, link by uid is better.
    // Also checking user doc to get assigned sales rep.
    const qQuotes = query(
      collection(db, FIRESTORE_COLLECTIONS.PRESUPUESTOS),
      where('clienteEmail', '==', email)
    );
    const snapQuotes = await getDocs(qQuotes);

    const quotes: QuoteSummary[] = snapQuotes.docs.map(d => {
      const data = d.data() as any;
      return {
        id: d.id,
        clientName: data.clienteNombre,
        date: data.fecha?.seconds
          ? new Date(data.fecha.seconds * 1000).toLocaleDateString()
          : 'N/A',
        status: data.estado,
      };
    });

    // Get Sales Rep Info
    const salesRep = { name: 'MedSunPool', email: 'info@medsunpool.com', phone: '' };
    const uid = getCurrentUserId();
    if (uid) {
      // Logic to fetch sales rep info if assigned...
    }

    return {
      quotes,
      salesRep,
    };
  } catch (error) {
    console.error(error);
    return null;
  }
};
