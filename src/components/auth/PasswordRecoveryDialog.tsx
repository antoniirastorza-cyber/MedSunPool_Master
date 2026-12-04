import { Loader2, Mail, Send, X } from 'lucide-react';
import React, { useState } from 'react';
import { requestPasswordReset } from '../../services/authService';

interface PasswordRecoveryDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

const PasswordRecoveryDialog: React.FC<PasswordRecoveryDialogProps> = ({ isOpen, onClose }) => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    setLoading(true);
    setStatus('idle');
    setErrorMessage('');

    try {
      await requestPasswordReset(email);
      setStatus('success');
      setTimeout(() => {
        onClose();
        setStatus('idle');
        setEmail('');
      }, 3000);
    } catch (error: any) {
      console.error(error);
      setStatus('error');
      setErrorMessage(error.message || 'Error al enviar el correo.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-fadeIn">
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-bold text-navy flex items-center gap-2">
              <Mail className="text-cyan" /> Recuperar Contraseña
            </h3>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X size={24} />
            </button>
          </div>

          {status === 'success' ? (
            <div className="text-center py-6 animate-fadeIn">
              <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <Send size={32} />
              </div>
              <h4 className="text-lg font-bold text-navy mb-2">¡Correo Enviado!</h4>
              <p className="text-sm text-gray-500">
                Si el correo <b>{email}</b> existe en nuestro sistema, recibirás las instrucciones
                en breve.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <p className="text-sm text-gray-600 mb-4">
                Introduce tu correo electrónico y te enviaremos un enlace para restablecer tu
                contraseña.
              </p>

              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                  Correo Electrónico
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-cyan focus:border-cyan outline-none transition-all"
                  placeholder="ejemplo@medsunpool.com"
                />
              </div>

              {status === 'error' && (
                <div className="p-4 bg-red-50 text-red-600 text-sm rounded-xl border border-red-100 flex items-center gap-2">
                  <span className="font-bold">Error:</span> {errorMessage}
                </div>
              )}

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={loading || !email}
                  className="w-full bg-navy text-white py-3 rounded-xl font-bold hover:bg-[#152e4d] transition-colors shadow-lg shadow-navy/20 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {loading ? <Loader2 className="animate-spin" /> : <Send size={18} />}
                  Enviar Enlace
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default PasswordRecoveryDialog;
