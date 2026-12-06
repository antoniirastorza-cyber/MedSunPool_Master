import {
  CheckCircle2,
  Database,
  Droplets,
  Edit,
  ExternalLink,
  Layers,
  Loader2,
  Palette,
  Plus,
  Save,
  Shield,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ToggleSwitch } from '../../components/common/ToggleSwitch';
import {
  GAMAS_ACABADOS_ORDER,
  GamaAcabado,
} from '../../data/acabadosCatalogoBase';
import {
  actualizarPrecioPorGama,
  deleteCoronacion,
  deleteMaterialType,
  deletePricingCategory,
  deleteRecubrimiento,
  getCoronaciones,
  getMaterialTypes,
  getPricingCategories,
  getRecubrimientos,
  saveCoronacion,
  saveMaterialType,
  savePricingCategory,
  saveRecubrimiento,
  sincronizarCatalogoAcabadosBase,
} from '../../services/materialesService';
import { processImages } from '../../services/productosService';
import { Coronacion, MaterialType, PricingCategory, Recubrimiento } from '../../types';
import {
  getBasePriceForFamiliaGama,
  getDefaultTexturaForFamilia,
  getFamiliaLabel,
  getFamiliaMetaList,
  isValidHexColor,
  normalizeFamiliaKey,
  normalizeGama,
  pickPositivePrice,
} from '../../utils/acabadosHelpers';

const GAMA_BADGE: Record<GamaAcabado, string> = {
  Básico: 'bg-slate-100 text-slate-700 border border-slate-200',
  Medio: 'bg-sky-50 text-sky-700 border border-sky-200',
  Extra: 'bg-amber-50 text-amber-800 border border-amber-200',
};

