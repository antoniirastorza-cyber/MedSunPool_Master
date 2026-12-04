import { createUserWithEmailAndPassword } from 'firebase/auth';
import {
  AlertTriangle,
  Briefcase,
  Info,
  Loader2,
  Mail,
  Phone,
  Save,
  Shield,
  User,
  X,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { FIRESTORE_COLLECTIONS } from '../../constants/firestore';
import { useAuth } from '../../contexts/AuthContext';
import { logAction } from '../../services/auditoriaService';
import { auth } from '../../services/firebase';
import { createUserDoc, getSalesReps, updateUserProfile } from '../../services/usuariosService';
import { UserProfile, UserRole } from '../../types';

interface Props {
  initialData?: UserProfile | null;
  onClose: () => void;
  onSuccess: () => void;
  targetCollection?: string;
}

const UserForm: React.FC<Props> = ({
  initialData,
  onClose,
  onSuccess,
  targetCollection = FIRESTORE_COLLECTIONS.USUARIOS,
}) => {
  const { currentUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const [salesReps, setSalesReps] = useState<UserProfile[]>([]);

  // If creating new user, we need password
  const [password, setPassword] = useState('');
  const [createAuth, setCreateAuth] = useState(false); // New state for real auth creation

  const [formData, setFormData] = useState<Partial<UserProfile>>({
    nombreMostrado: '',
    email: '',
    role: UserRole.CLIENTE,
    telefono: '',
    empresa: '',
    vendedorAsignado: '',
    activo: true,
  });

  useEffect(() => {
    if (initialData) {
      setFormData(initialData);
    }
    fetchSalesReps();
  }, [initialData]);

  const fetchSalesReps = async () => {
    const reps = await getSalesReps();
    setSalesReps(reps);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Basic validation
    if (!formData.email || !formData.nombreMostrado) {
      alert('El nombre y el email son obligatorios.');
      return;
    }

    setLoading(true);

    try {
      // 1. Create or Update Logic
      if (initialData) {
        // UPDATE
        await updateUserProfile(initialData.uid, formData, targetCollection);

        await logAction(
          currentUser?.uid || 'admin',
          currentUser?.email || '',
          'Editar Usuario',
          'Usuario',
          { targetUid: initialData.uid, updates: formData },
          initialData.uid
        );
      } else {
        // CREATE NEW
        let uid = 'user_' + Date.now() + Math.floor(Math.random() * 1000); // Default fake UID for simulation

        if (createAuth) {
          if (!password || password.length < 6) {
            alert('La contraseña debe tener al menos 6 caracteres.');
            setLoading(false);
            return;
          }

          if (
            !window.confirm(
              'ATENCIÓN: Al crear un usuario real, Firebase cerrará automáticamente su sesión de administrador actual para iniciar la del nuevo usuario.\n\n¿Desea continuar y cerrar sesión?'
            )
          ) {
            setLoading(false);
            return;
          }

          try {
            const cred = await createUserWithEmailAndPassword(auth, formData.email!, password);
            uid = cred.user.uid;
            // Note: The app will likely redirect to login/dashboard as the new user immediately after this awaits
          } catch (authError: any) {
            console.error(authError);
            throw new Error(`Error de autenticación: ${authError.message}`);
          }
        }

        // Ensure email is string and lowercase
        const safeEmail = (formData.email || '').toLowerCase();
        const safeName = formData.nombreMostrado || 'Usuario';

        await createUserDoc(
          uid,
          {
            ...formData,
            email: safeEmail,
            nombreMostrado: safeName,
            photoURL: `https://ui-avatars.com/api/?name=${encodeURIComponent(safeName)}&background=random`,
          },
          targetCollection
        );

        await logAction(
          currentUser?.uid || 'admin',
          currentUser?.email || '',
          createAuth ? 'Crear Usuario (Auth Real)' : 'Crear Usuario (Simulado)',
          'Usuario',
          { email: safeEmail, role: formData.role },
          uid
        );

        if (!createAuth) {
          alert(
            `Usuario simulado creado correctamente.\nID: ${uid}\n\nEste usuario solo existe en la base de datos y no tiene acceso al login hasta que se registre.`
          );
        }
      }

      onSuccess();
    } catch (e: any) {
      console.error(e);
      alert('Error al guardar usuario: ' + e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-2xl rounded-xl shadow-2xl flex flex-col max-h-[90vh]">
        <div className="bg-navy text-white p-6 rounded-t-xl flex justify-between items-center">
          <h2 className="text-xl font-bold">{initialData ? 'Editar Usuario' : 'Nuevo Usuario'}</h2>
          <button onClick={onClose}>
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto flex-1 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="col-span-2 md:col-span-1">
              <label className="block text-sm font-bold text-gray-700 mb-1 flex items-center gap-2">
                <User size={16} /> Nombre Completo *
              </label>
              <input
                required
                value={formData.nombreMostrado || ''}
                onChange={e => setFormData({ ...formData, nombreMostrado: e.target.value })}
                className="w-full p-2 border rounded"
                placeholder="Ej. Juan Pérez"
              />
            </div>
            <div className="col-span-2 md:col-span-1">
              <label className="block text-sm font-bold text-gray-700 mb-1 flex items-center gap-2">
                <Mail size={16} /> Email *
              </label>
              <input
                type="email"
                required
                disabled={!!initialData}
                value={formData.email || ''}
                onChange={e => setFormData({ ...formData, email: e.target.value })}
                className="w-full p-2 border rounded disabled:bg-gray-100"
                placeholder="ejemplo@medsunpool.com"
              />
            </div>

            {!initialData && (
              <div className="col-span-2 bg-gray-50 p-4 rounded border border-gray-200">
                <div className="flex items-start gap-2 mb-4">
                  <input
                    type="checkbox"
                    id="createAuth"
                    checked={createAuth}
                    onChange={e => setCreateAuth(e.target.checked)}
                    className="mt-1 w-4 h-4 text-navy cursor-pointer"
                  />
                  <label htmlFor="createAuth" className="text-sm text-gray-700 cursor-pointer">
                    <strong>Generar credenciales de acceso (Login)</strong>
                    <p className="text-xs text-gray-500 mt-1">
                      Si se marca, se creará la cuenta en Firebase Auth inmediatamente.
                      <span className="text-orange-600 block mt-1 flex items-center gap-1">
                        <AlertTriangle size={12} /> Advertencia: Esto cerrará su sesión de
                        administrador actual.
                      </span>
                    </p>
                  </label>
                </div>

                {createAuth ? (
                  <div className="animate-fadeIn">
                    <label className="block text-sm font-bold text-gray-700 mb-1">
                      Contraseña Inicial
                    </label>
                    <input
                      type="password"
                      required={createAuth}
                      minLength={6}
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      className="w-full p-2 border rounded mb-2 focus:border-cyan focus:ring-1 focus:ring-cyan"
                      placeholder="Mínimo 6 caracteres"
                    />
                  </div>
                ) : (
                  <div className="text-xs text-blue-700 bg-blue-50 p-3 rounded border border-blue-200 flex gap-2">
                    <Info size={16} className="shrink-0 mt-0.5" />
                    <p>
                      El usuario se creará solo en la base de datos (Simulado).
                      <br />
                      Para acceder, la persona deberá usar la opción <b>"Registrarse"</b> en la
                      pantalla de login con este mismo email para establecer su contraseña.
                    </p>
                  </div>
                )}
              </div>
            )}

            <div className="col-span-2 md:col-span-1">
              <label className="block text-sm font-bold text-gray-700 mb-1 flex items-center gap-2">
                <Phone size={16} /> Teléfono
              </label>
              <input
                value={formData.telefono || ''}
                onChange={e => setFormData({ ...formData, telefono: e.target.value })}
                className="w-full p-2 border rounded"
              />
            </div>

            <div className="col-span-2 md:col-span-1">
              <label className="block text-sm font-bold text-gray-700 mb-1 flex items-center gap-2">
                <Shield size={16} /> Rol de Usuario
              </label>
              <select
                value={formData.role}
                onChange={e => setFormData({ ...formData, role: e.target.value as UserRole })}
                className="w-full p-2 border rounded bg-white"
              >
                <option value={UserRole.ADMIN}>Administrador</option>
                <option value={UserRole.MANAGER}>Manager</option>
                <option value={UserRole.VENDEDOR}>Vendedor</option>
                <option value={UserRole.CLIENTE}>Cliente</option>
              </select>
            </div>

            {(formData.role === UserRole.CLIENTE || formData.role === UserRole.VENDEDOR) && (
              <div className="col-span-2">
                <label className="block text-sm font-bold text-gray-700 mb-1 flex items-center gap-2">
                  <Briefcase size={16} /> Empresa / Razón Social
                </label>
                <input
                  value={formData.empresa || ''}
                  onChange={e => setFormData({ ...formData, empresa: e.target.value })}
                  className="w-full p-2 border rounded"
                  placeholder="Ej. Hotel Miramar S.L."
                />
              </div>
            )}

            {formData.role === UserRole.CLIENTE && (
              <div className="col-span-2 bg-blue-50 p-4 rounded-lg border border-blue-100">
                <label className="block text-sm font-bold text-navy mb-2">Vendedor Asignado</label>
                <select
                  value={formData.vendedorAsignado || ''}
                  onChange={e => setFormData({ ...formData, vendedorAsignado: e.target.value })}
                  className="w-full p-2 border rounded"
                >
                  <option value="">-- Sin asignar --</option>
                  {salesReps.map(rep => (
                    <option key={rep.uid} value={rep.uid}>
                      {rep.nombreMostrado} ({rep.email})
                    </option>
                  ))}
                </select>
                <p className="text-xs text-gray-500 mt-2">
                  El cliente solo verá presupuestos de este vendedor.
                </p>
              </div>
            )}

            <div className="col-span-2 flex items-center gap-2 mt-2">
              <input
                type="checkbox"
                checked={formData.activo}
                onChange={e => setFormData({ ...formData, activo: e.target.checked })}
                className="w-5 h-5 rounded text-navy focus:ring-navy"
              />
              <label className="font-medium text-gray-700">Usuario Activo (Permitir Acceso)</label>
            </div>
          </div>
        </form>

        <div className="bg-gray-50 p-6 border-t rounded-b-xl flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-6 py-2 rounded text-gray-600 font-medium hover:bg-gray-200"
          >
            Cancelar
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="px-6 py-2 rounded bg-navy text-white font-medium hover:bg-[#152e4d] flex items-center gap-2 shadow-lg"
          >
            {loading ? <Loader2 className="animate-spin" /> : <Save size={18} />}
            {initialData ? 'Guardar Cambios' : 'Crear Usuario'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default UserForm;
