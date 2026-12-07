import { Check, Droplets, ExternalLink, Grid2X2, Maximize2 } from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { GAMAS_ACABADOS_ORDER, GamaAcabado } from '../../data/acabadosCatalogoBase';
import {
  DisposicionCoronacion,
  FormatoPiezaCm,
  PerfilCoronacion,
} from '../../features/presupuestos/types/presupuestos';
import {
  AcabadoFamilyGroup,
  AcabadoSelectableItem,
  DISPOSICIONES_CORONACION,
  FamilyPreferencesSnapshot,
  PERFILES_CORONACION,
  buildIsolatedAcabadoSelection,
  formatFormatoPiezaLabel,
  getDefaultCoronacionConfig,
  getDefaultDisposicionCoronacion,
  getDefaultFormatoPieza,
  getFormatosPresetsParaFamilia,
  groupAcabadosByFamily,
} from '../../utils/acabadosHelpers';

interface AcabadoCatalogSelectorProps {
  tipo: 'recubrimiento' | 'coronacion';
  items: AcabadoSelectableItem[];
  selectedId?: string;
  selectedFormato?: FormatoPiezaCm;
  selectedDisposicion?: DisposicionCoronacion;
  selectedPerfil?: PerfilCoronacion;
  onSelect: (item: AcabadoSelectableItem) => void;
  onFormatoChange?: (formato: FormatoPiezaCm | undefined) => void;
  onDisposicionChange?: (disposicion: DisposicionCoronacion) => void;
  onPerfilChange?: (perfil: PerfilCoronacion) => void;
  medida?: number;
  incluidoEnImpermeabilizacion?: boolean;
  compact?: boolean;
}

const fmt = (n: number) =>
  n.toLocaleString('es-ES', {
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
    maximumFractionDigits: 2,
  });

const GAMA_BADGE_CLASS: Record<GamaAcabado, string> = {
  Básico: 'bg-slate-100 text-slate-700 border-slate-200',
  Medio: 'bg-sky-50 text-sky-700 border-sky-200',
  Extra: 'bg-amber-50 text-amber-800 border-amber-200',
};

function getSwatchStyle(item: AcabadoSelectableItem): React.CSSProperties {
  const base = item.colorHex;
  const sec = item.colorSecundarioHex || item.colorHex;
  const grout = item.colorJuntaHex || item.colorHex;

  switch (item.texturaTipo) {
    case 'gresite':
      return {
        backgroundColor: base,
        backgroundImage: `
          linear-gradient(to right, ${grout} 1px, transparent 1px),
          linear-gradient(to bottom, ${grout} 1px, transparent 1px),
          radial-gradient(circle at 30% 30%, ${sec} 22%, transparent 23%)
        `,
        backgroundSize: '10px 10px, 10px 10px, 20px 20px',
      };
    case 'porcelanico':
      return {
        backgroundColor: base,
        backgroundImage: `
          linear-gradient(to right, ${grout} 1.5px, transparent 1.5px),
          linear-gradient(to bottom, ${grout} 1.5px, transparent 1.5px),
          linear-gradient(135deg, ${base} 45%, ${sec} 55%)
        `,
        backgroundSize: '26px 26px, 26px 26px, 100% 100%',
      };
    case 'microcemento':
      return {
        backgroundColor: base,
        backgroundImage: `radial-gradient(circle at 25% 35%, ${sec} 0%, transparent 55%), radial-gradient(circle at 75% 70%, ${sec} 0%, transparent 50%)`,
      };
    case 'composite':
    case 'madera':
      return {
        backgroundColor: base,
        backgroundImage: `repeating-linear-gradient(to bottom, ${base} 0px, ${base} 7px, ${sec} 7px, ${sec} 11px, ${grout} 11px, ${grout} 13px)`,
      };
    case 'hormigon':
    case 'piedra':
      return {
        backgroundColor: base,
        backgroundImage: `
          linear-gradient(to right, ${grout} 1px, transparent 1px),
          linear-gradient(to bottom, ${grout} 1px, transparent 1px),
          linear-gradient(125deg, ${base} 35%, ${sec} 75%)
        `,
        backgroundSize: '36px 18px, 36px 18px, 100% 100%',
      };
    case 'pintura':
      return {
        backgroundColor: base,
        backgroundImage: `linear-gradient(155deg, ${base} 0%, ${sec} 100%)`,
      };
    case 'liner':
    default:
      return {
        background: `linear-gradient(135deg, ${base} 0%, ${sec} 100%)`,
      };
  }
}

