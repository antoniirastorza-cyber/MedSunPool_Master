import {
  ACABADOS_CATALOGO_BASE,
  CORONACIONES_CATALOGO_BASE,
  CORONACION_FAMILIAS_META,
  GAMAS_ACABADOS_ORDER,
  RECUBRIMIENTOS_CATALOGO_BASE,
  RECUBRIMIENTO_FAMILIAS_META,
} from '../../../../data/acabadosCatalogoBase';
import {
  buildIsolatedAcabadoSelection,
  FamilyPreferencesSnapshot,
  formatFormatoPiezaLabel,
  getDefaultCoronacionConfig,
  getDefaultRecubrimientoFormato,
  groupAcabadosByFamily,
  HEX_COLOR_REGEX,
  normalizeAcabadosCatalog,
  pickPositivePrice,
  PORCELANICO_FORMATOS_CM,
  toPresupuestoMaterial,
} from '../../../../utils/acabadosHelpers';
import {
  computeTileRepeatMetrics,
  resolveCoatingMaterialDescriptor,
  resolveCopingMaterialDescriptor,
} from '../pool3DMaterials';
import { calcularDesglosePresupuesto } from '../presupuestoCalculator';

describe('Catálogo Maestro de Acabados (59 modelos, 3 gamas) y Colores 3D', () => {
  test('contiene exactamente 59 modelos únicos (34 recubrimientos + 25 coronaciones) con 3 gamas por familia y precios válidos', () => {
    expect(RECUBRIMIENTOS_CATALOGO_BASE).toHaveLength(34);
    expect(CORONACIONES_CATALOGO_BASE).toHaveLength(25);
    expect(ACABADOS_CATALOGO_BASE).toHaveLength(59);

    const ids = new Set(ACABADOS_CATALOGO_BASE.map(i => i.id));
    expect(ids.size).toBe(59);

    for (const item of ACABADOS_CATALOGO_BASE) {
      expect(item.precio).toBeGreaterThan(0);
      expect(HEX_COLOR_REGEX.test(item.colorHex)).toBe(true);
      expect(HEX_COLOR_REGEX.test(item.colorSecundarioHex)).toBe(true);
      expect(HEX_COLOR_REGEX.test(item.colorJuntaHex)).toBe(true);
      expect(item.urlFabricante).toMatch(/^https?:\/\//);
      expect(GAMAS_ACABADOS_ORDER).toContain(item.gama);
      if (item.tipo === 'recubrimiento') {
        expect(item.unidad).toBe('m2');
        expect(HEX_COLOR_REGEX.test(item.aguaTinteHex || '')).toBe(true);
      } else {
        expect(item.unidad).toBe('ml');
      }
    }

    // Verificar que las 4 familias de recubrimiento y las 4 de coronación cubren las 3 gamas
    for (const fam of RECUBRIMIENTO_FAMILIAS_META) {
      const items = RECUBRIMIENTOS_CATALOGO_BASE.filter(i => i.familia === fam.id);
      expect(items.length).toBeGreaterThanOrEqual(8);
      for (const g of GAMAS_ACABADOS_ORDER) {
        expect(items.some(i => i.gama === g)).toBe(true);
      }
    }

    for (const fam of CORONACION_FAMILIAS_META) {
      const items = CORONACIONES_CATALOGO_BASE.filter(i => i.familia === fam.id);
      expect(items.length).toBeGreaterThanOrEqual(6);
      for (const g of GAMAS_ACABADOS_ORDER) {
        expect(items.some(i => i.gama === g)).toBe(true);
      }
    }
  });

  test('normalizeAcabadosCatalog filtra ceros y placeholders de 10 € sin borrar acabados personalizados válidos', () => {
    const mockFirestoreDocs = [
      { id: 'legacy_zero', nombre: 'Gresite', precio: 0, precioM2: 0, visible: true },
      { id: 'legacy_10', nombre: 'Liner', precio: 10, visible: true },
      {
        id: 'custom_admin_1',
        nombre: 'Gresite Personalizado Turquesa',
        familia: 'gresite',
        gama: 'Extra',
        precio: 94,
        precioM2: 94,
        colorHex: '#00A8A8',
        visible: true,
      },
    ];

    const normalized = normalizeAcabadosCatalog(mockFirestoreDocs, 'recubrimiento');
    expect(normalized.some(i => i.id === 'legacy_zero')).toBe(false);
    expect(normalized.some(i => i.id === 'legacy_10')).toBe(false);
    expect(normalized.some(i => i.id === 'custom_admin_1')).toBe(true);
    expect(normalized.every(i => i.precio > 0)).toBe(true);

    const groups = groupAcabadosByFamily(normalized, 'recubrimiento');
    expect(groups.map(g => g.familia)).toEqual(['gresite', 'liner', 'microcemento', 'porcelanico']);
    expect(groups.find(g => g.familia === 'gresite')?.minPrice).toBe(45);
    expect(groups.find(g => g.familia === 'liner')?.minPrice).toBe(38);
    expect(groups.find(g => g.familia === 'microcemento')?.minPrice).toBe(68);
    expect(groups.find(g => g.familia === 'porcelanico')?.minPrice).toBe(65);
  });

  test('pickPositivePrice ignora 0 y prioriza el primer precio positivo válido', () => {
    expect(pickPositivePrice(0, 45, 10)).toBe(45);
    expect(pickPositivePrice(undefined, '62.5', 0)).toBe(62.5);
    expect(pickPositivePrice(0, null, -5)).toBe(0);
  });

  test('resolveCoatingMaterialDescriptor aplica colorHex, colorSecundarioHex, colorJuntaHex, aguaTinteHex y texturaTipo reales', () => {
    const arenaItem = RECUBRIMIENTOS_CATALOGO_BASE.find(i => i.id === 'rec_gresite_arena_playa')!;
    const baliItem = RECUBRIMIENTOS_CATALOGO_BASE.find(i => i.id === 'rec_gresite_verde_bali')!;
    const antracitaItem = RECUBRIMIENTOS_CATALOGO_BASE.find(i => i.id === 'rec_gresite_antracita')!;

    const arenaMat = toPresupuestoMaterial({
      ...arenaItem,
      orden: arenaItem.orden,
    });
    const baliMat = toPresupuestoMaterial({
      ...baliItem,
      orden: baliItem.orden,
    });
    const antracitaMat = toPresupuestoMaterial({
      ...antracitaItem,
      orden: antracitaItem.orden,
    });

    const descArena = resolveCoatingMaterialDescriptor({ recubrimiento: arenaMat });
    expect(descArena.pattern).toBe('gresite');
    expect(descArena.baseColor).toBe('#dfc9a6');
    expect(descArena.accentColor).toBe('#cbb18b');
    expect(descArena.groutColor).toBe('#ede2d0');
    expect(descArena.waterTint).toBe('#2ac4b3');

    const descBali = resolveCoatingMaterialDescriptor({ recubrimiento: baliMat });
    expect(descBali.pattern).toBe('gresite');
    expect(descBali.baseColor).toBe('#2f6f62');
    expect(descBali.waterTint).toBe('#1e7a6a');

    const descAntracita = resolveCoatingMaterialDescriptor({ recubrimiento: antracitaMat });
    expect(descAntracita.baseColor).toBe('#2e343b');
    expect(descAntracita.waterTint).toBe('#1e4d6b');
  });

  test('resolveCopingMaterialDescriptor aplica colorHex, colorSecundarioHex, colorJuntaHex y texturaTipo reales para coronaciones', () => {
    const ipeItem = CORONACIONES_CATALOGO_BASE.find(i => i.id === 'cor_mad_ipe')!;
    const calizaItem = CORONACIONES_CATALOGO_BASE.find(i => i.id === 'cor_pie_caliza_blanca')!;

    const descIpe = resolveCopingMaterialDescriptor({
      coronacion: toPresupuestoMaterial({ ...ipeItem, orden: ipeItem.orden }),
    });
    expect(descIpe.pattern).toBe('madera');
    expect(descIpe.baseColor).toBe('#6b442a');
    expect(descIpe.accentColor).toBe('#57351f');
    expect(descIpe.groutColor).toBe('#3b2313');

    const descCaliza = resolveCopingMaterialDescriptor({
      coronacion: toPresupuestoMaterial({ ...calizaItem, orden: calizaItem.orden }),
    });
    expect(descCaliza.pattern).toBe('piedra');
    expect(descCaliza.baseColor).toBe('#e6e2d8');
    expect(descCaliza.groutColor).toBe('#c2bcb0');
  });

  test('filtra los 8 documentos legacy genéricos aunque tengan precio saneado (45€/48€) sin contaminar las 8 familias', () => {
    const recConLegacySaneados = [
      ...RECUBRIMIENTOS_CATALOGO_BASE,
      { id: 'old_rec_1', nombre: 'Gresite', material: 'recubrimiento', precio: 45, precioM2: 45, visible: true },
      { id: 'old_rec_2', nombre: 'Liner', material: 'recubrimiento', precio: 45, precioM2: 45, visible: true },
      { id: 'old_rec_3', nombre: 'Microcemento', material: 'recubrimiento', precio: 45, precioM2: 45, visible: true },
      { id: 'old_rec_4', nombre: 'Porcelánico', material: 'recubrimiento', precio: 45, precioM2: 45, visible: true },
    ];
    const corConLegacySaneados = [
      ...CORONACIONES_CATALOGO_BASE,
      { id: 'old_cor_1', nombre: 'Composite', material: 'coronacion', precio: 48, precioML: 48, visible: true },
      { id: 'old_cor_2', nombre: 'Hormigón', material: 'coronacion', precio: 48, precioML: 48, visible: true },
      { id: 'old_cor_3', nombre: 'Madera', material: 'coronacion', precio: 48, precioML: 48, visible: true },
      { id: 'old_cor_4', nombre: 'Piedra Natural', material: 'coronacion', precio: 48, precioML: 48, visible: true },
    ];

    const recGroups = groupAcabadosByFamily(
      normalizeAcabadosCatalog(recConLegacySaneados, 'recubrimiento'),
      'recubrimiento'
    );
    const corGroups = groupAcabadosByFamily(
      normalizeAcabadosCatalog(corConLegacySaneados, 'coronacion'),
      'coronacion'
    );

    expect(recGroups.map(g => [g.familia, g.items.length])).toEqual([
      ['gresite', 9],
      ['liner', 9],
      ['microcemento', 8],
      ['porcelanico', 8],
    ]);
    expect(corGroups.map(g => [g.familia, g.items.length])).toEqual([
      ['composite', 6],
      ['hormigon', 6],
      ['madera', 6],
      ['piedra_natural', 7],
    ]);

    const gresiteNames = recGroups.find(g => g.familia === 'gresite')?.items.map(i => i.nombre) || [];
    expect(gresiteNames).not.toContain('Microcemento');
    expect(gresiteNames).not.toContain('Porcelánico');
  });

  test('computeTileRepeatMetrics y descriptores 3D escalan proporcionalmente entre 20×20 cm, 30×60 cm y 60×120 cm', () => {
    const fmt20 = PORCELANICO_FORMATOS_CM[0]; // 20x20
    const fmt30x60 = PORCELANICO_FORMATOS_CM[1]; // 30x60 (largo=60, ancho=30)
    const fmt60x120 = PORCELANICO_FORMATOS_CM[3]; // 60x120 (largo=120, ancho=60)

    const m20 = computeTileRepeatMetrics('porcelanico', fmt20);
    const m30x60 = computeTileRepeatMetrics('porcelanico', fmt30x60);
    const m60x120 = computeTileRepeatMetrics('porcelanico', fmt60x120);

    expect(m20.repeatU).toBeCloseTo(2.5, 4);
    expect(m20.repeatV).toBeCloseTo(2.5, 4);
    expect(m30x60.repeatU).toBeCloseTo(1 / 1.2, 4);
    expect(m30x60.repeatV).toBeCloseTo(1 / 0.6, 4);
    expect(m30x60.repeatV / m30x60.repeatU).toBeCloseTo(2, 4);
    expect(m60x120.repeatU).toBeCloseTo(1 / 2.4, 4);
    expect(m60x120.repeatV).toBeCloseTo(1 / 1.2, 4);
    expect(m20.repeatU / m60x120.repeatU).toBeCloseTo(6, 4);

    // Gresite 2.5x2.5 vs 5x5
    const g25 = computeTileRepeatMetrics('gresite', { largo: 2.5, ancho: 2.5 });
    const g50 = computeTileRepeatMetrics('gresite', { largo: 5, ancho: 5 });
    expect(g25.repeatU / g50.repeatU).toBeCloseTo(2, 4);

    // Coronación 50x33 vs 100x33
    const c50 = computeTileRepeatMetrics('piedra', { largo: 50, ancho: 33 });
    const c100 = computeTileRepeatMetrics('piedra', { largo: 100, ancho: 33 });
    expect(c50.repeatU).toBeCloseTo(1.0, 4);
    expect(c100.repeatU).toBeCloseTo(0.5, 4);

    const descPorc = resolveCoatingMaterialDescriptor({
      recubrimiento: {
        id: 'rec_porc_arena_travertino',
        nombre: 'Arena Travertino',
        tipo: 'porcelanico',
        precio: 88,
        colorHex: '#D6C5AA',
        formatoPiezaCm: fmt60x120,
      },
    });
    expect(descPorc.tileRepeatU).toBeCloseTo(1 / 2.4, 4);
    expect(descPorc.tileRepeatV).toBeCloseTo(1 / 1.2, 4);
    expect(formatFormatoPiezaLabel(descPorc.formatoPiezaCm)).toBe('60×120 cm');

    const descCoping = resolveCopingMaterialDescriptor({
      coronacion: {
        id: 'cor_pie_caliza_blanca',
        nombre: 'Caliza Blanca',
        tipo: 'piedra',
        precio: 52,
        colorHex: '#E6E2D8',
        formatoPiezaCm: { largo: 100, ancho: 33, etiqueta: '100×33 cm' },
      },
    });
    expect(descCoping.tileRepeatU).toBeCloseTo(0.5, 4);
  });

  test('calcularDesglosePresupuesto incluye el formato de pieza en lineasDetalle sin alterar totales', () => {
    const desglose = calcularDesglosePresupuesto({
      modo: 'piscina_completa',
      piscina: {
        tipo: 'personalizada',
        forma: 'rectangular',
        dimensiones: { largo: 8, ancho: 4, profundidadMedia: 1.5, profundidadMin: 1.2, profundidadMax: 1.8 },
        metrosCuadrados: 68,
        metrosLineales: 24,
        volumen: 48,
      },
      obraCivil: {
        tipoObra: 'reforma',
        incluirExcavacion: false,
        incluirVasoEstructura: false,
        tipoTerreno: 'normal',
      },
      recubrimiento: {
        id: 'rec_porc_arena_travertino',
        nombre: 'Arena Travertino',
        tipo: 'porcelanico',
        precio: 88,
        formatoPiezaCm: { largo: 120, ancho: 60, etiqueta: '60×120 cm' },
      },
      coronacion: {
        id: 'cor_pie_caliza_blanca',
        nombre: 'Caliza Blanca',
        tipo: 'piedra',
        precio: 52,
        formatoPiezaCm: { largo: 80, ancho: 33, etiqueta: '80×33 cm' },
      },
      playas: [],
      jacuzzis: [],
      items: [],
    });

    const recLine = desglose.lineasDetalle.find(l => l.tipo === 'RECUBRIMIENTO');
    const corLine = desglose.lineasDetalle.find(l => l.tipo === 'CORONACION');
    expect(recLine?.descripcion).toBe('Formato pieza: 60×120 cm');
    expect(corLine?.descripcion).toBe('Formato pieza: 80×33 cm');
    expect(desglose.recubrimiento).toBe(5984);
    expect(desglose.coronacion).toBe(1248);
  });

  test('aislamiento por familia: Composite → Madera → Composite, Piedra/Hormigón y Gresite → Porcelánico → Gresite sin arrastre', () => {
    // 1. Defaults puros por familia
    expect(getDefaultCoronacionConfig('composite')).toEqual({
      disposicion: 'lamas_longitudinales',
      perfil: 'recto',
      formatoPiezaCm: { largo: 100, ancho: 33, etiqueta: '100×33 cm' },
    });
    expect(getDefaultCoronacionConfig('madera')).toEqual({
      disposicion: 'lamas_longitudinales',
      perfil: 'recto',
      formatoPiezaCm: { largo: 100, ancho: 33, etiqueta: '100×33 cm' },
    });
    expect(getDefaultCoronacionConfig('hormigon')).toEqual({
      disposicion: 'losas_rectangulares',
      perfil: 'recto',
      formatoPiezaCm: { largo: 60, ancho: 33, etiqueta: '60×33 cm' },
    });
    expect(getDefaultCoronacionConfig('piedra_natural')).toEqual({
      disposicion: 'losas_rectangulares',
      perfil: 'recto',
      formatoPiezaCm: { largo: 60, ancho: 33, etiqueta: '60×33 cm' },
    });

    expect(getDefaultRecubrimientoFormato('gresite')?.etiqueta).toBe('2,5×2,5 cm');
    expect(getDefaultRecubrimientoFormato('porcelanico')?.etiqueta).toBe('60×60 cm');
    expect(getDefaultRecubrimientoFormato('liner')).toBeUndefined();
    expect(getDefaultRecubrimientoFormato('microcemento')).toBeUndefined();

    // 2. Ciclo Composite -> Madera (modificada a lamas_transversales + 60x60 + biselado) -> Composite
    const corGroups = groupAcabadosByFamily(
      normalizeAcabadosCatalog([...CORONACIONES_CATALOGO_BASE], 'coronacion'),
      'coronacion'
    );
    const compositeModel = corGroups.find(g => g.familia === 'composite')!.items[0];
    const maderaModel = corGroups.find(g => g.familia === 'madera')!.items[0];
    const piedraModel = corGroups.find(g => g.familia === 'piedra_natural')!.items[0];
    const hormigonModel = corGroups.find(g => g.familia === 'hormigon')!.items[0];

    const prefs: Record<string, FamilyPreferencesSnapshot> = {};

    const compositeInit = buildIsolatedAcabadoSelection(compositeModel, prefs['composite']);
    const compositeInitMat = toPresupuestoMaterial(compositeInit);
    const compositeInitDesc = resolveCopingMaterialDescriptor({ coronacion: compositeInitMat });

    // Usuario cambia a Madera y personaliza sus opciones en Madera
    const maderaCustom = buildIsolatedAcabadoSelection(maderaModel, {
      disposicionCoronacion: 'lamas_transversales',
      perfilCoronacion: 'biselado',
      formatoPiezaCm: { largo: 60, ancho: 60, etiqueta: '60×60 cm' },
    });
    prefs['madera'] = {
      disposicionCoronacion: maderaCustom.disposicionCoronacion,
      perfilCoronacion: maderaCustom.perfilCoronacion,
      formatoPiezaCm: maderaCustom.formatoPiezaCm,
    };
    const maderaDesc = resolveCopingMaterialDescriptor({
      coronacion: toPresupuestoMaterial(maderaCustom),
    });

    // Vuelve a Composite -> debe producir exactamente la misma disposición, formato, textura y textureKey iniciales
    const compositeReturn = buildIsolatedAcabadoSelection(compositeModel, prefs['composite']);
    const compositeReturnDesc = resolveCopingMaterialDescriptor({
      coronacion: toPresupuestoMaterial(compositeReturn),
    });

    expect(compositeReturn.disposicionCoronacion).toBe('lamas_longitudinales');
    expect(compositeReturn.perfilCoronacion).toBe('recto');
    expect(compositeReturn.formatoPiezaCm?.etiqueta).toBe('100×33 cm');
    expect(compositeReturnDesc.pattern).toBe('composite');
    expect(maderaDesc.pattern).toBe('madera');
    expect(compositeReturnDesc.textureKey).toBe(compositeInitDesc.textureKey);
    expect(compositeReturnDesc.textureKey).not.toBe(maderaDesc.textureKey);

    // 3. Piedra Natural -> Madera -> Piedra Natural y Hormigón -> Composite -> Hormigón jamás heredan lamas
    const piedra1 = buildIsolatedAcabadoSelection(piedraModel, prefs['piedra_natural']);
    expect(piedra1.disposicionCoronacion).toBe('losas_rectangulares');
    expect(piedra1.formatoPiezaCm?.etiqueta).toBe('60×33 cm');

    const piedraAfterMadera = buildIsolatedAcabadoSelection(piedraModel, prefs['piedra_natural']);
    const piedraDesc = resolveCopingMaterialDescriptor({
      coronacion: toPresupuestoMaterial(piedraAfterMadera),
    });
    expect(piedraAfterMadera.disposicionCoronacion).toBe('losas_rectangulares');
    expect(piedraAfterMadera.formatoPiezaCm?.etiqueta).toBe('60×33 cm');
    expect(piedraDesc.disposicion).toBe('losas_rectangulares');
    expect(piedraDesc.pattern).toBe('piedra');

    const hormigonAfterComposite = buildIsolatedAcabadoSelection(hormigonModel, prefs['hormigon']);
    const hormigonDesc = resolveCopingMaterialDescriptor({
      coronacion: toPresupuestoMaterial(hormigonAfterComposite),
    });
    expect(hormigonAfterComposite.disposicionCoronacion).toBe('losas_rectangulares');
    expect(hormigonAfterComposite.formatoPiezaCm?.etiqueta).toBe('60×33 cm');
    expect(hormigonDesc.disposicion).toBe('losas_rectangulares');
    expect(hormigonDesc.pattern).toBe('hormigon');

    // 4. Recubrimientos: Gresite -> Porcelánico (60×120 cm) -> Gresite restaura 2,5×2,5 cm
    const recGroups = groupAcabadosByFamily(
      normalizeAcabadosCatalog([...RECUBRIMIENTOS_CATALOGO_BASE], 'recubrimiento'),
      'recubrimiento'
    );
    const gresiteModel = recGroups.find(g => g.familia === 'gresite')!.items[0];
    const porcModel = recGroups.find(g => g.familia === 'porcelanico')!.items[0];
    const linerModel = recGroups.find(g => g.familia === 'liner')!.items[0];

    const gresiteInit = buildIsolatedAcabadoSelection(gresiteModel, prefs['gresite']);
    const gresiteInitDesc = resolveCoatingMaterialDescriptor({
      recubrimiento: toPresupuestoMaterial(gresiteInit),
    });

    const porcCustom = buildIsolatedAcabadoSelection(porcModel, {
      formatoPiezaCm: PORCELANICO_FORMATOS_CM[3], // 60×120 cm
    });
    prefs['porcelanico'] = { formatoPiezaCm: porcCustom.formatoPiezaCm };
    expect(porcCustom.formatoPiezaCm?.etiqueta).toBe('60×120 cm');

    const gresiteReturn = buildIsolatedAcabadoSelection(gresiteModel, prefs['gresite']);
    const gresiteReturnDesc = resolveCoatingMaterialDescriptor({
      recubrimiento: toPresupuestoMaterial(gresiteReturn),
    });
    expect(gresiteReturn.formatoPiezaCm?.etiqueta).toBe('2,5×2,5 cm');
    expect(gresiteReturnDesc.textureKey).toBe(gresiteInitDesc.textureKey);

    // Liner jamás hereda formato de baldosa
    const linerAfterPorc = buildIsolatedAcabadoSelection(linerModel, prefs['liner']);
    expect(linerAfterPorc.formatoPiezaCm).toBeUndefined();
    expect(toPresupuestoMaterial(linerAfterPorc, PORCELANICO_FORMATOS_CM[3]).formatoPiezaCm).toBeUndefined();
  });
});
