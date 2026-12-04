import { Bell, Check } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import {
  getUserNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from '../../services/notificacionesService';
import { AppNotification } from '../../types';

const NotificationBell: React.FC = () => {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (currentUser) {
      loadNotifications();
    }
  }, [currentUser]);

  const loadNotifications = async () => {
    if (!currentUser) return;

    setLoading(true);
    try {
      const notifs = await getUserNotifications(currentUser.uid);
      setNotifications(notifs);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const unreadCount = notifications.filter(n => !n.leida).length;

  const handleNotificationClick = async (notification: AppNotification) => {
    // Mark as read
    if (!notification.leida && currentUser) {
      await markNotificationAsRead(currentUser.uid, notification.id);
      setNotifications(
        notifications.map(n => (n.id === notification.id ? { ...n, leida: true } : n))
      );
    }

    // Navigate if has link
    if (notification.link) {
      navigate(notification.link);
    }

    setShowDropdown(false);
  };

  const handleMarkAllAsRead = async () => {
    if (!currentUser) return;

    await markAllNotificationsAsRead(currentUser.uid);
    setNotifications(notifications.map(n => ({ ...n, leida: true })));
  };

  if (!currentUser) return null;

  return (
    <div className="relative">
      {/* Bell Icon */}
      <button
        onClick={() => setShowDropdown(!showDropdown)}
        className="relative p-2 text-gray-600 hover:text-navy transition-colors"
      >
        <Bell size={24} />
        {unreadCount > 0 && (
          <span className="absolute top-0 right-0 bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown */}
      {showDropdown && (
        <>
          {/* Backdrop */}
          <div className="fixed inset-0 z-40" onClick={() => setShowDropdown(false)} />

          {/* Dropdown Content */}
          <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-2xl border border-gray-200 z-50 max-h-96 overflow-hidden flex flex-col">
            {/* Header */}
            <div className="p-4 border-b border-gray-200 flex justify-between items-center">
              <h3 className="font-bold text-navy">Notificaciones</h3>
              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAllAsRead}
                  className="text-xs text-cyan hover:underline flex items-center gap-1"
                >
                  <Check size={14} />
                  Marcar todas como leídas
                </button>
              )}
            </div>

            {/* Notifications List */}
            <div className="overflow-y-auto flex-1">
              {loading ? (
                <div className="p-8 text-center text-gray-500">Cargando...</div>
              ) : notifications.length === 0 ? (
                <div className="p-8 text-center text-gray-500">
                  <Bell size={48} className="mx-auto mb-2 text-gray-300" />
                  No tienes notificaciones
                </div>
              ) : (
                notifications.map(notif => (
                  <div
                    key={notif.id}
                    onClick={() => handleNotificationClick(notif)}
                    className={`p-4 border-b border-gray-100 cursor-pointer hover:bg-gray-50 transition-colors ${
                      !notif.leida ? 'bg-blue-50' : ''
                    }`}
                  >
                    <div className="flex justify-between items-start mb-1">
                      <h4 className="font-bold text-sm text-navy">{notif.titulo}</h4>
                      {!notif.leida && (
                        <span className="w-2 h-2 bg-cyan rounded-full flex-shrink-0 mt-1" />
                      )}
                    </div>
                    <p className="text-xs text-gray-600 mb-2">{notif.mensaje}</p>
                    <span className="text-xs text-gray-400">
                      {notif.createdAt?.toDate?.()?.toLocaleString?.() || 'Ahora'}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default NotificationBell;
