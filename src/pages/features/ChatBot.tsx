import React, { useState } from 'react';
import { sendChatMessage } from '../../services/gemini';
import { Send, User, Bot } from 'lucide-react';

const ChatBot: React.FC = () => {
  const [messages, setMessages] = useState<{ role: string; text: string }[]>([
    {
      role: 'model',
      text: 'Hola, soy el asistente virtual de MedSunPool. ¿En qué puedo ayudarte hoy con tus proyectos de piscina?',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    const userMsg = { role: 'user', text: input };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      // Map history for API
      const history = messages.map(m => ({
        role: m.role,
        parts: [{ text: m.text }],
      }));

      const response = await sendChatMessage(userMsg.text, history);

      setMessages(prev => [...prev, { role: 'model', text: response }]);
    } catch (err) {
      setMessages(prev => [
        ...prev,
        { role: 'model', text: 'Lo siento, hubo un error de conexión.' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto h-[calc(100vh-140px)] flex flex-col bg-white rounded-[12px] shadow-soft overflow-hidden">
      <div className="bg-navy p-4 text-white font-bold flex items-center gap-2">
        <Bot size={20} /> Asistente Técnico
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-bgLight">
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[80%] p-3 rounded-lg text-sm ${
                msg.role === 'user'
                  ? 'bg-cyan text-white rounded-tr-none'
                  : 'bg-white text-gray-800 border border-gray-200 rounded-tl-none shadow-sm'
              }`}
            >
              {msg.text}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-gray-200 p-3 rounded-lg rounded-tl-none text-xs text-gray-500 animate-pulse">
              Escribiendo...
            </div>
          </div>
        )}
      </div>

      <form onSubmit={handleSend} className="p-4 border-t border-gray-100 bg-white flex gap-2">
        <input
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder="Escribe tu pregunta..."
          className="flex-1 h-[44px] border border-gray-300 rounded-lg px-4 focus:border-cyan focus:ring-1 focus:ring-cyan"
        />
        <button
          type="submit"
          disabled={loading}
          className="bg-navy text-white w-[44px] h-[44px] rounded-lg flex items-center justify-center hover:bg-[#152e4d] disabled:opacity-70"
        >
          <Send size={20} />
        </button>
      </form>
    </div>
  );
};

export default ChatBot;
