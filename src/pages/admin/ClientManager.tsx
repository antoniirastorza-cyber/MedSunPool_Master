import {
  Briefcase,
  CheckCircle,
  Edit,
  Loader2,
  Lock,
  Mail,
  Phone,
  Plus,
  Trash2,
  Unlock,
  Users,
  XCircle,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import FilterPanel from '../../components/search/FilterPanel';
import UserForm from '../../components/users/UserForm';
import { FIRESTORE_COLLECTIONS } from '../../constants/firestore';
import { useAuth } from '../../contexts/AuthContext';
import { logAction } from '../../services/auditoriaService';
import { filterClients } from '../../services/busquedaService';
import {
  deleteUser,
  getAllClients,
  getSalesReps,
  updateUserStatus,
} from '../../services/usuariosService';
import { SearchFilters, UserProfile, UserRole } from '../../types';

interface Props {
  initialOpen?: boolean;
}

const ClientManager: React.FC<Props> = ({ initialOpen = false }) => {
  const { currentUser } = useAuth();
  const [clients, setClients] = useState<UserProfile[]>([]);
  const [salesReps, setSalesReps] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);

  // Advanced Filters
  const [filters, setFilters] = useState<SearchFilters>({});

  // Modal
  const [isModalOpen, setIsModalOpen] = useState(initialOpen);
  const [editingClient, setEditingClient] = useState<UserProfile | null>(null);

  // Derived state with useMemo instead of useState + useEffect
  const filteredClients = React.useMemo(() => {
    return filterClients(clients, filters);
  }, [clients, filters]);

  const fetchClients = React.useCallback(async () => {
    // Loading is true by default on mount
    const clientList = await getAllClients();

    let filteredList = clientList;

    if (currentUser?.role === UserRole.VENDEDOR) {
      filteredList = clientList.filter(c => c.vendedorAsignado === currentUser.uid);
    }

    setClients(filteredList);
    setLoading(false);
  }, [currentUser]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/exhaustive-deps
    fetchClients();
    const loadReps = async () => {
      const reps = await getSalesReps();
      setSalesReps(reps);
    };
    loadReps();
  }, [fetchClients]);

  const handleToggleStatus = async (client: UserProfile) => {
    const newStatus = !client.activo;
    const actionName = newStatus ? 'Activar Cliente' : 'Desactivar Cliente';

    if (!window.confirm(`¿${actionName} a ${client.nombreMostrado}?`)) return;

    // Optimistic Update
    const previousClients = [...clients];
    setClients(prev => prev.map(c => (c.uid === client.uid ? { ...c, activo: newStatus } : c)));

    try {
      await updateUserStatus(client.uid, newStatus, FIRESTORE_COLLECTIONS.CLIENTES);
      await logAction(
        currentUser?.uid || 'admin',
        currentUser?.email || '',
        actionName,
        'Cliente',
        { target: client.email || 'N/A' },
        client.uid
      );
    } catch (e) {
      console.error(e);
      alert('Error cambiando estado. Reviertiendo cambios.');
      setClients(previousClients); // Revert
    }
  };

  const handleDelete = async (client: UserProfile) => {
    if (!window.confirm(`¿Estás seguro de eliminar a ${client.nombreMostrado}?`)) return;

    // Optimistic Update
    const previousClients = [...clients];
    setClients(prev => prev.filter(c => c.uid !== client.uid));

    try {
      await deleteUser(client.uid, FIRESTORE_COLLECTIONS.CLIENTES);
      await logAction(
        currentUser?.uid || 'admin',
        currentUser?.email || '',
        'Eliminar Cliente',
        'Cliente',
        { target: client.email || 'N/A', uid: client.uid },
        client.uid
      );
    } catch (e) {
      console.error(e);
      alert('Error al eliminar cliente. Reviertiendo cambios.');
      setClients(previousClients); // Revert
    }
  };

  return (
    <div className="max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-navy flex items-center gap-2">
            <Users className="text-cyan" /> Gestión de Clientes
          </h1>
          <p className="text-sm text-gray-500">
            Base de datos de clientes{' '}
            {currentUser?.role === UserRole.VENDEDOR ? 'asignados' : 'global'}.
          </p>
        </div>
        <button
          onClick={() => {
            setEditingClient(null);
            setIsModalOpen(true);
          }}
          className="bg-navy text-white px-4 py-2 rounded-lg font-bold flex items-center gap-2 hover:bg-[#152e4d]"
        >
          <Plus size={18} /> Nuevo Cliente
        </button>
      </div>

      <FilterPanel context="clients" currentFilters={filters} onApplyFilters={setFilters}>
        <div>
          <label className="block text-xs font-bold text-gray-500 mb-1">Buscar Texto</label>
          <input
            value={filters.texto || ''}
            onChange={e => setFilters({ ...filters, texto: e.target.value })}
            placeholder="Nombre, email, empresa..."
            className="w-full p-2 border rounded text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-gray-500 mb-1">Vendedor Asignado</label>
          <select
            value={filters.vendedorAsignado || ''}
            onChange={e => setFilters({ ...filters, vendedorAsignado: e.target.value })}
            className="w-full p-2 border rounded text-sm"
          >
            <option value="">Todos</option>
            {salesReps.map(rep => (
              <option key={rep.uid} value={rep.uid}>
                {rep.nombreMostrado}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-2 pt-4">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={filters.conEmail || false}
              onChange={e => setFilters({ ...filters, conEmail: e.target.checked })}
            />
            Con Email
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={filters.conTelefono || false}
              onChange={e => setFilters({ ...filters, conTelefono: e.target.checked })}
            />
            Con Teléfono
          </label>
        </div>
      </FilterPanel>

      {/* Stats Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-3 rounded-lg border shadow-sm text-center">
          <div className="text-2xl font-bold text-navy">{filteredClients.length}</div>
          <div className="text-xs text-gray-500 uppercase">Resultados</div>
        </div>
        <div className="bg-white p-3 rounded-lg border shadow-sm text-center">
          <div className="text-2xl font-bold text-green-600">
            {filteredClients.filter(c => c.email).length}
          </div>
          <div className="text-xs text-gray-500 uppercase">Con Email</div>
        </div>
        <div className="bg-white p-3 rounded-lg border shadow-sm text-center">
          <div className="text-2xl font-bold text-blue-600">
            {filteredClients.filter(c => c.telefono).length}
          </div>
          <div className="text-xs text-gray-500 uppercase">Con Teléfono</div>
        </div>
        <div className="bg-white p-3 rounded-lg border shadow-sm text-center">
          <div className="text-2xl font-bold text-orange-500">
            {filteredClients.filter(c => c.activo).length}
          </div>
          <div className="text-xs text-gray-500 uppercase">Activos</div>
        </div>
      </div>

      <div className="bg-white rounded-[12px] shadow-soft overflow-hidden">
        {loading ? (
          <div className="p-12 text-center">
            <Loader2 className="animate-spin mx-auto text-navy" />
          </div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-gray-500 uppercase">
              <tr>
                <th className="p-4">Cliente</th>
                <th className="p-4">Contacto</th>
                <th className="p-4">Empresa</th>
                <th className="p-4 text-center">Estado</th>
                <th className="p-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {filteredClients.map(client => (
                <tr
                  key={client.uid}
                  className={`hover:bg-gray-50 ${!client.activo ? 'opacity-60 bg-gray-50' : ''}`}
                >
                  <td className="p-4 font-bold text-navy">{client.nombreMostrado}</td>
                  <td className="p-4 text-xs text-gray-600">
                    <div className="flex items-center gap-1">
                      <Mail size={12} /> {client.email}
                    </div>
                    {client.telefono && (
                      <div className="flex items-center gap-1 mt-1">
                        <Phone size={12} /> {client.telefono}
                      </div>
                    )}
                  </td>
                  <td className="p-4">
                    {client.empresa ? (
                      <span className="flex items-center gap-1 font-medium">
                        <Briefcase size={12} /> {client.empresa}
                      </span>
                    ) : (
                      '-'
                    )}
                  </td>
                  <td className="p-4 text-center">
                    {client.activo ? (
                      <span className="text-green-600 font-bold text-xs flex items-center justify-center gap-1">
                        <CheckCircle size={12} /> Activo
                      </span>
                    ) : (
                      <span className="text-red-500 font-bold text-xs flex items-center justify-center gap-1">
                        <XCircle size={12} /> Inactivo
                      </span>
                    )}
                  </td>
                  <td className="p-4 text-right">
                    <button
                      onClick={() => {
                        setEditingClient(client);
                        setIsModalOpen(true);
                      }}
                      className="p-2 bg-blue-50 text-blue-600 rounded hover:bg-blue-100 mr-1"
                      title="Editar"
                    >
                      <Edit size={16} />
                    </button>
                    {currentUser?.role === UserRole.ADMIN && (
                      <>
                        <button
                          onClick={() => handleToggleStatus(client)}
                          className={`p-2 rounded mr-1 ${client.activo ? 'text-gray-500 hover:bg-gray-100' : 'text-green-600 hover:bg-green-50'}`}
                          title={client.activo ? 'Desactivar' : 'Activar'}
                        >
                          {client.activo ? <Lock size={16} /> : <Unlock size={16} />}
                        </button>
                        <button
                          onClick={() => handleDelete(client)}
                          className="p-2 bg-red-50 text-red-600 rounded hover:bg-red-100"
                          title="Eliminar"
                        >
                          <Trash2 size={16} />
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
              {filteredClients.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-gray-400">
                    No se encontraron clientes.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {isModalOpen && (
        <UserForm
          initialData={editingClient}
          onClose={() => setIsModalOpen(false)}
          onSuccess={() => {
            setIsModalOpen(false);
            fetchClients();
          }}
          targetCollection={FIRESTORE_COLLECTIONS.CLIENTES}
        />
      )}
    </div>
  );
};

export default ClientManager;
