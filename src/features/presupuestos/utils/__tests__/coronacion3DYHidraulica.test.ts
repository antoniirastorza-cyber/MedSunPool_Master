import * as THREE from 'three';
import { ConfiguracionGeneral, PrecioBaseVaso } from '../../../../types';
import { getCopingWidthMeters } from '../../../../utils/acabadosHelpers';
import { PoolShapeType } from '../../components/scene/types';
import {
  calcularInstalacionHidraulica,
  computeHydraulicLayout2D,
} from '../../services/hidraulicaCalculator';
import {
  DisposicionCoronacion,
  LadoCaseta,
  PerfilCoronacion,
  Piscina,
  Presupuesto,
} from '../../types/presupuestos';
import { buildHollowCopingGeometry, createCenteredPoolContour } from '../pool3DGeometry';
import { resolveCopingMaterialDescriptor } from '../pool3DMaterials';
import { calcularDesglosePresupuesto } from '../presupuestoCalculator';

const mockPreciosBase: PrecioBaseVaso[] = [
  {
    id: 'pb-1',
    rangoMinM3: 0,
    rangoMaxM3: 100,
    precioGunite: 120,
    grosorMuro: 20,
    mallas: 2,
    descripcion: 'Piscina estándar',
  },
];

const mockConfig: ConfiguracionGeneral = {
  iva: 21,
  maxDescuento: 5,
  precioBaseM2: 0,
  precioBaseM3: 0,
  datosEmpresa: { nombre: 'MedSunPool S.L.' },
};

const sampleDims = {
  largo: 8,
  ancho: 4,
  profundidadMin: 1.2,
  profundidadMax: 1.8,
  lado: 5,
  diametro: 4,
  base: 6,
  altura: 4,
  largo1: 8,
  ancho1: 4,
  largo2: 4,
  ancho2: 3,
  largo_total: 10,
  ancho_externo: 6,
  ancho_interno: 3,
  altura_brazos: 5,
};

const allShapes: PoolShapeType[] = [
  'rectangular',
  'cuadrada',
  'l_shape',
  'forma_t',
  'u_shape',
  'circular',
  'ovalada',
  'rinon',
  'triangulo',
  'romana',
  'grecian',
  'teardrop',
  'yin_yang',
  'eight',
];

function createBasePresupuesto(overrides: Partial<Presupuesto> = {}): Partial<Presupuesto> {
  const piscina: Piscina = {
    tipo: 'personalizada',
    forma: 'rectangular',
    dimensiones: {
      largo: 8,
      ancho: 4,
      profundidadMin: 1.2,
      profundidadMax: 1.8,
      profundidadMedia: 1.5,
    },
    superficieEspejo: 32,
    metrosCuadrados: 68,
    metrosLineales: 24,
    volumen: 48,
  };

  return {
    id: 'pres-test-hidraulica',
    modo: 'piscina_completa',
    estado: 'BORRADOR',
    piscina,
    obraCivil: {
      tipoObra: 'nueva',
      incluirExcavacion: true,
      incluirVasoEstructura: true,
      tipoTerreno: 'normal',
    },
    playas: [],
    jacuzzis: [],
    items: [],
    calidad: 'Estándar',
    descuento: { tipo: '%', valor: 0 },
    ...overrides,
  };
}

