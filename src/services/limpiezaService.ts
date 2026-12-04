import { collection, deleteDoc, doc, getDoc, getDocs, query, setDoc } from 'firebase/firestore';
import { FIRESTORE_COLLECTIONS } from '../constants/firestore';
import {
  ComponenteAuxiliarLimpieza,
  ConfiguracionLimpieza,
  GamaLimpieza,
  LineaLimpieza,
  RobotLimpiador,
  SistemaTradicional,
  ValidacionRobot,
} from '../types/limpieza';
import { db } from './firebase';

// ============================================================
// COLECCIONES
// ============================================================

const COL_SISTEMAS = FIRESTORE_COLLECTIONS.LIMPIEZA_SISTEMAS_TRADICIONALES;
const COL_ROBOTS = FIRESTORE_COLLECTIONS.ROBOTS_LIMPIADORES;
const COL_COMPONENTES = FIRESTORE_COLLECTIONS.LIMPIEZA_COMPONENTES;
const COL_CONFIG = FIRESTORE_COLLECTIONS.CONFIGURACION_LIMPIEZA;

// ============================================================
// FUNCIONES DE LECTURA
// ============================================================

export async function getSistemas(): Promise<SistemaTradicional[]> {
  const q = query(collection(db, COL_SISTEMAS));
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() }) as SistemaTradicional);
}

export async function getSistemaById(id: string): Promise<SistemaTradicional | null> {
  const docRef = doc(db, COL_SISTEMAS, id);
  const snap = await getDoc(docRef);
  return snap.exists() ? ({ id: snap.id, ...snap.data() } as SistemaTradicional) : null;
}

export async function getRobots(): Promise<RobotLimpiador[]> {
  const q = query(collection(db, COL_ROBOTS));
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() }) as RobotLimpiador);
}

export async function getRobotById(id: string): Promise<RobotLimpiador | null> {
  const docRef = doc(db, COL_ROBOTS, id);
  const snap = await getDoc(docRef);
  return snap.exists() ? ({ id: snap.id, ...snap.data() } as RobotLimpiador) : null;
}

export async function getComponentes(): Promise<ComponenteAuxiliarLimpieza[]> {
  const q = query(collection(db, COL_COMPONENTES));
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() }) as ComponenteAuxiliarLimpieza);
}

export async function getConfiguracion(): Promise<ConfiguracionLimpieza | null> {
  const docRef = doc(db, COL_CONFIG, 'configuracion_general');
  const snap = await getDoc(docRef);
  return snap.exists() ? ({ id: snap.id, ...snap.data() } as ConfiguracionLimpieza) : null;
}

// ============================================================
// FUNCIONES DE ESCRITURA
// ============================================================

export async function saveRobot(robot: Partial<RobotLimpiador>): Promise<void> {
  const id = robot.id || `robot_${Date.now()}`;
  await setDoc(doc(db, COL_ROBOTS, id), { ...robot, id }, { merge: true });
}

export async function deleteRobot(id: string): Promise<void> {
  await deleteDoc(doc(db, COL_ROBOTS, id));
}

export async function saveComponente(comp: Partial<ComponenteAuxiliarLimpieza>): Promise<void> {
  const id = comp.id || `comp_${Date.now()}`;
  await setDoc(doc(db, COL_COMPONENTES, id), { ...comp, id }, { merge: true });
}

export async function deleteComponente(id: string): Promise<void> {
  await deleteDoc(doc(db, COL_COMPONENTES, id));
}

export async function saveConfiguracion(config: Partial<ConfiguracionLimpieza>): Promise<void> {
  await setDoc(doc(db, COL_CONFIG, 'configuracion_general'), config, { merge: true });
}

// ============================================================
// FUNCIONES DE CÁLCULO
// ============================================================

/**
 * Recomienda el robot óptimo según volumen y gama
 */
