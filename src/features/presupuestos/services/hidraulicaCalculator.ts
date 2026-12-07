import { GrupoFiltracion } from '../../../types';
import {
  ComponenteHidraulico,
  ConfiguracionHidraulica,
  HidraulicaCalculo,
  LadoCaseta,
} from '../types/presupuestos';
import {
  PoolBounds2D,
  intersectContourHorizontal,
  intersectContourVertical,
} from '../utils/pool3DGeometry';

const round2 = (n: number): number => Math.round((n + Number.EPSILON) * 100) / 100;
const round1 = (n: number): number => Math.round((n + Number.EPSILON) * 10) / 10;

export const DEFAULT_HIDRAULICA_CONFIG: ConfiguracionHidraulica = {
  distanciaCasetaM: 6,
  ladoCaseta: 'extremo_profundo',
  incluirHidraulicaEnPresupuesto: true,
};

export const LADOS_CASETA_OPTIONS: readonly {
  id: LadoCaseta;
  label: string;
  shortLabel: string;
}[] = [
  { id: 'extremo_profundo', label: 'Extremo Profundo (Zona Skimmers)', shortLabel: 'Ext. Profundo' },
  { id: 'extremo_somero', label: 'Extremo Somero (Zona Impulsores)', shortLabel: 'Ext. Somero' },
  { id: 'lateral_izquierdo', label: 'Lateral Norte / Izquierdo', shortLabel: 'Lateral Izq.' },
  { id: 'lateral_derecho', label: 'Lateral Sur / Derecho', shortLabel: 'Lateral Der.' },
] as const;

export interface HidraulicaInput {
  largo?: number;
  ancho?: number;
  perimetroM?: number;
  superficieEspejoM2?: number;
  volumenM3?: number;
  skimmersGrupo?: number;
  skimmersExtra?: number;
  caudalNominalM3h?: number;
  config?: Partial<ConfiguracionHidraulica> | null;
}

export interface HydraulicPoint2D {
  x: number;
  y: number;
  label?: string;
}

export interface HydraulicCircuitRoute {
  /** Ramales perpendiculares cortos desde cada empotrable hasta su carril exterior */
  stubs: Array<[HydraulicPoint2D, HydraulicPoint2D]>;
  /** Puntos en T donde los empotrables acometen al colector común del circuito */
  tees: HydraulicPoint2D[];
  /** Colector común que agrupa todos los empotrables de un mismo circuito */
  header: HydraulicPoint2D[];
  /** Tramo único perimetral exterior desde el colector hasta su toma en centralización */
  trunk: HydraulicPoint2D[];
  /** Tramo paralelo final desde centralización hasta caseta */
  casetaRun: [HydraulicPoint2D, HydraulicPoint2D];
  /** Punto de entrada ordenado en el colector de centralización */
  manifoldSlot: HydraulicPoint2D;
}

export interface HydraulicDrainRoute {
  /** Ramales bajo losa desde cada sumidero hasta el encuentro bajo solera */
  underSlabBranches: Array<HydraulicPoint2D[]>;
  /** Conducción horizontal principal bajo la solera hasta el muro de salida */
  underSlabMain: HydraulicPoint2D[];
  /** Punto exterior donde la tubería de sumidero sube desde bajo losa a cota de zanja */
  riserPoint: HydraulicPoint2D;
  /** Recorrido exterior en zanja desde el muro hasta la centralización */
  exteriorTrunk: HydraulicPoint2D[];
  /** Tramo paralelo final desde centralización hasta caseta */
  casetaRun: [HydraulicPoint2D, HydraulicPoint2D];
  /** Punto de entrada ordenado en el colector de centralización */
  manifoldSlot: HydraulicPoint2D;
}

export interface HydraulicLayout2D {
  skimmers: HydraulicPoint2D[];
  impulsores: HydraulicPoint2D[];
  sumideros: HydraulicPoint2D[];
  limpiafondos: HydraulicPoint2D;
  colector: HydraulicPoint2D;
  casetaSalida: HydraulicPoint2D;
  ladoCaseta: LadoCaseta;
  routes: {
    skimmers: HydraulicCircuitRoute;
    impulsores: HydraulicCircuitRoute;
    limpiafondos: HydraulicCircuitRoute;
    sumidero: HydraulicDrainRoute;
  };
  totalBounds: PoolBounds2D;
}

const LANE_0 = 0.44;
const LANE_1 = 0.57;
const LANE_2 = 0.7;
const LANE_3 = 0.83;
const COLECTOR_OFFSET_OUT = 1.15;
const CASETA_OFFSET_OUT = 2.05;

function dedupPolyline(pts: HydraulicPoint2D[]): HydraulicPoint2D[] {
  const out: HydraulicPoint2D[] = [];
  for (const p of pts) {
    const last = out[out.length - 1];
    if (!last || Math.hypot(p.x - last.x, p.y - last.y) > 1e-5) {
      out.push({ x: p.x, y: p.y, ...(p.label ? { label: p.label } : {}) });
    }
  }
  return out;
}

function polylineLength(pts: HydraulicPoint2D[]): number {
  let len = 0;
  for (let i = 1; i < pts.length; i++) {
    len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  }
  return len;
}

