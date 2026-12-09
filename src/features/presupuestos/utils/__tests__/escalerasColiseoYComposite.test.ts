import { CORONACIONES_CATALOGO_BASE } from '../../../../data/acabadosCatalogoBase';
import {
  FamilyPreferencesSnapshot,
  buildIsolatedAcabadoSelection,
  groupAcabadosByFamily,
  normalizeAcabadosCatalog,
  normalizeFamiliaKey,
  toPresupuestoMaterial,
} from '../../../../utils/acabadosHelpers';
import { Escalera } from '../../types/presupuestos';
import { createCenteredPoolContour, sanitizePoolDims3D } from '../pool3DGeometry';
import { resolveCopingMaterialDescriptor } from '../pool3DMaterials';
import {
  buildExtrudedPolygonGeometry,
  buildStairLayout2D,
  isCurvedSideForShape,
  isPointInsidePolygon2D,
  polygonArea2D,
} from '../stairGeometry';

const baseDims = {
  largo: 8,
  ancho: 4,
  largo1: 8,
  ancho1: 4,
  largo2: 4,
  ancho2: 3,
  profundidadMin: 1.2,
  profundidadMax: 1.6,
};

describe('Bloque A: Escaleras 2D/3D coherentes, Coliseo y recorte estricto al vaso', () => {
  const sides: Array<'north' | 'south' | 'east' | 'west'> = ['north', 'south', 'east', 'west'];
  const shapes: Array<'rectangular' | 'romana' | 'ovalada'> = [
    'rectangular',
    'romana',
    'ovalada',
  ];

  test.each(shapes)(
    'escalera interior circular (Abanico) en los 4 lados queda 100% dentro del contorno para %s',
    shape => {
      const dims = sanitizePoolDims3D(baseDims);
      const contourData = createCenteredPoolContour(shape, dims);
      const poolPoly = contourData.contour.map(p => ({ x: p.x, y: p.y }));

      for (const side of sides) {
        const escalera: Escalera = {
          tipo: 'interior_circular',
          peldaños: 4,
          ancho: 2.4,
          parametros: {
            anchoEscalon: 0.2,
            altoEscalon: 0.25,
            profundidadHuella: 0.3,
            diametro: 2.4,
            poolSide: side,
            position: 'center',
            circularStyle: 'abanico',
          },
        };

        const layout = buildStairLayout2D({ escalera, contourData, dims });
        expect(layout).not.toBeNull();
        expect(layout!.steps.length).toBeGreaterThanOrEqual(3);

        for (const step of layout!.steps) {
          expect(step.polygons.length).toBeGreaterThan(0);
          for (const poly of step.polygons) {
            for (const pt of poly) {
              expect(isPointInsidePolygon2D(pt, poolPoly, 1e-3)).toBe(true);
            }
          }
          const geo = buildExtrudedPolygonGeometry(step.polygons, step.yBottom, step.yTop);
          expect(geo.getAttribute('position').count).toBeGreaterThan(6);
          geo.dispose();
        }
      }
    }
  );

  test('modo Coliseo en extremo curvo Este de Romana: peldaño 1 tiene mayor radio/área arriba y decrece hacia el fondo sin salirse', () => {
    const dims = sanitizePoolDims3D(baseDims);
    const contourData = createCenteredPoolContour('romana', dims);
    const poolPoly = contourData.contour.map(p => ({ x: p.x, y: p.y }));

    expect(isCurvedSideForShape('romana', 'east')).toBe(true);
    expect(isCurvedSideForShape('romana', 'west')).toBe(false);

    const escalera: Escalera = {
      tipo: 'interior_circular',
      peldaños: 4,
      ancho: 4.0,
      parametros: {
        anchoEscalon: 0.2,
        altoEscalon: 0.25,
        profundidadHuella: 0.35,
        diametro: 4.0,
        poolSide: 'east',
        position: 'center',
        circularStyle: 'coliseo',
      },
    };

    const layout = buildStairLayout2D({ escalera, contourData, dims });
    expect(layout).not.toBeNull();
    expect(layout!.circularStyle).toBe('coliseo');
    expect(layout!.steps).toHaveLength(4);

    // Todos los vértices dentro del contorno de la Romana
    for (const step of layout!.steps) {
      for (const poly of step.polygons) {
        for (const pt of poly) {
          expect(isPointInsidePolygon2D(pt, poolPoly, 1e-3)).toBe(true);
        }
      }
    }

    // Orden estricto Coliseo: Peldaño 1 arriba (yTop más alto) con mayor radio y menor yTop + menor radio en peldaños inferiores
    for (let i = 0; i < layout!.steps.length - 1; i++) {
      const upper = layout!.steps[i];
      const lower = layout!.steps[i + 1];
      expect(upper.stepIndex).toBe(i + 1);
      expect(upper.yTop).toBeGreaterThan(lower.yTop);
      expect(upper.radiusOuter!).toBeGreaterThan(lower.radiusOuter!);
    }

    const areaStep1 = layout!.steps[0].polygons.reduce((s, p) => s + polygonArea2D(p), 0);
    const areaStep4 = layout!.steps[3].polygons.reduce((s, p) => s + polygonArea2D(p), 0);
    expect(areaStep1).toBeGreaterThan(areaStep4);
  });

  test('escalera interior recta se recorta en formas curvas y cóncavas (l_shape) y exterior genera añadido constructivo fuera del vaso', () => {
    const dims = sanitizePoolDims3D(baseDims);

    for (const shape of ['romana', 'ovalada', 'l_shape'] as const) {
      const contourData = createCenteredPoolContour(shape, dims);
      const poolPoly = contourData.contour.map(p => ({ x: p.x, y: p.y }));
      const recta: Escalera = {
        tipo: 'interior_recta',
        peldaños: 4,
        ancho: 2.6,
        parametros: {
          anchoEscalon: 0.2,
          altoEscalon: 0.25,
          profundidadHuella: 0.3,
          largoEscalones: 2.6,
          poolSide: 'east',
          position: 'center',
        },
      };
      const layout = buildStairLayout2D({ escalera: recta, contourData, dims });
      expect(layout).not.toBeNull();
      expect(layout!.steps.length).toBeGreaterThanOrEqual(3);
      for (const step of layout!.steps) {
        for (const poly of step.polygons) {
          for (const pt of poly) {
            expect(isPointInsidePolygon2D(pt, poolPoly, 2e-3)).toBe(true);
          }
        }
      }
    }

    // Escalera exterior recta y circular sobresalen hacia +outward fuera del vaso
    const rectContour = createCenteredPoolContour('rectangular', dims);
    const rectPoly = rectContour.contour.map(p => ({ x: p.x, y: p.y }));
    for (const extShape of ['recta', 'circular'] as const) {
      const extStair: Escalera = {
        tipo: 'exterior',
        peldaños: 4,
        ancho: 2.0,
        parametros: {
          anchoEscalon: 0.2,
          altoEscalon: 0.25,
          profundidadHuella: 0.3,
          largoEscalones: 2.0,
          diametro: 2.0,
          exteriorBoxWidth: 2.4,
          exteriorBoxLength: 1.5,
          exteriorShape: extShape,
          poolSide: 'west',
          position: 'center',
        },
      };
      const extLayout = buildStairLayout2D({ escalera: extStair, contourData: rectContour, dims });
      expect(extLayout?.exteriorBay).toBeDefined();
      expect(extLayout!.exteriorBay!.shape).toBe(extShape);
      expect(extLayout!.exteriorBay!.copingPolygons.length).toBeGreaterThan(0);
      expect(extLayout!.exteriorBay!.innerWallSegments.length).toBeGreaterThan(0);
      // Todos los vértices de peldaños exteriores deben quedar fuera o en el borde del vaso (x <= minX + 1e-3)
      for (const step of extLayout!.steps) {
        for (const poly of step.polygons) {
          const allOutOrBoundary = poly.every(
            pt => pt.x <= rectContour.bounds.minX + 1e-3 && !isPointInsidePolygon2D({ x: pt.x + 0.02, y: pt.y }, rectPoly, 1e-4) || Math.abs(pt.x - rectContour.bounds.minX) < 0.1
          );
          expect(allOutOrBoundary).toBe(true);
        }
      }
    }
  });
});