export function recomendarRobot(volumen_m3: number, gama_usuario: GamaLimpieza): string {
  if (volumen_m3 <= 30) {
    if (gama_usuario === 'economica') return 'aquasphere_asr_105';
    if (gama_usuario === 'media') return 'aiper_scuba_se';
    return 'zodiac_xa_5095_iq';
  }

  if (volumen_m3 > 30 && volumen_m3 <= 60) {
    if (gama_usuario === 'economica') return 'streme_7310';
    if (gama_usuario === 'media') return 'zodiac_sweepy_swy3500';
    return 'dolphin_formula_30';
  }

  // volumen > 60
  if (gama_usuario === 'economica') return 'zodiac_sweepy_swy3500';
  if (gama_usuario === 'media') return 'dolphin_formula_30';
  return 'dolphin_active_x55';
}

/**
 * Valida si un robot es compatible con el volumen
 */
export function validarRobotParaVolumen(
  robot: RobotLimpiador,
  volumen_m3: number
): ValidacionRobot {
  if (volumen_m3 > robot.volumen_maximo_m3) {
    return {
      valido: false,
      mensaje: `Robot máximo para ${robot.volumen_maximo_m3} m³. Tu piscina tiene ${volumen_m3} m³. Se recomienda modelo más potente.`,
    };
  }
  return { valido: true, mensaje: 'Robot compatible con tu piscina' };
}

/**
 * Calcula el coste de mantenimiento anual
 */
export function calcularCostoMantenerAnual(
  robot: RobotLimpiador | null,
  config: ConfiguracionLimpieza
): {
  mantenimiento_robot: number;
  mantenimiento_filtro: number;
  quimicos: number;
  electricidad_robot: number;
  total: number;
} {
  const mantenimiento_robot = robot?.mantenimiento_anual_estimado || 0;
  const mantenimiento_filtro = 150; // Filtro + skimmer
  const quimicos = config.coste_quimicos_anual_estimado || 200;

  // Electricidad robot: consumo_w × horas_ciclo × ciclos_semana × 52 semanas ÷ 1000 × 0.15€/kWh
  const electricidad_robot = robot
    ? Math.round(((robot.consumo_electrico_w * robot.tiempo_ciclo_horas * 2 * 52) / 1000) * 0.15)
    : 0;

  return {
    mantenimiento_robot,
    mantenimiento_filtro,
    quimicos,
    electricidad_robot,
    total: mantenimiento_robot + mantenimiento_filtro + quimicos + electricidad_robot,
  };
}

/**
 * Genera una línea de presupuesto completa
 */
