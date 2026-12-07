import {
  AlertCircle,
  Calculator,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileText,
  Loader2,
  Minus,
  Plus,
  Save,
} from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import FiltrationGroupSelector from '../../components/filtration/FiltrationGroupSelector';
import { HidraulicaConfigPanel } from '../../components/filtration/HidraulicaConfigPanel';
import AcabadoCatalogSelector from '../../components/materials/AcabadoCatalogSelector';
import Pool2DBlueprint from '../../components/visualization/Pool2DBlueprint';
import Pool3DViewer from '../../components/visualization/Pool3DViewerFinal';
import PoolShapeIcon from '../../components/visualization/PoolShapeIcon';
import { FIRESTORE_COLLECTIONS } from '../../constants/firestore';
import { useAuth } from '../../contexts/AuthContext';
import {
  calculatePerimeter,
  calculateSurface,
  calculateVolume,
} from '../../features/presupuestos/utils/geometryHelpers';
import {
  normalizePoolDimensions,
  stripUndefinedDeep,
} from '../../features/presupuestos/utils/presupuestoAdapter';
import { catalogService } from '../../services/catalogService';
import { getConfig } from '../../services/configuracionService';
import { auth } from '../../services/firebase';
import { generateQuotePDF } from '../../services/pdfService';
import {
  calculateExtraSkimmersCost,
  extractSkimmerCatalogOptions,
  getComponentesFiltracion,
  getGruposFiltracion,
  getRecommendedGroup,
  SkimmerCatalogOption,
} from '../../services/filtracionService';
import { getPreciosBase } from '../../services/preciosBaseService';
import { crearPresupuesto } from '../../features/presupuestos/services/presupuestosService';
import {
  calcularInstalacionHidraulica,
  DEFAULT_HIDRAULICA_CONFIG,
  extractSkimmersFromGroup,
} from '../../features/presupuestos/services/hidraulicaCalculator';
import {
  ComponentePresupuesto,
  ConfiguracionHidraulica,
  DisposicionCoronacion,
  FormatoPiezaCm,
  PerfilCoronacion,
  Presupuesto,
} from '../../features/presupuestos/types/presupuestos';
import {
  buildIsolatedAcabadoSelection,
  formatFormatoPiezaLabel,
  getDefaultCoronacionConfig,
  getDisposicionCoronacionLabel,
  getPerfilCoronacionLabel,
  groupAcabadosByFamily,
  normalizeAcabadosCatalog,
  toPresupuestoMaterial,
} from '../../utils/acabadosHelpers';
import { scrollContainersToTop } from '../../utils/scrollHelpers';
import {
  ConfiguracionGeneral,
  GrupoFiltracion,
  PiscinaPersonalizadaPayload,
  PoolDimensions,
  PoolShapeType,
  PrecioBaseVaso,
  UnifiedCatalogItem,
} from '../../types';

