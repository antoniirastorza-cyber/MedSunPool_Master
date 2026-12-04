import React, { useEffect, useState } from 'react';
import FiltrationGroupSelector from '../../../components/filtration/FiltrationGroupSelector';
import { catalogService } from '../../../services/catalogService';
import { getGruposFiltracion } from '../../../services/filtracionService';
import { GrupoFiltracion, UnifiedCatalogItem } from '../../../types';
import { usePresupuestos } from '../context/PresupuestosContext';

const SelectorFiltracion: React.FC = () => {
  const { currentPresupuesto, addItem, removeItem, nextStep, prevStep } = usePresupuestos();
  const volume = currentPresupuesto.piscina?.volumen || 0;

  // Local state
  const [groups, setGroups] = useState<GrupoFiltracion[]>([]);
  const [catalog, setCatalog] = useState<UnifiedCatalogItem[]>([]);
  const [selectedGroupId, setSelectedGroupId] = useState<string>('');
  const [loading, setLoading] = useState(true);

  // Initialize: Load data and find currently selected group (if any)
  useEffect(() => {
    const init = async () => {
      try {
        const [loadedGroups, loadedCatalog] = await Promise.all([
          getGruposFiltracion(true),
          catalogService.getUnifiedCatalog(),
        ]);
        setGroups(loadedGroups);
        setCatalog(loadedCatalog);

        // Check if we already have a filtration item in the budget
        const existingItem = currentPresupuesto.items?.find(
          i =>
            i.categoria === 'filtracion' ||
            (i.categoria === 'tratamiento' && i.nombre.startsWith('Grupo de Filtración'))
        );

        if (existingItem) {
          // Try to find the group ID from the name or some other way.
          // Since we don't store the Group ID explicitly in items, we might need to match by name or price.
          //Ideally we should store the ID in 'variante' or have a dedicated technical field.
          // For now, let's try to match by name.
          const foundGroup = loadedGroups.find(
            g => `Grupo de Filtración: ${g.nombre}` === existingItem.nombre
          );
          if (foundGroup) {
            setSelectedGroupId(foundGroup.id || '');
          }
        }
      } catch (error) {
        console.error('Error loading filtration data:', error);
      } finally {
        setLoading(false);
      }
    };
    init();
  }, [currentPresupuesto.items]);

  const handleSelect = (groupId: string) => {
    setSelectedGroupId(groupId);
  };

  const handleConfirm = () => {
    if (!selectedGroupId) return;

    const group = groups.find(g => g.id === selectedGroupId);
    if (!group) return;

    // 1. Remove existing filtration item(s) to avoid duplicates
    const existingItems = currentPresupuesto.items?.filter(
      i =>
        i.categoria === 'filtracion' ||
        (i.categoria === 'tratamiento' && i.nombre.startsWith('Grupo de Filtración'))
    );
    existingItems?.forEach(i => removeItem(i.id));

    // 2. Add new item
    addItem({
      id: `filtracion-${Date.now()}`,
      categoria: 'filtracion',
      nombre: `Grupo de Filtración: ${group.nombre}`,
      cantidad: 1,
      precioUnitario: group.precio,
      variante: `Para volumen: ${group.volumenMin}-${group.volumenMax} m³`,
    });

    nextStep();
  };

  return (
    <div className="max-w-5xl mx-auto">
      <h2 className="text-2xl font-bold text-gray-800 mb-2 text-center">Sistema de Filtración</h2>
      <p className="text-center text-gray-500 mb-8">
        Seleccionamos el equipo técnico ideal para <strong>{volume} m³</strong> de agua.
      </p>

      {loading ? (
        <div className="p-12 text-center text-gray-500">Cargando opciones de filtración...</div>
      ) : (
        <FiltrationGroupSelector
          volume={volume}
          groups={groups}
          catalog={catalog}
          selectedGroupId={selectedGroupId}
          onSelect={handleSelect}
        />
      )}

      <div className="flex justify-between mt-8 pt-6 border-t border-gray-100">
        <button
          onClick={prevStep}
          className="px-6 py-2 text-gray-600 hover:text-gray-900 font-medium"
        >
          ← Atrás
        </button>
        <button
          onClick={handleConfirm}
          disabled={!selectedGroupId}
          className={`px-8 py-2 rounded-lg font-bold shadow-md transition-all ${
            selectedGroupId
              ? 'bg-blue-600 text-white hover:bg-blue-700'
              : 'bg-gray-300 text-gray-500 cursor-not-allowed'
          }`}
        >
          Siguiente Paso →
        </button>
      </div>
    </div>
  );
};

export default SelectorFiltracion;
