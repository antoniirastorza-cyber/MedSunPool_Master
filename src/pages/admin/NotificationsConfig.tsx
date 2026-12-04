import { Bell, Loader2, Save, Shield } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import {
  getAllNotificacionesConfig,
  updateNotificacionesConfig,
} from '../../services/notificacionesService';
import {
  NotificacionesConfig,
  NotificationChannel,
  NotificationEventType,
  UserRole,
} from '../../types';

const NotificationsConfig: React.FC = () => {
  const { currentUser } = useAuth();
  const [configs, setConfigs] = useState<NotificacionesConfig[]>([]);
  const [selectedRole, setSelectedRole] = useState<UserRole>(UserRole.ADMIN);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const loadConfigs = async () => {
      setLoading(true);
      try {
        const allConfigs = await getAllNotificacionesConfig();
        setConfigs(allConfigs);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    loadConfigs();
  }, []);

  const loadConfigs = async () => {
    setLoading(true);
    try {
      const allConfigs = await getAllNotificacionesConfig();
      setConfigs(allConfigs);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const currentConfig = configs.find(c => c.role === selectedRole);

  const handleToggleEvent = (eventType: NotificationEventType, enabled: boolean) => {
    if (!currentConfig) return;

    const updatedConfig = {
      ...currentConfig,
      eventos: currentConfig.eventos.map(e =>
        e.tipo === eventType ? { ...e, habilitado: enabled } : e
      ),
    };

    setConfigs(configs.map(c => (c.role === selectedRole ? updatedConfig : c)));
  };

  const handleToggleChannel = (channel: NotificationChannel, enabled: boolean) => {
    if (!currentConfig) return;

    const updatedChannels = enabled
      ? [...currentConfig.canales, channel]
      : currentConfig.canales.filter(c => c !== channel);

    const updatedConfig = {
      ...currentConfig,
      canales: updatedChannels,
    };

    setConfigs(configs.map(c => (c.role === selectedRole ? updatedConfig : c)));
  };

  const handleSave = async () => {
    if (!currentConfig) return;

    setSaving(true);
    try {
      await updateNotificacionesConfig(currentConfig);
      alert('Configuración guardada exitosamente');
    } catch (error: any) {
      alert(error.message);
    } finally {
      setSaving(false);
    }
  };

  if (currentUser?.role !== UserRole.ADMIN) {
    return (
      <div className="p-6">
        <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl">
          <Shield className="inline mr-2" />
          No tienes permisos para acceder a esta sección.
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <Loader2 className="animate-spin text-navy" size={48} />
      </div>
    );
  }

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-navy flex items-center gap-2">
          <Bell /> Configuración de Notificaciones
        </h1>
        <p className="text-gray-500 mt-1">
          Gestiona qué eventos generan notificaciones para cada rol.
        </p>
      </div>

      {/* Role Selector */}
      <div className="bg-white rounded-xl shadow-sm p-4 mb-6">
        <label className="block text-sm font-bold text-gray-500 uppercase mb-2">
          Seleccionar Rol
        </label>
        <select
          value={selectedRole}
          onChange={e => setSelectedRole(e.target.value as UserRole)}
          className="w-full md:w-auto px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-cyan focus:border-cyan outline-none"
        >
          <option value={UserRole.ADMIN}>Admin</option>
          <option value={UserRole.MANAGER}>Manager</option>
          <option value={UserRole.VENDEDOR}>Vendedor</option>
          <option value={UserRole.CLIENTE}>Cliente</option>
        </select>
      </div>

      {currentConfig && (
        <>
          {/* Events Table */}
          <div className="bg-white rounded-xl shadow-sm overflow-hidden mb-6">
            <div className="p-4 border-b border-gray-200 bg-gray-50">
              <h2 className="font-bold text-navy">Eventos Configurados</h2>
            </div>
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-left p-4 text-xs font-bold text-gray-500 uppercase">
                    Evento
                  </th>
                  <th className="text-left p-4 text-xs font-bold text-gray-500 uppercase">
                    Descripción
                  </th>
                  <th className="text-center p-4 text-xs font-bold text-gray-500 uppercase">
                    Prioridad
                  </th>
                  <th className="text-center p-4 text-xs font-bold text-gray-500 uppercase">
                    Habilitado
                  </th>
                </tr>
              </thead>
              <tbody>
                {currentConfig.eventos.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="p-8 text-center text-gray-500">
                      No hay eventos configurados para este rol.
                    </td>
                  </tr>
                ) : (
                  currentConfig.eventos.map(evento => (
                    <tr key={evento.tipo} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="p-4 font-mono text-sm">{evento.tipo}</td>
                      <td className="p-4 text-sm text-gray-600">{evento.descripcion}</td>
                      <td className="p-4 text-center">
                        <span
                          className={`inline-block px-2 py-1 rounded-full text-xs font-bold ${
                            evento.prioridad === 'alta'
                              ? 'bg-red-100 text-red-700'
                              : evento.prioridad === 'media'
                                ? 'bg-yellow-100 text-yellow-700'
                                : 'bg-gray-100 text-gray-700'
                          }`}
                        >
                          {evento.prioridad.toUpperCase()}
                        </span>
                      </td>
                      <td className="p-4 text-center">
                        <input
                          type="checkbox"
                          checked={evento.habilitado}
                          onChange={e => handleToggleEvent(evento.tipo, e.target.checked)}
                          className="w-5 h-5 text-cyan border-gray-300 rounded focus:ring-cyan cursor-pointer"
                        />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Channels */}
          <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
            <h2 className="font-bold text-navy mb-4">Canales de Notificación</h2>
            <div className="space-y-3">
              <label className="flex items-center gap-3 p-3 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors">
                <input
                  type="checkbox"
                  checked={currentConfig.canales.includes('app')}
                  onChange={e => handleToggleChannel('app', e.target.checked)}
                  className="w-5 h-5 text-cyan border-gray-300 rounded focus:ring-cyan"
                />
                <div>
                  <div className="font-bold text-navy">Notificaciones en App</div>
                  <div className="text-xs text-gray-500">
                    Aparecerán en el buzón de notificaciones del usuario
                  </div>
                </div>
              </label>

              <label className="flex items-center gap-3 p-3 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors">
                <input
                  type="checkbox"
                  checked={currentConfig.canales.includes('email')}
                  onChange={e => handleToggleChannel('email', e.target.checked)}
                  className="w-5 h-5 text-cyan border-gray-300 rounded focus:ring-cyan"
                />
                <div>
                  <div className="font-bold text-navy">Notificaciones por Email</div>
                  <div className="text-xs text-gray-500">
                    Se enviará un correo electrónico al usuario
                  </div>
                </div>
              </label>
            </div>
          </div>

          {/* Save Button */}
          <div className="flex justify-end">
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-6 py-3 bg-navy text-white rounded-lg font-bold hover:bg-[#152e4d] transition-colors shadow-lg shadow-navy/20 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {saving ? (
                <>
                  <Loader2 className="animate-spin" size={18} />
                  Guardando...
                </>
              ) : (
                <>
                  <Save size={18} />
                  Guardar Configuración
                </>
              )}
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default NotificationsConfig;
