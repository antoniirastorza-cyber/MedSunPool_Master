import React, { useEffect, useState } from 'react';
import AcabadoCatalogSelector from '../../../components/materials/AcabadoCatalogSelector';
import Pool3DUnifiedViewer from '../../../components/visualization/Pool3DUnifiedViewer';
import { getCoronaciones } from '../../../services/materialesService';
import {
  AcabadoSelectableItem,
  buildIsolatedAcabadoSelection,
  groupAcabadosByFamily,
  normalizeAcabadosCatalog,
  toPresupuestoMaterial,
} from '../../../utils/acabadosHelpers';
import { usePresupuestos } from '../context/PresupuestosContext';

const SelectorCoronaciones: React.FC = () => {
  const { currentPresupuesto, desglose, updateCoronacion, nextStep, prevStep } = usePresupuestos();
  const selectedId = currentPresupuesto.coronacion?.id;
  const perimetro = currentPresupuesto.piscina?.metrosLineales || 0;

  const [items, setItems] = useState<AcabadoSelectableItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchItems = async () => {
      try {
        const data = await getCoronaciones(true); // onlyVisible
        const normalized = normalizeAcabadosCatalog(data, 'coronacion');
        setItems(normalized);
        if (normalized.length > 0) {
          const existing = currentPresupuesto.coronacion;
          const groups = groupAcabadosByFamily(normalized, 'coronacion');
          const defaultItem = groups[0]?.items[0];
          if (!existing && defaultItem) {
            const isolated = buildIsolatedAcabadoSelection(defaultItem);
            updateCoronacion(
              toPresupuestoMaterial(
                isolated,
                isolated.formatoPiezaCm,
                isolated.disposicionCoronacion,
                isolated.perfilCoronacion
              )
            );
          } else if (existing) {
            const matched = normalized.find(i => i.id === existing.id);
            if (
              matched &&
              (!existing.texturaTipo ||
                !existing.disposicionCoronacion ||
                !existing.formatoPiezaCm ||
                existing.familia === 'composite' && existing.texturaTipo !== 'composite')
            ) {
              const isolated = buildIsolatedAcabadoSelection(matched, {
                formatoPiezaCm: existing.formatoPiezaCm,
                disposicionCoronacion: existing.disposicionCoronacion,
                perfilCoronacion: existing.perfilCoronacion,
              });
              updateCoronacion(
                toPresupuestoMaterial(
                  isolated,
                  isolated.formatoPiezaCm,
                  isolated.disposicionCoronacion,
                  isolated.perfilCoronacion
                )
              );
            }
          }
        }
      } catch (error) {
        console.error('Error cargando coronaciones:', error);
        setItems(normalizeAcabadosCatalog([], 'coronacion'));
      } finally {
        setLoading(false);
      }
    };
    fetchItems();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelect = (item: AcabadoSelectableItem) => {
    updateCoronacion(
      toPresupuestoMaterial(
        item,
        item.formatoPiezaCm,
        item.disposicionCoronacion,
        item.perfilCoronacion
      )
    );
  };

  return (
    <div className="max-w-6xl mx-auto">
      <h2 className="text-2xl font-bold text-gray-800 mb-2 text-center">Borde / Coronación</h2>
      <p className="text-gray-500 text-center mb-6">
        Calculado sobre <strong>{perimetro.toFixed(2)} m lineales</strong> de perímetro.
      </p>

      {currentPresupuesto.piscina && (
        <div className="h-[260px] rounded-2xl overflow-hidden border border-slate-200 shadow-sm bg-slate-50 mb-8">
          <Pool3DUnifiedViewer
            shape={currentPresupuesto.piscina.forma}
            dims={currentPresupuesto.piscina.dimensiones}
            recubrimiento={currentPresupuesto.recubrimiento}
            impermeabilizacion={currentPresupuesto.impermeabilizacion}
            coronacion={currentPresupuesto.coronacion}
            escalera={currentPresupuesto.escalera}
            hidraulica={desglose.hidraulicaCalculo}
            compact
          />
        </div>
      )}

      {loading ? (
        <div className="text-center py-12">
          <p className="text-gray-500">Cargando catálogo de coronaciones...</p>
        </div>
      ) : (
        <AcabadoCatalogSelector
          tipo="coronacion"
          items={items}
          selectedId={selectedId}
          selectedFormato={currentPresupuesto.coronacion?.formatoPiezaCm}
          selectedDisposicion={currentPresupuesto.coronacion?.disposicionCoronacion}
          selectedPerfil={currentPresupuesto.coronacion?.perfilCoronacion}
          onFormatoChange={formato => {
            if (currentPresupuesto.coronacion) {
              updateCoronacion({
                ...currentPresupuesto.coronacion,
                formatoPiezaCm: formato,
              });
            }
          }}
          onDisposicionChange={disposicion => {
            if (currentPresupuesto.coronacion) {
              updateCoronacion({
                ...currentPresupuesto.coronacion,
                disposicionCoronacion: disposicion,
              });
            }
          }}
          onPerfilChange={perfil => {
            if (currentPresupuesto.coronacion) {
              updateCoronacion({
                ...currentPresupuesto.coronacion,
                perfilCoronacion: perfil,
              });
            }
          }}
          onSelect={handleSelect}
          medida={perimetro}
        />
      )}

      <div className="flex justify-between mt-8 border-t border-gray-100 pt-6">
        <button
          onClick={prevStep}
          className="px-6 py-2 text-gray-600 hover:text-gray-900 font-medium"
        >
          ← Atrás
        </button>
        <button
          onClick={nextStep}
          disabled={!selectedId}
          className={`px-8 py-2 rounded-lg font-bold shadow-md transition-all ${
            selectedId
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

export default SelectorCoronaciones;
