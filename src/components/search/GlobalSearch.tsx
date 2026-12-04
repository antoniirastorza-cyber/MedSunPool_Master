import { Loader2, Mic, MicOff, Search } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { globalSearch } from '../../services/busquedaService';
import { SearchResult } from '../../types';

const GlobalSearch: React.FC = () => {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  // Voice state
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleSearch = async (term: string) => {
    if (term.length < 2) {
      setResults([]);
      return;
    }
    setLoading(true);
    setIsOpen(true);
    const res = await globalSearch(term);
    setResults(res);
    setLoading(false);
  };

  useEffect(() => {
    // Setup Speech
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.lang = 'es-ES';
      recognitionRef.current.interimResults = false;

      recognitionRef.current.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setQuery(transcript);
        handleSearch(transcript);
        setIsListening(false);
      };

      recognitionRef.current.onend = () => setIsListening(false);
    }

    // Click outside
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const onInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setQuery(val);
    // Debounce could be added here
    handleSearch(val);
  };

  const toggleVoice = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    } else {
      recognitionRef.current?.start();
      setIsListening(true);
      setQuery('');
    }
  };

  const handleResultClick = (res: SearchResult) => {
    setIsOpen(false);
    setQuery('');
    navigate(res.link);
  };

  return (
    <div ref={containerRef} className="relative w-full max-w-md hidden md:block">
      <div className="relative flex items-center">
        <Search size={18} className="absolute left-3 text-gray-400" />
        <input
          type="text"
          value={query}
          onChange={onInputChange}
          placeholder={isListening ? 'Escuchando...' : 'Buscar...'}
          className={`w-full pl-10 pr-10 py-2 rounded-full border transition-all duration-200 focus:ring-2 focus:ring-cyan focus:border-transparent bg-opacity-20 ${isListening ? 'bg-red-50 border-red-300 ring-2 ring-red-200 placeholder-red-400' : 'bg-navy/20 border-navy/30 text-white placeholder-gray-300'}`}
        />
        <button
          onClick={toggleVoice}
          className={`absolute right-2 p-1.5 rounded-full transition-colors ${isListening ? 'bg-red-500 text-white animate-pulse' : 'text-gray-300 hover:text-white hover:bg-white/10'}`}
        >
          {isListening ? <MicOff size={16} /> : <Mic size={16} />}
        </button>
      </div>

      {isOpen && query.length >= 2 && (
        <div className="absolute top-full left-0 w-full mt-2 bg-white rounded-xl shadow-xl border border-gray-100 overflow-hidden z-50 max-h-96 overflow-y-auto text-gray-800">
          {loading ? (
            <div className="p-4 text-center text-gray-500 flex items-center justify-center gap-2">
              <Loader2 className="animate-spin" size={16} /> Buscando...
            </div>
          ) : results.length > 0 ? (
            <div className="divide-y divide-gray-50">
              {['Presupuesto', 'Producto', 'Cliente', 'Usuario'].map(type => {
                const items = results.filter(r => r.tipo === type);
                if (items.length === 0) return null;
                return (
                  <div key={type}>
                    <div className="bg-gray-50 px-4 py-1 text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                      {type}s
                    </div>
                    {items.map(item => (
                      <div
                        key={item.id}
                        onClick={() => handleResultClick(item)}
                        className="px-4 py-3 hover:bg-cyan/5 cursor-pointer transition-colors"
                      >
                        <div className="flex justify-between items-start">
                          <h4 className="text-sm font-bold text-navy">{item.titulo}</h4>
                          {item.valor && (
                            <span className="text-xs font-mono bg-gray-100 px-1.5 rounded text-gray-600">
                              {item.valor}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-gray-500 mt-0.5 truncate">{item.descripcion}</p>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-4 text-center text-gray-400 text-sm">
              No se encontraron resultados.
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default GlobalSearch;
