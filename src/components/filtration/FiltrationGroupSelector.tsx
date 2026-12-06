import { AlertTriangle, Info, Package } from 'lucide-react';
import React, { useEffect } from 'react';
import { getRecommendedGroup } from '../../services/filtracionService';
import { GrupoFiltracion, UnifiedCatalogItem } from '../../types';

export function isGroupCompatibleForVolume(group: GrupoFiltracion, volume: number): boolean {
  if (!Number.isFinite(volume) || volume <= 0) return true;
  return volume >= group.volumenMin && volume <= group.volumenMax;
}

interface Props {
  volume: number;
  groups: GrupoFiltracion[];
  catalog: UnifiedCatalogItem[];
  selectedGroupId: string;
  onSelect: (groupId: string) => void;
}

const FiltrationGroupSelector: React.FC<Props> = ({
  volume,
  groups,
  catalog,
  selectedGroupId,
  onSelect,
}) => {
  const recommended = getRecommendedGroup(groups, volume);
  const selected = groups.find(g => g.id === selectedGroupId);

  // Auto-select recommended if nothing selected yet
  useEffect(() => {
    if (recommended && !selectedGroupId) {
      onSelect(recommended.id!);
    }
  }, [recommended?.id, selectedGroupId]);

  const getProductName = (id?: string) => {
    if (!id) return 'Genérico';
    const item = catalog.find(i => i.id === id);
    return item ? item.nombre : id;
  };

  const selectedIsOutOfRange =
    Boolean(selected) && volume > 0 && !isGroupCompatibleForVolume(selected!, volume);

  return (
    <div className="space-y-6">
      {/* 1. Recommendation / Warning Banners */}
      {recommended && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex items-start gap-3">
          <Info className="text-blue-500 mt-0.5 shrink-0" size={20} />
          <div>
            <h4 className="font-bold text-blue-900 text-sm">Recomendación Técnica</h4>
            <p className="text-blue-700 text-xs">
              Para un volumen de <b>{volume} m³</b>, recomendamos el <b>{recommended.nombre}</b>
              {recommended.numero ? ` (${recommended.numero})` : ''}.
            </p>
          </div>
        </div>
      )}

      {selectedIsOutOfRange && selected && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3.5 flex items-start gap-3">
          <AlertTriangle className="text-amber-600 mt-0.5 shrink-0" size={18} />
          <div className="text-xs text-amber-900">
            <span className="font-bold">Selección fuera de rango recomendado:</span> este grupo
            está dimensionado para <b>{selected.volumenMin}-{selected.volumenMax} m³</b> y tu
            piscina tiene <b>{volume} m³</b>. Puedes mantener esta elección si lo deseas.
          </div>
        </div>
      )}

      {/* 2. Group Selection Cards */}
      <div className="grid grid-cols-1 gap-3">
        {groups.map(group => {
          const isRec = recommended?.id === group.id;
          const isSel = selectedGroupId === group.id;
          const isCompatible = isGroupCompatibleForVolume(group, volume);

          return (
            <div
              key={group.id}
              onClick={() => {
                if (group.id) onSelect(group.id);
              }}
              className={`
                            relative border rounded-xl p-4 transition-all cursor-pointer
                            ${
                              isSel
                                ? isCompatible
                                  ? 'border-cyan bg-cyan/5 ring-1 ring-cyan'
                                  : 'border-amber-400 bg-amber-50/40 ring-1 ring-amber-400'
                                : isCompatible
                                  ? 'border-gray-200 bg-white hover:border-cyan/50'
                                  : 'border-amber-200/80 bg-white hover:border-amber-400'
                            }
                        `}
            >
              {isRec && (
                <span className="absolute -top-2.5 right-4 bg-green-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm">
                  RECOMENDADO
                </span>
              )}
              {!isCompatible && (
                <span className="absolute -top-2.5 right-4 bg-amber-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm">
                  Recomendado para {group.volumenMin}-{group.volumenMax} m³
                </span>
              )}

              <div className="flex justify-between items-center mb-2">
                <div>
                  <h4 className={`font-bold ${isSel ? 'text-navy' : 'text-gray-700'}`}>
                    {group.nombre}
                  </h4>
                  <div className="text-xs text-gray-500 font-mono">
                    {group.volumenMin}-{group.volumenMax} m³
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-bold text-lg text-navy">
                    {group.precio.toLocaleString()}€
                  </div>
                </div>
              </div>

              {/* Components Preview (Collapsed) */}
              <div className="text-xs text-gray-500 flex flex-wrap gap-2 mt-2">
                {group.componentes?.slice(0, 3).map((comp, i) => (
                  <span
                    key={i}
                    className="bg-white border border-gray-100 px-1.5 py-0.5 rounded flex items-center gap-1"
                  >
                    <span className="font-bold">{comp.cantidad}x</span> {comp.tipo}
                  </span>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* 3. Detailed Breakdown of Selected Group */}
      {selected && (
        <div className="bg-gray-50 rounded-xl p-5 border border-gray-200 animate-fadeIn">
          <h4 className="font-bold text-navy mb-4 flex items-center gap-2">
            <Package size={18} className="text-cyan" />
            Contenido del Kit: {selected.nombre}
          </h4>

          <div className="space-y-3">
            {selected.componentes?.map((comp, idx) => (
              <div
                key={idx}
                className="flex justify-between items-center text-sm border-b border-gray-200 pb-2 last:border-0 last:pb-0"
              >
                <div className="flex items-center gap-3">
                  <span className="bg-white border border-gray-300 w-6 h-6 flex items-center justify-center rounded-full text-xs font-bold text-gray-600">
                    {comp.cantidad}
                  </span>
                    <div>
                      <span className="font-bold text-gray-700 block">{comp.tipo}</span>
                      <span className="text-xs text-gray-500">
                        {getProductName(
                          (comp as any).componente_id || comp.productoId || comp.componenteId
                        )}
                      </span>
                    </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default FiltrationGroupSelector;
