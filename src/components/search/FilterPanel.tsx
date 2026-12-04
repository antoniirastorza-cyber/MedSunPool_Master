import { ChevronDown, Filter, Save, Search, X } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import {
  deleteSavedSearch,
  getSavedSearches,
  saveSearchFilter,
} from '../../services/busquedaService';
import { SavedSearch, SearchFilters } from '../../types';

interface Props {
  context: 'quotes' | 'products' | 'clients';
  currentFilters: SearchFilters;
  onApplyFilters: (filters: SearchFilters) => void;
  children: React.ReactNode; // The specific filter inputs
}

const FilterPanel: React.FC<Props> = ({ context, currentFilters, onApplyFilters, children }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [saveName, setSaveName] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const savedSearches = useMemo(() => {
    const allSaved = getSavedSearches();
    return allSaved.filter(s => s.context === context);
  }, [context, refreshTrigger]);

  const handleSave = () => {
    if (!saveName.trim()) return;
    saveSearchFilter(saveName, context, currentFilters);
    setSaveName('');
    setIsSaving(false);
    // Trigger refresh
    setRefreshTrigger(prev => prev + 1);
  };

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    deleteSavedSearch(id);
    // Trigger refresh
    setRefreshTrigger(prev => prev + 1);
  };

  const loadSearch = (saved: SavedSearch) => {
    onApplyFilters(saved.filters);
    setIsOpen(false);
  };

  const clearFilters = () => {
    onApplyFilters({});
    setIsOpen(false);
  };

  return (
    <div className="mb-6">
      <div className="flex items-center gap-2 mb-2">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg font-bold text-sm transition-colors ${isOpen ? 'bg-navy text-white' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'}`}
        >
          <Filter size={16} /> Filtros Avanzados{' '}
          <ChevronDown size={14} className={`transition-transform ${isOpen ? 'rotate-180' : ''}`} />
        </button>

        {/* Quick Saved Searches Pills */}
        <div className="flex gap-2 overflow-x-auto scrollbar-hide flex-1">
          {savedSearches.map(s => (
            <button
              key={s.id}
              onClick={() => loadSearch(s)}
              className="flex-shrink-0 px-3 py-1.5 bg-cyan/10 text-cyan hover:bg-cyan/20 rounded-full text-xs font-bold flex items-center gap-1 border border-cyan/20"
            >
              {s.name}
              <span onClick={e => handleDelete(s.id, e)} className="hover:text-red-500 ml-1">
                <X size={12} />
              </span>
            </button>
          ))}
        </div>
      </div>

      {isOpen && (
        <div className="bg-white p-6 rounded-xl shadow-soft border border-gray-100 animate-fadeIn">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            {children}
          </div>

          <div className="flex flex-col md:flex-row justify-between items-center border-t pt-4 gap-4">
            <div className="flex items-center gap-2 w-full md:w-auto">
              {isSaving ? (
                <div className="flex items-center gap-2">
                  <input
                    value={saveName}
                    onChange={e => setSaveName(e.target.value)}
                    placeholder="Nombre de búsqueda..."
                    className="p-2 border rounded text-sm"
                  />
                  <button
                    onClick={handleSave}
                    className="bg-green-600 text-white p-2 rounded hover:bg-green-700"
                  >
                    <Save size={16} />
                  </button>
                  <button
                    onClick={() => setIsSaving(false)}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <X size={16} />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setIsSaving(true)}
                  className="text-sm text-cyan font-bold hover:underline flex items-center gap-1"
                >
                  <Save size={14} /> Guardar Búsqueda
                </button>
              )}
            </div>

            <div className="flex gap-3 w-full md:w-auto justify-end">
              <button
                onClick={clearFilters}
                className="px-4 py-2 text-gray-500 hover:bg-gray-100 rounded text-sm font-medium"
              >
                Limpiar
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="bg-navy text-white px-6 py-2 rounded-lg text-sm font-bold hover:bg-[#152e4d] flex items-center gap-2"
              >
                <Search size={16} /> Aplicar Filtros
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FilterPanel;
