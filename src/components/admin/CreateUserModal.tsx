import { Loader2, Mail, Shield, User, UserPlus, X } from 'lucide-react';
import React, { FormEvent, useState } from 'react';
import { createUserAccount } from '../../services/adminUserService';
import { UserRole } from '../../types';

interface CreateUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const CreateUserModal: React.FC<CreateUserModalProps> = ({ isOpen, onClose, onSuccess }) => {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>(UserRole.CLIENTE);
  const [displayName, setDisplayName] = useState('');
  const [sendWelcome, setSendWelcome] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess(false);

    try {
      await createUserAccount({
        email,
        role,
        displayName: displayName || undefined,
        sendWelcomeEmail: sendWelcome,
      });

      setSuccess(true);
      setTimeout(() => {
        onSuccess();
        handleClose();
      }, 1500);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setEmail('');
    setRole(UserRole.CLIENTE);
    setDisplayName('');
    setSendWelcome(true);
    setError('');
    setSuccess(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-fadeIn">
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-bold text-navy flex items-center gap-2">
              <UserPlus className="text-cyan" /> Crear Nuevo Usuario
            </h3>
            <button
              onClick={handleClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X size={24} />
            </button>
          </div>

          {success ? (
            <div className="text-center py-6 animate-fadeIn">
              <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <UserPlus size={32} />
              </div>
              <h4 className="text-lg font-bold text-navy mb-2">¡Usuario Creado!</h4>
              <p className="text-sm text-gray-500">
                El usuario <b>{email}</b> ha sido creado exitosamente.
                {sendWelcome && ' Se ha enviado un correo de bienvenida.'}
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Email */}
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                  <Mail size={14} className="inline mr-1" />
                  Correo Electrónico *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-cyan focus:border-cyan outline-none transition-all"
                  placeholder="usuario@medsunpool.com"
                />
              </div>

              {/* Display Name */}
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                  <User size={14} className="inline mr-1" />
                  Nombre Completo (Opcional)
                </label>
                <input
                  type="text"
                  value={displayName}
                  onChange={e => setDisplayName(e.target.value)}
                  className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-cyan focus:border-cyan outline-none transition-all"
                  placeholder="Juan Pérez"
                />
                <p className="text-xs text-gray-400 mt-1">
                  Si se deja vacío, se usará el email como nombre.
                </p>
              </div>

              {/* Role */}
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                  <Shield size={14} className="inline mr-1" />
                  Rol *
                </label>
                <select
                  value={role}
                  onChange={e => setRole(e.target.value as UserRole)}
                  className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-cyan focus:border-cyan outline-none transition-all"
                >
                  <option value={UserRole.CLIENTE}>Cliente</option>
                  <option value={UserRole.VENDEDOR}>Vendedor</option>
                  <option value={UserRole.MANAGER}>Manager</option>
                  <option value={UserRole.ADMIN}>Admin</option>
                </select>
              </div>

              {/* Send Welcome Email */}
              <div className="flex items-center gap-2 p-3 bg-blue-50 rounded-xl border border-blue-100">
                <input
                  type="checkbox"
                  id="sendWelcome"
                  checked={sendWelcome}
                  onChange={e => setSendWelcome(e.target.checked)}
                  className="w-4 h-4 text-cyan border-gray-300 rounded focus:ring-cyan"
                />
                <label htmlFor="sendWelcome" className="text-sm text-gray-700 cursor-pointer">
                  Enviar correo de bienvenida con enlace para establecer contraseña
                </label>
              </div>

              {/* Error */}
              {error && (
                <div className="p-4 bg-red-50 text-red-600 text-sm rounded-xl border border-red-100">
                  <span className="font-bold">Error:</span> {error}
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleClose}
                  className="flex-1 px-4 py-3 border border-gray-200 text-gray-700 rounded-xl font-bold hover:bg-gray-50 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={loading || !email}
                  className="flex-1 bg-navy text-white py-3 rounded-xl font-bold hover:bg-[#152e4d] transition-colors shadow-lg shadow-navy/20 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <Loader2 className="animate-spin" size={18} />
                  ) : (
                    <UserPlus size={18} />
                  )}
                  Crear Usuario
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default CreateUserModal;
