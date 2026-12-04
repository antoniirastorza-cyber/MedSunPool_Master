import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { FIRESTORE_COLLECTIONS } from '../constants/firestore';
import { AppNotification, NotificacionesConfig, NotificationEventType, UserRole } from '../types';
import { auth, db } from './firebase';

/**
 * Obtiene la configuración de notificaciones para un rol específico.
 */
export const getNotificacionesConfigByRole = async (
  role: UserRole
): Promise<NotificacionesConfig | null> => {
  try {
    const docRef = doc(db, FIRESTORE_COLLECTIONS.NOTIFICACIONES_CONFIG, `notif_${role}`);
    const docSnap = await getDoc(docRef);

    if (!docSnap.exists()) return null;

    return { id: docSnap.id, ...docSnap.data() } as NotificacionesConfig;
  } catch (error) {
    console.error('Error fetching notifications config:', error);
    return null;
  }
};

/**
 * Actualiza la configuración de notificaciones para un rol.
 */
export const updateNotificacionesConfig = async (config: NotificacionesConfig): Promise<void> => {
  try {
    const docRef = doc(db, FIRESTORE_COLLECTIONS.NOTIFICACIONES_CONFIG, config.id);
    await setDoc(
      docRef,
      {
        ...config,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    console.error('Error updating notifications config:', error);
    throw new Error('No se pudo actualizar la configuración de notificaciones');
  }
};

/**
 * Obtiene todas las configuraciones de notificaciones.
 */
export const getAllNotificacionesConfig = async (): Promise<NotificacionesConfig[]> => {
  try {
    const snapshot = await getDocs(collection(db, FIRESTORE_COLLECTIONS.NOTIFICACIONES_CONFIG));
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }) as NotificacionesConfig);
  } catch (error) {
    console.error('Error fetching all notifications config:', error);
    return [];
  }
};

/**
 * Crea una notificación en el buzón de un usuario.
 */
const createUserNotification = async (
  userId: string,
  notification: Omit<AppNotification, 'id' | 'targetUserId' | 'createdAt' | 'leida'>
): Promise<void> => {
  try {
    const notificationsRef = collection(
      db,
      `${FIRESTORE_COLLECTIONS.USUARIOS}/${userId}/notificaciones`
    );
    await addDoc(notificationsRef, {
      ...notification,
      targetUserId: userId,
      leida: false,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    console.error(`Error creating notification for user ${userId}:`, error);
  }
};

/**
 * Envía notificación por email (placeholder para futura integración).
 */
const sendEmailNotification = async (
  userEmail: string,
  subject: string,
  body: string
): Promise<void> => {
  // TODO: Integrar con servicio de email (SendGrid, Mailgun, Cloud Function, etc.)
  console.log(`[EMAIL PLACEHOLDER] To: ${userEmail}, Subject: ${subject}, Body: ${body}`);
};

/**
 * Función principal: Notifica un evento a los roles configurados.
 */
export const notifyEvent = async (
  eventType: NotificationEventType,
  payload: {
    titulo: string;
    mensaje: string;
    link?: string;
    metadata?: any;
    targetUserId?: string;
  }
): Promise<void> => {
  try {
    // 1. Obtener todas las configuraciones
    const allConfigs = await getAllNotificacionesConfig();

    // 2. Filtrar roles que tienen este evento habilitado
    const relevantConfigs = allConfigs.filter(config => {
      const evento = config.eventos.find(e => e.tipo === eventType);
      return evento && evento.habilitado;
    });

    if (relevantConfigs.length === 0) {
      console.log(`No hay roles configurados para el evento: ${eventType}`);
      return;
    }

    // 3. Obtener usuarios de esos roles
    const usersRef = collection(db, FIRESTORE_COLLECTIONS.USUARIOS);

    for (const config of relevantConfigs) {
      // Si hay un targetUserId específico (ej: vendedor asignado)
      if (payload.targetUserId) {
        const userDoc = await getDoc(doc(db, FIRESTORE_COLLECTIONS.USUARIOS, payload.targetUserId));
        if (userDoc.exists() && userDoc.data().role === config.role) {
          // Notificar por app
          if (config.canales.includes('app')) {
            await createUserNotification(payload.targetUserId, {
              tipo: eventType,
              titulo: payload.titulo,
              mensaje: payload.mensaje,
              link: payload.link,
              metadata: payload.metadata,
            });
          }

          // Notificar por email
          if (config.canales.includes('email')) {
            await sendEmailNotification(userDoc.data().email, payload.titulo, payload.mensaje);
          }
        }
      } else {
        // Notificar a todos los usuarios del rol
        const q = query(usersRef, where('role', '==', config.role), where('activo', '==', true));
        const snapshot = await getDocs(q);

        for (const userDoc of snapshot.docs) {
          const userId = userDoc.id;
          const userEmail = userDoc.data().email;

          // Notificar por app
          if (config.canales.includes('app')) {
            await createUserNotification(userId, {
              tipo: eventType,
              titulo: payload.titulo,
              mensaje: payload.mensaje,
              link: payload.link,
              metadata: payload.metadata,
            });
          }

          // Notificar por email
          if (config.canales.includes('email')) {
            await sendEmailNotification(userEmail, payload.titulo, payload.mensaje);
          }
        }
      }
    }
  } catch (error) {
    console.error('Error in notifyEvent:', error);
  }
};

/**
 * Obtiene las notificaciones de un usuario (ordenadas por fecha, más recientes primero).
 */
export const getUserNotifications = async (userId: string): Promise<AppNotification[]> => {
  try {
    const notificationsRef = collection(
      db,
      `${FIRESTORE_COLLECTIONS.USUARIOS}/${userId}/notificaciones`
    );

    // Security check: Must be authenticated and requesting own notifications
    const currentUser = auth.currentUser;
    if (!currentUser || currentUser.uid !== userId) {
      console.warn(
        '[getUserNotifications] Permiso denegado o usuario no autenticado. ID solicitado:',
        userId,
        'ID actual:',
        currentUser?.uid
      );
      return [];
    }

    const q = query(notificationsRef, orderBy('createdAt', 'desc'), limit(50));
    const snapshot = await getDocs(q);

    return snapshot.docs.map(
      doc =>
        ({
          id: doc.id,
          ...doc.data(),
        }) as AppNotification
    );
  } catch (error) {
    console.error('Error fetching user notifications:', error);
    return [];
  }
};

/**
 * Marca una notificación como leída.
 */
export const markNotificationAsRead = async (
  userId: string,
  notificationId: string
): Promise<void> => {
  try {
    const notifRef = doc(
      db,
      `${FIRESTORE_COLLECTIONS.USUARIOS}/${userId}/notificaciones`,
      notificationId
    );
    await setDoc(notifRef, { leida: true }, { merge: true });
  } catch (error) {
    console.error('Error marking notification as read:', error);
  }
};

/**
 * Marca todas las notificaciones de un usuario como leídas.
 */
export const markAllNotificationsAsRead = async (userId: string): Promise<void> => {
  try {
    const notificationsRef = collection(
      db,
      `${FIRESTORE_COLLECTIONS.USUARIOS}/${userId}/notificaciones`
    );
    const q = query(notificationsRef, where('leida', '==', false));
    const snapshot = await getDocs(q);

    const promises = snapshot.docs.map(doc => setDoc(doc.ref, { leida: true }, { merge: true }));

    await Promise.all(promises);
  } catch (error) {
    console.error('Error marking all notifications as read:', error);
  }
};