describe('Coronación 3D sin distorsión diagonal y perfiles/disposiciones', () => {
  test.each(allShapes)(
    'buildHollowCopingGeometry genera malla limpia con UVs finitas y v en [0, 1] para %s',
    shape => {
      const contour = createCenteredPoolContour(shape, sampleDims);
      const geo = buildHollowCopingGeometry(contour, 0.33, 'recto');

      const pos = geo.getAttribute('position');
      const norm = geo.getAttribute('normal');
      const uv = geo.getAttribute('uv');
      const index = geo.getIndex();

      expect(pos).toBeDefined();
      expect(norm).toBeDefined();
      expect(uv).toBeDefined();
      expect(pos.count).toBeGreaterThanOrEqual(16);
      expect(index && index.count).toBeGreaterThanOrEqual(12);

      for (let i = 0; i < pos.count; i++) {
        expect(Number.isFinite(pos.getX(i))).toBe(true);
        expect(Number.isFinite(pos.getY(i))).toBe(true);
        expect(Number.isFinite(pos.getZ(i))).toBe(true);
        expect(Number.isFinite(norm.getX(i))).toBe(true);
        expect(Number.isFinite(norm.getY(i))).toBe(true);
        expect(Number.isFinite(norm.getZ(i))).toBe(true);

        const u = uv.getX(i);
        const v = uv.getY(i);
        expect(Number.isFinite(u)).toBe(true);
        expect(Number.isFinite(v)).toBe(true);
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThanOrEqual(1);
      }

      geo.dispose();
    }
  );

  test('los 3 perfiles (recto, biselado, media_cana) generan geometrías válidas y diferenciadas', () => {
    const contour = createCenteredPoolContour('rectangular', sampleDims);
    const perfiles: PerfilCoronacion[] = ['recto', 'biselado', 'media_cana'];
    const counts: Record<PerfilCoronacion, number> = {
      recto: 0,
      biselado: 0,
      media_cana: 0,
    };

    for (const perfil of perfiles) {
      const geo = buildHollowCopingGeometry(contour, 0.36, perfil);
      counts[perfil] = geo.getAttribute('position').count;
      geo.dispose();
    }

    expect(counts.biselado).toBeGreaterThan(counts.recto);
    expect(counts.media_cana).toBeGreaterThan(counts.biselado);
  });

  test('el ancho físico de coronación escala con formatoPiezaCm.ancho y se acota a [0.20, 0.70] m', () => {
    const contour = createCenteredPoolContour('rectangular', sampleDims);
    const geoNarrow = buildHollowCopingGeometry(contour, 0.33, 'recto');
    const geoWide = buildHollowCopingGeometry(contour, 0.60, 'recto');
    const geoClamped = buildHollowCopingGeometry(contour, 1.5, 'recto');

    geoNarrow.computeBoundingBox();
    geoWide.computeBoundingBox();
    geoClamped.computeBoundingBox();

    const sizeNarrow = new THREE.Vector3();
    const sizeWide = new THREE.Vector3();
    const sizeClamped = new THREE.Vector3();
    geoNarrow.boundingBox!.getSize(sizeNarrow);
    geoWide.boundingBox!.getSize(sizeWide);
    geoClamped.boundingBox!.getSize(sizeClamped);

    expect(sizeNarrow.x).toBeCloseTo(8 + 0.33 * 2, 2);
    expect(sizeWide.x).toBeCloseTo(8 + 0.60 * 2, 2);
    expect(sizeWide.x).toBeGreaterThan(sizeNarrow.x);
    expect(sizeClamped.x).toBeCloseTo(8 + 0.70 * 2, 2);

    expect(getCopingWidthMeters({ largo: 60, ancho: 33 })).toBeCloseTo(0.33, 3);
    expect(getCopingWidthMeters({ largo: 50, ancho: 50 })).toBeCloseTo(0.5, 3);
    expect(getCopingWidthMeters({ largo: 60, ancho: 60 })).toBeCloseTo(0.6, 3);
    expect(getCopingWidthMeters({ largo: 100, ancho: 120 })).toBeCloseTo(0.7, 3);

    geoNarrow.dispose();
    geoWide.dispose();
    geoClamped.dispose();
  });

  test('resolveCopingMaterialDescriptor propaga las 4 disposiciones con tileRepeatV = 1', () => {
    const disposiciones: DisposicionCoronacion[] = [
      'losas_rectangulares',
      'losas_rompejuntas',
      'lamas_longitudinales',
      'lamas_transversales',
    ];

    for (const disposicion of disposiciones) {
      const desc = resolveCopingMaterialDescriptor({
        coronacion: {
          id: `cor-${disposicion}`,
          nombre: 'Caliza Capri',
          tipo: 'piedra',
          precio: 55,
          texturaTipo: 'piedra',
          formatoPiezaCm: { largo: 60, ancho: 33 },
          disposicionCoronacion: disposicion,
          perfilCoronacion: 'biselado',
        },
      });
      expect(desc.disposicion).toBe(disposicion);
      expect(desc.perfil).toBe('biselado');
      expect(desc.tileRepeatV).toBe(1);
      expect(desc.tileRepeatU).toBeGreaterThan(0);
    }
  });
});