function circuitRouteLength(route: HydraulicCircuitRoute): number {
  let len = 0;
  for (const [a, b] of route.stubs) {
    len += Math.hypot(b.x - a.x, b.y - a.y);
  }
  len += polylineLength(route.header);
  len += polylineLength(route.trunk);
  return len;
}

function drainRouteLength(route: HydraulicDrainRoute): number {
  let len = 0;
  for (const branch of route.underSlabBranches) {
    len += polylineLength(branch);
  }
  len += polylineLength(route.underSlabMain);
  len += polylineLength(route.exteriorTrunk);
  return len;
}

export function extractSkimmersFromGroup(group?: GrupoFiltracion | null): number {
  if (!group || !Array.isArray(group.componentes)) return 0;
  return group.componentes.reduce((sum, comp) => {
    const tipo = (comp.tipo || '').toLowerCase();
    const cid = (comp.componente_id || comp.componenteId || '').toLowerCase();
    if (tipo.includes('skimmer') || cid.includes('skimmer')) {
      return sum + Math.max(0, Number(comp.cantidad || 1));
    }
    return sum;
  }, 0);
}

const calcWaterVelocityMs = (flowM3h: number, diameterMm: 50 | 63): number => {
  const innerDiameterM = diameterMm === 63 ? 0.0536 : 0.0426;
  const areaM2 = Math.PI * (innerDiameterM / 2) * (innerDiameterM / 2);
  const flowM3s = flowM3h / 3600;
  return round2(flowM3s / areaM2);
};

