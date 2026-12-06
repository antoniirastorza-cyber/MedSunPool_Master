import {
  ACABADOS_CATALOGO_BASE,
  CORONACIONES_CATALOGO_BASE,
  CORONACION_FAMILIAS_META,
  GAMAS_ACABADOS_ORDER,
  RECUBRIMIENTOS_CATALOGO_BASE,
  RECUBRIMIENTO_FAMILIAS_META,
} from '../../../../data/acabadosCatalogoBase';
import {
  groupAcabadosByFamily,
  HEX_COLOR_REGEX,
  normalizeAcabadosCatalog,
  pickPositivePrice,
  toPresupuestoMaterial,
} from '../../../../utils/acabadosHelpers';
import {
  resolveCoatingMaterialDescriptor,
  resolveCopingMaterialDescriptor,
} from '../pool3DMaterials';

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
});
