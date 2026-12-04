import {
  ArrowLeft,
  Briefcase,
  Edit,
  Loader2,
  Mail,
  Phone,
  Plus,
  Search,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ToggleSwitch } from '../../components/common/ToggleSwitch';
import UserForm from '../../components/users/UserForm';
import { useAuth } from '../../contexts/AuthContext';
import { logAction } from '../../services/auditoriaService';
import { deleteUser, getAllUsers, updateUserStatus } from '../../services/usuariosService';
import { UserProfile, UserRole } from '../../types';

const UserManager: React.FC = () => {
  const { currentUser } = useAuth();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  // Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const data = await getAllUsers();
      setUsers(data);
    } catch (error) {
      console.error('Failed to fetch users', error);
    } finally {
      setLoading(false);
    }
  };

  // Filter Logic
  useEffect(() => {
    let res = users;
    if (searchTerm) {
      const lower = searchTerm.toLowerCase();
      res = res.filter(
        u =>
          u.nombreMostrado?.toLowerCase().includes(lower) ||
          u.email.toLowerCase().includes(lower) ||
          u.empresa?.toLowerCase().includes(lower)
      );
    }
    if (roleFilter !== 'all') res = res.filter(u => u.role === roleFilter);
    if (statusFilter !== 'all')
      res = res.filter(u => (statusFilter === 'active' ? u.activo : !u.activo));
    setFilteredUsers(res);
  }, [searchTerm, roleFilter, statusFilter, users]);

  const handleToggleStatus = async (user: UserProfile, newStatus: boolean) => {
    const actionName = newStatus ? 'Activar Usuario' : 'Desactivar Usuario';

    // Optimistic Update
    const previousUsers = [...users];
    setUsers(prev => prev.map(u => (u.uid === user.uid ? { ...u, activo: newStatus } : u)));

    try {
      await updateUserStatus(user.uid, newStatus);
      await logAction(
        currentUser?.uid || 'admin',
        currentUser?.email || '',
        actionName,
        'Usuario',
        { target: user.email || 'N/A' },
        user.uid
      );
    } catch (e) {
      console.error(e);
      alert('Error cambiando estado. Reviertiendo cambios.');
      setUsers(previousUsers); // Revert
    }
  };

  const handleDelete = async (user: UserProfile) => {
    if (
      !window.confirm(
        `¿Estás seguro de eliminar permanentemente a ${user.nombreMostrado}? Esta acción no se puede deshacer.`
      )
    )
      return;

    // Optimistic Update
    const previousUsers = [...users];
    setUsers(prev => prev.filter(u => u.uid !== user.uid));

    try {
      await deleteUser(user.uid);
      await logAction(
        currentUser?.uid || 'admin',
        currentUser?.email || '',
        'Eliminar Usuario',
        'Usuario',
        { target: user.email || 'N/A', uid: user.uid },
        user.uid
      );
    } catch (e) {
      console.error(e);
      alert('Error al eliminar usuario. Reviertiendo cambios.');
      setUsers(previousUsers); // Revert
    }
  };

  if (currentUser?.role !== UserRole.ADMIN)
    return <div className="p-10 text-center">Acceso Denegado</div>;

  return (
    <div className="max-w-7xl mx-auto pb-12">
      <div className="mb-6">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-gray-500 hover:text-navy transition-colors text-sm font-medium"
        >
          <ArrowLeft size={16} />
          Volver al Dashboard
        </Link>
      </div>

      <div className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy flex items-center gap-2">
            <Users className="text-cyan" /> Gestión de Usuarios y Roles
          </h1>
          <p className="text-sm text-gray-500">
            Control de acceso, asignación de comerciales y permisos.
          </p>
        </div>
        <button
          onClick={() => {
            setEditingUser(null);
            setIsModalOpen(true);
          }}
          className="bg-navy text-white px-6 py-2 rounded-lg font-bold flex items-center gap-2 hover:bg-[#152e4d] shadow-md"
        >
          <Plus size={20} /> Nuevo Usuario
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-xl shadow-soft mb-6 flex flex-col md:flex-row gap-4 items-center">
        <div className="relative flex-1 w-full">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Buscar por nombre, email, empresa..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full pl-10 p-2 border rounded-lg focus:border-cyan"
          />
        </div>
        <select
          value={roleFilter}
          onChange={e => setRoleFilter(e.target.value)}
          className="p-2 border rounded-lg"
        >
          <option value="all">Todos los Roles</option>
          <option value={UserRole.ADMIN}>Admin</option>
          <option value={UserRole.MANAGER}>Manager</option>
          <option value={UserRole.VENDEDOR}>Vendedor</option>
          <option value={UserRole.CLIENTE}>Cliente</option>
        </select>
        <select
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
          className="p-2 border rounded-lg"
        >
          <option value="all">Todos Estados</option>
          <option value="active">Activos</option>
          <option value="inactive">Inactivos</option>
        </select>
      </div>

      {/* List */}
      <div className="bg-white rounded-[12px] shadow-soft overflow-hidden">
        {loading ? (
          <div className="p-12 text-center">
            <Loader2 className="animate-spin mx-auto text-navy" />
          </div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-gray-500 uppercase">
              <tr>
                <th className="p-4 text-center w-24">Estado</th>
                <th className="p-4">Usuario</th>
                <th className="p-4">Rol</th>
                <th className="p-4">Contacto</th>
                <th className="p-4">Empresa</th>
                <th className="p-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {filteredUsers.map(user => (
                <tr
                  key={user.uid}
                  className={`hover:bg-gray-50 ${!user.activo ? 'bg-gray-50/50 opacity-80' : ''}`}
                >
                  <td className="p-4 text-center">
                    <ToggleSwitch
                      checked={user.activo}
                      onChange={checked => handleToggleStatus(user, checked)}
                    />
                  </td>
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-navy/10 flex items-center justify-center text-navy font-bold">
                        {user.photoURL ? (
                          <img
                            src={user.photoURL}
                            className="w-full h-full rounded-full object-cover"
                          />
                        ) : (
                          user.nombreMostrado?.charAt(0) || 'U'
                        )}
                      </div>
                      <div>
                        <div className="font-bold text-navy">{user.nombreMostrado}</div>
                        <div className="text-xs text-gray-500">
                          {new Date(
                            user.fechaRegistro?.seconds * 1000 || Date.now()
                          ).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="p-4">
                    <span
                      className={`px-2 py-1 rounded text-xs font-bold border ${
                        user.role === UserRole.ADMIN
                          ? 'bg-purple-50 text-purple-700 border-purple-200'
                          : user.role === UserRole.MANAGER
                            ? 'bg-blue-50 text-blue-700 border-blue-200'
                            : user.role === UserRole.VENDEDOR
                              ? 'bg-orange-50 text-orange-700 border-orange-200'
                              : 'bg-green-50 text-green-700 border-green-200'
                      }`}
                    >
                      {user.role}
                    </span>
                  </td>
                  <td className="p-4 text-xs text-gray-600">
                    <div className="flex items-center gap-1">
                      <Mail size={12} /> {user.email}
                    </div>
                    {user.telefono && (
                      <div className="flex items-center gap-1 mt-1">
                        <Phone size={12} /> {user.telefono}
                      </div>
                    )}
                  </td>
                  <td className="p-4 text-xs font-medium text-navy">
                    {user.empresa && (
                      <div className="flex items-center gap-1">
                        <Briefcase size={12} /> {user.empresa}
                      </div>
                    )}
                    {user.role === UserRole.CLIENTE && user.vendedorAsignado && (
                      <div className="mt-1 text-gray-400 flex items-center gap-1">
                        <UserCheck size={12} /> Rep. Asignado
                      </div>
                    )}
                  </td>
                  <td className="p-4 text-right">
                    <button
                      onClick={() => {
                        setEditingUser(user);
                        setIsModalOpen(true);
                      }}
                      className="text-blue-600 hover:bg-blue-50 p-2 rounded mr-1"
                      title="Editar"
                    >
                      <Edit size={16} />
                    </button>
                    <button
                      onClick={() => handleDelete(user)}
                      className="text-red-500 hover:bg-red-50 p-2 rounded"
                      title="Eliminar"
                    >
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {isModalOpen && (
        <UserForm
          initialData={editingUser}
          onClose={() => setIsModalOpen(false)}
          onSuccess={() => {
            setIsModalOpen(false);
            fetchUsers();
          }}
        />
      )}
    </div>
  );
};

export default UserManager;