export function calcularInstalacionHidraulica(input: HidraulicaInput): HidraulicaCalculo {
  const cfg = input.config || {};
  const rawDist = Number(cfg.distanciaCasetaM);
  const distanciaCasetaM = Number.isFinite(rawDist)
    ? Math.min(50, Math.max(1, round1(rawDist)))
    : DEFAULT_HIDRAULICA_CONFIG.distanciaCasetaM;
  const ladoCaseta: LadoCaseta = cfg.ladoCaseta || DEFAULT_HIDRAULICA_CONFIG.ladoCaseta;
  const incluirHidraulicaEnPresupuesto =
    cfg.incluirHidraulicaEnPresupuesto ?? DEFAULT_HIDRAULICA_CONFIG.incluirHidraulicaEnPresupuesto;

  const largo = Math.max(2, Number(input.largo) || 8);
  const ancho = Math.max(1.5, Number(input.ancho) || 4);
  const superficieEspejoM2 = round2(
    Number(input.superficieEspejoM2) > 0 ? Number(input.superficieEspejoM2) : largo * ancho
  );
  const perimetroM = round2(
    Number(input.perimetroM) > 0 ? Number(input.perimetroM) : 2 * (largo + ancho)
  );
  const volumenM3 = round2(
    Number(input.volumenM3) > 0 ? Number(input.volumenM3) : superficieEspejoM2 * 1.4
  );

  // 1. Empotrables
  const skimmersRecomendados = Math.max(1, Math.ceil(superficieEspejoM2 / 25));
  const skimmersBase =
    Number(input.skimmersGrupo) > 0 ? Number(input.skimmersGrupo) : skimmersRecomendados;
  const numSkimmers = Math.max(1, skimmersBase + Math.max(0, Number(input.skimmersExtra) || 0));
  const avisoSkimmers =
    numSkimmers < skimmersRecomendados
      ? `Superficie de ${superficieEspejoM2} m²: se recomiendan al menos ${skimmersRecomendados} skimmers (1 cada 25 m²).`
      : undefined;

  const numImpulsores = Math.min(8, Math.max(2, numSkimmers + 1));
  const numSumideros = volumenM3 > 60 ? 2 : 1;
  const numTomasLimpiafondos = 1;

  // 2. Caudal de recirculación (4h) y selección de diámetros PVC PN10/PN16
  const caudalDisenoM3h = round2(
    Number(input.caudalNominalM3h) > 0
      ? Number(input.caudalNominalM3h)
      : Math.max(4, volumenM3 / 4)
  );

  const diametroAspiracionMm: 50 | 63 =
    caudalDisenoM3h > 12 || distanciaCasetaM > 10 || volumenM3 > 50 ? 63 : 50;
  const diametroImpulsionMm: 50 | 63 =
    caudalDisenoM3h > 16 || distanciaCasetaM > 18 ? 63 : 50;
  const diametroDesagueMm: 50 | 63 = caudalDisenoM3h > 16 ? 63 : 50;

  const velocidadAspiracionMs = calcWaterVelocityMs(caudalDisenoM3h, diametroAspiracionMm);
  const velocidadImpulsionMs = calcWaterVelocityMs(caudalDisenoM3h, diametroImpulsionMm);

  const razonesAsp: string[] = [];
  if (volumenM3 > 50) razonesAsp.push('volumen > 50 m³');
  if (caudalDisenoM3h > 12) razonesAsp.push('caudal > 12 m³/h');
  if (distanciaCasetaM > 10) razonesAsp.push(`caseta a ${distanciaCasetaM} m (> 10 m)`);
  const justificacionDiametro =
    diametroAspiracionMm === 63
      ? `Aspiración Ø63 mm recomendada por ${razonesAsp.join(', ')} para limitar pérdidas de carga (v=${velocidadAspiracionMs} m/s).`
      : `Aspiración Ø50 mm adecuada para ${volumenM3} m³ y ${distanciaCasetaM} m a caseta (v=${velocidadAspiracionMs} m/s).`;

  // 3. Metros lineales de tubería PVC reales (+15% por bajantes, zanjas y recortes)
  const margen = 1.15;
  const refBounds: PoolBounds2D = {
    minX: -largo / 2,
    maxX: largo / 2,
    minY: -ancho / 2,
    maxY: ancho / 2,
    width: largo,
    height: ancho,
  };
  const refLayout = buildHydraulicLayoutFromCounts(refBounds, {
    numSkimmers,
    numImpulsores,
    numSumideros,
    ladoCaseta,
  });
  const tramosVasoAspiracion =
    circuitRouteLength(refLayout.routes.skimmers) +
    0.45 * numSkimmers +
    drainRouteLength(refLayout.routes.sumidero) +
    (1.6 * numSumideros + 1.1) +
    circuitRouteLength(refLayout.routes.limpiafondos) +
    0.5;
  const tramosVasoImpulsion =
    circuitRouteLength(refLayout.routes.impulsores) + 0.45 * numImpulsores;

  const metrosPerimetralM = round1((tramosVasoAspiracion + tramosVasoImpulsion) * margen);
  // 4 líneas independientes desde centralización a caseta (Skimmers, Sumidero, Limpiafondos, Impulsión) + desagüe
  const metrosZanjaAsp = distanciaCasetaM * 3 * margen;
  const metrosZanjaImp = distanciaCasetaM * 1 * margen;
  const metrosDesague = Math.max(4, Math.min(12, distanciaCasetaM * 0.8)) * margen;
  const metrosZanjaCasetaM = round1(metrosZanjaAsp + metrosZanjaImp + metrosDesague);

  const rawAspTotal = tramosVasoAspiracion * margen + metrosZanjaAsp;
  const rawImpTotal = tramosVasoImpulsion * margen + metrosZanjaImp;

  let metrosPvc50M = 0;
  let metrosPvc63M = 0;
  if (diametroAspiracionMm === 63) metrosPvc63M += rawAspTotal;
  else metrosPvc50M += rawAspTotal;

  if (diametroImpulsionMm === 63) metrosPvc63M += rawImpTotal;
  else metrosPvc50M += rawImpTotal;

  if (diametroDesagueMm === 63) metrosPvc63M += metrosDesague;
  else metrosPvc50M += metrosDesague;

  metrosPvc50M = Math.ceil(metrosPvc50M);
  metrosPvc63M = Math.ceil(metrosPvc63M);
  const metrosTotalesM = metrosPvc50M + metrosPvc63M;

  // 4. Desglose cuantificado de componentes PVC
  const componentes: ComponenteHidraulico[] = [];
  if (metrosPvc63M > 0) {
    componentes.push({
      id: 'tubo-pvc-63',
      concepto: 'Tubería PVC Presión PN16 Ø63 mm',
      categoria: 'tuberia',
      cantidad: metrosPvc63M,
      unidad: 'ml',
      precioUnitario: 6.8,
      subtotal: round2(metrosPvc63M * 6.8),
      diametroMm: 63,
    });
  }
  if (metrosPvc50M > 0) {
    componentes.push({
      id: 'tubo-pvc-50',
      concepto: 'Tubería PVC Presión PN16 Ø50 mm',
      categoria: 'tuberia',
      cantidad: metrosPvc50M,
      unidad: 'ml',
      precioUnitario: 4.5,
      subtotal: round2(metrosPvc50M * 4.5),
      diametroMm: 50,
    });
  }

  const numValvulas = 4 + (volumenM3 > 35 || numSumideros > 1 ? 1 : 0);
  componentes.push({
    id: 'valvulas-bola-pvc',
    concepto: `Válvulas de bola PVC colector (Ø${diametroAspiracionMm}/${diametroImpulsionMm} mm)`,
    categoria: 'valvulas',
    cantidad: numValvulas,
    unidad: 'ud',
    precioUnitario: 18.5,
    subtotal: round2(numValvulas * 18.5),
  });

  const numCodos = 10 + numSkimmers * 2 + numImpulsores * 2 + Math.ceil(distanciaCasetaM / 4);
  componentes.push({
    id: 'codos-pvc',
    concepto: 'Codos 90° / 45° PVC Presión',
    categoria: 'accesorios',
    cantidad: numCodos,
    unidad: 'ud',
    precioUnitario: 2.8,
    subtotal: round2(numCodos * 2.8),
  });

  const numTes = 3 + numSkimmers + numImpulsores;
  componentes.push({
    id: 'tes-colector-pvc',
    concepto: 'Tes, reducciones y colector aspiración/impulsión',
    categoria: 'accesorios',
    cantidad: numTes,
    unidad: 'ud',
    precioUnitario: 4.2,
    subtotal: round2(numTes * 4.2),
  });

  const numManguitos = 6 + numSkimmers + numImpulsores;
  componentes.push({
    id: 'manguitos-enlaces-pvc',
    concepto: 'Manguitos, enlaces 3 piezas y pasamuros',
    categoria: 'accesorios',
    cantidad: numManguitos,
    unidad: 'ud',
    precioUnitario: 2.5,
    subtotal: round2(numManguitos * 2.5),
  });

  const kitsAdhesivo = metrosTotalesM > 65 ? 2 : 1;
  componentes.push({
    id: 'adhesivo-limpiador-pvc',
    concepto: 'Kit adhesivo + limpiador PVC profesional',
    categoria: 'adhesivo',
    cantidad: kitsAdhesivo,
    unidad: 'ud',
    precioUnitario: 24.0,
    subtotal: round2(kitsAdhesivo * 24.0),
  });

  const costeTotal = round2(componentes.reduce((acc, c) => acc + c.subtotal, 0));

  return {
    distanciaCasetaM,
    ladoCaseta,
    incluirHidraulicaEnPresupuesto,
    volumenM3,
    superficieEspejoM2,
    perimetroM,
    caudalDisenoM3h,
    numSkimmers,
    skimmersRecomendados,
    avisoSkimmers,
    numImpulsores,
    numSumideros,
    numTomasLimpiafondos,
    diametroAspiracionMm,
    diametroImpulsionMm,
    diametroDesagueMm,
    velocidadAspiracionMs,
    velocidadImpulsionMs,
    justificacionDiametro,
    metrosPerimetralM,
    metrosZanjaCasetaM,
    metrosPvc50M,
    metrosPvc63M,
    metrosTotalesM,
    componentes,
    costeTotal,
  };
}