const isSameFormato = (a?: FormatoPiezaCm | null, b?: FormatoPiezaCm | null): boolean => {
  if (!a || !b) return false;
  return (
    Math.abs(Number(a.largo) - Number(b.largo)) < 0.01 &&
    Math.abs(Number(a.ancho) - Number(b.ancho)) < 0.01
  );
};

export const AcabadoCatalogSelector: React.FC<AcabadoCatalogSelectorProps> = ({
  tipo,
  items,
  selectedId,
  selectedFormato,
  selectedDisposicion,
  selectedPerfil,
  onSelect,
  onFormatoChange,
  onDisposicionChange,
  onPerfilChange,
  medida = 0,
  incluidoEnImpermeabilizacion = false,
  compact = false,
}) => {
  const groups = useMemo(() => groupAcabadosByFamily(items, tipo), [items, tipo]);
  const unitLabel = tipo === 'recubrimiento' ? '€/m²' : '€/ml';

  const selectedItem = useMemo(
    () => items.find(i => i.id === selectedId),
    [items, selectedId]
  );

  const [activeFamilia, setActiveFamilia] = useState<string>(
    () => selectedItem?.familia || groups[0]?.familia || ''
  );
  const [activeGama, setActiveGama] = useState<'Todas' | GamaAcabado>('Todas');
  const [customOpen, setCustomOpen] = useState<boolean>(
    () => Boolean(selectedFormato?.esPersonalizado)
  );
  const [customLargo, setCustomLargo] = useState<string>(
    () => String(selectedFormato?.largo ?? 60)
  );
  const [customAncho, setCustomAncho] = useState<string>(
    () => String(selectedFormato?.ancho ?? 30)
  );

  const prevSelectedIdRef = useRef<string | undefined>(selectedId);
  const lastSelectedByFamiliaRef = useRef<Record<string, string>>({});
  const prefsByFamiliaRef = useRef<Record<string, FamilyPreferencesSnapshot>>({});

  // Sincroniza activeFamilia y preferencias SOLO dentro de selectedItem.familia,
  // nunca revirtiendo el clic manual del usuario ni contaminando otra familia.
  useEffect(() => {
    if (selectedItem?.familia) {
      lastSelectedByFamiliaRef.current[selectedItem.familia] = selectedItem.id;
      const presets = getFormatosPresetsParaFamilia(selectedItem.familia, tipo);
      const validPropFormato =
        presets.length > 0 &&
        selectedFormato &&
        selectedFormato.largo > 0 &&
        selectedFormato.ancho > 0
          ? { ...selectedFormato }
          : undefined;
      prefsByFamiliaRef.current[selectedItem.familia] = {
        formatoPiezaCm: validPropFormato ?? getDefaultFormatoPieza(selectedItem.familia, tipo),
        ...(tipo === 'coronacion'
          ? {
              disposicionCoronacion:
                selectedDisposicion ?? getDefaultDisposicionCoronacion(selectedItem.familia),
              perfilCoronacion: selectedPerfil ?? 'recto',
            }
          : {}),
      };
    }

    if (selectedId !== prevSelectedIdRef.current) {
      prevSelectedIdRef.current = selectedId;
      if (selectedItem?.familia) {
        setActiveFamilia(selectedItem.familia);
      }
    } else if (!activeFamilia && groups[0]?.familia) {
      setActiveFamilia(groups[0].familia);
    }
  }, [
    selectedId,
    selectedItem,
    selectedFormato,
    selectedDisposicion,
    selectedPerfil,
    tipo,
    groups,
    activeFamilia,
  ]);

  const currentGroup = useMemo(
    () => groups.find(g => g.familia === activeFamilia) || groups[0],
    [groups, activeFamilia]
  );

  const visibleModels = useMemo(() => {
    if (!currentGroup) return [];
    if (activeGama === 'Todas') return currentGroup.items;
    return currentGroup.items.filter(i => i.gama === activeGama);
  }, [currentGroup, activeGama]);

  const formatPresets = useMemo(
    () =>
      currentGroup ? getFormatosPresetsParaFamilia(currentGroup.familia, tipo) : [],
    [currentGroup, tipo]
  );

  const isSelectedInCurrentGroup = Boolean(
    selectedItem && currentGroup && selectedItem.familia === currentGroup.familia
  );

  const activeFormato = useMemo(() => {
    if (formatPresets.length === 0 || !currentGroup) return undefined;
    if (isSelectedInCurrentGroup && selectedFormato && selectedFormato.largo > 0 && selectedFormato.ancho > 0) {
      return selectedFormato;
    }
    const saved = prefsByFamiliaRef.current[currentGroup.familia]?.formatoPiezaCm;
    if (saved && saved.largo > 0 && saved.ancho > 0) {
      return saved;
    }
    return getDefaultFormatoPieza(currentGroup.familia, tipo);
  }, [formatPresets.length, isSelectedInCurrentGroup, selectedFormato, currentGroup, tipo]);

  const activeDisposicion: DisposicionCoronacion | undefined = useMemo(() => {
    if (tipo !== 'coronacion' || !currentGroup) return undefined;
    if (isSelectedInCurrentGroup && selectedDisposicion) {
      return selectedDisposicion;
    }
    return (
      prefsByFamiliaRef.current[currentGroup.familia]?.disposicionCoronacion ||
      getDefaultDisposicionCoronacion(currentGroup.familia)
    );
  }, [tipo, currentGroup, isSelectedInCurrentGroup, selectedDisposicion]);

  const activePerfil: PerfilCoronacion | undefined = useMemo(() => {
    if (tipo !== 'coronacion' || !currentGroup) return undefined;
    if (isSelectedInCurrentGroup && selectedPerfil) {
      return selectedPerfil;
    }
    return (
      prefsByFamiliaRef.current[currentGroup.familia]?.perfilCoronacion ||
      getDefaultCoronacionConfig(currentGroup.familia).perfil
    );
  }, [tipo, currentGroup, isSelectedInCurrentGroup, selectedPerfil]);

  const emitUpdatedForCurrentGroup = (patch: FamilyPreferencesSnapshot) => {
    if (!currentGroup) return;
    const baseItem =
      selectedItem && selectedItem.familia === currentGroup.familia
        ? selectedItem
        : currentGroup.items.find(i => i.id === lastSelectedByFamiliaRef.current[currentGroup.familia]) ||
          currentGroup.items[0];
    if (!baseItem) return;

    const mergedPrefs: FamilyPreferencesSnapshot = {
      ...prefsByFamiliaRef.current[currentGroup.familia],
      ...patch,
    };
    prefsByFamiliaRef.current[currentGroup.familia] = mergedPrefs;
    const resolved = buildIsolatedAcabadoSelection(baseItem, mergedPrefs);
    prevSelectedIdRef.current = resolved.id;
    lastSelectedByFamiliaRef.current[currentGroup.familia] = resolved.id;
    onSelect(resolved);
  };

  const applyFormat = (nextFormat: FormatoPiezaCm | undefined) => {
    emitUpdatedForCurrentGroup({
      formatoPiezaCm: nextFormat,
      ...(tipo === 'coronacion'
        ? {
            disposicionCoronacion: activeDisposicion,
            perfilCoronacion: activePerfil,
          }
        : {}),
    });
  };

  const applyDisposicion = (nextDisp: DisposicionCoronacion) => {
    emitUpdatedForCurrentGroup({
      formatoPiezaCm: activeFormato,
      disposicionCoronacion: nextDisp,
      perfilCoronacion: activePerfil,
    });
  };

  const applyPerfil = (nextPerfil: PerfilCoronacion) => {
    emitUpdatedForCurrentGroup({
      formatoPiezaCm: activeFormato,
      disposicionCoronacion: activeDisposicion,
      perfilCoronacion: nextPerfil,
    });
  };

  const handleSelectFamily = (group: AcabadoFamilyGroup) => {
    setActiveFamilia(group.familia);
    setActiveGama('Todas');

    const lastId = lastSelectedByFamiliaRef.current[group.familia];
    const targetModel = group.items.find(i => i.id === lastId) || group.items[0];
    if (!targetModel) return;

    const savedPrefs = prefsByFamiliaRef.current[group.familia];
    const resolved = buildIsolatedAcabadoSelection(targetModel, savedPrefs);

    setCustomOpen(Boolean(resolved.formatoPiezaCm?.esPersonalizado));
    if (resolved.formatoPiezaCm) {
      setCustomLargo(String(resolved.formatoPiezaCm.largo));
      setCustomAncho(String(resolved.formatoPiezaCm.ancho));
    }

    prevSelectedIdRef.current = resolved.id;
    lastSelectedByFamiliaRef.current[group.familia] = resolved.id;
    prefsByFamiliaRef.current[group.familia] = {
      formatoPiezaCm: resolved.formatoPiezaCm,
      ...(tipo === 'coronacion'
        ? {
            disposicionCoronacion: resolved.disposicionCoronacion,
            perfilCoronacion: resolved.perfilCoronacion,
          }
        : {}),
    };

    onSelect(resolved);
  };

  const handleSelectModel = (item: AcabadoSelectableItem) => {
    prevSelectedIdRef.current = item.id;
    lastSelectedByFamiliaRef.current[item.familia] = item.id;

    const sameFamilySelected = selectedItem?.familia === item.familia;
    const basePrefs: FamilyPreferencesSnapshot | undefined = sameFamilySelected
      ? {
          formatoPiezaCm: activeFormato,
          ...(tipo === 'coronacion'
            ? {
                disposicionCoronacion: activeDisposicion,
                perfilCoronacion: activePerfil,
              }
            : {}),
        }
      : prefsByFamiliaRef.current[item.familia];

    const resolved = buildIsolatedAcabadoSelection(item, basePrefs);
    prefsByFamiliaRef.current[item.familia] = {
      formatoPiezaCm: resolved.formatoPiezaCm,
      ...(tipo === 'coronacion'
        ? {
            disposicionCoronacion: resolved.disposicionCoronacion,
            perfilCoronacion: resolved.perfilCoronacion,
          }
        : {}),
    };

    onSelect(resolved);
  };

  const handleCustomDimensionChange = (nextLargoStr: string, nextAnchoStr: string) => {
    setCustomLargo(nextLargoStr);
    setCustomAncho(nextAnchoStr);
    const largo = parseFloat(nextLargoStr);
    const ancho = parseFloat(nextAnchoStr);
    if (Number.isFinite(largo) && Number.isFinite(ancho) && largo >= 2 && ancho >= 2) {
      const customFmt: FormatoPiezaCm = {
        largo: Math.min(300, largo),
        ancho: Math.min(300, ancho),
        esPersonalizado: true,
        etiqueta: formatFormatoPiezaLabel({ largo: Math.min(300, largo), ancho: Math.min(300, ancho) }),
      };
      applyFormat(customFmt);
    }
  };

  if (groups.length === 0) {
    return (
      <div className="p-4 rounded-xl border border-amber-200 bg-amber-50 text-xs text-amber-800">
        No hay acabados visibles disponibles para este catálogo.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* 1. Tarjetas de Familia ("Desde XX €/m²" o "Desde XX €/ml") */}
      <div className={`grid gap-2 ${compact ? 'grid-cols-2' : 'grid-cols-2 md:grid-cols-4'}`}>
        {groups.map(group => {
          const isFamilyActive = currentGroup?.familia === group.familia;
          const hasSelectedInside = selectedItem?.familia === group.familia;

          return (
            <button
              key={group.familia}
              type="button"
              data-family-card={group.familia}
              aria-pressed={isFamilyActive}
              onClick={() => handleSelectFamily(group)}
              className={`p-3 rounded-xl border text-left transition-all flex flex-col gap-1.5 ${
                isFamilyActive
                  ? 'border-cyan bg-white shadow-sm ring-2 ring-cyan/70'
                  : 'border-gray-200 bg-white/80 hover:border-slate-300 hover:bg-white'
              }`}
            >
              <div className="flex items-start justify-between gap-1">
                <span className={`font-bold text-navy leading-tight ${compact ? 'text-xs' : 'text-sm'}`}>
                  {group.label}
                </span>
                {hasSelectedInside && (
                  <span className="w-4 h-4 rounded-full bg-cyan text-white flex items-center justify-center shrink-0">
                    <Check size={10} />
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1 my-0.5">
                {group.previewColors.map(hex => (
                  <span
                    key={hex}
                    className="w-3.5 h-3.5 rounded-full border border-black/15 shadow-xs"
                    style={{ backgroundColor: hex }}
                    title={hex}
                  />
                ))}
              </div>

              <div className="mt-auto flex items-baseline justify-between gap-1 pt-1 border-t border-slate-100">
                <span className="text-[11px] font-bold text-emerald-700">
                  Desde {fmt(group.minPrice)} {unitLabel}
                </span>
                <span className="text-[10px] text-slate-400">{group.items.length} col.</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* 2. Panel de Gama + Medidas de Pieza + Cuadrícula de colores */}
      {currentGroup && (
        <div className="bg-white border border-slate-200 rounded-xl p-3 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-navy">{currentGroup.label}</div>
              {!compact && currentGroup.descripcion && (
                <p className="text-[11px] text-slate-500">{currentGroup.descripcion}</p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={() => setActiveGama('Todas')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                  activeGama === 'Todas'
                    ? 'bg-navy text-white border-navy'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                Todas ({currentGroup.items.length})
              </button>
              {GAMAS_ACABADOS_ORDER.map(gama => {
                const gamaPrice = currentGroup.gamaMinPrices[gama];
                if (gamaPrice === undefined) return null;
                return (
                  <button
                    key={gama}
                    type="button"
                    onClick={() => setActiveGama(gama)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                      activeGama === gama
                        ? 'bg-cyan text-white border-cyan'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {gama} · {fmt(gamaPrice)}€
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selector de medidas reales de pieza/baldosa en cm */}
          {formatPresets.length > 0 && (
            <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-2.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                  <Maximize2 size={12} className="text-cyan" />
                  Formato de pieza en 3D
                </span>
                {activeFormato && (
                  <span className="text-[11px] font-mono font-semibold text-cyan-800">
                    {formatFormatoPiezaLabel(activeFormato)}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {formatPresets.map(preset => {
                  const isPresetActive = !customOpen && isSameFormato(activeFormato, preset);
                  return (
                    <button
                      key={preset.etiqueta}
                      type="button"
                      onClick={() => {
                        setCustomOpen(false);
                        applyFormat({ ...preset });
                      }}
                      className={`px-2 py-1 rounded-md text-[11px] font-semibold border transition-colors ${
                        isPresetActive
                          ? 'bg-navy text-white border-navy'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-cyan'
                      }`}
                    >
                      {preset.etiqueta}
                    </button>
                  );
                })}

                {currentGroup.familia !== 'gresite' && (
                  <button
                    type="button"
                    onClick={() => {
                      setCustomOpen(true);
                      if (activeFormato) {
                        setCustomLargo(String(activeFormato.largo));
                        setCustomAncho(String(activeFormato.ancho));
                      }
                    }}
                    className={`px-2 py-1 rounded-md text-[11px] font-semibold border transition-colors ${
                      customOpen || activeFormato?.esPersonalizado
                        ? 'bg-cyan text-white border-cyan'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-cyan'
                    }`}
                  >
                    Personalizado
                  </button>
                )}
              </div>

              {customOpen && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <label className="text-[11px] text-slate-600 flex items-center gap-1">
                    Largo (cm):
                    <input
                      type="number"
                      min={5}
                      max={300}
                      step={1}
                      value={customLargo}
                      onChange={e => handleCustomDimensionChange(e.target.value, customAncho)}
                      className="w-16 px-1.5 py-1 border border-slate-300 rounded text-xs font-mono bg-white"
                    />
                  </label>
                  <span className="text-xs text-slate-400">×</span>
                  <label className="text-[11px] text-slate-600 flex items-center gap-1">
                    Ancho (cm):
                    <input
                      type="number"
                      min={5}
                      max={300}
                      step={1}
                      value={customAncho}
                      onChange={e => handleCustomDimensionChange(customLargo, e.target.value)}
                      className="w-16 px-1.5 py-1 border border-slate-300 rounded text-xs font-mono bg-white"
                    />
                  </label>
                </div>
              )}

              {tipo === 'coronacion' && (
                <div className="pt-2 mt-1 border-t border-slate-200/70 space-y-2">
                  <div>
                    <span className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5 mb-1.5">
                      <Grid2X2 size={12} className="text-cyan" />
                      Disposición del borde
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {DISPOSICIONES_CORONACION.map(disp => (
                        <button
                          key={disp.id}
                          type="button"
                          onClick={() => applyDisposicion(disp.id)}
                          title={disp.descripcion}
                          className={`px-2 py-1 rounded-md text-[11px] font-semibold border transition-colors ${
                            activeDisposicion === disp.id
                              ? 'bg-navy text-white border-navy'
                              : 'bg-white text-slate-700 border-slate-200 hover:border-cyan'
                          }`}
                        >
                          {disp.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="text-[11px] font-bold text-slate-700 block mb-1.5">
                      Perfil del canto interior
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {PERFILES_CORONACION.map(perf => (
                        <button
                          key={perf.id}
                          type="button"
                          onClick={() => applyPerfil(perf.id)}
                          className={`px-2 py-1 rounded-md text-[11px] font-semibold border transition-colors ${
                            activePerfil === perf.id
                              ? 'bg-cyan text-white border-cyan'
                              : 'bg-white text-slate-700 border-slate-200 hover:border-cyan'
                          }`}
                        >
                          {perf.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 3. Cuadrícula de muestras reales de color (swatches) */}
          <div className={`grid gap-2.5 ${compact ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'}`}>
            {visibleModels.map(item => {
              const isSelected = selectedId === item.id;
              const subtotal = medida > 0 ? item.precio * medida : 0;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectModel(item)}
                  className={`group relative flex flex-col rounded-xl border-2 text-left overflow-hidden transition-all bg-white ${
                    isSelected
                      ? 'border-cyan shadow-md ring-1 ring-cyan'
                      : 'border-slate-200 hover:border-sky-300'
                  }`}
                >
                  {/* Muestra visual procedural CSS del acabado + gota de agua */}
                  <div
                    className={`${compact ? 'h-14' : 'h-20'} w-full relative border-b border-black/10`}
                    style={getSwatchStyle(item)}
                  >
                    <span
                      className={`absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded text-[10px] font-bold border shadow-xs ${
                        GAMA_BADGE_CLASS[item.gama]
                      }`}
                    >
                      {item.gama}
                    </span>

                    {item.aguaTinteHex && (
                      <span
                        className="absolute bottom-1.5 left-1.5 flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-white/90 backdrop-blur-xs text-[9px] font-semibold text-slate-700 shadow-xs"
                        title={`Tinte agua 3D: ${item.aguaTinteHex}`}
                      >
                        <Droplets size={10} style={{ color: item.aguaTinteHex }} />
                        <span
                          className="w-2.5 h-2.5 rounded-full border border-black/15"
                          style={{ backgroundColor: item.aguaTinteHex }}
                        />
                      </span>
                    )}

                    {isSelected && (
                      <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-cyan text-white flex items-center justify-center shadow">
                        <Check size={12} />
                      </span>
                    )}
                  </div>

                  {/* Información del modelo */}
                  <div className="p-2.5 flex-1 flex flex-col w-full">
                    <div className="flex items-start justify-between gap-1.5">
                      <div className="font-bold text-slate-800 text-xs leading-snug">
                        {item.nombre}
                      </div>
                      <span className="font-mono font-bold text-navy text-xs whitespace-nowrap">
                        {fmt(item.precio)} {unitLabel}
                      </span>
                    </div>

                    {(item.fabricante || item.serie) && (
                      <div className="text-[11px] text-slate-500 mt-0.5 flex items-center justify-between gap-1">
                        <span className="truncate">
                          {[item.fabricante, item.serie].filter(Boolean).join(' · ')}
                        </span>
                        {!compact && item.urlFabricante && (
                          <a
                            href={item.urlFabricante}
                            target="_blank"
                            rel="noreferrer"
                            onClick={e => e.stopPropagation()}
                            className="text-sky-600 hover:text-sky-800 shrink-0"
                            title="Ver ficha del fabricante"
                          >
                            <ExternalLink size={11} />
                          </a>
                        )}
                      </div>
                    )}

                    <div className="mt-auto pt-1.5 mt-1.5 border-t border-slate-100 flex items-center justify-between text-[10px]">
                      <span className="font-mono text-slate-400 uppercase">{item.colorHex}</span>
                      {medida > 0 && (
                        <span className="font-bold text-slate-700">
                          {incluidoEnImpermeabilizacion
                            ? 'Incluido'
                            : `${subtotal.toLocaleString('es-ES', {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })} €`}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default AcabadoCatalogSelector;