const formatEur = (val: number) =>
  val.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const CustomCalculator: React.FC = () => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [step, setStep] = useState(0); // 0 = Shape, 1 = Dims, etc.
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const leftPaneRef = useRef<HTMLDivElement | null>(null);
  const rightPaneRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    scrollContainersToTop(leftPaneRef.current, rightPaneRef.current);
  }, [step]);

  // Data
  const [catalogItems, setCatalogItems] = useState<UnifiedCatalogItem[]>([]);
  const [filtrationGroupsData, setFiltrationGroupsData] = useState<GrupoFiltracion[]>([]);
  const [skimmerOptions, setSkimmerOptions] = useState<SkimmerCatalogOption[]>([]);
  const [config, setConfig] = useState<ConfiguracionGeneral | null>(null);
  const [preciosBase, setPreciosBase] = useState<PrecioBaseVaso[]>([]);

  // Configuration State
  const [shape, setShape] = useState<PoolShapeType>('rectangular');
  const [dims, setDims] = useState<PoolDimensions>({
    largo: 8,
    ancho: 4,
    largo1: 8,
    ancho1: 4,
    largo2: 4,
    ancho2: 3,
    lado: 5,
    diametro: 4,
    base: 6,
    altura: 4,
    largo_total: 10,
    ancho_externo: 6,
    ancho_interno: 3,
    altura_brazos: 5,
    radio_esquinas: 0.8,
    profundidadMin: 1.2, // Default depth is useful
    profundidadMax: 1.6,
    tipoFondo: 'plano',
  });

  const [metrics, setMetrics] = useState({ area: 0, volume: 0, perimeter: 0 });

  // Selections
  const [quality, setQuality] = useState<'Premium' | 'Estándar' | 'Económica'>('Estándar');
  const [selectedIds, setSelectedIds] = useState({
    grupoFiltracion: '',
    recubrimiento: '',
    coronacion: '',
    extras: [] as string[],
  });
  const [coatingFormat, setCoatingFormat] = useState<FormatoPiezaCm | undefined>(undefined);
  const [copingFormat, setCopingFormat] = useState<FormatoPiezaCm | undefined>(undefined);
  const [copingDisposicion, setCopingDisposicion] = useState<
    DisposicionCoronacion | undefined
  >(undefined);
  const [copingPerfil, setCopingPerfil] = useState<PerfilCoronacion | undefined>(undefined);
  const [hidraulicaConfig, setHidraulicaConfig] =
    useState<ConfiguracionHidraulica>(DEFAULT_HIDRAULICA_CONFIG);
  const [extraSkimmers, setExtraSkimmers] = useState<number>(0);
  const [selectedSkimmerId, setSelectedSkimmerId] = useState<string>('');
  const [clientName, setClientName] = useState('');
  const [comments, setComments] = useState('');
  const [savedQuote, setSavedQuote] = useState<{
    id: string;
    payload: PiscinaPersonalizadaPayload;
  } | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  // --- 1. Initialization ---
  useEffect(() => {
    const init = async () => {
      try {
        const [items, cfg, bases, groups, basicComps] = await Promise.all([
          catalogService.getUnifiedCatalog(),
          getConfig(),
          getPreciosBase(),
          getGruposFiltracion(true),
          getComponentesFiltracion({
            coleccion: FIRESTORE_COLLECTIONS.EQUIPAMIENTO_BASICO,
          }).catch(() => []),
        ]);
        setCatalogItems(items);
        setConfig(cfg);
        setPreciosBase(bases);
        setFiltrationGroupsData(groups);

        const detectedSkimmers = extractSkimmerCatalogOptions([...basicComps, ...items]);
        setSkimmerOptions(detectedSkimmers);
        if (detectedSkimmers.length > 0) {
          const withPrice = detectedSkimmers.find(s => s.precio > 0) || detectedSkimmers[0];
          setSelectedSkimmerId(withPrice.id);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    init();
  }, []);

  // --- 2. Real-time Metrics Calculation ---
  useEffect(() => {
    const largoVal = Number(dims.largo) || 0;
    const anchoVal = Number(dims.ancho) || 0;
    if (largoVal <= 0 && anchoVal <= 0) {
      setMetrics({ volume: 0, perimeter: 0, area: 0 });
      return;
    }

    const mappedDims: PoolDimensions = {
      ...dims,
      largo: largoVal,
      ancho: anchoVal,
      largo1: dims.largo1 ?? largoVal,
      ancho1: dims.ancho1 ?? anchoVal,
      base: dims.base ?? largoVal,
      altura: dims.altura ?? anchoVal,
      diametro: dims.diametro ?? largoVal,
      lado: dims.lado ?? largoVal,
      largo_total: dims.largo_total ?? largoVal,
      ancho_externo: dims.ancho_externo ?? anchoVal,
    };

    const area = calculateSurface(shape, mappedDims);
    const perimeter = calculatePerimeter(shape, mappedDims);
    const volume = calculateVolume(shape, mappedDims);

    setMetrics({
      volume: parseFloat(volume.toFixed(2)),
      perimeter: parseFloat(perimeter.toFixed(2)),
      area: parseFloat(area.toFixed(2)),
    });
  }, [dims, shape]);

  // Derived Filtration Groups (Real Firestore `grupos_filtracion` schema + fallback)
  const filtrationGroups = useMemo(() => {
    if (filtrationGroupsData.length > 0) {
      return filtrationGroupsData;
    }
    return catalogItems
      .filter(i => i.tipo === 'grupo_filtracion')
      .map(i => {
        const raw = i as any;
        return {
          ...i,
          ...(i.originalData || {}),
          precio: typeof raw.precio_base === 'number' ? raw.precio_base : raw.precio || 0,
          volumenMin: raw.rango_volumen?.minimo ?? raw.volumenMin ?? 0,
          volumenMax: raw.rango_volumen?.maximo ?? raw.volumenMax ?? 0,
        } as unknown as GrupoFiltracion;
      });
  }, [filtrationGroupsData, catalogItems]);

  const activeSkimmerOption = useMemo<SkimmerCatalogOption>(() => {
    const chosen =
      skimmerOptions.find(s => s.id === selectedSkimmerId) ||
      skimmerOptions.find(s => s.precio > 0) ||
      skimmerOptions[0];
    return chosen && chosen.precio > 0
      ? chosen
      : { id: 'skimmer-estandar', nombre: chosen?.nombre || 'Skimmer adicional 2"', precio: 85 };
  }, [skimmerOptions, selectedSkimmerId]);

  // --- Auto-Select Filtration Group on Volume Change ---
  useEffect(() => {
    if (filtrationGroups.length > 0 && metrics.volume > 0 && !selectedIds.grupoFiltracion) {
      const rec = getRecommendedGroup(filtrationGroups, metrics.volume);
      if (rec?.id) {
        setSelectedIds(prev => ({ ...prev, grupoFiltracion: rec.id! }));
      }
    }
  }, [metrics.volume, filtrationGroups, selectedIds.grupoFiltracion]);

  // --- 3. Filtering Helpers ---
  const coatings = useMemo(
    () =>
      normalizeAcabadosCatalog(
        catalogItems.filter(i => i.tipo === 'recubrimiento'),
        'recubrimiento'
      ),
    [catalogItems]
  );
  const copings = useMemo(
    () =>
      normalizeAcabadosCatalog(
        catalogItems.filter(i => i.tipo === 'coronacion'),
        'coronacion'
      ),
    [catalogItems]
  );

  // Al entrar al paso Acabados (step === 3), si no hay selección previa, preseleccionamos
  // el primer modelo de la familia activa inicial (Gresite / Composite) para que el visor 3D
  // inicial y la vuelta tras pasar por otra familia sean 100% idénticos.
  useEffect(() => {
    if (step !== 3) return;
    if (!selectedIds.recubrimiento && coatings.length > 0) {
      const defCoating = groupAcabadosByFamily(coatings, 'recubrimiento')[0]?.items[0];
      if (defCoating) {
        const isolated = buildIsolatedAcabadoSelection(defCoating);
        setSelectedIds(prev => ({ ...prev, recubrimiento: isolated.id }));
        setCoatingFormat(isolated.formatoPiezaCm);
      }
    }
    if (!selectedIds.coronacion && copings.length > 0) {
      const defCoping = groupAcabadosByFamily(copings, 'coronacion')[0]?.items[0];
      if (defCoping) {
        const isolated = buildIsolatedAcabadoSelection(defCoping);
        const def = getDefaultCoronacionConfig(isolated.familia);
        setSelectedIds(prev => ({ ...prev, coronacion: isolated.id }));
        setCopingFormat(isolated.formatoPiezaCm ?? def.formatoPiezaCm);
        setCopingDisposicion(isolated.disposicionCoronacion ?? def.disposicion);
        setCopingPerfil(isolated.perfilCoronacion ?? def.perfil);
      }
    }
  }, [step, coatings, copings, selectedIds.recubrimiento, selectedIds.coronacion]);
  const selectedCoatingItem = useMemo(
    () => coatings.find(c => c.id === selectedIds.recubrimiento),
    [coatings, selectedIds.recubrimiento]
  );
  const selectedCopingItem = useMemo(
    () => copings.find(c => c.id === selectedIds.coronacion),
    [copings, selectedIds.coronacion]
  );
  const extrasList = useMemo(
    () =>
      catalogItems.filter(
        i => !['piscina', 'recubrimiento', 'coronacion', 'grupo_filtracion'].includes(i.tipo)
      ),
    [catalogItems]
  );

  const selectedFiltrationGroup = useMemo(
    () => filtrationGroups.find(g => g.id === selectedIds.grupoFiltracion) || null,
    [filtrationGroups, selectedIds.grupoFiltracion]
  );

  const hidraulicaCalculo = useMemo(() => {
    const normalized = normalizePoolDimensions(dims);
    return calcularInstalacionHidraulica({
      largo: normalized.largo,
      ancho: normalized.ancho,
      perimetroM: metrics.perimeter || undefined,
      superficieEspejoM2: metrics.area || undefined,
      volumenM3: metrics.volume || undefined,
      skimmersGrupo: extractSkimmersFromGroup(selectedFiltrationGroup),
      skimmersExtra: extraSkimmers,
      config: hidraulicaConfig,
    });
  }, [dims, metrics, selectedFiltrationGroup, extraSkimmers, hidraulicaConfig]);

  // --- 4. Cost Calculation ---
  const costs = useMemo(() => {
    if (!config)
      return {
        vaso: 0,
        recubrimiento: 0,
        coronacion: 0,
        equipamiento: 0,
        skimmers: 0,
        hidraulica: 0,
        extras: 0,
        totalNeto: 0,
        iva: 0,
        total: 0,
      };

    // Calculate Base Price (Vaso)
    // Priority: 1. Range match in preciosBase. 2. Fallback to config values.
    let vasoCost = 0;
    const volume = metrics.volume;
    const applicableRange = preciosBase.find(r => volume >= r.rangoMinM3 && volume <= r.rangoMaxM3);

    if (applicableRange) {
      // Use range price (assumed €/m² wet surface as per user instruction context)
      vasoCost = metrics.area * applicableRange.precioGunite;
      // Note: We could also log source for debugging but keeping it simple
    } else {
      // Fallback
      vasoCost = metrics.area * config.precioBaseM2 + metrics.volume * config.precioBaseM3;
    }

    // Filtration Cost (use real GrupoFiltracion precio + extra skimmers)
    const selectedGroup = filtrationGroups.find(g => g.id === selectedIds.grupoFiltracion);
    const groupItem = catalogItems.find(i => i.id === selectedIds.grupoFiltracion);
    const groupCost = selectedGroup?.precio ?? groupItem?.precio ?? 0;
    const skimmersCost = calculateExtraSkimmersCost(extraSkimmers, activeSkimmerOption.precio);
    const eqCost = groupCost + skimmersCost;

    const coating = coatings.find(i => i.id === selectedIds.recubrimiento);
    const coatingCost = coating ? coating.precio * metrics.area : 0;
    const coping = copings.find(i => i.id === selectedIds.coronacion);
    const copingCost = coping ? coping.precio * metrics.perimeter : 0;

    const extrasCost = selectedIds.extras.reduce((acc, id) => {
      const p = catalogItems.find(item => item.id === id);
      return acc + (p?.precio || 0);
    }, 0);

    const hidraulicaCost = hidraulicaCalculo.incluirHidraulicaEnPresupuesto
      ? hidraulicaCalculo.costeTotal
      : 0;

    let multiplier = 1;
    if (quality === 'Premium') multiplier = 1.15;
    if (quality === 'Económica') multiplier = 0.9;

    const totalNeto =
      (vasoCost + eqCost + hidraulicaCost + coatingCost + copingCost + extrasCost) * multiplier;
    const ivaAmount = totalNeto * (config.iva / 100);

    return {
      vaso: vasoCost,
      recubrimiento: coatingCost,
      coronacion: copingCost,
      equipamiento: eqCost,
      skimmers: skimmersCost,
      hidraulica: hidraulicaCost,
      extras: extrasCost,
      totalNeto,
      iva: ivaAmount,
      total: totalNeto + ivaAmount,
    };
  }, [
    metrics,
    selectedIds,
    quality,
    config,
    catalogItems,
    coatings,
    copings,
    preciosBase,
    filtrationGroups,
    extraSkimmers,
    activeSkimmerOption.precio,
    hidraulicaCalculo,
  ]);

  // --- 5. Save Handler ---
  const round2 = (n: number) =>
    Number.isFinite(Number(n))
      ? Math.max(0, Math.round((Number(n) + Number.EPSILON) * 100) / 100)
      : 0;

  const handleSave = async () => {
    setSaveError(null);
    if (!clientName.trim()) {
      setSaveError('Por favor, indica el nombre del cliente antes de guardar.');
      return;
    }
    setSaving(true);
    try {
      const normalizedDims = normalizePoolDimensions(dims);
      const customLineas: NonNullable<PiscinaPersonalizadaPayload['lineasDetalle']> = [];

      if (costs.vaso > 0) {
        customLineas.push({
          concepto: `Estructura Vaso (${shape})`,
          tipo: 'VASO',
          cantidad: round2(metrics.area),
          unidad: 'm²',
          precioUnitario: metrics.area > 0 ? round2(costs.vaso / metrics.area) : round2(costs.vaso),
          subtotal: round2(costs.vaso),
        });
      }
      if (selectedFiltrationGroup) {
        customLineas.push({
          concepto: `Grupo Filtración: ${selectedFiltrationGroup.nombre}`,
          tipo: 'FILTRACION',
          cantidad: 1,
          unidad: 'ud',
          precioUnitario: round2(selectedFiltrationGroup.precio),
          subtotal: round2(selectedFiltrationGroup.precio),
        });
      }
      if (extraSkimmers > 0) {
        customLineas.push({
          concepto: `Skimmer adicional (${activeSkimmerOption.nombre})`,
          tipo: 'FILTRACION',
          cantidad: extraSkimmers,
          unidad: 'ud',
          precioUnitario: round2(activeSkimmerOption.precio),
          subtotal: round2(costs.skimmers),
        });
      }
      if (costs.hidraulica > 0) {
        customLineas.push({
          concepto: `Instalación Hidráulica y Tuberías a Caseta (${hidraulicaCalculo.distanciaCasetaM} m)`,
          tipo: 'HIDRAULICA',
          cantidad: 1,
          unidad: 'ud',
          precioUnitario: round2(costs.hidraulica),
          subtotal: round2(costs.hidraulica),
          descripcion: `${hidraulicaCalculo.metrosTotalesM} m PVC (${hidraulicaCalculo.diametroAspiracionMm}/${hidraulicaCalculo.diametroImpulsionMm} mm)`,
        });
      }
      if (selectedCoatingItem && costs.recubrimiento > 0) {
        customLineas.push({
          concepto: `Recubrimiento: ${selectedCoatingItem.nombre}`,
          tipo: 'RECUBRIMIENTO',
          cantidad: round2(metrics.area),
          unidad: 'm²',
          precioUnitario: round2(selectedCoatingItem.precio),
          subtotal: round2(costs.recubrimiento),
          ...(coatingFormat ? { descripcion: `Formato: ${formatFormatoPiezaLabel(coatingFormat)}` } : {}),
        });
      }
      if (selectedCopingItem && costs.coronacion > 0) {
        const corDescParts = [
          copingFormat ? `Formato: ${formatFormatoPiezaLabel(copingFormat)}` : '',
          `Disposición: ${getDisposicionCoronacionLabel(
            copingDisposicion ?? getDefaultCoronacionConfig(selectedCopingItem.familia).disposicion
          )}`,
          `Canto: ${getPerfilCoronacionLabel(
            copingPerfil ?? getDefaultCoronacionConfig(selectedCopingItem.familia).perfil
          )}`,
        ].filter(Boolean);
        customLineas.push({
          concepto: `Coronación: ${selectedCopingItem.nombre}`,
          tipo: 'CORONACION',
          cantidad: round2(metrics.perimeter),
          unidad: 'ml',
          precioUnitario: round2(selectedCopingItem.precio),
          subtotal: round2(costs.coronacion),
          descripcion: corDescParts.join(' · '),
        });
      }
      selectedIds.extras.forEach(extraId => {
        const extraItem = catalogItems.find(item => item.id === extraId);
        if (extraItem) {
          customLineas.push({
            concepto: extraItem.nombre,
            tipo: 'EXTRAS',
            cantidad: 1,
            unidad: 'ud',
            precioUnitario: round2(extraItem.precio),
            subtotal: round2(extraItem.precio),
          });
        }
      });

      const sanitizedCostes: PiscinaPersonalizadaPayload['costes'] = {
        vaso: round2(costs.vaso),
        recubrimiento: round2(costs.recubrimiento),
        coronacion: round2(costs.coronacion),
        equipamiento: round2(costs.equipamiento),
        filtracion: round2(selectedFiltrationGroup?.precio || 0),
        hidraulica: round2(costs.hidraulica),
        extras: round2(costs.extras),
        totalNeto: round2(costs.totalNeto),
        iva: round2(costs.iva),
        total: round2(costs.total),
      };

      const uid = auth.currentUser?.uid || currentUser?.uid;
      if (!uid) {
        setSaveError('Debes iniciar sesión para guardar el presupuesto.');
        setSaving(false);
        return;
      }

      const payload: PiscinaPersonalizadaPayload = stripUndefinedDeep({
        tipo: 'Personalizada',
        modo: 'piscina_completa',
        desgloseCompleto: true,
        forma: shape,
        largo: round2(normalizedDims.largo),
        ancho: round2(normalizedDims.ancho),
        ...(normalizedDims.largo2 ? { largo2: round2(normalizedDims.largo2) } : {}),
        ...(normalizedDims.ancho2 ? { ancho2: round2(normalizedDims.ancho2) } : {}),
        profundidadMin: round2(normalizedDims.profundidadMin ?? 1.2),
        profundidadMax: round2(normalizedDims.profundidadMax ?? 1.6),
        superficie: round2(metrics.area),
        volumen: round2(metrics.volume),
        perimetro: round2(metrics.perimeter),

        grupoFiltracionId: selectedIds.grupoFiltracion || undefined,
        recubrimientoId: selectedIds.recubrimiento || '',
        coronacionId: selectedIds.coronacion || '',
        extrasIds: selectedIds.extras,

        calidad: quality,
        costes: sanitizedCostes,
        comentarios: [
          comments.trim(),
          extraSkimmers > 0
            ? `Skimmers adicionales: +${extraSkimmers} (${activeSkimmerOption.nombre})`
            : '',
          coatingFormat ? `Formato recubrimiento: ${formatFormatoPiezaLabel(coatingFormat)}` : '',
          copingFormat ? `Formato coronación: ${formatFormatoPiezaLabel(copingFormat)}` : '',
          selectedCopingItem
            ? `Disposición coronación: ${getDisposicionCoronacionLabel(
                copingDisposicion ?? getDefaultCoronacionConfig(selectedCopingItem.familia).disposicion
              )}`
            : '',
          selectedCopingItem
            ? `Canto coronación: ${getPerfilCoronacionLabel(
                copingPerfil ?? getDefaultCoronacionConfig(selectedCopingItem.familia).perfil
              )}`
            : '',
          `Hidráulica: caseta a ${hidraulicaCalculo.distanciaCasetaM}m (${hidraulicaCalculo.metrosTotalesM}m PVC Ø${hidraulicaCalculo.diametroAspiracionMm}/${hidraulicaCalculo.diametroImpulsionMm}mm)`,
        ]
          .filter(Boolean)
          .join(' | '),
        lineasDetalle: customLineas.length > 0 ? customLineas : undefined,
        fecha: new Date(),
        usuarioId: uid,
        clienteNombre: clientName.trim(),
        estado: 'Borrador',
      });

      const v3Items: ComponentePresupuesto[] = selectedIds.extras
        .map(extraId => catalogItems.find(item => item.id === extraId))
        .filter((item): item is UnifiedCatalogItem => Boolean(item))
        .map(extraItem => ({
          id: extraItem.id,
          nombre: extraItem.nombre,
          categoria: 'otro',
          precioUnitario: round2(extraItem.precio),
          cantidad: 1,
        }));

      const v3Presupuesto: Presupuesto = stripUndefinedDeep({
        userId: uid,
        clienteNombre: clientName.trim(),
        comentarios: payload.comentarios || '',
        fechaCreacion: new Date(),
        fechaActualizacion: new Date(),
        estado: 'BORRADOR',
        modo: 'piscina_completa',
        calidad: quality,
        piscina: {
          tipo: 'personalizada',
          forma: shape,
          dimensiones: normalizedDims,
          metrosCuadrados: round2(metrics.area),
          metrosLineales: round2(metrics.perimeter),
          volumen: round2(metrics.volume),
        },
        hidraulica: hidraulicaConfig,
        recubrimiento: selectedCoatingItem
          ? toPresupuestoMaterial(selectedCoatingItem, coatingFormat)
          : undefined,
        coronacion: selectedCopingItem
          ? toPresupuestoMaterial(
              selectedCopingItem,
              copingFormat,
              copingDisposicion,
              copingPerfil
            )
          : undefined,
        playas: [],
        jacuzzis: [],
        items: v3Items,
        costes: {
          vaso: round2(costs.vaso),
          recubrimiento: round2(costs.recubrimiento),
          coronacion: round2(costs.coronacion),
          filtracion: round2(costs.equipamiento),
          hidraulica: round2(costs.hidraulica),
          escaleras: 0,
          climatizacion: 0,
          iluminacion: 0,
          limpieza: 0,
          tratamientoAgua: 0,
          playas: 0,
          jacuzzis: 0,
          cubierta: 0,
          accesoriosOtros: round2(costs.extras),
          sobrecostesTerreno: 0,
          subtotalPartidas: round2(costs.totalNeto),
          ajusteCalidad: 0,
          descuento: 0,
          baseImponible: round2(costs.totalNeto),
          iva: round2(costs.iva),
          total: round2(costs.total),
        },
        lineasDetalle: customLineas,
        subtotal: round2(costs.totalNeto),
        iva: round2(costs.iva),
        total: round2(costs.total),
      });

      const savedId = await crearPresupuesto(v3Presupuesto);
      setSavedQuote({ id: savedId, payload: { ...payload, id: savedId } });
    } catch (e: any) {
      console.error('Error guardando presupuesto rápido:', e);
      setSaveError(e?.message || 'Error al guardar el presupuesto en Firestore.');
    } finally {
      setSaving(false);
    }
  };

  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="animate-spin text-navy" size={48} />
      </div>
    );

  return (
    <div className="h-[calc(100vh-128px)] min-h-[560px] flex flex-col rounded-xl border border-gray-200 bg-white overflow-hidden shadow-sm">
      {/* TOP BAR: Navigation & Steps */}
      <div className="bg-white border-b border-gray-200 px-6 py-3 flex justify-between items-center shrink-0">
        <div>
          <h1 className="text-xl font-bold text-navy flex items-center gap-2">
            <Calculator size={20} /> Calculadora Pro
          </h1>
        </div>
        <div className="flex gap-1.5">
          {[0, 1, 2, 3, 4, 5].map(s => (
            <button
              key={s}
              type="button"
              onClick={() => setStep(s)}
              aria-label={`Ir al paso ${s + 1}`}
              title={`Paso ${s + 1}`}
              className={`w-8 h-1.5 rounded-full transition-colors cursor-pointer ${step >= s ? 'bg-cyan' : 'bg-gray-200 hover:bg-gray-300'}`}
            />
          ))}
        </div>
        <div className="font-mono font-bold text-navy">{formatEur(costs.total)} €</div>
      </div>

      {/* MAIN CONTENT: 3 PANE LAYOUT */}
      <div className="flex flex-1 overflow-hidden">
        {/* LEFT: CONFIGURATION WIZARD (Scrollable) */}
        <div
          ref={leftPaneRef}
          className="w-full lg:w-[380px] xl:w-[420px] shrink-0 border-r border-gray-200 bg-gray-50 overflow-y-auto p-6"
        >
          {/* Step 0: Shape */}
          {step === 0 && (
            <div className="animate-fadeIn">
              <h3 className="font-bold text-navy mb-4">1. Selecciona Forma</h3>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'rectangular', label: 'Rectangular' },
                    { id: 'cuadrada', label: 'Cuadrada' },
                    { id: 'circular', label: 'Circular' },
                    { id: 'ovalada', label: 'Ovalada' },
                    { id: 'triangulo', label: 'Triángulo' },
                    { id: 'l_shape', label: 'Forma en L' },
                    { id: 'forma_t', label: 'Forma T' },
                    { id: 'u_shape', label: 'Forma U' },
                    { id: 'rinon', label: 'Riñón' },
                    { id: 'romana', label: 'Romana' },
                    { id: 'grecian', label: 'Griega' },
                    { id: 'teardrop', label: 'Lágrima' },
                    { id: 'yin_yang', label: 'Yin Yang' },
                    { id: 'eight', label: 'Forma 8' },
                  ] as Array<{ id: PoolShapeType; label: string }>
                ).map(item => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setShape(item.id)}
                    className={`p-3 border rounded-xl flex flex-col items-center justify-center text-center hover:bg-white transition ${
                      shape === item.id
                        ? 'border-cyan bg-white shadow ring-1 ring-cyan text-cyan'
                        : 'border-gray-200 text-navy'
                    }`}
                  >
                    <PoolShapeIcon shape={item.id} size={26} className="mb-1.5" />
                    <span className="text-xs font-medium text-slate-700">{item.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Step 1: Dimensions */}
          {step === 1 && (
            <div className="animate-fadeIn space-y-4">
              <h3 className="font-bold text-navy mb-4">2. Dimensiones y Profundidad</h3>
              <div className="bg-white p-4 rounded-xl shadow-sm space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                    {shape === 'cuadrada'
                      ? 'Lado (m)'
                      : shape === 'circular' || shape === 'yin_yang'
                        ? 'Diámetro (m)'
                        : 'Largo Principal (m)'}
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={
                      shape === 'cuadrada'
                        ? (dims.lado ?? dims.largo)
                        : shape === 'circular' || shape === 'yin_yang'
                          ? (dims.diametro ?? dims.ancho)
                          : dims.largo
                    }
                    onChange={e => {
                      const val = parseFloat(e.target.value) || 0;
                      setDims(prev => ({
                        ...prev,
                        largo:
                          shape === 'cuadrada' || shape === 'circular' || shape === 'yin_yang'
                            ? prev.largo
                            : val,
                        largo1:
                          shape === 'cuadrada' || shape === 'circular' || shape === 'yin_yang'
                            ? prev.largo1
                            : val,
                        lado: shape === 'cuadrada' ? val : prev.lado,
                        diametro: shape === 'circular' || shape === 'yin_yang' ? val : prev.diametro,
                        base: shape === 'triangulo' ? val : prev.base,
                        largo_total: shape === 'u_shape' ? val : prev.largo_total,
                      }));
                    }}
                    className="w-full p-2 border rounded font-bold"
                  />
                </div>
                {shape !== 'cuadrada' && shape !== 'circular' && shape !== 'yin_yang' && (
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                      Ancho Principal (m)
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      value={dims.ancho}
                      onChange={e => {
                        const val = parseFloat(e.target.value) || 0;
                        setDims(prev => ({
                          ...prev,
                          ancho: val,
                          ancho1: val,
                          altura: shape === 'triangulo' ? val : prev.altura,
                          ancho_externo: shape === 'u_shape' ? val : prev.ancho_externo,
                        }));
                      }}
                      className="w-full p-2 border rounded font-bold"
                    />
                  </div>
                )}
                {(shape === 'l_shape' || shape === 'forma_t') && (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                        Largo Extensión (m)
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        value={dims.largo2}
                        onChange={e => setDims({ ...dims, largo2: parseFloat(e.target.value) || 0 })}
                        className="w-full p-2 border rounded font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                        Ancho Extensión (m)
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        value={dims.ancho2}
                        onChange={e => setDims({ ...dims, ancho2: parseFloat(e.target.value) || 0 })}
                        className="w-full p-2 border rounded font-bold"
                      />
                    </div>
                  </div>
                )}
                {shape === 'u_shape' && (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                        Ancho Hueco (m)
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        value={dims.ancho_interno ?? 3}
                        onChange={e =>
                          setDims({ ...dims, ancho_interno: parseFloat(e.target.value) || 0 })
                        }
                        className="w-full p-2 border rounded font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                        Largo Brazos (m)
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        value={dims.altura_brazos ?? 5}
                        onChange={e =>
                          setDims({ ...dims, altura_brazos: parseFloat(e.target.value) || 0 })
                        }
                        className="w-full p-2 border rounded font-bold"
                      />
                    </div>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-2 pt-2 border-t">
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                      Prof. Mín
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={dims.profundidadMin}
                      onChange={e =>
                        setDims({ ...dims, profundidadMin: parseFloat(e.target.value) })
                      }
                      className="w-full p-2 border rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                      Prof. Máx
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={dims.profundidadMax}
                      onChange={e =>
                        setDims({ ...dims, profundidadMax: parseFloat(e.target.value) })
                      }
                      className="w-full p-2 border rounded"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Filtration (UPDATED WITH GROUPS) */}
          {step === 2 && (
            <div className="animate-fadeIn space-y-4">
              <h3 className="font-bold text-navy">3. Sistema de Filtración</h3>

              <FiltrationGroupSelector
                volume={metrics.volume}
                groups={filtrationGroups}
                catalog={catalogItems} // Pass catalogItems here
                selectedGroupId={selectedIds.grupoFiltracion}
                onSelect={id => setSelectedIds({ ...selectedIds, grupoFiltracion: id })}
              />

              {/* Skimmers adicionales */}
              <div className="bg-white border border-gray-200 rounded-xl p-4 space-y-3 shadow-sm">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-bold text-navy">Skimmers adicionales</h4>
                    <p className="text-xs text-gray-500">
                      Añade skimmers extra sobre el equipo base ({activeSkimmerOption.precio.toLocaleString('es-ES')} €/ud)
                    </p>
                  </div>
                  <span className="text-xs font-bold text-cyan bg-cyan/10 px-2 py-0.5 rounded whitespace-nowrap">
                    +{costs.skimmers.toLocaleString('es-ES')} €
                  </span>
                </div>

                {skimmerOptions.length > 1 && (
                  <select
                    value={activeSkimmerOption.id}
                    onChange={e => setSelectedSkimmerId(e.target.value)}
                    className="w-full p-2 border border-gray-200 rounded-lg text-xs font-medium text-navy bg-gray-50"
                  >
                    {skimmerOptions.map(sk => (
                      <option key={sk.id} value={sk.id}>
                        {sk.nombre} ({sk.precio > 0 ? `${sk.precio} €` : '85 €'})
                      </option>
                    ))}
                  </select>
                )}

                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs text-gray-600 font-medium">{activeSkimmerOption.nombre}</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setExtraSkimmers(prev => Math.max(0, prev - 1))}
                      disabled={extraSkimmers === 0}
                      aria-label="Restar skimmer adicional"
                      className="w-8 h-8 rounded-lg border border-gray-200 flex items-center justify-center text-navy hover:bg-gray-50 disabled:opacity-35 disabled:cursor-not-allowed"
                    >
                      <Minus size={14} />
                    </button>
                    <span className="w-10 text-center text-sm font-bold text-navy">
                      +{extraSkimmers}
                    </span>
                    <button
                      type="button"
                      onClick={() => setExtraSkimmers(prev => Math.min(10, prev + 1))}
                      aria-label="Añadir skimmer adicional"
                      className="w-8 h-8 rounded-lg border border-cyan bg-cyan/10 flex items-center justify-center text-navy hover:bg-cyan/20"
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                </div>
              </div>

              <HidraulicaConfigPanel
                config={hidraulicaConfig}
                calculo={hidraulicaCalculo}
                onChange={setHidraulicaConfig}
                compact
              />
            </div>
          )}

          {/* Step 3: Coating/Coping */}
          {step === 3 && (
            <div className="animate-fadeIn space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-navy">4. Acabados</h3>
                <span className="text-[11px] text-slate-500">
                  {metrics.area} m² vaso · {metrics.perimeter} ml borde
                </span>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-gray-600 uppercase">
                    Recubrimiento (Vaso)
                  </label>
                  {selectedCoatingItem && (
                    <span className="text-[11px] font-semibold text-cyan-800">
                      {selectedCoatingItem.nombre} ({selectedCoatingItem.precio} €/m²)
                    </span>
                  )}
                </div>
                <AcabadoCatalogSelector
                  tipo="recubrimiento"
                  items={coatings}
                  selectedId={selectedIds.recubrimiento}
                  selectedFormato={coatingFormat}
                  onFormatoChange={setCoatingFormat}
                  onSelect={item => {
                    setSelectedIds(prev => ({ ...prev, recubrimiento: item.id }));
                    setCoatingFormat(item.formatoPiezaCm);
                  }}
                  medida={metrics.area}
                  compact
                />
              </div>

              <div className="space-y-2 pt-2 border-t border-gray-200">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-gray-600 uppercase">
                    Coronación (Borde)
                  </label>
                  {selectedCopingItem && (
                    <span className="text-[11px] font-semibold text-cyan-800">
                      {selectedCopingItem.nombre} ({selectedCopingItem.precio} €/ml)
                    </span>
                  )}
                </div>
                <AcabadoCatalogSelector
                  tipo="coronacion"
                  items={copings}
                  selectedId={selectedIds.coronacion}
                  selectedFormato={copingFormat}
                  selectedDisposicion={copingDisposicion}
                  selectedPerfil={copingPerfil}
                  onFormatoChange={setCopingFormat}
                  onDisposicionChange={setCopingDisposicion}
                  onPerfilChange={setCopingPerfil}
                  onSelect={item => {
                    const def = getDefaultCoronacionConfig(item.familia);
                    setSelectedIds(prev => ({ ...prev, coronacion: item.id }));
                    setCopingFormat(item.formatoPiezaCm ?? def.formatoPiezaCm);
                    setCopingDisposicion(item.disposicionCoronacion ?? def.disposicion);
                    setCopingPerfil(item.perfilCoronacion ?? def.perfil);
                  }}
                  medida={metrics.perimeter}
                  compact
                />
              </div>
            </div>
          )}

          {/* Step 4: Quality & Extras */}
          {step === 4 && (
            <div className="animate-fadeIn space-y-4">
              <h3 className="font-bold text-navy">5. Extras y Calidad</h3>
              <div className="flex gap-2">
                {(['Económica', 'Estándar', 'Premium'] as const).map(q => (
                  <button
                    key={q}
                    onClick={() => setQuality(q)}
                    className={`flex-1 py-2 text-xs font-bold rounded border ${quality === q ? 'bg-navy text-white' : 'bg-white'}`}
                  >
                    {q}
                  </button>
                ))}
              </div>
              <div className="space-y-2">
                {extrasList.map(p => (
                  <label
                    key={p.id}
                    className="flex items-center gap-2 p-2 bg-white border rounded cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={selectedIds.extras.includes(p.id)}
                      onChange={e => {
                        if (e.target.checked)
                          setSelectedIds(prev => ({ ...prev, extras: [...prev.extras, p.id] }));
                        else
                          setSelectedIds(prev => ({
                            ...prev,
                            extras: prev.extras.filter(id => id !== p.id),
                          }));
                      }}
                    />
                    <span className="text-sm flex-1">{p.nombre}</span>
                    <span className="text-xs font-bold">{p.precio}€</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Step 5: Finish */}
          {step === 5 && (
            <div className="animate-fadeIn space-y-4">
              <h3 className="font-bold text-navy">6. Finalizar</h3>
              <input
                placeholder="Nombre Cliente"
                value={clientName}
                onChange={e => {
                  setClientName(e.target.value);
                  if (saveError) setSaveError(null);
                }}
                className="w-full p-3 border rounded-lg bg-white"
              />
              <textarea
                placeholder="Notas..."
                value={comments}
                onChange={e => setComments(e.target.value)}
                className="w-full p-3 border rounded-lg h-24 bg-white"
              />

              {saveError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
                  <AlertCircle size={15} className="shrink-0 mt-0.5" />
                  <span>{saveError}</span>
                </div>
              )}

              {savedQuote ? (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-3">
                  <div className="flex items-start gap-2 text-emerald-800">
                    <CheckCircle2 size={18} className="shrink-0 mt-0.5 text-emerald-600" />
                    <div className="text-xs">
                      <div className="font-bold text-sm">Presupuesto guardado correctamente</div>
                      <div className="text-emerald-700 mt-0.5">
                        Ref: <span className="font-mono font-semibold">{savedQuote.id}</span> ·{' '}
                        {savedQuote.payload.clienteNombre}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <button
                      type="button"
                      onClick={() => navigate('/quotes')}
                      className="flex-1 bg-navy text-white px-3 py-2 rounded-lg text-xs font-bold hover:bg-[#152e4d]"
                    >
                      Ir a Gestión de Presupuestos
                    </button>
                    {config && (
                      <button
                        type="button"
                        onClick={() =>
                          generateQuotePDF(savedQuote.payload, config, catalogItems, [])
                        }
                        className="flex-1 bg-white border border-emerald-300 text-emerald-900 px-3 py-2 rounded-lg text-xs font-bold hover:bg-emerald-100 flex items-center justify-center gap-1.5"
                      >
                        <FileText size={14} /> Descargar PDF
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="w-full bg-cyan text-white py-3 rounded-lg font-bold hover:bg-[#138496] flex justify-center gap-2 disabled:opacity-60"
                >
                  {saving ? <Loader2 className="animate-spin" /> : <Save />} Guardar
                </button>
              )}
            </div>
          )}

          {/* Nav Buttons */}
          <div className="flex justify-between mt-8 pt-4 border-t border-gray-200">
            <button
              onClick={() => setStep(s => Math.max(0, s - 1))}
              disabled={step === 0}
              className="text-gray-500 disabled:opacity-30 font-bold flex items-center"
            >
              <ChevronLeft size={16} /> Atrás
            </button>
            {step < 5 && (
              <button
                onClick={() => setStep(s => Math.min(5, s + 1))}
                className="bg-navy text-white px-6 py-2 rounded-lg font-bold flex items-center hover:bg-[#152e4d]"
              >
                Siguiente <ChevronRight size={16} />
              </button>
            )}
          </div>
        </div>

        {/* CENTER: 3D VISUALIZER */}
        <div className="hidden md:block md:flex-1 min-w-0 bg-gray-200 relative">
          <Pool3DViewer
            shape={shape}
            dims={dims}
            textureUrl={selectedCoatingItem?.imagenUrl}
            copingUrl={selectedCopingItem?.imagenUrl}
            recubrimiento={
              selectedCoatingItem
                ? toPresupuestoMaterial(selectedCoatingItem, coatingFormat)
                : null
            }
            coronacion={
              selectedCopingItem
                ? toPresupuestoMaterial(
                    selectedCopingItem,
                    copingFormat,
                    copingDisposicion,
                    copingPerfil
                  )
                : null
            }
            hidraulica={hidraulicaCalculo}
          />
        </div>

        {/* RIGHT: 2D BLUEPRINT & STATS */}
        <div
          ref={rightPaneRef}
          className="w-full lg:w-72 shrink-0 border-l border-gray-200 bg-white p-4 flex flex-col overflow-y-auto"
        >
          <h4 className="text-xs font-bold text-gray-400 uppercase mb-2">Plano Técnico</h4>
          <div className="border border-gray-100 rounded-lg mb-4 bg-white">
            <Pool2DBlueprint shape={shape} dims={dims} hidraulica={hidraulicaCalculo} />
          </div>

          <h4 className="text-xs font-bold text-gray-400 uppercase mb-2">Métricas</h4>
          <div className="bg-blue-50 p-3.5 rounded-lg space-y-2.5 mb-4">
            <div className="flex justify-between items-center gap-3 text-sm">
              <span className="text-slate-600">Volumen</span>
              <span className="font-bold text-navy whitespace-nowrap">{metrics.volume} m³</span>
            </div>
            <div className="flex justify-between items-center gap-3 text-sm">
              <span className="text-slate-600">Superficie</span>
              <span className="font-bold text-navy whitespace-nowrap">{metrics.area} m²</span>
            </div>
            <div className="flex justify-between items-center gap-3 text-sm">
              <span className="text-slate-600">Perímetro</span>
              <span className="font-bold text-navy whitespace-nowrap">{metrics.perimeter} ml</span>
            </div>
          </div>

          <h4 className="text-xs font-bold text-gray-400 uppercase mb-2">Costes</h4>
          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between items-center gap-2">
              <span className="text-slate-600">Estructura</span>
              <span className="font-semibold text-navy whitespace-nowrap">
                {costs.vaso.toFixed(0)}€
              </span>
            </div>
            <div className="flex justify-between items-center gap-2">
              <span className="text-slate-600">Filtración</span>
              <span className="font-semibold text-navy whitespace-nowrap">
                {costs.equipamiento.toFixed(0)}€
              </span>
            </div>
            {extraSkimmers > 0 && (
              <div className="flex justify-between items-center gap-2 text-[11px] text-cyan-800 pl-2">
                <span>Skimmers extra (+{extraSkimmers})</span>
                <span className="font-semibold whitespace-nowrap">
                  +{costs.skimmers.toFixed(0)}€
                </span>
              </div>
            )}
            {hidraulicaCalculo.incluirHidraulicaEnPresupuesto && (
              <div className="flex justify-between items-center gap-2">
                <span className="text-slate-600">
                  Hidráulica ({hidraulicaCalculo.distanciaCasetaM}m)
                </span>
                <span className="font-semibold text-navy whitespace-nowrap">
                  {costs.hidraulica.toFixed(0)}€
                </span>
              </div>
            )}
            <div className="flex justify-between items-center gap-2">
              <span className="text-slate-600">Acabados</span>
              <span className="font-semibold text-navy whitespace-nowrap">
                {(costs.recubrimiento + costs.coronacion).toFixed(0)}€
              </span>
            </div>
          </div>
          <div className="mt-auto pt-4 border-t">
            <div className="text-xs text-gray-500 text-right">Total Estimado</div>
            <div className="text-2xl font-bold text-navy text-right">
              {formatEur(costs.total)} €
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CustomCalculator;
