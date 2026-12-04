import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  setPersistence,
  signInWithEmailAndPassword,
  updateProfile,
} from 'firebase/auth';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { AlertCircle, Loader2, LogIn, UserPlus } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PasswordRecoveryDialog from '../components/auth/PasswordRecoveryDialog';
import Logo from '../components/ui/Logo';
import { useAuth } from '../contexts/AuthContext';
import { auth, db } from '../services/firebase';
import { UserRole } from '../types';

const Login: React.FC = () => {
  const [isRegistering, setIsRegistering] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showRecoveryDialog, setShowRecoveryDialog] = useState(false);

  const navigate = useNavigate();
  const { currentUser, loading } = useAuth();

  // Redirect if already logged in - MOVED TO useEffect
  useEffect(() => {
    if (currentUser && !loading) {
      navigate('/');
    }
  }, [currentUser, loading, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      // Set persistence
      await setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence);

      if (isRegistering) {
        // --- REGISTRATION LOGIC ---
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        // Default Role is always CLIENTE for new registrations
        const role = UserRole.CLIENTE;

        await updateProfile(user, {
          displayName: displayName || email.split('@')[0],
        });

        // Create User Document in Firestore
        await setDoc(doc(db, 'usuarios', user.uid), {
          email: user.email,
          nombreMostrado: displayName || email.split('@')[0], // New Field
          rol: role, // New Field
          fechaRegistro: serverTimestamp(), // New Field
          photoURL: user.photoURL || null,
          activo: true,
        });
      } else {
        // --- LOGIN LOGIC ---
        await signInWithEmailAndPassword(auth, email, password);
      }

      navigate('/');
    } catch (err: any) {
      console.error('Auth Error', err);

      if (
        err.code === 'auth/invalid-credential' ||
        err.code === 'auth/user-not-found' ||
        err.code === 'auth/wrong-password'
      ) {
        if (!isRegistering) {
          setError(
            'Error de acceso. Si su usuario fue creado por un administrador sin contraseña, debe ir a la pestaña "Registrarse" y crear su cuenta con este mismo email.'
          );
        } else {
          setError('Credenciales inválidas.');
        }
      } else if (err.code === 'auth/email-already-in-use') {
        setError('Este correo ya está registrado.');
      } else if (err.code === 'auth/weak-password') {
        setError('La contraseña debe tener al menos 6 caracteres.');
      } else if (err.code === 'auth/too-many-requests') {
        setError('Demasiados intentos. Espere unos minutos.');
      } else {
        setError('Error de autenticación: ' + err.message);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-bgLight px-4 py-12">
      <div className="max-w-md w-full bg-white rounded-[12px] shadow-lg p-8">
        <div className="login-header text-center flex flex-col items-center">
          <Logo className="w-80 h-auto mb-6" />
          <h2 className="text-2xl font-bold text-navy">
            {isRegistering ? 'Crear Cuenta' : 'Bienvenido a MedSunPool'}
          </h2>
          <p className="text-gray-500 text-sm mt-2">
            {isRegistering
              ? 'Regístrese para acceder al sistema'
              : 'Sistema de Gestión Integral de Piscinas'}
          </p>
        </div>

        {/* Toggle Tabs */}
        <div className="flex mb-6 border-b border-gray-200">
          <button
            type="button"
            onClick={() => {
              setIsRegistering(false);
              setError(null);
            }}
            className={`flex-1 pb-3 text-sm font-medium transition-colors ${!isRegistering ? 'text-navy border-b-2 border-navy' : 'text-gray-400 hover:text-gray-600'}`}
          >
            Iniciar Sesión
          </button>
          <button
            type="button"
            onClick={() => {
              setIsRegistering(true);
              setError(null);
            }}
            className={`flex-1 pb-3 text-sm font-medium transition-colors ${isRegistering ? 'text-navy border-b-2 border-navy' : 'text-gray-400 hover:text-gray-600'}`}
          >
            Registrarse
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded text-red-700 text-sm flex items-start gap-2 whitespace-pre-line">
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {isRegistering && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nombre Completo
              </label>
              <input
                type="text"
                required={isRegistering}
                value={displayName}
                onChange={e => setDisplayName(e.target.value)}
                className="w-full h-[40px] px-3 border border-gray-300 rounded-lg focus:outline-none focus:border-cyan focus:ring-1 focus:ring-cyan transition-colors"
                placeholder="Juan Pérez"
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Correo Electrónico
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="w-full h-[40px] px-3 border border-gray-300 rounded-lg focus:outline-none focus:border-cyan focus:ring-1 focus:ring-cyan transition-colors"
              placeholder={
                isRegistering ? 'admin@medsunpool.com (para rol Admin)' : 'correo@ejemplo.com'
              }
              autoComplete="username"
            />
            {isRegistering && (
              <p className="text-xs text-gray-400 mt-1">
                Tip: Incluye "admin", "manager" o "vendedor" en el email para auto-asignar rol.
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Contraseña</label>
            <input
              type="password"
              required
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="w-full h-[40px] px-3 border border-gray-300 rounded-lg focus:outline-none focus:border-cyan focus:ring-1 focus:ring-cyan transition-colors"
              placeholder="••••••••"
              minLength={6}
              autoComplete="current-password"
            />
          </div>

          {!isRegistering && (
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={e => setRememberMe(e.target.checked)}
                  className="w-4 h-4 text-navy border-gray-300 rounded focus:ring-cyan"
                />
                <span className="text-sm text-gray-600">Recordarme</span>
              </label>
              <button
                type="button"
                onClick={() => setShowRecoveryDialog(true)}
                className="text-sm text-cyan hover:underline"
              >
                ¿Olvidó su contraseña?
              </button>
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full h-[44px] bg-navy text-white rounded-lg font-medium hover:bg-[#152e4d] active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="animate-spin" size={18} />
                Procesando...
              </>
            ) : (
              <>
                {isRegistering ? <UserPlus size={18} /> : <LogIn size={18} />}
                {isRegistering ? 'Registrarse' : 'Iniciar Sesión'}
              </>
            )}
          </button>
        </form>

        <div className="mt-6 text-center text-xs text-gray-400">
          &copy; 2025 MedSunPool. Todos los derechos reservados.
        </div>
      </div>

      <PasswordRecoveryDialog
        isOpen={showRecoveryDialog}
        onClose={() => setShowRecoveryDialog(false)}
      />
    </div>
  );
};

export default Login;
