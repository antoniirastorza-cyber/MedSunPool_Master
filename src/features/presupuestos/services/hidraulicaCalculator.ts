import { GrupoFiltracion } from '../../../types';
import {
  ComponenteHidraulico,
  ConfiguracionHidraulica,
  HidraulicaCalculo,
  LadoCaseta,
} from '../types/presupuestos';
import { PoolBounds2D } from '../utils/pool3DGeometry';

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

export interface HydraulicLayout2D {
  skimmers: HydraulicPoint2D[];
  impulsores: HydraulicPoint2D[];
  sumideros: HydraulicPoint2D[];
  limpiafondos: HydraulicPoint2D;
  colector: HydraulicPoint2D;
  casetaSalida: HydraulicPoint2D;
  ladoCaseta: LadoCaseta;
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

  // 3. Metros lineales de tubería PVC (+15% por bajantes, zanjas y recortes)
  const margen = 1.15;
  const tramosVasoAspiracion =
    largo * 0.45 +
    ancho * 0.55 * numSkimmers +
    (largo * 0.65 + 1.4) * numSumideros +
    (largo * 0.5 + 1.2);
  const tramosVasoImpulsion = largo * 0.85 + ancho * 0.55 * numImpulsores;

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

export function computeHydraulicLayout2D(
  bounds: PoolBounds2D,
  calculo: HidraulicaCalculo
): HydraulicLayout2D {
  const skY = distributeSpan(bounds.minY, bounds.maxY, calculo.numSkimmers);
  const skimmers: HydraulicPoint2D[] = skY.map((y, idx) => ({
    x: bounds.maxX,
    y,
    label: `SK${idx + 1}`,
  }));

  const impY = distributeSpan(bounds.minY, bounds.maxY, calculo.numImpulsores);
  const impulsores: HydraulicPoint2D[] = impY.map((y, idx) => ({
    x: bounds.minX,
    y,
    label: `IMP${idx + 1}`,
  }));

  const sumX = bounds.minX + bounds.width * 0.78;
  const sumYList =
    calculo.numSumideros > 1
      ? [bounds.minY + bounds.height * 0.34, bounds.minY + bounds.height * 0.66]
      : [(bounds.minY + bounds.maxY) / 2];
  const sumideros: HydraulicPoint2D[] = sumYList.map((y, idx) => ({
    x: sumX,
    y,
    label: `SUM${idx + 1}`,
  }));

  const limpiafondos: HydraulicPoint2D = {
    x: (bounds.minX + bounds.maxX) / 2,
    y: bounds.minY,
    label: 'LF',
  };

  let colector: HydraulicPoint2D;
  let casetaSalida: HydraulicPoint2D;
  const offsetOut = 0.72;
  const runOut = 1.15;

  switch (calculo.ladoCaseta) {
    case 'extremo_somero':
      colector = { x: bounds.minX - offsetOut, y: 0 };
      casetaSalida = { x: bounds.minX - offsetOut - runOut, y: 0 };
      break;
    case 'lateral_izquierdo':
      colector = { x: 0, y: bounds.minY - offsetOut };
      casetaSalida = { x: 0, y: bounds.minY - offsetOut - runOut };
      break;
    case 'lateral_derecho':
      colector = { x: 0, y: bounds.maxY + offsetOut };
      casetaSalida = { x: 0, y: bounds.maxY + offsetOut + runOut };
      break;
    case 'extremo_profundo':
    default:
      colector = { x: bounds.maxX + offsetOut, y: 0 };
      casetaSalida = { x: bounds.maxX + offsetOut + runOut, y: 0 };
      break;
  }

  return {
    skimmers,
    impulsores,
    sumideros,
    limpiafondos,
    colector,
    casetaSalida,
    ladoCaseta: calculo.ladoCaseta,
  };
}
