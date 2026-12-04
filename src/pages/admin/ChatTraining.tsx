import { Bot, Plus, Trash2 } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import {
  deleteKnowledgeEntry,
  getKnowledgeEntries,
  saveKnowledgeEntry,
} from '../../services/chatService';
import { KnowledgeEntry, UserRole } from '../../types';

const ChatTraining: React.FC = () => {
  const { currentUser } = useAuth();
  const [entries, setEntries] = useState<KnowledgeEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const [newEntry, setNewEntry] = useState<Partial<KnowledgeEntry>>({
    pregunta: '',
    respuesta: '',
    categoria: 'Comercial',
    activo: true,
  });

  useEffect(() => {
    if (currentUser?.role === UserRole.ADMIN || currentUser?.role === UserRole.MANAGER) {
      fetchEntries();
    }
  }, [currentUser]);

  const fetchEntries = async () => {
    setLoading(true);
    try {
      const data = await getKnowledgeEntries();
      setEntries(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = async () => {
    if (!newEntry.pregunta || !newEntry.respuesta) return alert('Completa pregunta y respuesta');

    try {
      // @ts-expect-error - Partial KnowledgeEntry type mismatch
      await saveKnowledgeEntry(newEntry);
      setNewEntry({ pregunta: '', respuesta: '', categoria: 'Comercial', activo: true });
      fetchEntries();
    } catch (e) {
      alert('Error guardando entrada');
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('¿Eliminar conocimiento?')) {
      await deleteKnowledgeEntry(id);
      fetchEntries();
    }
  };

  if (currentUser?.role !== UserRole.ADMIN && currentUser?.role !== UserRole.MANAGER) {
    return <div className="p-10 text-center">Acceso restringido a Admin/Manager</div>;
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold text-navy flex items-center gap-2">
            <Bot className="text-cyan" /> Entrenamiento del Chatbot
          </h1>
          <p className="text-sm text-gray-500">
            Añade Preguntas y Respuestas personalizadas para mejorar la IA.
          </p>
        </div>
      </div>

      {/* Add New */}
      <div className="bg-white p-6 rounded-[12px] shadow-soft mb-8 border-t-4 border-cyan">
        <h3 className="font-bold text-navy mb-4">Añadir Nuevo Conocimiento</h3>
        <div className="grid grid-cols-1 gap-4">
          <div>
            <label className="block text-sm font-bold mb-1">Pregunta / Frase Usuario</label>
            <input
              value={newEntry.pregunta}
              onChange={e => setNewEntry({ ...newEntry, pregunta: e.target.value })}
              className="w-full p-2 border rounded focus:border-cyan"
              placeholder="Ej. ¿Cuánto tardáis en instalar una piscina 8x4?"
            />
          </div>
          <div>
            <label className="block text-sm font-bold mb-1">Respuesta Deseada</label>
            <textarea
              value={newEntry.respuesta}
              onChange={e => setNewEntry({ ...newEntry, respuesta: e.target.value })}
              className="w-full p-2 border rounded focus:border-cyan"
              rows={3}
              placeholder="Ej. El tiempo medio es de 3 semanas desde la excavación hasta el llenado."
            />
          </div>
          <div className="flex gap-4">
            <div className="flex-1">
              <label className="block text-sm font-bold mb-1">Categoría</label>
              <select
                value={newEntry.categoria}
                onChange={e => setNewEntry({ ...newEntry, categoria: e.target.value })}
                className="w-full p-2 border rounded"
              >
                <option>Comercial</option>
                <option>Técnico</option>
                <option>App / Uso</option>
                <option>Legal</option>
              </select>
            </div>
            <div className="flex items-end">
              <button
                onClick={handleAdd}
                className="bg-navy text-white px-6 py-2 rounded h-[42px] flex items-center gap-2 font-bold hover:bg-[#152e4d]"
              >
                <Plus size={18} /> Añadir a Memoria
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* List */}
      <div className="bg-white rounded-[12px] shadow-soft overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-gray-500 uppercase">
            <tr>
              <th className="p-4">Pregunta</th>
              <th className="p-4">Respuesta</th>
              <th className="p-4">Categoría</th>
              <th className="p-4 text-right">Acción</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {entries.map(e => (
              <tr key={e.id} className="hover:bg-gray-50">
                <td className="p-4 font-bold text-navy">{e.pregunta}</td>
                <td className="p-4 text-gray-600">{e.respuesta}</td>
                <td className="p-4">
                  <span className="bg-gray-100 px-2 py-1 rounded text-xs">{e.categoria}</span>
                </td>
                <td className="p-4 text-right">
                  <button
                    onClick={() => handleDelete(e.id!)}
                    className="text-red-500 p-2 hover:bg-red-50 rounded"
                  >
                    <Trash2 size={16} />
                  </button>
                </td>
              </tr>
            ))}
            {entries.length === 0 && !loading && (
              <tr>
                <td colSpan={4} className="p-8 text-center text-gray-400">
                  No hay conocimientos personalizados.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ChatTraining;