describe('Bloque B: Regresión estricta Composite inicial === Composite tras Madera', () => {
  test('todos los 6 modelos de Composite resuelven a pattern composite (nunca madera), incluso solo con id y nombre', () => {
    const compositeCatalog = CORONACIONES_CATALOGO_BASE.filter(c => c.familia === 'composite');
    expect(compositeCatalog).toHaveLength(6);

    for (const model of compositeCatalog) {
      expect(normalizeFamiliaKey(model.id, 'coronacion')).toBe('composite');
      expect(normalizeFamiliaKey(model.nombre, 'coronacion')).not.toBe('madera');

      const minimalMat = {
        id: model.id,
        nombre: model.nombre,
        tipo: 'coronacion',
        precio: model.precio,
      };
      const desc = resolveCopingMaterialDescriptor({ coronacion: minimalMat });
      expect(desc.pattern).toBe('composite');
      expect(desc.pattern).not.toBe('madera');
    }
  });

  test('ciclo Composite inicial -> Madera -> vuelta a Composite produce exactamente el mismo descriptor y textureKey', () => {
    const normalized = normalizeAcabadosCatalog([...CORONACIONES_CATALOGO_BASE], 'coronacion');
    const groups = groupAcabadosByFamily(normalized, 'coronacion');
    const compositeItem = groups.find(g => g.familia === 'composite')!.items[0];
    const maderaItem = groups.find(g => g.familia === 'madera')!.items[0];

    const prefs: Record<string, FamilyPreferencesSnapshot> = {};

    const moment1Mat = toPresupuestoMaterial(
      buildIsolatedAcabadoSelection(compositeItem, prefs['composite'])
    );
    const moment1Desc = resolveCopingMaterialDescriptor({ coronacion: moment1Mat });

    const moment2Selection = buildIsolatedAcabadoSelection(maderaItem, {
      disposicionCoronacion: 'lamas_transversales',
      perfilCoronacion: 'biselado',
      formatoPiezaCm: { largo: 60, ancho: 60, etiqueta: '60×60 cm' },
    });
    const moment2Mat = toPresupuestoMaterial(moment2Selection);
    const moment2Desc = resolveCopingMaterialDescriptor({ coronacion: moment2Mat });

    const moment3Mat = toPresupuestoMaterial(
      buildIsolatedAcabadoSelection(compositeItem, prefs['composite'])
    );
    const moment3Desc = resolveCopingMaterialDescriptor({ coronacion: moment3Mat });

    expect(moment1Desc.pattern).toBe('composite');
    expect(moment2Desc.pattern).toBe('madera');
    expect(moment3Desc).toEqual(moment1Desc);
    expect(moment3Desc.textureKey).toBe(moment1Desc.textureKey);
  });
});