export async function generarLineaLimpieza(
  volumen_m3: number,
  gama: GamaLimpieza,
  robotIdOverride?: string,
  incluirRobot: boolean = true,
  componentesSeleccionados?: string[]
): Promise<LineaLimpieza> {
  // Obtener datos
  const [sistemas, robots, componentes, config] = await Promise.all([
    getSistemas(),
    getRobots(),
    getComponentes(),
    getConfiguracion(),
  ]);

  const sistemaBasico = sistemas.find(s => s.obligatorio) || sistemas[0];
  const cfg =
    config ||
    ({
      margen_instalacion_robot_porcentaje: 20,
      iva_porcentaje: 21,
      coste_quimicos_anual_estimado: 200,
    } as ConfiguracionLimpieza);

  // Robot recomendado o seleccionado
  let robot: RobotLimpiador | null = null;
  if (incluirRobot) {
    const robotId = robotIdOverride || recomendarRobot(volumen_m3, gama);
    robot = robots.find(r => r.id === robotId && r.activo) || null;
  }

  // Componentes
  const compsActivos = componentes.filter(c => c.activo);
  const compsSeleccion = componentesSeleccionados
    ? compsActivos.filter(c => componentesSeleccionados.includes(c.id))
    : compsActivos.filter(c => c.seleccionado_por_defecto || !c.opcional);

  // Cálculos
  const coste_sistema_basico = sistemaBasico.precio_total;
  const coste_robot = robot?.precio || 0;
  const coste_componentes = compsSeleccion.reduce((sum, c) => sum + c.precio, 0);
  const coste_total_componentes = coste_sistema_basico + coste_robot + coste_componentes;

  const coste_instalacion_robot = robot
    ? Math.round(coste_robot * (cfg.margen_instalacion_robot_porcentaje / 100))
    : 0;

  const coste_total_sin_iva = coste_total_componentes + coste_instalacion_robot;
  const iva = Math.round(coste_total_sin_iva * (cfg.iva_porcentaje / 100) * 100) / 100;
  const coste_total_con_iva = coste_total_sin_iva + iva;

  const mantenimiento = calcularCostoMantenerAnual(robot, cfg);

  return {
    id: `limp_${Date.now()}`,
    modo: robotIdOverride ? 'personalizacion_manual' : 'recomendacion_automatica',
    volumen_piscina_m3: volumen_m3,
    gama_usuario: gama,
    sistema_basico: {
      id: sistemaBasico.id,
      nombre: sistemaBasico.nombre,
      obligatorio: true,
      precio: sistemaBasico.precio_total,
      descripcion: sistemaBasico.descripcion,
      subtotal: sistemaBasico.precio_total,
    },
    robot_limpiador: robot
      ? {
          id: robot.id,
          nombre: robot.nombre,
          tipo: robot.tipo,
          gama: robot.gama,
          volumen_maximo: robot.volumen_maximo_m3,
          tiempo_ciclo: `${robot.tiempo_ciclo_horas}h`,
          limpia: robot.limpia,
          caracteristicas: robot.caracteristicas,
          precio: robot.precio,
          seleccionado: true,
          subtotal: robot.precio,
        }
      : null,
    componentes_auxiliares: compsSeleccion.map(c => ({
      id: c.id,
      nombre: c.nombre,
      precio: c.precio,
      cantidad: 1,
      opcional: c.opcional,
      seleccionado: true,
      subtotal: c.precio,
    })),
    calculos: {
      coste_sistema_basico,
      coste_robot,
      coste_componentes_auxiliares: coste_componentes,
      coste_total_componentes,
      margen_instalacion_robot_porcentaje: cfg.margen_instalacion_robot_porcentaje,
      coste_instalacion_robot,
      coste_mano_obra_total: coste_instalacion_robot,
      coste_total_sin_iva,
      iva_porcentaje: cfg.iva_porcentaje,
      iva,
      coste_total_con_iva,
      mantenimiento_anual_estimado: mantenimiento.mantenimiento_robot,
      coste_quimicos_anual: mantenimiento.quimicos,
      coste_electricidad_robot_anual: mantenimiento.electricidad_robot,
      coste_total_mantenimiento_anual: mantenimiento.total,
    },
  };
}

// ============================================================
// SEED DATA
// ============================================================

