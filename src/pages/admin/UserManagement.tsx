import { Edit2, Loader2, Plus, Shield, ShieldAlert, Trash2, UserCheck, UserX } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import UserForm from '../../components/users/UserForm';
import { useAuth } from '../../contexts/AuthContext';
import {
  deleteUser,
  getAllUsers,
  updateUserProfile,
  updateUserStatus,
} from '../../services/usuariosService';
import { UserProfile, UserRole } from '../../types';

const UserManagement: React.FC = () => {
  const { currentUser } = useAuth();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | UserRole>('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);

  useEffect(() => {
    const loadUsers = async () => {
      setLoading(true);
      try {
        const allUsers = await getAllUsers();
        setUsers(allUsers);
      } catch (error) {
        // Ignore error
      } finally {
        setLoading(false);
      }
    };
    loadUsers();
  }, []);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const allUsers = await getAllUsers();
      setUsers(allUsers);
    } catch (error) {
      // Ignore error
    } finally {
      setLoading(false);
    }
  };

  const handleToggleStatus = async (uid: string, currentStatus: boolean) => {
    if (
      !window.confirm(
        `¿Seguro que deseas ${currentStatus ? 'desactivar' : 'activar'} este usuario?`
      )
    )
      return;

    try {
      await updateUserStatus(uid, !currentStatus);
      await loadUsers();
    } catch (error: any) {
      alert('Error: ' + error.message);
    }
  };

  const handleChangeRole = async (uid: string, newRole: UserRole) => {
    if (!window.confirm(`¿Cambiar el rol de este usuario a ${newRole}?`)) return;

    try {
      await updateUserProfile(uid, { role: newRole });
      await loadUsers();
    } catch (error: any) {
      alert('Error: ' + error.message);
    }
  };

  const handleDeleteUser = async (user: UserProfile) => {
    if (
      !window.confirm(
        `¿ESTÁS SEGURO?\n\nVas a eliminar al usuario "${user.nombreMostrado}".\nEsta acción no se puede deshacer y el usuario perderá el acceso inmediatamente.`
      )
    ) {
      return;
    }

    try {
      await deleteUser(user.uid);
      await loadUsers();
    } catch (error: any) {
      alert('Error al eliminar: ' + error.message);
    }
  };

  const handleEditUser = (user: UserProfile) => {
    setEditingUser(user);
    setShowModal(true);
  };

  const handleCreateUser = () => {
    setEditingUser(null);
    setShowModal(true);
  };

  const handleModalSuccess = () => {
    setShowModal(false);
    loadUsers();
  };

  // Filter users
  const filteredUsers = users.filter(user => {
    const matchesFilter = filter === 'all' || user.role === filter;
    const matchesSearch =
      (user.nombreMostrado || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (user.email || '').toLowerCase().includes(searchTerm.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  if (currentUser?.role !== UserRole.ADMIN) {
    return (
      <div className="p-6">
        <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl">
          <ShieldAlert className="inline mr-2" />
          No tienes permisos para acceder a esta sección.
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-navy flex items-center gap-2">
          <Shield /> Gestión de Usuarios
        </h1>
        <p className="text-gray-500 mt-1">Administra roles y permisos de usuarios del sistema.</p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm p-4 mb-6 flex flex-wrap gap-4 items-center">
        <input
          type="text"
          placeholder="Buscar por nombre o email..."
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
          className="flex-1 min-w-[200px] px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-cyan focus:border-cyan outline-none"
        />

        <select
          value={filter}
          onChange={e => setFilter(e.target.value as UserRole | 'all')}
          className="px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-cyan focus:border-cyan outline-none"
        >
          <option value="all">Todos los Roles</option>
          <option value={UserRole.ADMIN}>Admin</option>
          <option value={UserRole.MANAGER}>Manager</option>
          <option value={UserRole.VENDEDOR}>Vendedor</option>
          <option value={UserRole.CLIENTE}>Cliente</option>
        </select>

        <button
          onClick={handleCreateUser}
          className="px-4 py-2 bg-navy text-white rounded-lg hover:bg-[#152e4d] transition-colors font-bold flex items-center gap-2"
        >
          <Plus size={18} />
          Crear Usuario
        </button>
      </div>

      {/* Users Table */}
      {loading ? (
        <div className="flex justify-center items-center py-12">
          <Loader2 className="animate-spin text-navy" size={48} />
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left p-4 text-xs font-bold text-gray-500 uppercase">Usuario</th>
                <th className="text-left p-4 text-xs font-bold text-gray-500 uppercase">Email</th>
                <th className="text-left p-4 text-xs font-bold text-gray-500 uppercase">Rol</th>
                <th className="text-left p-4 text-xs font-bold text-gray-500 uppercase">Estado</th>
                <th className="text-right p-4 text-xs font-bold text-gray-500 uppercase">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map(user => (
                <tr
                  key={user.uid}
                  className="border-b border-gray-100 hover:bg-gray-50 transition-colors"
                >
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      {user.photoURL ? (
                        <img
                          src={user.photoURL}
                          alt={user.nombreMostrado}
                          className="w-10 h-10 rounded-full"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-navy text-white flex items-center justify-center font-bold">
                          {(user.nombreMostrado || '?').charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div>
                        <div className="font-bold text-navy">
                          {user.nombreMostrado || 'Sin nombre'}
                        </div>
                        {user.empresa && (
                          <div className="text-xs text-gray-500">{user.empresa}</div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="p-4 text-sm text-gray-600">{user.email}</td>
                  <td className="p-4">
                    <select
                      value={user.role}
                      onChange={e => handleChangeRole(user.uid, e.target.value as UserRole)}
                      disabled={user.uid === currentUser?.uid}
                      className="text-sm border border-gray-200 rounded px-2 py-1 focus:ring-2 focus:ring-cyan focus:border-cyan outline-none disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <option value={UserRole.ADMIN}>Admin</option>
                      <option value={UserRole.MANAGER}>Manager</option>
                      <option value={UserRole.VENDEDOR}>Vendedor</option>
                      <option value={UserRole.CLIENTE}>Cliente</option>
                    </select>
                  </td>
                  <td className="p-4">
                    <button
                      onClick={() => handleToggleStatus(user.uid, user.activo)}
                      disabled={user.uid === currentUser?.uid}
                      className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                        user.activo
                          ? 'bg-green-100 text-green-700 hover:bg-green-200'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      {user.activo ? <UserCheck size={14} /> : <UserX size={14} />}
                      {user.activo ? 'Activo' : 'Inactivo'}
                    </button>
                  </td>
                  <td className="p-4 text-right">
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => handleEditUser(user)}
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        title="Editar"
                      >
                        <Edit2 size={16} />
                      </button>
                      <button
                        onClick={() => handleDeleteUser(user)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        disabled={user.uid === currentUser?.uid}
                        title="Eliminar"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filteredUsers.length === 0 && (
            <div className="text-center py-12 text-gray-500">
              No se encontraron usuarios con los filtros aplicados.
            </div>
          )}
        </div>
      )}

      {/* Create/Edit User Modal */}
      {showModal && (
        <UserForm
          initialData={editingUser}
          onClose={() => setShowModal(false)}
          onSuccess={handleModalSuccess}
        />
      )}
    </div>
  );
};

export default UserManagement;
