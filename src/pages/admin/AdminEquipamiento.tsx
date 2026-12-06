import { Droplets, Lightbulb, Package, Settings, Sparkles } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
// Imports of existing administrative components
import AdminIluminacion from '../../components/admin/AdminIluminacion';
import AdminLimpieza from '../../components/admin/AdminLimpieza';
import AdminTratamientoAgua from '../../components/admin/AdminTratamientoAgua';
import FiltrationManager from './FiltrationManager';
import UniversalCatalogManager from './UniversalCatalogManager';
// Placeholder for the new Basic Equipment Manager (to be created)
import EquipamientoBasicoManager from './EquipamientoBasicoManager';

import { obtenerBombasValidas } from '../../services/componentesService';

type AdminEquipTab =
  | 'grupos'
  | 'basico'
  | 'iluminacion'
  | 'limpieza'
  | 'tratamiento'
  | 'extra'
  | 'otros_accesorios'
  | 'otros';

const VALID_TABS: AdminEquipTab[] = [
  'grupos',
  'basico',
  'iluminacion',
  'limpieza',
  'tratamiento',
  'extra',
  'otros_accesorios',
  'otros',
];

const AdminEquipamiento: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialTabParam = searchParams.get('tab') as AdminEquipTab | null;
  const [activeTab, setActiveTab] = useState<AdminEquipTab>(
    initialTabParam && VALID_TABS.includes(initialTabParam) ? initialTabParam : 'grupos'
  );

  useEffect(() => {
    const tabParam = searchParams.get('tab') as AdminEquipTab | null;
    if (tabParam && VALID_TABS.includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  // --- Estado para Validación Estricta ---
  const [volumePiscina, setVolumePiscina] = useState(0);
  const [bombasDisponibles, setBombasDisponibles] = useState<any[]>([]);
  const [selectedBomba, setSelectedBomba] = useState<string>('');

  React.useEffect(() => {
    const cargar = async () => {
      const bombas = await obtenerBombasValidas(volumePiscina);
      setBombasDisponibles(bombas);
    };
    if (volumePiscina > 0) cargar();
    else setBombasDisponibles([]);
  }, [volumePiscina]);

  const handleSelectBomba = (bombaId: string) => {
    const bomba = bombasDisponibles.find(b => b.id === bombaId);
    if (!bomba) {
      alert('❌ Bomba no compatible con este volumen');
      return;
    }
    setSelectedBomba(bombaId);
  };
  // -------------------------------------

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
        <h1 className="text-2xl font-bold text-navy mb-2">Gestión de Equipamiento</h1>
        <p className="text-gray-500">
          Administra todos los componentes técnicos, grupos de filtración y accesorios.
        </p>

        {/* Tabs Navigation */}
        <div className="flex flex-wrap gap-2 mt-6 border-b border-gray-100 pb-1">
          <button
            onClick={() => setActiveTab('grupos')}
            className={`px-4 py-2 rounded-t-lg font-bold flex items-center gap-2 transition-colors border-b-2 ${
              activeTab === 'grupos'
                ? 'border-cyan text-cyan bg-cyan/5'
                : 'border-transparent text-gray-500 hover:text-navy hover:bg-gray-50'
            }`}
          >
            <Settings size={18} /> Grupos Filtración
          </button>
          <button
            onClick={() => setActiveTab('basico')}
            className={`px-4 py-2 rounded-t-lg font-bold flex items-center gap-2 transition-colors border-b-2 ${
              activeTab === 'basico'
                ? 'border-cyan text-cyan bg-cyan/5'
                : 'border-transparent text-gray-500 hover:text-navy hover:bg-gray-50'
            }`}
          >
            <Droplets size={18} /> Equipamiento Básico
          </button>
          <button
            onClick={() => setActiveTab('iluminacion')}
            className={`px-4 py-2 rounded-t-lg font-bold flex items-center gap-2 transition-colors border-b-2 ${
              activeTab === 'iluminacion'
                ? 'border-cyan text-cyan bg-cyan/5'
                : 'border-transparent text-gray-500 hover:text-navy hover:bg-gray-50'
            }`}
          >
            <Lightbulb size={18} /> Iluminación
          </button>
          <button
            onClick={() => setActiveTab('limpieza')}
            className={`px-4 py-2 rounded-t-lg font-bold flex items-center gap-2 transition-colors border-b-2 ${
              activeTab === 'limpieza'
                ? 'border-cyan text-cyan bg-cyan/5'
                : 'border-transparent text-gray-500 hover:text-navy hover:bg-gray-50'
            }`}
          >
            <Sparkles size={18} /> Limpieza
          </button>
          <button
            onClick={() => setActiveTab('tratamiento')}
            className={`px-4 py-2 rounded-t-lg font-bold flex items-center gap-2 transition-colors border-b-2 ${
              activeTab === 'tratamiento'
                ? 'border-cyan text-cyan bg-cyan/5'
                : 'border-transparent text-gray-500 hover:text-navy hover:bg-gray-50'
            }`}
          >
            <Droplets size={18} /> Tratamiento Agua
          </button>
          <button
            onClick={() => setActiveTab('extra')}
            className={`px-4 py-2 rounded-t-lg font-bold flex items-center gap-2 transition-colors border-b-2 ${
              activeTab === 'extra'
                ? 'border-cyan text-cyan bg-cyan/5'
                : 'border-transparent text-gray-500 hover:text-navy hover:bg-gray-50'
            }`}
          >
            <Settings size={18} /> Equipamiento Extra
          </button>
          <button
            onClick={() => setActiveTab('otros_accesorios')}
            className={`px-4 py-2 rounded-t-lg font-bold flex items-center gap-2 transition-colors border-b-2 ${
              activeTab === 'otros_accesorios'
                ? 'border-cyan text-cyan bg-cyan/5'
                : 'border-transparent text-gray-500 hover:text-navy hover:bg-gray-50'
            }`}
          >
            <Package size={18} /> Otros Accesorios
          </button>
          <button
            onClick={() => setActiveTab('otros')}
            className={`px-4 py-2 rounded-t-lg font-bold flex items-center gap-2 transition-colors border-b-2 ${
              activeTab === 'otros'
                ? 'border-cyan text-cyan bg-cyan/5'
                : 'border-transparent text-gray-500 hover:text-navy hover:bg-gray-50'
            }`}
          >
            <Package size={18} /> Otros
          </button>
        </div>
      </div>

      {/* Validation Testing Area (Added per instructions) */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 mb-6">
        <h3 className="font-bold text-lg mb-4">Prueba de Validación Estricta</h3>
        <div className="flex gap-4 items-end">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Volumen Piscina (m³)
            </label>
            <input
              type="number"
              className="border p-2 rounded w-40"
              placeholder="Ej: 50"
              value={volumePiscina}
              onChange={e => setVolumePiscina(Number(e.target.value))}
            />
          </div>
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Seleccionar Bomba (Solo Válidas)
            </label>
            <select
              className="border p-2 rounded w-full"
              value={selectedBomba}
              onChange={e => handleSelectBomba(e.target.value)}
            >
              <option value="">-- Selecciona bomba --</option>
              {bombasDisponibles.length > 0 ? (
                bombasDisponibles.map(bomba => (
                  <option key={bomba.id} value={bomba.id}>
                    {bomba.nombre} - €{bomba.precios?.precio_base || bomba.precio_base}
                  </option>
                ))
              ) : (
                <option disabled>
                  {volumePiscina > 0 ? 'Sin opciones compatibles' : 'Ingresa volumen'}
                </option>
              )}
            </select>
          </div>
        </div>
        {selectedBomba && (
          <div className="mt-2 text-green-600 font-bold flex items-center gap-2">
            <Sparkles size={16} /> Bomba válida para {volumePiscina}m³
          </div>
        )}
      </div>

      <div className="min-h-[400px]">
        {activeTab === 'grupos' && <FiltrationManager />}
        {activeTab === 'basico' && <EquipamientoBasicoManager />}
        {activeTab === 'iluminacion' && <AdminIluminacion />}
        {activeTab === 'limpieza' && <AdminLimpieza />}
        {activeTab === 'tratamiento' && <AdminTratamientoAgua />}
        {activeTab === 'extra' && (
          <UniversalCatalogManager
            collectionName="equipamiento_extra"
            categoryId="equipamiento_extra"
            title="Equipamiento Extra"
          />
        )}
        {activeTab === 'otros_accesorios' && (
          <UniversalCatalogManager
            collectionName="otros_accesorios"
            categoryId="otros_accesorios"
            title="Otros Accesorios"
          />
        )}
        {activeTab === 'otros' && (
          <UniversalCatalogManager
            collectionName="otros"
            categoryId="otros"
            title="Otros Productos"
          />
        )}
      </div>
    </div>
  );
};

export default AdminEquipamiento;