describe('Cálculo hidráulico técnico y esquema 2D/3D hacia caseta', () => {
  test('piscina 8x4 a 6 m usa Ø50 mm, 2 skimmers, 1 sumidero y metros + componentes positivos', () => {
    const calc = calcularInstalacionHidraulica({
      largo: 8,
      ancho: 4,
      superficieEspejoM2: 32,
      volumenM3: 44.8,
      config: {
        distanciaCasetaM: 6,
        ladoCaseta: 'extremo_profundo',
        incluirHidraulicaEnPresupuesto: true,
      },
    });

    expect(calc.numSkimmers).toBe(2);
    expect(calc.numImpulsores).toBeGreaterThanOrEqual(3);
    expect(calc.numSumideros).toBe(1);
    expect(calc.numTomasLimpiafondos).toBe(1);
    expect(calc.diametroAspiracionMm).toBe(50);
    expect(calc.diametroImpulsionMm).toBe(50);
    expect(calc.metrosTotalesM).toBeGreaterThan(30);
    expect(calc.costeTotal).toBeGreaterThan(0);
    expect(calc.componentes.some(c => c.categoria === 'valvulas')).toBe(true);
    expect(calc.componentes.some(c => c.categoria === 'accesorios')).toBe(true);
    expect(calc.componentes.some(c => c.categoria === 'adhesivo')).toBe(true);
  });

  test('distancia larga (18 m) o volumen > 60 m³ sube a Ø63 mm, 2 sumideros y aumenta metros/coste', () => {
    const corta = calcularInstalacionHidraulica({
      largo: 8,
      ancho: 4,
      superficieEspejoM2: 32,
      volumenM3: 44.8,
      config: { distanciaCasetaM: 4, ladoCaseta: 'extremo_profundo', incluirHidraulicaEnPresupuesto: true },
    });

    const larga = calcularInstalacionHidraulica({
      largo: 12,
      ancho: 5,
      superficieEspejoM2: 60,
      volumenM3: 84,
      config: { distanciaCasetaM: 18, ladoCaseta: 'lateral_izquierdo', incluirHidraulicaEnPresupuesto: true },
    });

    expect(larga.diametroAspiracionMm).toBe(63);
    expect(larga.numSumideros).toBe(2);
    expect(larga.metrosPvc63M).toBeGreaterThan(0);
    expect(larga.metrosTotalesM).toBeGreaterThan(corta.metrosTotalesM);
    expect(larga.costeTotal).toBeGreaterThan(corta.costeTotal);
  });

  test('computeHydraulicLayout2D ubica elementos en los 4 lados posibles de caseta sin NaN', () => {
    const bounds = { minX: -4, maxX: 4, minY: -2, maxY: 2, width: 8, height: 4 };
    const lados: LadoCaseta[] = [
      'extremo_profundo',
      'extremo_somero',
      'lateral_izquierdo',
      'lateral_derecho',
    ];

    for (const ladoCaseta of lados) {
      const calc = calcularInstalacionHidraulica({
        largo: 8,
        ancho: 4,
        volumenM3: 48,
        config: { distanciaCasetaM: 8, ladoCaseta, incluirHidraulicaEnPresupuesto: true },
      });
      const layout = computeHydraulicLayout2D(bounds, calc);
      expect(layout.ladoCaseta).toBe(ladoCaseta);
      expect(Number.isFinite(layout.colector.x)).toBe(true);
      expect(Number.isFinite(layout.casetaSalida.x)).toBe(true);
      expect(layout.skimmers.length).toBe(calc.numSkimmers);
      expect(layout.impulsores.length).toBe(calc.numImpulsores);
    }
  });

  test('calcularDesglosePresupuesto suma HIDRAULICA solo cuando está configurado e incluido', () => {
    const sinHidraulica = calcularDesglosePresupuesto(createBasePresupuesto(), {
      preciosBase: mockPreciosBase,
      config: mockConfig,
    });
    expect(sinHidraulica.hidraulica).toBe(0);
    expect(sinHidraulica.lineasDetalle.some(l => l.tipo === 'HIDRAULICA')).toBe(false);

    const conHidraulica = calcularDesglosePresupuesto(
      createBasePresupuesto({
        hidraulica: {
          distanciaCasetaM: 12,
          ladoCaseta: 'extremo_profundo',
          incluirHidraulicaEnPresupuesto: true,
        },
      }),
      { preciosBase: mockPreciosBase, config: mockConfig }
    );
    expect(conHidraulica.hidraulica).toBeGreaterThan(0);
    expect(conHidraulica.hidraulicaCalculo?.diametroAspiracionMm).toBe(63);
    expect(conHidraulica.lineasDetalle.some(l => l.tipo === 'HIDRAULICA')).toBe(true);
    expect(conHidraulica.subtotalPartidas).toBeCloseTo(
      sinHidraulica.subtotalPartidas + conHidraulica.hidraulica,
      2
    );

    const excluida = calcularDesglosePresupuesto(
      createBasePresupuesto({
        hidraulica: {
          distanciaCasetaM: 12,
          ladoCaseta: 'extremo_profundo',
          incluirHidraulicaEnPresupuesto: false,
        },
      }),
      { preciosBase: mockPreciosBase, config: mockConfig }
    );
    expect(excluida.hidraulica).toBe(0);
    expect(excluida.hidraulicaCalculo).toBeDefined();
    expect(excluida.lineasDetalle.some(l => l.tipo === 'HIDRAULICA')).toBe(false);
  });

  test('trazado perimetral exterior nunca cruza el vaso y agrupa 4 líneas ordenadas en los 4 lados', () => {
    const lados: LadoCaseta[] = [
      'extremo_profundo',
      'extremo_somero',
      'lateral_izquierdo',
      'lateral_derecho',
    ];

    const isOutsideBounds = (pt: { x: number; y: number }, b: { minX: number; maxX: number; minY: number; maxY: number }) =>
      pt.x <= b.minX - 0.35 ||
      pt.x >= b.maxX + 0.35 ||
      pt.y <= b.minY - 0.35 ||
      pt.y >= b.maxY + 0.35;

    const segmentEntersInterior = (
      a: { x: number; y: number },
      b: { x: number; y: number },
      bounds: { minX: number; maxX: number; minY: number; maxY: number }
    ) => {
      for (let step = 0; step <= 20; step++) {
        const t = step / 20;
        const px = a.x + (b.x - a.x) * t;
        const py = a.y + (b.y - a.y) * t;
        if (
          px > bounds.minX + 1e-4 &&
          px < bounds.maxX - 1e-4 &&
          py > bounds.minY + 1e-4 &&
          py < bounds.maxY - 1e-4
        ) {
          return true;
        }
      }
      return false;
    };

    const assertPolylineExterior = (
      pts: Array<{ x: number; y: number }>,
      bounds: { minX: number; maxX: number; minY: number; maxY: number },
      totalBounds: { minX: number; maxX: number; minY: number; maxY: number }
    ) => {
      for (const p of pts) {
        expect(isOutsideBounds(p, bounds)).toBe(true);
        expect(p.x).toBeGreaterThanOrEqual(totalBounds.minX - 1e-5);
        expect(p.x).toBeLessThanOrEqual(totalBounds.maxX + 1e-5);
        expect(p.y).toBeGreaterThanOrEqual(totalBounds.minY - 1e-5);
        expect(p.y).toBeLessThanOrEqual(totalBounds.maxY + 1e-5);
      }
      for (let i = 1; i < pts.length; i++) {
        expect(segmentEntersInterior(pts[i - 1], pts[i], bounds)).toBe(false);
      }
    };

    for (const shape of allShapes) {
      const contour = createCenteredPoolContour(shape, sampleDims);
      const { bounds } = contour;

      for (const ladoCaseta of lados) {
        const calc = calcularInstalacionHidraulica({
          largo: bounds.width,
          ancho: bounds.height,
          volumenM3: 70, // fuerza 2 sumideros para validar ramales bajo solera
          config: { distanciaCasetaM: 10, ladoCaseta, incluirHidraulicaEnPresupuesto: true },
        });
        const layout = computeHydraulicLayout2D(bounds, calc);
        const { routes, totalBounds } = layout;

        // 1. Skimmers, Impulsores y Limpiafondos nunca atraviesan el vaso
        assertPolylineExterior(routes.skimmers.header, bounds, totalBounds);
        assertPolylineExterior(routes.skimmers.trunk, bounds, totalBounds);
        assertPolylineExterior(routes.skimmers.casetaRun, bounds, totalBounds);
        assertPolylineExterior(routes.impulsores.header, bounds, totalBounds);
        assertPolylineExterior(routes.impulsores.trunk, bounds, totalBounds);
        assertPolylineExterior(routes.impulsores.casetaRun, bounds, totalBounds);
        assertPolylineExterior(routes.limpiafondos.trunk, bounds, totalBounds);
        assertPolylineExterior(routes.limpiafondos.casetaRun, bounds, totalBounds);

        // Los stubs salen del muro hacia fuera sin entrar al interior del vaso
        for (const [wallPt, lanePt] of [
          ...routes.skimmers.stubs,
          ...routes.impulsores.stubs,
          ...routes.limpiafondos.stubs,
        ]) {
          expect(segmentEntersInterior(wallPt, lanePt, bounds)).toBe(false);
          expect(isOutsideBounds(lanePt, bounds)).toBe(true);
        }

        // 2. Sumidero sale bajo solera hasta muro y sube en riserPoint exterior
        const mainEnd = routes.sumidero.underSlabMain[routes.sumidero.underSlabMain.length - 1];
        expect(
          Math.abs(mainEnd.x - bounds.minX) < 1e-5 ||
            Math.abs(mainEnd.x - bounds.maxX) < 1e-5 ||
            Math.abs(mainEnd.y - bounds.minY) < 1e-5 ||
            Math.abs(mainEnd.y - bounds.maxY) < 1e-5
        ).toBe(true);
        expect(isOutsideBounds(routes.sumidero.riserPoint, bounds)).toBe(true);
        assertPolylineExterior(routes.sumidero.casetaRun, bounds, totalBounds);

        // 3. Exactamente 4 líneas paralelas distintas y ordenadas entran en la caseta
        const manifoldSlots = [
          routes.skimmers.manifoldSlot,
          routes.impulsores.manifoldSlot,
          routes.limpiafondos.manifoldSlot,
          routes.sumidero.manifoldSlot,
        ];
        const casetaEnds = [
          routes.skimmers.casetaRun[1],
          routes.impulsores.casetaRun[1],
          routes.limpiafondos.casetaRun[1],
          routes.sumidero.casetaRun[1],
        ];
        const isHoriz = ladoCaseta === 'extremo_profundo' || ladoCaseta === 'extremo_somero';
        const coords = casetaEnds.map(p => (isHoriz ? p.y : p.x)).sort((a, b) => a - b);
        expect(new Set(manifoldSlots.map(p => `${p.x.toFixed(2)},${p.y.toFixed(2)}`)).size).toBe(4);
        expect(coords[1] - coords[0]).toBeCloseTo(0.14, 2);
        expect(coords[2] - coords[1]).toBeCloseTo(0.14, 2);
        expect(coords[3] - coords[2]).toBeCloseTo(0.14, 2);

        // 4. totalBounds engloba casetaSalida
        expect(layout.casetaSalida.x).toBeGreaterThanOrEqual(totalBounds.minX);
        expect(layout.casetaSalida.x).toBeLessThanOrEqual(totalBounds.maxX);
        expect(layout.casetaSalida.y).toBeGreaterThanOrEqual(totalBounds.minY);
        expect(layout.casetaSalida.y).toBeLessThanOrEqual(totalBounds.maxY);
      }
    }
  });

  test('media_cana y biselado mantienen todos sus vértices en la cota física [0, 0.055] m sin faldones colgantes', () => {
    const perfiles: PerfilCoronacion[] = ['recto', 'biselado', 'media_cana'];
    for (const shape of ['rectangular', 'romana', 'circular', 'rinon'] as PoolShapeType[]) {
      const contour = createCenteredPoolContour(shape, sampleDims);
      for (const perfil of perfiles) {
        const geo = buildHollowCopingGeometry(contour, 0.36, perfil);
        const pos = geo.getAttribute('position');
        for (let i = 0; i < pos.count; i++) {
          const y = pos.getY(i);
          expect(y).toBeGreaterThanOrEqual(-0.001);
          expect(y).toBeLessThanOrEqual(0.06);
        }
        geo.dispose();
      }
    }
  });

  test('en formas no rectangulares (romana, circular, rinon) los skimmers, impulsores y limpiafondos apoyan sobre el contorno real', () => {
    const pointToSegDist = (
      p: { x: number; y: number },
      a: { x: number; y: number },
      b: { x: number; y: number }
    ) => {
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const l2 = dx * dx + dy * dy;
      if (l2 < 1e-10) return Math.hypot(p.x - a.x, p.y - a.y);
      const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2));
      return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
    };

    const distToContour = (
      p: { x: number; y: number },
      pts: ReadonlyArray<{ x: number; y: number }>
    ) => {
      let best = Infinity;
      for (let i = 0; i < pts.length; i++) {
        const d = pointToSegDist(p, pts[i], pts[(i + 1) % pts.length]);
        if (d < best) best = d;
      }
      return best;
    };

    for (const shape of ['romana', 'circular', 'rinon'] as PoolShapeType[]) {
      const contourData = createCenteredPoolContour(shape, sampleDims);
      const svgContour = contourData.contour.map(p => ({ x: p.x, y: -p.y }));
      const calc = calcularInstalacionHidraulica({
        largo: contourData.bounds.width,
        ancho: contourData.bounds.height,
        volumenM3: 48,
        config: {
          distanciaCasetaM: 6,
          ladoCaseta: 'extremo_profundo',
          incluirHidraulicaEnPresupuesto: true,
        },
      });
      const layout = computeHydraulicLayout2D(contourData.bounds, calc, svgContour);

      for (const sk of layout.skimmers) {
        expect(distToContour(sk, svgContour)).toBeLessThan(0.05);
      }
      for (const imp of layout.impulsores) {
        expect(distToContour(imp, svgContour)).toBeLessThan(0.05);
      }
      expect(distToContour(layout.limpiafondos, svgContour)).toBeLessThan(0.05);
    }
  });
});
