import React, { useState, useRef, useEffect } from 'react';
import { sendChatMessage } from '../../services/gemini';
import { buildSystemContext } from '../../services/chatService';
import { ChatMessage } from '../../types';
import { useAuth } from '../../contexts/AuthContext';
import {
  MessageCircle,
  X,
  Send,
  Mic,
  Volume2,
  VolumeX,
  Loader2,
  ChevronDown,
  User,
  Bot,
  Mail,
} from 'lucide-react';

const FloatingChat: React.FC = () => {
  const { currentUser } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'init',
      role: 'model',
      text: 'Hola, soy el asistente virtual de MedSunPool. ¿En qué puedo ayudarte hoy?',
      timestamp: new Date(),
    },
  ]);
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [context, setContext] = useState<string>('');

  // Voice State
  const [isListening, setIsListening] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const recognitionRef = useRef<any>(null);
  const synth = window.speechSynthesis;

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // 1. Initialize Context & Voice
  useEffect(() => {
    const init = async () => {
      const ctx = await buildSystemContext();
      setContext(ctx);
    };
    init();

    // Setup Speech Recognition
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.lang = 'es-ES';
      recognitionRef.current.interimResults = false;

      recognitionRef.current.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInputValue(transcript);
        // Optional: Auto-send on voice stop
        handleSend(transcript, true);
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    }
  }, []);

  // 2. Scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen]);

  // 3. Handlers
  const handleSend = async (text: string = inputValue, isVoiceInput: boolean = false) => {
    if (!text.trim()) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text,
      timestamp: new Date(),
      isVoice: isVoiceInput,
    };

    setMessages(prev => [...prev, userMsg]);
    setInputValue('');
    setLoading(true);

    try {
      // Map history for API
      const history = messages.map(m => ({
        role: m.role,
        parts: [{ text: m.text }],
      }));

      // Call Gemini with RAG Context
      const responseText = await sendChatMessage(text, history, context);

      const botMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: responseText,
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, botMsg]);

      // Text to Speech
      if (voiceEnabled || isVoiceInput) {
        speak(responseText);
      }
    } catch (e) {
      console.error(e);
      setMessages(prev => [
        ...prev,
        {
          id: Date.now().toString(),
          role: 'model',
          text: 'Lo siento, tuve un problema técnico. Por favor intenta de nuevo.',
          timestamp: new Date(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const speak = (text: string) => {
    if (synth.speaking) synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'es-ES';
    utterance.rate = 1.1; // Slightly faster
    synth.speak(utterance);
  };

  const toggleVoice = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    } else {
      recognitionRef.current?.start();
      setIsListening(true);
    }
  };

  // 4. Render
  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-4 right-4 bg-navy text-white px-4 py-3 rounded-full shadow-lg hover:bg-[#152e4d] transition-transform hover:scale-105 z-50 flex items-center gap-2 text-sm"
      >
        <MessageCircle size={20} />
        <span className="font-bold hidden md:inline">Ayuda IA</span>
      </button>
    );
  }

  return (
    <div
      className={`fixed bottom-4 right-4 bg-white rounded-2xl shadow-2xl z-50 overflow-hidden border border-gray-200 flex flex-col transition-all duration-300 ${minimized ? 'w-72 h-14' : 'w-[90vw] md:w-96 h-[600px] max-h-[80vh]'}`}
    >
      {/* Header */}
      <div
        className="bg-navy text-white p-4 flex justify-between items-center cursor-pointer"
        onClick={() => setMinimized(!minimized)}
      >
        <div className="flex items-center gap-2">
          <div className="relative">
            <Bot size={20} />
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-green-500 rounded-full border border-navy"></span>
          </div>
          <span className="font-bold">Asistente MedSunPool</span>
        </div>
        <div className="flex gap-2">
          <button
            onClick={e => {
              e.stopPropagation();
              setMinimized(!minimized);
            }}
          >
            <ChevronDown
              size={18}
              className={`transition-transform ${minimized ? 'rotate-180' : ''}`}
            />
          </button>
          <button
            onClick={e => {
              e.stopPropagation();
              setIsOpen(false);
            }}
          >
            <X size={18} />
          </button>
        </div>
      </div>

      {/* Chat Body */}
      {!minimized && (
        <>
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-bgLight">
            {messages.map(msg => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] p-3 rounded-2xl text-sm ${
                    msg.role === 'user'
                      ? 'bg-cyan text-white rounded-tr-none'
                      : 'bg-white text-gray-800 border border-gray-200 rounded-tl-none shadow-sm'
                  }`}
                >
                  {msg.text}
                  {msg.isVoice && (
                    <span className="block mt-1 text-[10px] opacity-70 flex items-center gap-1">
                      <Mic size={8} /> Mensaje de voz
                    </span>
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="bg-gray-200 p-3 rounded-2xl rounded-tl-none text-xs text-gray-500 flex items-center gap-1">
                  <Loader2 className="animate-spin" size={12} /> Escribiendo...
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Area */}
          <div className="p-3 bg-white border-t border-gray-100">
            {/* Toolbar */}
            <div className="flex justify-between items-center mb-2 px-1">
              <button
                onClick={() => setVoiceEnabled(!voiceEnabled)}
                className={`p-1.5 rounded-full transition-colors ${voiceEnabled ? 'bg-cyan/10 text-cyan' : 'text-gray-400 hover:bg-gray-100'}`}
                title={
                  voiceEnabled ? 'Leer respuestas (Activado)' : 'Leer respuestas (Desactivado)'
                }
              >
                {voiceEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
              </button>

              <a
                href={`mailto:info@medsunpool.com?subject=Consulta desde Chatbot`}
                className="text-xs text-navy font-bold hover:underline flex items-center gap-1"
              >
                <Mail size={12} /> Contactar Humano
              </a>
            </div>

            <div className="flex gap-2">
              <button
                onClick={toggleVoice}
                className={`p-3 rounded-full transition-all ${isListening ? 'bg-red-500 text-white animate-pulse' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}
              >
                <Mic size={20} />
              </button>
              <input
                type="text"
                value={inputValue}
                onChange={e => setInputValue(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSend()}
                placeholder="Escribe tu consulta..."
                className="flex-1 bg-gray-50 border-none rounded-full px-4 focus:ring-1 focus:ring-cyan text-sm"
              />
              <button
                onClick={() => handleSend()}
                disabled={!inputValue.trim() || loading}
                className="p-3 bg-navy text-white rounded-full hover:bg-[#152e4d] disabled:opacity-50"
              >
                <Send size={20} />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default FloatingChat;