function distributeSpan(minVal: number, maxVal: number, count: number): number[] {
  if (count <= 1) return [(minVal + maxVal) / 2];
  const margin = (maxVal - minVal) * 0.18;
  const start = minVal + margin;
  const end = maxVal - margin;
  return Array.from({ length: count }, (_, idx) => start + ((end - start) * idx) / (count - 1));
}

function buildVerticalHeader(
  headerX: number,
  ys: number[],
  joinY: number
): { header: HydraulicPoint2D[]; tees: HydraulicPoint2D[] } {
  if (ys.length === 0) return { header: [], tees: [] };
  const yMin = Math.min(...ys, joinY);
  const yMax = Math.max(...ys, joinY);
  const header =
    yMax - yMin > 1e-5
      ? [
          { x: headerX, y: yMin },
          { x: headerX, y: yMax },
        ]
      : [];
  const tees = ys.map(y => ({ x: headerX, y }));
  return { header, tees };
}

interface LayoutCountsInput {
  numSkimmers: number;
  numImpulsores: number;
  numSumideros: number;
  ladoCaseta: LadoCaseta;
}

function buildHydraulicLayoutFromCounts(
  bounds: PoolBounds2D,
  counts: LayoutCountsInput,
  contour?: ReadonlyArray<{ x: number; y: number }>
): HydraulicLayout2D {
  const cx = (bounds.minX + bounds.maxX) / 2;
  const cy = (bounds.minY + bounds.maxY) / 2;
  const hasContour = Boolean(contour && contour.length >= 3);

  const skY = distributeSpan(bounds.minY, bounds.maxY, counts.numSkimmers);
  const skimmers: HydraulicPoint2D[] = skY.map((y, idx) => ({
    x: hasContour ? (intersectContourHorizontal(contour!, y, 'maxX') ?? bounds.maxX) : bounds.maxX,
    y,
    label: `SK${idx + 1}`,
  }));

  const impY = distributeSpan(bounds.minY, bounds.maxY, counts.numImpulsores);
  const impulsores: HydraulicPoint2D[] = impY.map((y, idx) => ({
    x: hasContour ? (intersectContourHorizontal(contour!, y, 'minX') ?? bounds.minX) : bounds.minX,
    y,
    label: `IMP${idx + 1}`,
  }));

  const rawSumX = bounds.minX + bounds.width * 0.78;
  const sumYList =
    counts.numSumideros > 1
      ? [bounds.minY + bounds.height * 0.34, bounds.minY + bounds.height * 0.66]
      : [cy];
  const sumideros: HydraulicPoint2D[] = sumYList.map((y, idx) => {
    let sx = rawSumX;
    if (hasContour) {
      const leftX = intersectContourHorizontal(contour!, y, 'minX');
      const rightX = intersectContourHorizontal(contour!, y, 'maxX');
      if (leftX !== null && rightX !== null && rightX - leftX > 0.4) {
        sx = leftX + (rightX - leftX) * 0.72;
      }
    }
    return { x: sx, y, label: `SUM${idx + 1}` };
  });
  const sumX =
    sumideros.length === 1
      ? sumideros[0].x
      : (sumideros[0].x + sumideros[sumideros.length - 1].x) / 2;

  const limpiafondos: HydraulicPoint2D = {
    x: cx,
    y: hasContour ? (intersectContourVertical(contour!, cx, 'minY') ?? bounds.minY) : bounds.minY,
    label: 'LF',
  };

  const midSumY =
    sumideros.length === 1
      ? sumideros[0].y
      : (sumideros[0].y + sumideros[sumideros.length - 1].y) / 2;
  const underSlabBranches: Array<HydraulicPoint2D[]> =
    sumideros.length > 1
      ? sumideros.map(s =>
          dedupPolyline([
            { x: s.x, y: s.y },
            { x: sumX, y: midSumY },
          ])
        )
      : [];

  let colector: HydraulicPoint2D;
  let casetaSalida: HydraulicPoint2D;
  let skimmersRoute: HydraulicCircuitRoute;
  let impulsoresRoute: HydraulicCircuitRoute;
  let limpiafondosRoute: HydraulicCircuitRoute;
  let sumideroRoute: HydraulicDrainRoute;

  const minSkY = Math.min(...skY);
  const maxSkY = Math.max(...skY);
  const minImpY = Math.min(...impY);
  const maxImpY = Math.max(...impY);

  switch (counts.ladoCaseta) {
    case 'extremo_somero': {
      const colX = bounds.minX - COLECTOR_OFFSET_OUT;
      const casX = bounds.minX - CASETA_OFFSET_OUT;
      colector = { x: colX, y: cy };
      casetaSalida = { x: casX, y: cy };

      // Impulsores (carril interior en somero -> slot +0.21)
      const impSlot: HydraulicPoint2D = { x: colX, y: cy + 0.21 };
      const impCaseta: HydraulicPoint2D = { x: casX, y: cy + 0.21 };
      const impHdrX = bounds.minX - LANE_0;
      const impHdr = buildVerticalHeader(impHdrX, impY, impSlot.y);
      impulsoresRoute = {
        stubs: impulsores.map(p => [
          { x: p.x, y: p.y },
          { x: impHdrX, y: p.y },
        ]),
        tees: impHdr.tees,
        header: impHdr.header,
        trunk: dedupPolyline([{ x: impHdrX, y: impSlot.y }, impSlot]),
        casetaRun: [impSlot, impCaseta],
        manifoldSlot: impSlot,
      };

      // Sumidero (bajo solera -> sale por somero a y = cy + 0.07 -> carril LANE_1)
      const sumSlot: HydraulicPoint2D = { x: colX, y: cy + 0.07 };
      const sumCaseta: HydraulicPoint2D = { x: casX, y: cy + 0.07 };
      const sumWallX = hasContour
        ? (intersectContourHorizontal(contour!, sumSlot.y, 'minX') ?? bounds.minX)
        : bounds.minX;
      const sumRiser: HydraulicPoint2D = { x: bounds.minX - LANE_1, y: sumSlot.y };
      sumideroRoute = {
        underSlabBranches,
        underSlabMain: dedupPolyline([
          { x: sumX, y: midSumY },
          { x: sumX, y: sumSlot.y },
          { x: sumWallX, y: sumSlot.y },
        ]),
        riserPoint: sumRiser,
        exteriorTrunk: dedupPolyline([{ x: sumWallX, y: sumSlot.y }, sumRiser, sumSlot]),
        casetaRun: [sumSlot, sumCaseta],
        manifoldSlot: sumSlot,
      };

      // Skimmers (carril exterior borde superior LANE_2 -> slot -0.07)
      const skSlot: HydraulicPoint2D = { x: colX, y: cy - 0.07 };
      const skCaseta: HydraulicPoint2D = { x: casX, y: cy - 0.07 };
      const skHdrX = bounds.maxX + LANE_2;
      const skTopY = bounds.minY - LANE_2;
      const skHdr = buildVerticalHeader(skHdrX, skY, minSkY);
      skimmersRoute = {
        stubs: skimmers.map(p => [
          { x: p.x, y: p.y },
          { x: skHdrX, y: p.y },
        ]),
        tees: skHdr.tees,
        header: skHdr.header,
        trunk: dedupPolyline([
          { x: skHdrX, y: minSkY },
          { x: skHdrX, y: skTopY },
          { x: bounds.minX - LANE_2, y: skTopY },
          { x: bounds.minX - LANE_2, y: skSlot.y },
          skSlot,
        ]),
        casetaRun: [skSlot, skCaseta],
        manifoldSlot: skSlot,
      };

      // Limpiafondos (carril exterior borde superior LANE_3 -> slot -0.21)
      const lfSlot: HydraulicPoint2D = { x: colX, y: cy - 0.21 };
      const lfCaseta: HydraulicPoint2D = { x: casX, y: cy - 0.21 };
      const lfLaneY = bounds.minY - LANE_3;
      const lfCornerX = bounds.minX - LANE_3;
      const lfJoin: HydraulicPoint2D = { x: limpiafondos.x, y: lfLaneY };
      limpiafondosRoute = {
        stubs: [[{ x: limpiafondos.x, y: limpiafondos.y }, lfJoin]],
        tees: [lfJoin],
        header: [],
        trunk: dedupPolyline([lfJoin, { x: lfCornerX, y: lfLaneY }, { x: lfCornerX, y: lfSlot.y }, lfSlot]),
        casetaRun: [lfSlot, lfCaseta],
        manifoldSlot: lfSlot,
      };
      break;
    }

    case 'lateral_izquierdo': {
      const colY = bounds.minY - COLECTOR_OFFSET_OUT;
      const casY = bounds.minY - CASETA_OFFSET_OUT;
      colector = { x: cx, y: colY };
      casetaSalida = { x: cx, y: casY };

      // Limpiafondos (carril LANE_0 -> slot cx - 0.07)
      const lfSlot: HydraulicPoint2D = { x: cx - 0.07, y: colY };
      const lfCaseta: HydraulicPoint2D = { x: cx - 0.07, y: casY };
      const lfJoin: HydraulicPoint2D = { x: limpiafondos.x, y: bounds.minY - LANE_0 };
      limpiafondosRoute = {
        stubs: [[{ x: limpiafondos.x, y: limpiafondos.y }, lfJoin]],
        tees: [lfJoin],
        header: [],
        trunk: dedupPolyline([lfJoin, { x: lfSlot.x, y: bounds.minY - LANE_0 }, lfSlot]),
        casetaRun: [lfSlot, lfCaseta],
        manifoldSlot: lfSlot,
      };

      // Sumidero (bajo solera hacia borde superior minY -> carril LANE_1 -> slot cx + 0.07)
      const sumSlot: HydraulicPoint2D = { x: cx + 0.07, y: colY };
      const sumCaseta: HydraulicPoint2D = { x: cx + 0.07, y: casY };
      const sumWallY = hasContour
        ? (intersectContourVertical(contour!, sumX, 'minY') ?? bounds.minY)
        : bounds.minY;
      const sumRiser: HydraulicPoint2D = { x: sumX, y: bounds.minY - LANE_1 };
      sumideroRoute = {
        underSlabBranches,
        underSlabMain: dedupPolyline([
          { x: sumX, y: midSumY },
          { x: sumX, y: sumWallY },
        ]),
        riserPoint: sumRiser,
        exteriorTrunk: dedupPolyline([
          { x: sumX, y: sumWallY },
          sumRiser,
          { x: sumSlot.x, y: bounds.minY - LANE_1 },
          sumSlot,
        ]),
        casetaRun: [sumSlot, sumCaseta],
        manifoldSlot: sumSlot,
      };

      // Skimmers (carril LANE_2 por derecha y arriba -> slot cx + 0.21)
      const skSlot: HydraulicPoint2D = { x: cx + 0.21, y: colY };
      const skCaseta: HydraulicPoint2D = { x: cx + 0.21, y: casY };
      const skHdrX = bounds.maxX + LANE_2;
      const skTopY = bounds.minY - LANE_2;
      const skHdr = buildVerticalHeader(skHdrX, skY, minSkY);
      skimmersRoute = {
        stubs: skimmers.map(p => [
          { x: p.x, y: p.y },
          { x: skHdrX, y: p.y },
        ]),
        tees: skHdr.tees,
        header: skHdr.header,
        trunk: dedupPolyline([
          { x: skHdrX, y: minSkY },
          { x: skHdrX, y: skTopY },
          { x: skSlot.x, y: skTopY },
          skSlot,
        ]),
        casetaRun: [skSlot, skCaseta],
        manifoldSlot: skSlot,
      };

      // Impulsores (carril LANE_3 por izquierda y arriba -> slot cx - 0.21)
      const impSlot: HydraulicPoint2D = { x: cx - 0.21, y: colY };
      const impCaseta: HydraulicPoint2D = { x: cx - 0.21, y: casY };
      const impHdrX = bounds.minX - LANE_3;
      const impTopY = bounds.minY - LANE_3;
      const impHdr = buildVerticalHeader(impHdrX, impY, minImpY);
      impulsoresRoute = {
        stubs: impulsores.map(p => [
          { x: p.x, y: p.y },
          { x: impHdrX, y: p.y },
        ]),
        tees: impHdr.tees,
        header: impHdr.header,
        trunk: dedupPolyline([
          { x: impHdrX, y: minImpY },
          { x: impHdrX, y: impTopY },
          { x: impSlot.x, y: impTopY },
          impSlot,
        ]),
        casetaRun: [impSlot, impCaseta],
        manifoldSlot: impSlot,
      };
      break;
    }

    case 'lateral_derecho': {
      const colY = bounds.maxY + COLECTOR_OFFSET_OUT;
      const casY = bounds.maxY + CASETA_OFFSET_OUT;
      colector = { x: cx, y: colY };
      casetaSalida = { x: cx, y: casY };

      // Sumidero (bajo solera hacia borde inferior maxY -> carril LANE_0 -> slot cx - 0.07)
      const sumSlot: HydraulicPoint2D = { x: cx - 0.07, y: colY };
      const sumCaseta: HydraulicPoint2D = { x: cx - 0.07, y: casY };
      const sumWallY = hasContour
        ? (intersectContourVertical(contour!, sumX, 'maxY') ?? bounds.maxY)
        : bounds.maxY;
      const sumRiser: HydraulicPoint2D = { x: sumX, y: bounds.maxY + LANE_0 };
      sumideroRoute = {
        underSlabBranches,
        underSlabMain: dedupPolyline([
          { x: sumX, y: midSumY },
          { x: sumX, y: sumWallY },
        ]),
        riserPoint: sumRiser,
        exteriorTrunk: dedupPolyline([
          { x: sumX, y: sumWallY },
          sumRiser,
          { x: sumSlot.x, y: bounds.maxY + LANE_0 },
          sumSlot,
        ]),
        casetaRun: [sumSlot, sumCaseta],
        manifoldSlot: sumSlot,
      };

      // Skimmers (carril LANE_1 por derecha y abajo -> slot cx + 0.07)
      const skSlot: HydraulicPoint2D = { x: cx + 0.07, y: colY };
      const skCaseta: HydraulicPoint2D = { x: cx + 0.07, y: casY };
      const skHdrX = bounds.maxX + LANE_1;
      const skBotY = bounds.maxY + LANE_1;
      const skHdr = buildVerticalHeader(skHdrX, skY, maxSkY);
      skimmersRoute = {
        stubs: skimmers.map(p => [
          { x: p.x, y: p.y },
          { x: skHdrX, y: p.y },
        ]),
        tees: skHdr.tees,
        header: skHdr.header,
        trunk: dedupPolyline([
          { x: skHdrX, y: maxSkY },
          { x: skHdrX, y: skBotY },
          { x: skSlot.x, y: skBotY },
          skSlot,
        ]),
        casetaRun: [skSlot, skCaseta],
        manifoldSlot: skSlot,
      };

      // Limpiafondos (carril exterior LANE_2 por derecha y abajo -> slot cx + 0.21)
      const lfSlot: HydraulicPoint2D = { x: cx + 0.21, y: colY };
      const lfCaseta: HydraulicPoint2D = { x: cx + 0.21, y: casY };
      const lfJoin: HydraulicPoint2D = { x: limpiafondos.x, y: bounds.minY - LANE_2 };
      const lfRightX = bounds.maxX + LANE_2;
      const lfBotY = bounds.maxY + LANE_2;
      limpiafondosRoute = {
        stubs: [[{ x: limpiafondos.x, y: limpiafondos.y }, lfJoin]],
        tees: [lfJoin],
        header: [],
        trunk: dedupPolyline([
          lfJoin,
          { x: lfRightX, y: bounds.minY - LANE_2 },
          { x: lfRightX, y: lfBotY },
          { x: lfSlot.x, y: lfBotY },
          lfSlot,
        ]),
        casetaRun: [lfSlot, lfCaseta],
        manifoldSlot: lfSlot,
      };

      // Impulsores (carril exterior LANE_3 por izquierda y abajo -> slot cx - 0.21)
      const impSlot: HydraulicPoint2D = { x: cx - 0.21, y: colY };
      const impCaseta: HydraulicPoint2D = { x: cx - 0.21, y: casY };
      const impHdrX = bounds.minX - LANE_3;
      const impBotY = bounds.maxY + LANE_3;
      const impHdr = buildVerticalHeader(impHdrX, impY, maxImpY);
      impulsoresRoute = {
        stubs: impulsores.map(p => [
          { x: p.x, y: p.y },
          { x: impHdrX, y: p.y },
        ]),
        tees: impHdr.tees,
        header: impHdr.header,
        trunk: dedupPolyline([
          { x: impHdrX, y: maxImpY },
          { x: impHdrX, y: impBotY },
          { x: impSlot.x, y: impBotY },
          impSlot,
        ]),
        casetaRun: [impSlot, impCaseta],
        manifoldSlot: impSlot,
      };
      break;
    }

    case 'extremo_profundo':
    default: {
      const colX = bounds.maxX + COLECTOR_OFFSET_OUT;
      const casX = bounds.maxX + CASETA_OFFSET_OUT;
      colector = { x: colX, y: cy };
      casetaSalida = { x: casX, y: cy };

      // Skimmers (carril interior en profundo LANE_0 -> slot cy - 0.07)
      const skSlot: HydraulicPoint2D = { x: colX, y: cy - 0.07 };
      const skCaseta: HydraulicPoint2D = { x: casX, y: cy - 0.07 };
      const skHdrX = bounds.maxX + LANE_0;
      const skHdr = buildVerticalHeader(skHdrX, skY, skSlot.y);
      skimmersRoute = {
        stubs: skimmers.map(p => [
          { x: p.x, y: p.y },
          { x: skHdrX, y: p.y },
        ]),
        tees: skHdr.tees,
        header: skHdr.header,
        trunk: dedupPolyline([{ x: skHdrX, y: skSlot.y }, skSlot]),
        casetaRun: [skSlot, skCaseta],
        manifoldSlot: skSlot,
      };

      // Sumidero (bajo solera hasta pared profunda maxX -> carril LANE_1 -> slot cy + 0.07)
      const sumSlot: HydraulicPoint2D = { x: colX, y: cy + 0.07 };
      const sumCaseta: HydraulicPoint2D = { x: casX, y: cy + 0.07 };
      const sumWallX = hasContour
        ? (intersectContourHorizontal(contour!, sumSlot.y, 'maxX') ?? bounds.maxX)
        : bounds.maxX;
      const sumRiser: HydraulicPoint2D = { x: bounds.maxX + LANE_1, y: sumSlot.y };
      sumideroRoute = {
        underSlabBranches,
        underSlabMain: dedupPolyline([
          { x: sumX, y: midSumY },
          { x: sumX, y: sumSlot.y },
          { x: sumWallX, y: sumSlot.y },
        ]),
        riserPoint: sumRiser,
        exteriorTrunk: dedupPolyline([{ x: sumWallX, y: sumSlot.y }, sumRiser, sumSlot]),
        casetaRun: [sumSlot, sumCaseta],
        manifoldSlot: sumSlot,
      };

      // Limpiafondos (carril borde superior LANE_2 -> slot cy - 0.21)
      const lfSlot: HydraulicPoint2D = { x: colX, y: cy - 0.21 };
      const lfCaseta: HydraulicPoint2D = { x: casX, y: cy - 0.21 };
      const lfTopY = bounds.minY - LANE_2;
      const lfRightX = bounds.maxX + LANE_2;
      const lfJoin: HydraulicPoint2D = { x: limpiafondos.x, y: lfTopY };
      limpiafondosRoute = {
        stubs: [[{ x: limpiafondos.x, y: limpiafondos.y }, lfJoin]],
        tees: [lfJoin],
        header: [],
        trunk: dedupPolyline([lfJoin, { x: lfRightX, y: lfTopY }, { x: lfRightX, y: lfSlot.y }, lfSlot]),
        casetaRun: [lfSlot, lfCaseta],
        manifoldSlot: lfSlot,
      };

      // Impulsores (carril exterior borde inferior LANE_3 -> slot cy + 0.21)
      const impSlot: HydraulicPoint2D = { x: colX, y: cy + 0.21 };
      const impCaseta: HydraulicPoint2D = { x: casX, y: cy + 0.21 };
      const impHdrX = bounds.minX - LANE_3;
      const impBotY = bounds.maxY + LANE_3;
      const impRightX = bounds.maxX + LANE_3;
      const impHdr = buildVerticalHeader(impHdrX, impY, maxImpY);
      impulsoresRoute = {
        stubs: impulsores.map(p => [
          { x: p.x, y: p.y },
          { x: impHdrX, y: p.y },
        ]),
        tees: impHdr.tees,
        header: impHdr.header,
        trunk: dedupPolyline([
          { x: impHdrX, y: maxImpY },
          { x: impHdrX, y: impBotY },
          { x: impRightX, y: impBotY },
          { x: impRightX, y: impSlot.y },
          impSlot,
        ]),
        casetaRun: [impSlot, impCaseta],
        manifoldSlot: impSlot,
      };
      break;
    }
  }

  const allPts: HydraulicPoint2D[] = [
    { x: bounds.minX, y: bounds.minY },
    { x: bounds.maxX, y: bounds.maxY },
    ...skimmersRoute.stubs.flat(),
    ...skimmersRoute.header,
    ...skimmersRoute.trunk,
    ...skimmersRoute.casetaRun,
    ...impulsoresRoute.stubs.flat(),
    ...impulsoresRoute.header,
    ...impulsoresRoute.trunk,
    ...impulsoresRoute.casetaRun,
    ...limpiafondosRoute.stubs.flat(),
    ...limpiafondosRoute.trunk,
    ...limpiafondosRoute.casetaRun,
    ...sumideroRoute.exteriorTrunk,
    ...sumideroRoute.casetaRun,
    { x: casetaSalida.x - 0.35, y: casetaSalida.y - 0.35 },
    { x: casetaSalida.x + 0.35, y: casetaSalida.y + 0.35 },
  ];

  let minX = bounds.minX;
  let maxX = bounds.maxX;
  let minY = bounds.minY;
  let maxY = bounds.maxY;
  for (const pt of allPts) {
    if (pt.x < minX) minX = pt.x;
    if (pt.x > maxX) maxX = pt.x;
    if (pt.y < minY) minY = pt.y;
    if (pt.y > maxY) maxY = pt.y;
  }

  return {
    skimmers,
    impulsores,
    sumideros,
    limpiafondos,
    colector,
    casetaSalida,
    ladoCaseta: counts.ladoCaseta,
    routes: {
      skimmers: skimmersRoute,
      impulsores: impulsoresRoute,
      limpiafondos: limpiafondosRoute,
      sumidero: sumideroRoute,
    },
    totalBounds: {
      minX,
      maxX,
      minY,
      maxY,
      width: maxX - minX,
      height: maxY - minY,
    },
  };
}

export function computeHydraulicLayout2D(
  bounds: PoolBounds2D,
  calculo: HidraulicaCalculo,
  contour?: ReadonlyArray<{ x: number; y: number }>
): HydraulicLayout2D {
  return buildHydraulicLayoutFromCounts(
    bounds,
    {
      numSkimmers: calculo.numSkimmers,
      numImpulsores: calculo.numImpulsores,
      numSumideros: calculo.numSumideros,
      ladoCaseta: calculo.ladoCaseta,
    },
    contour
  );
}