const MaterialManager: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'recubrimiento' | 'coronacion'>('recubrimiento');
  const [activeSubTab, setActiveSubTab] = useState<'listado' | 'categorias' | 'materiales'>(
    'listado'
  );

  // Data Lists
  const [items, setItems] = useState<(Recubrimiento | Coronacion)[]>([]);
  const [pricingCategories, setPricingCategories] = useState<PricingCategory[]>([]);
  const [materialTypes, setMaterialTypes] = useState<MaterialType[]>([]);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [bulkSaving, setBulkSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  // Filters & Bulk price update
  const [filterFamilia, setFilterFamilia] = useState<string>('todas');
  const [filterGama, setFilterGama] = useState<'todas' | GamaAcabado>('todas');
  const [bulkFamilia, setBulkFamilia] = useState<string>('gresite');
  const [bulkGama, setBulkGama] = useState<GamaAcabado>('Básico');
  const [bulkPrecio, setBulkPrecio] = useState<string>('45');

  // Modal & Forms
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<any>({});
  const [localImages, setLocalImages] = useState<
    { file?: File; url: string; tipo: 'foto' | 'url'; principal: boolean }[]
  >([]);

  // Data Master Forms
  const [pricingForm, setPricingForm] = useState<Partial<PricingCategory>>({});
  const [materialForm, setMaterialForm] = useState<Partial<MaterialType>>({});
  const [isDataModalOpen, setIsDataModalOpen] = useState(false);
  const [dataModalType, setDataModalType] = useState<'pricing' | 'material'>('pricing');

  const familiaOptions = useMemo(() => getFamiliaMetaList(activeTab), [activeTab]);

  useEffect(() => {
    const firstFam = familiaOptions[0];
    setFilterFamilia('todas');
    setFilterGama('todas');
    if (firstFam) {
      setBulkFamilia(firstFam.id);
      setBulkGama('Básico');
      setBulkPrecio(String(firstFam.preciosGama['Básico']));
    }
  }, [activeTab, familiaOptions]);

  const loadAllData = useCallback(async () => {
    setLoading(true);
    try {
      const itemsPromise = activeTab === 'recubrimiento' ? getRecubrimientos() : getCoronaciones();
      itemsPromise.then(setItems).catch(() => {});

      const pcPromise = getPricingCategories(activeTab);
      pcPromise.then(setPricingCategories).catch(() => {});

      const mtPromise = getMaterialTypes(activeTab);
      mtPromise.then(setMaterialTypes).catch(() => {});

      await Promise.allSettled([itemsPromise, pcPromise, mtPromise]);
    } catch (e) {
      console.error('Critical error loading data:', e);
    } finally {
      setLoading(false);
    }
  }, [activeTab]);

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  const handleSyncCatalogBase = async () => {
    setSeeding(true);
    setFeedback(null);
    try {
      const res = await sincronizarCatalogoAcabadosBase();
      await loadAllData();
      setFeedback({
        type: 'success',
        text: `Catálogo base sincronizado: ${res.recubrimientosSynced} recubrimientos + ${res.coronacionesSynced} coronaciones (${res.categoriasEnsured} gamas, ${res.familiasEnsured} familias${res.legacyRepaired > 0 ? `, ${res.legacyRepaired} registros legacy saneados` : ''}).`,
      });
    } catch (e: any) {
      console.error(e);
      setFeedback({
        type: 'error',
        text: `Error al sincronizar el catálogo base: ${e?.message || 'Revisa permisos de administrador en Firestore.'}`,
      });
    } finally {
      setSeeding(false);
    }
  };

  const handleBulkPriceUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedPrice = parseFloat(bulkPrecio);
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setFeedback({ type: 'error', text: 'Introduce un precio válido mayor que 0 €.' });
      return;
    }

    setBulkSaving(true);
    setFeedback(null);
    try {
      const updated = await actualizarPrecioPorGama(
        activeTab,
        bulkFamilia,
        bulkGama,
        parsedPrice
      );
      await loadAllData();
      const famLabel =
        bulkFamilia === 'todas' ? 'todas las familias' : getFamiliaLabel(bulkFamilia, activeTab);
      setFeedback({
        type: 'success',
        text: `Precio de gama "${bulkGama}" (${famLabel}) actualizado a ${parsedPrice.toFixed(2)} €/${activeTab === 'recubrimiento' ? 'm²' : 'ml'} en ${updated} acabados.`,
      });
    } catch (err: any) {
      console.error(err);
      setFeedback({
        type: 'error',
        text: err?.message || 'No se pudo actualizar el precio por gama.',
      });
    } finally {
      setBulkSaving(false);
    }
  };

  // --- ITEM MANAGEMENT (Product) ---

  const handleAddNewItem = () => {
    const defaultFam = familiaOptions[0];
    const defaultGama: GamaAcabado = 'Básico';
    const defaultPrecio = defaultFam ? defaultFam.preciosGama[defaultGama] : 45;

    const baseData =
      activeTab === 'recubrimiento'
        ? {
            nombre: '',
            familia: defaultFam?.id || 'gresite',
            material: defaultFam?.label || 'Gresite',
            gama: defaultGama,
            categoria: defaultGama,
            calidad: defaultGama,
            precio: defaultPrecio,
            precioM2: defaultPrecio,
            colorHex: '#1D8FE1',
            colorSecundarioHex: '#34A4F0',
            colorJuntaHex: '#DDEAF5',
            aguaTinteHex: '#189AD3',
            texturaTipo: defaultFam?.texturaTipo || 'gresite',
            fabricante: '',
            serie: '',
            urlFabricante: '',
            visible: true,
            imagenes: [],
            unidadMedida: 'm²',
            ancho: 0,
            largo: 0,
            tipoSuperficie: 'superficie_mojada',
          }
        : {
            nombre: '',
            familia: defaultFam?.id || 'composite',
            material: defaultFam?.label || 'Composite',
            gama: defaultGama,
            categoria: defaultGama,
            calidad: defaultGama,
            precio: defaultPrecio,
            precioML: defaultPrecio,
            colorHex: '#8E9295',
            colorSecundarioHex: '#787C80',
            colorJuntaHex: '#55595C',
            texturaTipo: defaultFam?.texturaTipo || 'composite',
            fabricante: '',
            serie: '',
            urlFabricante: '',
            visible: true,
            imagenes: [],
            unidadMedida: 'ml',
            ancho: 0,
            largo: 0,
            grosor: 0,
          };

    setEditingItem(baseData);
    setLocalImages([]);
    setIsModalOpen(true);
  };

  const handleEditItem = (item: any) => {
    const familia = normalizeFamiliaKey(
      item.familia || item.material || item.nombre,
      activeTab
    );
    const gama = normalizeGama(item.gama || item.categoria || item.calidad);
    const precioActual = pickPositivePrice(
      activeTab === 'recubrimiento' ? item.precioM2 : item.precioML,
      item.precio,
      item.precioBase
    );

    setEditingItem({
      ...item,
      familia,
      material: item.material || getFamiliaLabel(familia, activeTab),
      gama,
      categoria: item.categoria || gama,
      calidad: item.calidad || gama,
      precio: precioActual || getBasePriceForFamiliaGama(familia, gama, activeTab),
      colorHex: isValidHexColor(item.colorHex) ? item.colorHex : '#1D8FE1',
      colorSecundarioHex: isValidHexColor(item.colorSecundarioHex)
        ? item.colorSecundarioHex
        : '',
      colorJuntaHex: isValidHexColor(item.colorJuntaHex) ? item.colorJuntaHex : '',
      aguaTinteHex: isValidHexColor(item.aguaTinteHex) ? item.aguaTinteHex : '',
      texturaTipo: item.texturaTipo || getDefaultTexturaForFamilia(familia, activeTab),
      fabricante: item.fabricante || '',
      serie: item.serie || '',
      urlFabricante: item.urlFabricante || '',
    });

    if (item.imagenes) {
      setLocalImages(
        item.imagenes.map((img: any) => ({
          url: img.url,
          tipo: img.tipo,
          principal: img.principal,
        }))
      );
    } else {
      setLocalImages([]);
    }
    setIsModalOpen(true);
  };

  const handleDeleteItem = async (id: string) => {
    if (!window.confirm('¿Eliminar este item?')) return;
    try {
      if (activeTab === 'recubrimiento') await deleteRecubrimiento(id);
      else await deleteCoronacion(id);
      loadAllData();
    } catch (e) {
      alert('Error eliminando');
    }
  };

  const handleToggleVisibility = async (item: any, val: boolean) => {
    try {
      if (activeTab === 'recubrimiento') await saveRecubrimiento({ ...item, visible: val });
      else await saveCoronacion({ ...item, visible: val });
      setItems(prev => prev.map(i => (i.id === item.id ? { ...i, visible: val } : i)));
    } catch (e) {
      alert('Error');
    }
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const processedImages = await processImages(localImages, 'materiales');
      const familia = normalizeFamiliaKey(
        editingItem.familia || editingItem.material,
        activeTab
      );
      const gama = normalizeGama(editingItem.gama || editingItem.categoria || editingItem.calidad);
      const precioDirecto = pickPositivePrice(
        editingItem.precio,
        activeTab === 'recubrimiento' ? editingItem.precioM2 : editingItem.precioML,
        getBasePriceForFamiliaGama(familia, gama, activeTab)
      );

      const dataToSave = {
        ...editingItem,
        familia,
        material: getFamiliaLabel(familia, activeTab),
        gama,
        categoria: gama,
        calidad: gama,
        precio: precioDirecto,
        imagenes: processedImages,
        colorHex: isValidHexColor(editingItem.colorHex) ? editingItem.colorHex.trim() : '#1D8FE1',
        colorSecundarioHex: isValidHexColor(editingItem.colorSecundarioHex)
          ? editingItem.colorSecundarioHex.trim()
          : undefined,
        colorJuntaHex: isValidHexColor(editingItem.colorJuntaHex)
          ? editingItem.colorJuntaHex.trim()
          : undefined,
        aguaTinteHex:
          activeTab === 'recubrimiento' && isValidHexColor(editingItem.aguaTinteHex)
            ? editingItem.aguaTinteHex.trim()
            : undefined,
        texturaTipo: editingItem.texturaTipo || getDefaultTexturaForFamilia(familia, activeTab),
        fabricante: (editingItem.fabricante || '').trim() || undefined,
        serie: (editingItem.serie || '').trim() || undefined,
        urlFabricante: (editingItem.urlFabricante || '').trim() || undefined,
        ...(activeTab === 'recubrimiento'
          ? { precioM2: precioDirecto, unidad: 'm2', unidadMedida: 'm²' }
          : { precioML: precioDirecto, unidad: 'ml', unidadMedida: 'ml' }),
      };

      if (activeTab === 'recubrimiento') await saveRecubrimiento(dataToSave);
      else await saveCoronacion(dataToSave);

      setIsModalOpen(false);
      setFeedback({
        type: 'success',
        text: `Acabado "${editingItem.nombre}" guardado correctamente.`,
      });
      await loadAllData();
    } catch (e: any) {
      console.error(e);
      alert('Error al guardar: ' + (e?.message || 'Consulta la consola.'));
    } finally {
      setSaving(false);
    }
  };

  // --- DATA MASTER MANAGEMENT ---

  const openDataModal = (type: 'pricing' | 'material', data?: any) => {
    setDataModalType(type);
    if (type === 'pricing')
      setPricingForm(data || { nombre: '', precio: 0, descripcion: '', tipo: activeTab });
    else setMaterialForm(data || { nombre: '', descripcion: '', tipo: activeTab });
    setIsDataModalOpen(true);
  };

  const handleSaveDataMaster = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (dataModalType === 'pricing') {
        await savePricingCategory({ ...pricingForm, tipo: activeTab } as PricingCategory);
      } else {
        await saveMaterialType({ ...materialForm, tipo: activeTab } as MaterialType);
      }
      setIsDataModalOpen(false);
      loadAllData();
    } catch (e) {
      alert('Error guardando dato maestro');
    }
  };

  const handleDeleteDataMaster = async (type: 'pricing' | 'material', id: string) => {
    if (!window.confirm('¿Eliminar?')) return;
    if (type === 'pricing') await deletePricingCategory(id, activeTab);
    else await deleteMaterialType(id, activeTab);
    loadAllData();
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setLocalImages(prev => [
        ...prev,
        { file, url: URL.createObjectURL(file), tipo: 'foto', principal: prev.length === 0 },
      ]);
    }
  };

  const filteredItems = useMemo(() => {
    return items
      .filter((item: any) => {
        const fam = normalizeFamiliaKey(item.familia || item.material || item.nombre, activeTab);
        const gama = normalizeGama(item.gama || item.categoria || item.calidad);
        const okFam = filterFamilia === 'todas' || fam === filterFamilia;
        const okGama = filterGama === 'todas' || gama === filterGama;
        return okFam && okGama;
      })
      .sort((a: any, b: any) => {
        const ordA = typeof a.ordenVisualizacion === 'number' ? a.ordenVisualizacion : 999;
        const ordB = typeof b.ordenVisualizacion === 'number' ? b.ordenVisualizacion : 999;
        return ordA - ordB || String(a.nombre || '').localeCompare(String(b.nombre || ''));
      });
  }, [items, activeTab, filterFamilia, filterGama]);

  const unitLabel = activeTab === 'recubrimiento' ? '€/m²' : '€/ml';

  return (
    <div className="max-w-6xl mx-auto min-h-screen pb-12">
      <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
        <h1 className="text-2xl font-bold text-navy flex items-center gap-2">
          {activeTab === 'recubrimiento' ? (
            <Layers className="text-cyan" />
          ) : (
            <Shield className="text-cyan" />
          )}
          Gestión de {activeTab === 'recubrimiento' ? 'Recubrimientos' : 'Coronaciones'}
        </h1>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSyncCatalogBase}
            disabled={seeding}
            className="text-xs font-semibold bg-emerald-600 text-white px-3.5 py-2 rounded-lg flex items-center gap-1.5 hover:bg-emerald-700 shadow-sm disabled:opacity-60"
          >
            {seeding ? <Loader2 className="animate-spin" size={14} /> : <Database size={14} />}
            Cargar / Restaurar catálogo base (59 acabados)
          </button>

          <div className="flex bg-white rounded-lg shadow-sm p-1">
            <button
              type="button"
              onClick={() => {
                setActiveTab('recubrimiento');
                setActiveSubTab('listado');
              }}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === 'recubrimiento' ? 'bg-navy text-white' : 'text-gray-600 hover:bg-gray-50'}`}
            >
              Recubrimientos
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('coronacion');
                setActiveSubTab('listado');
              }}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === 'coronacion' ? 'bg-navy text-white' : 'text-gray-600 hover:bg-gray-50'}`}
            >
              Coronaciones
            </button>
          </div>
        </div>
      </div>

      {feedback && (
        <div
          className={`mb-4 p-3.5 rounded-xl border text-sm flex items-center justify-between gap-3 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 size={18} className="shrink-0" />
            <span className="font-medium">{feedback.text}</span>
          </div>
          <button type="button" onClick={() => setFeedback(null)} className="opacity-70 hover:opacity-100">
            <X size={16} />
          </button>
        </div>
      )}

      <div className="mb-6 border-b border-gray-200">
        <nav className="flex gap-6">
          <button
            type="button"
            onClick={() => setActiveSubTab('listado')}
            className={`pb-3 text-sm font-bold border-b-2 ${activeSubTab === 'listado' ? 'border-cyan text-navy' : 'border-transparent text-gray-500'}`}
          >
            Listado ({items.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('categorias')}
            className={`pb-3 text-sm font-bold border-b-2 ${activeSubTab === 'categorias' ? 'border-cyan text-navy' : 'border-transparent text-gray-500'}`}
          >
            Gamas de Precio
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('materiales')}
            className={`pb-3 text-sm font-bold border-b-2 ${activeSubTab === 'materiales' ? 'border-cyan text-navy' : 'border-transparent text-gray-500'}`}
          >
            Familias / Materiales
          </button>
        </nav>
      </div>

      <div className="bg-white rounded-xl shadow-soft p-6">
        {loading ? (
          <div className="py-20 text-center">
            <Loader2 className="animate-spin mx-auto" />
          </div>
        ) : (
          <>
            {/* --- LISTADO TAB --- */}
            {activeSubTab === 'listado' && (
              <div className="space-y-4">
                {/* Panel rápido de actualización de precio por gama */}
                <form
                  onSubmit={handleBulkPriceUpdate}
                  className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-wrap items-end justify-between gap-3"
                >
                  <div className="flex flex-wrap items-end gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                        <Tag size={12} className="inline mr-1" />
                        Actualizar precio a toda una gama
                      </label>
                      <select
                        value={bulkFamilia}
                        onChange={e => {
                          const fam = e.target.value;
                          setBulkFamilia(fam);
                          if (fam !== 'todas') {
                            setBulkPrecio(String(getBasePriceForFamiliaGama(fam, bulkGama, activeTab)));
                          }
                        }}
                        className="p-2 border rounded-lg text-sm bg-white"
                      >
                        <option value="todas">Todas las familias</option>
                        {familiaOptions.map(f => (
                          <option key={f.id} value={f.id}>
                            {f.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                        Gama
                      </label>
                      <select
                        value={bulkGama}
                        onChange={e => {
                          const g = e.target.value as GamaAcabado;
                          setBulkGama(g);
                          if (bulkFamilia !== 'todas') {
                            setBulkPrecio(String(getBasePriceForFamiliaGama(bulkFamilia, g, activeTab)));
                          }
                        }}
                        className="p-2 border rounded-lg text-sm bg-white"
                      >
                        {GAMAS_ACABADOS_ORDER.map(g => (
                          <option key={g} value={g}>
                            {g}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                        Nuevo precio ({unitLabel})
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        min="1"
                        value={bulkPrecio}
                        onChange={e => setBulkPrecio(e.target.value)}
                        className="w-28 p-2 border rounded-lg text-sm font-mono font-bold bg-white"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={bulkSaving}
                      className="px-4 py-2 bg-navy text-white text-sm font-semibold rounded-lg hover:bg-[#152e4d] disabled:opacity-50 flex items-center gap-1.5"
                    >
                      {bulkSaving && <Loader2 size={14} className="animate-spin" />}
                      Aplicar a toda la gama
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleAddNewItem}
                    className="bg-cyan text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-[#138496] font-semibold text-sm"
                  >
                    <Plus size={18} /> Añadir{' '}
                    {activeTab === 'recubrimiento' ? 'Recubrimiento' : 'Coronación'}
                  </button>
                </form>

                {/* Filtros de tabla */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-slate-500 uppercase">Filtrar:</span>
                    <select
                      value={filterFamilia}
                      onChange={e => setFilterFamilia(e.target.value)}
                      className="p-1.5 border rounded-lg text-xs font-medium bg-white"
                    >
                      <option value="todas">Todas las familias</option>
                      {familiaOptions.map(f => (
                        <option key={f.id} value={f.id}>
                          {f.label}
                        </option>
                      ))}
                    </select>

                    <div className="flex items-center gap-1">
                      {(['todas', ...GAMAS_ACABADOS_ORDER] as const).map(g => (
                        <button
                          key={g}
                          type="button"
                          onClick={() => setFilterGama(g)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-semibold border ${
                            filterGama === g
                              ? 'bg-navy text-white border-navy'
                              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          {g === 'todas' ? 'Todas' : g}
                        </button>
                      ))}
                    </div>
                  </div>
                  <span className="text-xs text-slate-500">
                    Mostrando <strong>{filteredItems.length}</strong> de {items.length} acabados
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-gray-50 text-gray-500 uppercase text-xs">
                      <tr>
                        <th className="p-3 text-center w-16">Estado</th>
                        <th className="p-3 w-28">Color 3D</th>
                        <th className="p-3">Gama</th>
                        <th className="p-3">Familia</th>
                        <th className="p-3">Modelo / Fabricante</th>
                        <th className="p-3 text-right">Precio ({unitLabel})</th>
                        <th className="p-3 text-right">Acción</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {filteredItems.map((item: any) => {
                        const gama = normalizeGama(item.gama || item.categoria || item.calidad);
                        const familiaKey = normalizeFamiliaKey(
                          item.familia || item.material || item.nombre,
                          activeTab
                        );
                        const familiaLabel = getFamiliaLabel(familiaKey, activeTab);
                        const precioMostrar = pickPositivePrice(
                          activeTab === 'recubrimiento' ? item.precioM2 : item.precioML,
                          item.precio,
                          item.precioBase
                        );
                        const hasColor = isValidHexColor(item.colorHex);

                        return (
                          <tr key={item.id} className="hover:bg-gray-50">
                            <td className="p-3 text-center">
                              <ToggleSwitch
                                checked={item.visible !== false}
                                onChange={val => handleToggleVisibility(item, val)}
                                size="sm"
                              />
                            </td>
                            <td className="p-3">
                              <div className="flex items-center gap-2">
                                {item.imagenes?.[0]?.url ? (
                                  <img
                                    src={item.imagenes[0].url}
                                    alt={item.nombre}
                                    className="w-10 h-10 rounded object-cover border"
                                  />
                                ) : (
                                  <div
                                    className="w-10 h-10 rounded-lg border border-black/15 shadow-xs relative overflow-hidden shrink-0"
                                    style={{
                                      background: hasColor
                                        ? isValidHexColor(item.colorSecundarioHex)
                                          ? `linear-gradient(135deg, ${item.colorHex} 55%, ${item.colorSecundarioHex} 100%)`
                                          : item.colorHex
                                        : '#e2e8f0',
                                    }}
                                  >
                                    {isValidHexColor(item.aguaTinteHex) && (
                                      <span
                                        className="absolute bottom-0.5 right-0.5 w-3 h-3 rounded-full border border-white"
                                        style={{ backgroundColor: item.aguaTinteHex }}
                                        title={`Agua: ${item.aguaTinteHex}`}
                                      />
                                    )}
                                  </div>
                                )}
                                <span className="text-[11px] font-mono text-slate-500">
                                  {hasColor ? item.colorHex : '-'}
                                </span>
                              </div>
                            </td>
                            <td className="p-3">
                              <span
                                className={`px-2 py-0.5 rounded text-xs font-bold ${GAMA_BADGE[gama]}`}
                              >
                                {gama}
                              </span>
                            </td>
                            <td className="p-3 font-medium text-slate-700">{familiaLabel}</td>
                            <td className="p-3">
                              <div className="font-bold text-navy">{item.nombre}</div>
                              {(item.fabricante || item.serie) && (
                                <div className="text-xs text-slate-500 flex items-center gap-1.5">
                                  <span>
                                    {[item.fabricante, item.serie].filter(Boolean).join(' · ')}
                                  </span>
                                  {item.urlFabricante && (
                                    <a
                                      href={item.urlFabricante}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="text-sky-600 hover:text-sky-800"
                                    >
                                      <ExternalLink size={11} />
                                    </a>
                                  )}
                                </div>
                              )}
                            </td>
                            <td className="p-3 text-right font-mono font-bold text-green-700">
                              {precioMostrar.toFixed(2)} €
                            </td>
                            <td className="p-3 text-right">
                              <div className="flex justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleEditItem(item)}
                                  className="p-2 bg-blue-50 text-blue-600 rounded hover:bg-blue-100"
                                  title="Editar acabado"
                                >
                                  <Edit size={16} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteItem(item.id)}
                                  className="p-2 bg-red-50 text-red-600 rounded hover:bg-red-100"
                                  title="Eliminar acabado"
                                >
                                  <Trash2 size={16} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                      {filteredItems.length === 0 && (
                        <tr>
                          <td colSpan={7} className="text-center py-8 text-gray-400">
                            No hay acabados registrados con este filtro. Pulsa &ldquo;Cargar /
                            Restaurar catálogo base (59 acabados)&rdquo; arriba.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* --- CATEGORIAS TAB --- */}
            {activeSubTab === 'categorias' && (
              <>
                <div className="flex justify-between items-center mb-4">
                  <h3 className="font-bold text-navy">Gamas de Precio ({activeTab})</h3>
                  <button
                    type="button"
                    onClick={() => openDataModal('pricing')}
                    className="bg-navy text-white px-4 py-2 rounded text-sm flex items-center gap-2"
                  >
                    <Plus size={16} /> Nueva Gama
                  </button>
                </div>
                <table className="w-full text-left text-sm border rounded-lg overflow-hidden">
                  <thead className="bg-gray-100 text-gray-600 uppercase text-xs">
                    <tr>
                      <th className="p-3">Nombre</th>
                      <th className="p-3">Precio Ref ({unitLabel})</th>
                      <th className="p-3">Descripción</th>
                      <th className="p-3 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {pricingCategories.map(cat => (
                      <tr key={cat.id} className="hover:bg-gray-50">
                        <td className="p-3 font-bold">{cat.nombre}</td>
                        <td className="p-3 font-mono text-green-600 font-bold">{cat.precio} €</td>
                        <td className="p-3 text-gray-500">{cat.descripcion}</td>
                        <td className="p-3 text-right flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => openDataModal('pricing', cat)}
                            className="text-blue-600 hover:underline"
                          >
                            <Edit size={16} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteDataMaster('pricing', cat.id!)}
                            className="text-red-600 hover:underline"
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                    {pricingCategories.length === 0 && (
                      <tr>
                        <td colSpan={4} className="p-4 text-center text-gray-400">
                          Lista vacía. Pulsa &ldquo;Cargar / Restaurar catálogo base&rdquo; arriba.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </>
            )}

            {/* --- MATERIALES TAB --- */}
            {activeSubTab === 'materiales' && (
              <>
                <div className="flex justify-between items-center mb-4">
                  <h3 className="font-bold text-navy">Familias de Material ({activeTab})</h3>
                  <button
                    type="button"
                    onClick={() => openDataModal('material')}
                    className="bg-navy text-white px-4 py-2 rounded text-sm flex items-center gap-2"
                  >
                    <Plus size={16} /> Nueva Familia
                  </button>
                </div>
                <table className="w-full text-left text-sm border rounded-lg overflow-hidden">
                  <thead className="bg-gray-100 text-gray-600 uppercase text-xs">
                    <tr>
                      <th className="p-3">Nombre</th>
                      <th className="p-3">Descripción</th>
                      <th className="p-3 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {materialTypes.map(mat => (
                      <tr key={mat.id} className="hover:bg-gray-50">
                        <td className="p-3 font-bold">{mat.nombre}</td>
                        <td className="p-3 text-gray-500">{mat.descripcion}</td>
                        <td className="p-3 text-right flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => openDataModal('material', mat)}
                            className="text-blue-600 hover:underline"
                          >
                            <Edit size={16} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteDataMaster('material', mat.id!)}
                            className="text-red-600 hover:underline"
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                    {materialTypes.length === 0 && (
                      <tr>
                        <td colSpan={3} className="p-4 text-center text-gray-400">
                          Lista vacía. Pulsa &ldquo;Cargar / Restaurar catálogo base&rdquo; arriba.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </>
            )}
          </>
        )}
      </div>

      {/* MAIN ITEM MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-2xl rounded-xl shadow-xl flex flex-col max-h-[90vh]">
            <div className="bg-navy text-white p-4 rounded-t-xl flex justify-between items-center">
              <h3 className="font-bold flex items-center gap-2">
                <Palette size={18} />
                {editingItem.id ? 'Editar' : 'Añadir'}{' '}
                {activeTab === 'recubrimiento' ? 'Recubrimiento' : 'Coronación'}
              </h3>
              <button type="button" onClick={() => setIsModalOpen(false)}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSaveItem} className="p-6 overflow-y-auto flex-1 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-sm font-bold mb-1">Nombre del modelo</label>
                  <input
                    required
                    value={editingItem.nombre || ''}
                    onChange={e => setEditingItem({ ...editingItem, nombre: e.target.value })}
                    className="w-full p-2 border rounded"
                    placeholder="Ej. Arena Playa, Verde Bali Piedra..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold mb-1">Familia</label>
                  <select
                    required
                    value={editingItem.familia || ''}
                    onChange={e => {
                      const fam = e.target.value;
                      setEditingItem({
                        ...editingItem,
                        familia: fam,
                        material: getFamiliaLabel(fam, activeTab),
                        texturaTipo: getDefaultTexturaForFamilia(fam, activeTab),
                      });
                    }}
                    className="w-full p-2 border rounded"
                  >
                    {familiaOptions.map(f => (
                      <option key={f.id} value={f.id}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-bold mb-1">Gama</label>
                  <select
                    required
                    value={editingItem.gama || 'Básico'}
                    onChange={e => {
                      const g = e.target.value as GamaAcabado;
                      setEditingItem({
                        ...editingItem,
                        gama: g,
                        categoria: g,
                        calidad: g,
                      });
                    }}
                    className="w-full p-2 border rounded"
                  >
                    {GAMAS_ACABADOS_ORDER.map(g => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-bold mb-1">Precio ({unitLabel})</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0.5"
                    required
                    value={editingItem.precio ?? 0}
                    onChange={e =>
                      setEditingItem({
                        ...editingItem,
                        precio: parseFloat(e.target.value) || 0,
                      })
                    }
                    className="w-full p-2 border rounded font-mono font-bold text-emerald-700"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold mb-1">Textura PBR 3D</label>
                  <select
                    value={editingItem.texturaTipo || 'gresite'}
                    onChange={e => setEditingItem({ ...editingItem, texturaTipo: e.target.value })}
                    className="w-full p-2 border rounded"
                  >
                    {activeTab === 'recubrimiento' ? (
                      <>
                        <option value="gresite">Gresite (teselas + junta)</option>
                        <option value="liner">Liner / Lámina Armada</option>
                        <option value="microcemento">Microcemento Mineral</option>
                        <option value="porcelanico">Porcelánico Gran Formato</option>
                      </>
                    ) : (
                      <>
                        <option value="composite">Composite (lamas)</option>
                        <option value="hormigon">Hormigón Prefabricado</option>
                        <option value="madera">Madera Exterior</option>
                        <option value="piedra">Piedra Natural</option>
                      </>
                    )}
                  </select>
                </div>

                {/* Colores reales para Visor 3D */}
                <div className="md:col-span-2 bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-navy uppercase flex items-center gap-1.5">
                      <Palette size={14} className="text-cyan" />
                      Colores reales para Visor 3D
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Se renderizan proceduralmente sin errores CORS
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Color principal (colorHex)
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={isValidHexColor(editingItem.colorHex) ? editingItem.colorHex : '#1D8FE1'}
                          onChange={e =>
                            setEditingItem({ ...editingItem, colorHex: e.target.value })
                          }
                          className="w-10 h-9 p-0.5 border rounded cursor-pointer"
                        />
                        <input
                          type="text"
                          value={editingItem.colorHex || ''}
                          onChange={e =>
                            setEditingItem({ ...editingItem, colorHex: e.target.value })
                          }
                          placeholder="#1D8FE1"
                          className="flex-1 p-2 border rounded font-mono text-xs"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Color secundario (opcional)
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={
                            isValidHexColor(editingItem.colorSecundarioHex)
                              ? editingItem.colorSecundarioHex
                              : isValidHexColor(editingItem.colorHex)
                                ? editingItem.colorHex
                                : '#34A4F0'
                          }
                          onChange={e =>
                            setEditingItem({ ...editingItem, colorSecundarioHex: e.target.value })
                          }
                          className="w-10 h-9 p-0.5 border rounded cursor-pointer"
                        />
                        <input
                          type="text"
                          value={editingItem.colorSecundarioHex || ''}
                          onChange={e =>
                            setEditingItem({ ...editingItem, colorSecundarioHex: e.target.value })
                          }
                          placeholder="#34A4F0"
                          className="flex-1 p-2 border rounded font-mono text-xs"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Color junta / veta (opcional)
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={
                            isValidHexColor(editingItem.colorJuntaHex)
                              ? editingItem.colorJuntaHex
                              : '#DDEAF5'
                          }
                          onChange={e =>
                            setEditingItem({ ...editingItem, colorJuntaHex: e.target.value })
                          }
                          className="w-10 h-9 p-0.5 border rounded cursor-pointer"
                        />
                        <input
                          type="text"
                          value={editingItem.colorJuntaHex || ''}
                          onChange={e =>
                            setEditingItem({ ...editingItem, colorJuntaHex: e.target.value })
                          }
                          placeholder="#DDEAF5"
                          className="flex-1 p-2 border rounded font-mono text-xs"
                        />
                      </div>
                    </div>

                    {activeTab === 'recubrimiento' && (
                      <div>
                        <label className="block text-xs font-semibold mb-1 flex items-center gap-1">
                          <Droplets size={12} className="text-cyan" />
                          Tinte del agua 3D (aguaTinteHex)
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={
                              isValidHexColor(editingItem.aguaTinteHex)
                                ? editingItem.aguaTinteHex
                                : '#189AD3'
                            }
                            onChange={e =>
                              setEditingItem({ ...editingItem, aguaTinteHex: e.target.value })
                            }
                            className="w-10 h-9 p-0.5 border rounded cursor-pointer"
                          />
                          <input
                            type="text"
                            value={editingItem.aguaTinteHex || ''}
                            onChange={e =>
                              setEditingItem({ ...editingItem, aguaTinteHex: e.target.value })
                            }
                            placeholder="#189AD3"
                            className="flex-1 p-2 border rounded font-mono text-xs"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-bold mb-1">Fabricante</label>
                  <input
                    value={editingItem.fabricante || ''}
                    onChange={e => setEditingItem({ ...editingItem, fabricante: e.target.value })}
                    placeholder="Ej. Hisbalit, Ezarri, Rosa Gres..."
                    className="w-full p-2 border rounded"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold mb-1">Serie</label>
                  <input
                    value={editingItem.serie || ''}
                    onChange={e => setEditingItem({ ...editingItem, serie: e.target.value })}
                    placeholder="Ej. Unicolor, Zen, Touch 3D..."
                    className="w-full p-2 border rounded"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-bold mb-1">URL de referencia fabricante</label>
                  <input
                    type="url"
                    value={editingItem.urlFabricante || ''}
                    onChange={e =>
                      setEditingItem({ ...editingItem, urlFabricante: e.target.value })
                    }
                    placeholder="https://..."
                    className="w-full p-2 border rounded text-xs"
                  />
                </div>

                {activeTab === 'recubrimiento' ? (
                  <>
                    <div>
                      <label className="block text-sm font-bold mb-1">Tipo Superficie</label>
                      <select
                        value={editingItem.tipoSuperficie || 'superficie_mojada'}
                        onChange={e =>
                          setEditingItem({ ...editingItem, tipoSuperficie: e.target.value })
                        }
                        className="w-full p-2 border rounded"
                      >
                        <option value="superficie_mojada">Mojada</option>
                        <option value="playa">Playa</option>
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-2 bg-gray-50 p-2.5 rounded">
                      <div>
                        <label className="text-xs font-bold">Ancho (cm)</label>
                        <input
                          type="number"
                          value={editingItem.ancho ?? 0}
                          onChange={e =>
                            setEditingItem({
                              ...editingItem,
                              ancho: parseFloat(e.target.value) || 0,
                            })
                          }
                          className="w-full p-1.5 border rounded"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold">Largo (cm)</label>
                        <input
                          type="number"
                          value={editingItem.largo ?? 0}
                          onChange={e =>
                            setEditingItem({
                              ...editingItem,
                              largo: parseFloat(e.target.value) || 0,
                            })
                          }
                          className="w-full p-1.5 border rounded"
                        />
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="md:col-span-2 grid grid-cols-3 gap-4 bg-gray-50 p-3 rounded">
                    <div>
                      <label className="text-xs font-bold">Largo (cm)</label>
                      <input
                        type="number"
                        value={editingItem.largo ?? 0}
                        onChange={e =>
                          setEditingItem({
                            ...editingItem,
                            largo: parseFloat(e.target.value) || 0,
                          })
                        }
                        className="w-full p-2 border rounded"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold">Ancho (cm)</label>
                      <input
                        type="number"
                        value={editingItem.ancho ?? 0}
                        onChange={e =>
                          setEditingItem({
                            ...editingItem,
                            ancho: parseFloat(e.target.value) || 0,
                          })
                        }
                        className="w-full p-2 border rounded"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold">Grueso (cm)</label>
                      <input
                        type="number"
                        value={editingItem.grosor ?? 0}
                        onChange={e =>
                          setEditingItem({
                            ...editingItem,
                            grosor: parseFloat(e.target.value) || 0,
                          })
                        }
                        className="w-full p-2 border rounded"
                      />
                    </div>
                  </div>
                )}

                <div className="flex items-center mt-2">
                  <input
                    type="checkbox"
                    checked={editingItem.visible !== false}
                    onChange={e => setEditingItem({ ...editingItem, visible: e.target.checked })}
                    className="w-5 h-5 rounded"
                  />
                  <label className="ml-2 font-bold text-sm">Visible en Catálogo</label>
                </div>
              </div>

              <div className="border-t pt-4">
                <label className="block text-sm font-bold mb-2">
                  Imágenes opcionales (si no subes foto, el visor usa los colores 3D)
                </label>
                <div className="flex flex-wrap gap-4">
                  {localImages.map((img, i) => (
                    <div key={i} className="w-20 h-20 relative border rounded overflow-hidden">
                      <img src={img.url} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setLocalImages(prev => prev.filter((_, idx) => idx !== i))}
                        className="absolute top-0 right-0 bg-red-500 text-white p-0.5"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  ))}
                  <label className="w-20 h-20 border-2 border-dashed border-gray-300 rounded flex items-center justify-center cursor-pointer hover:bg-gray-50">
                    <Plus className="text-gray-400" />
                    <input
                      type="file"
                      className="hidden"
                      onChange={handleFileSelect}
                      accept="image/*"
                    />
                  </label>
                </div>
              </div>

              <div className="p-4 border-t bg-gray-50 -mx-6 -mb-6 rounded-b-xl flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded hover:bg-gray-200"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 bg-navy text-white rounded flex items-center gap-2 disabled:opacity-50"
                >
                  {saving ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />}{' '}
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DATA MASTER MODAL */}
      {isDataModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-xl shadow-xl p-6">
            <h3 className="font-bold text-navy mb-4">
              {dataModalType === 'pricing' ? 'Gama de Precios' : 'Familia de Material'}
            </h3>
            <form onSubmit={handleSaveDataMaster} className="space-y-4">
              <div>
                <label className="block text-sm font-bold mb-1">Nombre</label>
                <input
                  required
                  value={dataModalType === 'pricing' ? pricingForm.nombre || '' : materialForm.nombre || ''}
                  onChange={e =>
                    dataModalType === 'pricing'
                      ? setPricingForm({ ...pricingForm, nombre: e.target.value })
                      : setMaterialForm({ ...materialForm, nombre: e.target.value })
                  }
                  className="w-full p-2 border rounded"
                />
              </div>
              {dataModalType === 'pricing' && (
                <div>
                  <label className="block text-sm font-bold mb-1">Precio Base ({unitLabel})</label>
                  <input
                    type="number"
                    required
                    value={pricingForm.precio ?? 0}
                    onChange={e =>
                      setPricingForm({ ...pricingForm, precio: parseFloat(e.target.value) || 0 })
                    }
                    className="w-full p-2 border rounded"
                  />
                </div>
              )}
              <div>
                <label className="block text-sm font-bold mb-1">Descripción</label>
                <input
                  value={
                    dataModalType === 'pricing'
                      ? pricingForm.descripcion || ''
                      : materialForm.descripcion || ''
                  }
                  onChange={e =>
                    dataModalType === 'pricing'
                      ? setPricingForm({ ...pricingForm, descripcion: e.target.value })
                      : setMaterialForm({ ...materialForm, descripcion: e.target.value })
                  }
                  className="w-full p-2 border rounded"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsDataModalOpen(false)}
                  className="px-4 py-2 rounded hover:bg-gray-100"
                >
                  Cancelar
                </button>
                <button type="submit" className="bg-navy text-white px-4 py-2 rounded">
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default MaterialManager;
