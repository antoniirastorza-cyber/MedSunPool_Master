import { Search, Users } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { getAllUsers } from '../../services/usuariosService';
import { UserProfile, UserRole } from '../../types';

interface Props {
  onSelectClient: (client: UserProfile) => void;
  selectedClientId?: string;
}

const ClientSelector: React.FC<Props> = ({ onSelectClient, selectedClientId }) => {
  const { currentUser } = useAuth();
  const [clients, setClients] = useState<UserProfile[]>([]);
  const [filteredClients, setFilteredClients] = useState<UserProfile[]>([]);
  const [searchText, setSearchText] = useState('');
  const [loading, setLoading] = useState(true);

  const loadClients = async () => {
    setLoading(true);
    const allUsers = await getAllUsers();
    let clientList = allUsers.filter(u => u.role === UserRole.CLIENTE);

    // Filtro según rol del usuario actual
    if (currentUser?.role === UserRole.VENDEDOR) {
      // Vendedores solo ven sus clientes asignados
      clientList = clientList.filter(c => c.vendedorAsignado === currentUser.uid);
    }
    // Admins y Managers ven todos los clientes

    setClients(clientList);
    setFilteredClients(clientList);
    setLoading(false);
  };

  useEffect(() => {
    loadClients();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser]);

  useEffect(() => {
    if (!searchText) {
      setFilteredClients(clients);
    } else {
      const filtered = clients.filter(
        c =>
          c.nombreMostrado.toLowerCase().includes(searchText.toLowerCase()) ||
          c.email?.toLowerCase().includes(searchText.toLowerCase()) ||
          c.empresa?.toLowerCase().includes(searchText.toLowerCase())
      );
      setFilteredClients(filtered);
    }
  }, [searchText, clients]);

  return (
    <div className="bg-white rounded-lg shadow-soft p-6">
      <h3 className="text-lg font-bold text-navy mb-4 flex items-center gap-2">
        <Users size={20} className="text-cyan" /> Seleccionar Cliente
      </h3>

      {/* Búsqueda */}
      <div className="relative mb-4">
        <Search
          className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
          size={18}
        />
        <input
          type="text"
          placeholder="Buscar cliente por nombre, email o empresa..."
          value={searchText}
          onChange={e => setSearchText(e.target.value)}
          className="w-full pl-10 pr-4 py-2 border rounded-lg"
        />
      </div>

      {/* Lista de clientes */}
      {loading ? (
        <div className="text-center py-8">Cargando clientes...</div>
      ) : (
        <div className="space-y-2 max-h-96 overflow-y-auto">
          {filteredClients.map(client => {
            const isSelected = selectedClientId === client.uid;
            return (
              <button
                key={client.uid}
                onClick={() => onSelectClient(client)}
                className={`w-full text-left p-3 border rounded-lg hover:bg-gray-50 transition-colors ${
                  isSelected ? 'bg-blue-50 border-blue-300' : ''
                }`}
              >
                <div className="font-bold text-navy">{client.nombreMostrado}</div>
                <div className="text-xs text-gray-500">
                  {client.email} {client.empresa && `• ${client.empresa}`}
                </div>
              </button>
            );
          })}
          {filteredClients.length === 0 && (
            <div className="text-center py-8 text-gray-400">
              No se encontraron clientes
              {currentUser?.role === UserRole.VENDEDOR && ' asignados a ti'}.
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ClientSelector;