export async function seedLimpiezaData(): Promise<void> {
  console.log('Seeding limpieza data...');

  // 1. Sistema tradicional obligatorio
  const sistemaBasico: Omit<SistemaTradicional, 'id'> = {
    nombre: 'Sistema de Limpieza Básico',
    descripcion:
      'Skimmer + Filtro arena 60cm + Bomba filtración 1.5CV + Sumidero fondo + 2 impulsiones',
    componentes_incluidos: [
      'skimmer',
      'filtro_arena_60cm',
      'bomba_filtracion_1_5cv',
      'sumidero_fondo',
      'impulsiones_2x',
    ],
    precio_total: 1500,
    aplicable_a_todos: true,
    obligatorio: true,
    activo: true,
  };
  await setDoc(doc(db, COL_SISTEMAS, 'sistema_limpieza_basico'), {
    id: 'sistema_limpieza_basico',
    ...sistemaBasico,
  });

  // 2. Robots limpiadores (9 modelos)
  const robots: Array<Omit<RobotLimpiador, 'id'> & { id: string }> = [
    // ECONÓMICA
    {
      id: 'aquasphere_asr_105',
      nombre: 'Aquasphere ASR 105',
      tipo: 'con_cable_hidraulico',
      gama: 'economica',
      volumen_maximo_m3: 30,
      tiempo_ciclo_horas: 2.5,
      limpia: ['fondo', 'paredes'],
      acceso_filtro: 'superior',
      caracteristicas: {
        con_cable: true,
        cable_hidraulico: true,
        wifi: false,
        app: false,
        cepillo_doble: false,
        filtro_ultrafino: false,
      },
      precio: 950,
      mantenimiento_anual_estimado: 150,
      consumo_electrico_w: 200,
      activo: true,
    },
    {
      id: 'wybot_etron_i20',
      nombre: 'Wybot Etron I20',
      tipo: 'bateria',
      gama: 'economica',
      volumen_maximo_m3: 25,
      tiempo_ciclo_horas: 1.5,
      limpia: ['fondo'],
      acceso_filtro: 'superior',
      caracteristicas: {
        con_cable: false,
        cable_hidraulico: false,
        wifi: false,
        app: false,
        cepillo_doble: false,
        filtro_ultrafino: false,
      },
      precio: 750,
      mantenimiento_anual_estimado: 100,
      consumo_electrico_w: 0, // Batería
      activo: true,
    },
    {
      id: 'streme_7310',
      nombre: 'Streme 7310',
      tipo: 'con_cable_electrico',
      gama: 'economica',
      volumen_maximo_m3: 50,
      tiempo_ciclo_horas: 2,
      limpia: ['fondo', 'paredes'],
      acceso_filtro: 'lateral',
      caracteristicas: {
        con_cable: true,
        cable_hidraulico: false,
        wifi: false,
        app: false,
        cepillo_doble: false,
        filtro_ultrafino: false,
      },
      precio: 1050,
      mantenimiento_anual_estimado: 120,
      consumo_electrico_w: 180,
      activo: true,
    },
    // MEDIA
    {
      id: 'aiper_scuba_se',
      nombre: 'Aiper Scuba SE',
      tipo: 'bateria',
      gama: 'media',
      volumen_maximo_m3: 80,
      tiempo_ciclo_horas: 2,
      limpia: ['fondo', 'paredes'],
      acceso_filtro: 'superior',
      caracteristicas: {
        con_cable: false,
        cable_hidraulico: false,
        wifi: false,
        app: true,
        cepillo_doble: true,
        filtro_ultrafino: false,
      },
      precio: 1250,
      mantenimiento_anual_estimado: 100,
      consumo_electrico_w: 0,
      activo: true,
    },
    {
      id: 'zodiac_sweepy_swy3500',
      nombre: 'Zodiac Sweepy SWY 3500',
      tipo: 'con_cable_hidraulico',
      gama: 'media',
      volumen_maximo_m3: 60,
      tiempo_ciclo_horas: 3,
      limpia: ['fondo', 'paredes', 'linea_flotacion'],
      acceso_filtro: 'superior',
      caracteristicas: {
        con_cable: true,
        cable_hidraulico: true,
        wifi: false,
        app: false,
        cepillo_doble: true,
        filtro_ultrafino: true,
      },
      precio: 1450,
      mantenimiento_anual_estimado: 180,
      consumo_electrico_w: 250,
      activo: true,
    },
    {
      id: 'niya_sonar_f5',
      nombre: 'Niya Sonar F5',
      tipo: 'bateria',
      gama: 'media',
      volumen_maximo_m3: 40,
      tiempo_ciclo_horas: 2.5,
      limpia: ['fondo', 'paredes'],
      acceso_filtro: 'superior',
      caracteristicas: {
        con_cable: false,
        cable_hidraulico: false,
        wifi: true,
        app: true,
        cepillo_doble: false,
        filtro_ultrafino: false,
      },
      precio: 1350,
      mantenimiento_anual_estimado: 120,
      consumo_electrico_w: 0,
      activo: true,
    },
    // PREMIUM
    {
      id: 'dolphin_formula_30',
      nombre: 'Dolphin Formula 30',
      tipo: 'con_cable_hidraulico',
      gama: 'premium',
      volumen_maximo_m3: 80,
      tiempo_ciclo_horas: 2.5,
      limpia: ['fondo', 'paredes', 'linea_flotacion'],
      acceso_filtro: 'superior',
      caracteristicas: {
        con_cable: true,
        cable_hidraulico: true,
        wifi: true,
        app: true,
        cepillo_doble: true,
        filtro_ultrafino: true,
      },
      precio: 1850,
      mantenimiento_anual_estimado: 200,
      consumo_electrico_w: 180,
      activo: true,
    },
    {
      id: 'dolphin_active_x55',
      nombre: 'Dolphin Active X55',
      tipo: 'con_cable_hidraulico',
      gama: 'premium',
      volumen_maximo_m3: 120,
      tiempo_ciclo_horas: 2,
      limpia: ['fondo', 'paredes', 'linea_flotacion'],
      acceso_filtro: 'superior',
      caracteristicas: {
        con_cable: true,
        cable_hidraulico: true,
        wifi: true,
        app: true,
        cepillo_doble: true,
        filtro_ultrafino: true,
      },
      precio: 3000,
      mantenimiento_anual_estimado: 250,
      consumo_electrico_w: 200,
      activo: true,
    },
    {
      id: 'zodiac_xa_5095_iq',
      nombre: 'Zodiac XA 5095 iQ',
      tipo: 'con_cable_hidraulico',
      gama: 'premium',
      volumen_maximo_m3: 90,
      tiempo_ciclo_horas: 2.5,
      limpia: ['fondo', 'paredes', 'linea_flotacion'],
      acceso_filtro: 'superior',
      caracteristicas: {
        con_cable: true,
        cable_hidraulico: true,
        wifi: true,
        app: true,
        cepillo_doble: true,
        filtro_ultrafino: true,
      },
      precio: 1700,
      mantenimiento_anual_estimado: 180,
      consumo_electrico_w: 160,
      activo: true,
    },
  ];

  for (const robot of robots) {
    await setDoc(doc(db, COL_ROBOTS, robot.id), robot);
  }

  // 3. Componentes auxiliares (3)
  const componentes: Array<Omit<ComponenteAuxiliarLimpieza, 'id'> & { id: string }> = [
    {
      id: 'red_barrido',
      nombre: 'Red de barrido manual',
      tipo: 'herramienta_manual',
      precio: 45,
      aplicable_a: ['limpieza_tradicional'],
      opcional: false,
      seleccionado_por_defecto: true,
      activo: true,
    },
    {
      id: 'cepillo_pared',
      nombre: 'Cepillo de pared con mango',
      tipo: 'herramienta_manual',
      precio: 30,
      aplicable_a: ['limpieza_tradicional'],
      opcional: true,
      seleccionado_por_defecto: false,
      activo: true,
    },
    {
      id: 'maquina_limpieza_manual',
      nombre: 'Máquina de limpieza manual (aspirador)',
      tipo: 'herramienta_manual',
      precio: 180,
      aplicable_a: ['limpieza_tradicional'],
      opcional: true,
      seleccionado_por_defecto: false,
      activo: true,
    },
  ];

  for (const comp of componentes) {
    await setDoc(doc(db, COL_COMPONENTES, comp.id), comp);
  }

  // 4. Configuración global
  const configuracion: ConfiguracionLimpieza = {
    id: 'configuracion_general',
    mostrar_personalizacion_presupuestos: true,
    incluir_sistema_basico_obligatorio: true,
    mostrar_robots_opcionales: true,
    recomendacion_automatica_habilitada: true,
    componentes_manual_obligatorios: ['red_barrido'],
    margen_instalacion_robot_porcentaje: 20,
    iva_porcentaje: 21,
    coste_quimicos_anual_estimado: 200,
  };
  await setDoc(doc(db, COL_CONFIG, 'configuracion_general'), configuracion);

  console.log('Limpieza data seeded successfully!');
}

// Export como objeto para consistencia
export const limpiezaService = {
  getSistemas,
  getSistemaById,
  getRobots,
  getRobotById,
  getComponentes,
  getConfiguracion,
  saveRobot,
  deleteRobot,
  saveComponente,
  deleteComponente,
  saveConfiguracion,
  recomendarRobot,
  validarRobotParaVolumen,
  calcularCostoMantenerAnual,
  generarLineaLimpieza,
  seedLimpiezaData,
};
