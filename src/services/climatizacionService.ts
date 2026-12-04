import { collection, deleteDoc, doc, getDoc, getDocs, query, setDoc } from 'firebase/firestore';
import {
  ComponenteAuxiliarClimatizacion,
  ConfiguracionClimatizacion,
  GamaClimatizacion,
  LineaClimatizacion,
  SistemaClimatizacion,
  TipoSistemaClimatizacion,
} from '../types/climatizacion';
import { db } from './firebase';

const COL_SISTEMAS = 'climatizacion_sistemas';
const COL_MODELOS = 'climatizacion_modelos';
const COL_AUX = 'climatizacion_componentes_auxiliares';
const COL_CONFIG = 'configuracion_climatizacion';

export const climatizacionService = {
  // --- CÁLCULOS FÍSICOS ---

  /**
   * Calcula potencia necesaria de BC (ISO 12241 simplificada)
   * Potencia (kW) = Volumen (m³) × ΔT × 1.163 ÷ Tiempo (h)
   */
  calcularPotenciaBC: (
    volumenM3: number,
    tempDeseada: number = 28,
    tempInicial: number = 20, // Temp media al inicio de temporada
    horasCalentamiento: number = 24
  ): number => {
    const deltaT = tempDeseada - tempInicial;
    const potencia = (volumenM3 * deltaT * 1.163) / horasCalentamiento;
    // Mínimo 3kW por seguridad
    return Math.max(3, Math.round(potencia * 10) / 10);
  },

  /**
   * Calcula superficie de paneles solares (ASHRAE simplificada)
   * Superficie = Volumen * 0.3 (Zona templada estandar)
   */
  calcularSuperficiePaneles: (volumenM3: number): number => {
    // Mínimo 5m2
    return Math.max(5, Math.round(volumenM3 * 0.3 * 10) / 10);
  },

  /**
   * Estima coste electricidad anual
   * (Potencia * Horas / COP) * PrecioKWh
   */
  calcularCosteAnual: (
    potenciaKW: number,
    cop: number = 5.5,
    precioKWh: number = 0.3,
    horasAnuales: number = 1200 // Mayo-Septiembre aprox
  ): number => {
    const consumoKWh = (potenciaKW * horasAnuales) / cop;
    return Math.round(consumoKWh * precioKWh);
  },

  // --- FIRESTORE FETCH ---

  getSistemas: async (): Promise<SistemaClimatizacion[]> => {
    const q = query(collection(db, COL_SISTEMAS));
    const snap = await getDocs(q);
    return snap.docs.map(d => d.data() as SistemaClimatizacion);
  },

  getComponentesAuxiliares: async (): Promise<ComponenteAuxiliarClimatizacion[]> => {
    const q = query(collection(db, COL_AUX));
    const snap = await getDocs(q);
    return snap.docs.map(d => d.data() as ComponenteAuxiliarClimatizacion);
  },

  getConfiguracion: async (): Promise<ConfiguracionClimatizacion> => {
    const ref = doc(db, COL_CONFIG, 'configuracion_general');
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as ConfiguracionClimatizacion;
    }
    // Default fallback
    return {
      id: 'configuracion_general',
      mostrar_personalizacion_presupuestos: true,
      incluir_mantenimiento_opcional: true,
      modo_predefinido_por_defecto: true,
      margen_instalacion_porcentaje: 25,
      iva_porcentaje: 21,
      precio_electricidad_kwh: 0.3,
      componentes_auxiliares_obligatorios: ['bomba_filtracion', 'valvula_selectora'],
      componentes_auxiliares_opcionales: ['manta_termica', 'aislamiento_tuberias'],
    };
  },

  // --- LÓGICA DE NEGOCIO ---

  /**
   * Genera el objeto de presupuesto completo (Recomendación Automática)
   */
  generarPresupuestoClimatizacion: async (
    volumenM3: number,
    tipoPreferido: TipoSistemaClimatizacion = 'hibrido',
    gamaPreferida?: GamaClimatizacion
  ): Promise<LineaClimatizacion | null> => {
    // 1. Obtener Datos Maestros
    const sistemas = await climatizacionService.getSistemas();
    const auxiliares = await climatizacionService.getComponentesAuxiliares();
    const config = await climatizacionService.getConfiguracion();

    // 2. Calcular Necesidades
    const potenciaBC = climatizacionService.calcularPotenciaBC(volumenM3);
    const supSolar = climatizacionService.calcularSuperficiePaneles(volumenM3);

    // 3. Determinar Gama (si no es forzada)
    // Lógica simple: Piscinas grandes (>80m3) -> Premium, Pequeñas (<30) -> Economica
    let gama: GamaClimatizacion = gamaPreferida || 'media';
    if (!gamaPreferida) {
      if (volumenM3 < 30) gama = 'economica';
      else if (volumenM3 > 80) gama = 'premium';
      else gama = 'media';
    }

    // 4. Buscar Sistemas de Precio Base
    // Necesitamos el sistema de precio de BC y Solar correspondiente a la gama
    const sistemaBC = sistemas.find(s => s.tipo === 'bomba_calor' && s.gama === gama);
    const sistemaSolar = sistemas.find(s => s.tipo === 'paneles_solares' && s.gama === gama);

    // Fallbacks si no existen datos exactos (usar media)
    const fallbackBC = sistemas.find(s => s.tipo === 'bomba_calor' && s.gama === 'media');
    const fallbackSolar = sistemas.find(s => s.tipo === 'paneles_solares' && s.gama === 'media');

    const refBC = sistemaBC || fallbackBC;
    const refSolar = sistemaSolar || fallbackSolar;

    if (!refBC || !refSolar) return null; // Error critico datos no cargados

    // 5. Construir Objetos
    const linea: LineaClimatizacion = {
      id: `clim_${Date.now()}`,
      tipo_sistema: tipoPreferido,
      modo: 'recomendacion_automatica',
      volumen_piscina_m3: volumenM3,
      temperatura_deseada: 28,
      componentes_auxiliares: [],
      calculos: {
        coste_componentes: 0,
        margen_instalacion_porcentaje: config.margen_instalacion_porcentaje,
        coste_instalacion: 0,
        coste_total_sin_iva: 0,
        iva_porcentaje: config.iva_porcentaje,
        iva: 0,
        coste_total_con_iva: 0,
        coste_anual_estimado: {
          incluir: true,
          texto: '',
          coste_electricidad: 0,
        },
      },
      fecha_creacion: new Date().toISOString(),
    };

    // Añadir BC si aplica
    if (tipoPreferido === 'bomba_calor' || tipoPreferido === 'hibrido') {
      linea.bomba_calor = {
        sistema_id: refBC.id,
        potencia_calculada_kw: potenciaBC,
        potencia_seleccionada_kw: potenciaBC, // Por defecto igual
        gama: gama,
        precio_unitario: (refBC.precio_base_por_kw || 200) * potenciaBC, // Precio Base aproximado paramétrico
        cantidad: 1,
        subtotal: (refBC.precio_base_por_kw || 200) * potenciaBC,
      };
    }

    // Añadir Solar si aplica
    if (tipoPreferido === 'paneles_solares' || tipoPreferido === 'hibrido') {
      linea.paneles_solares = {
        sistema_id: refSolar.id,
        superficie_calculada_m2: supSolar,
        superficie_seleccionada_m2: supSolar,
        gama: gama,
        precio_por_m2: refSolar.precio_base_por_m2 || 200,
        cantidad: supSolar,
        subtotal: supSolar * (refSolar.precio_base_por_m2 || 200),
      };
    }

    // Añadir Componentes Auxiliares (Filtrando por gama si queremos ser finos, o genéricos)
    // Filtramos componentes aplicables al sistema y que sean "obligatorios" según config
    // Opcionales se añaden pero con opcional=true? No, el recomendador añade lo estándar.

    // Buscar componentes obligatorios
    // Simplificamos: Añadimos Bomba Filtración y Válvula Selectora y Termostato que coincidan con la gama
    // Si no hay de la gama, usamos cualquiera (fallback)

    const tiposObligatorios = config.componentes_auxiliares_obligatorios || [
      'bomba_filtracion',
      'valvula_selectora',
    ];

    tiposObligatorios.forEach(tipo => {
      // Find best match matching gama
      let comp = auxiliares.find(a => a.tipo === tipo && a.gama === gama);
      if (!comp) comp = auxiliares.find(a => a.tipo === tipo); // Fallback

      if (comp) {
        linea.componentes_auxiliares.push({
          id: comp.id,
          nombre: comp.nombre,
          precio: comp.precio,
          cantidad: 1,
          subtotal: comp.precio,
          opcional: comp.opcional,
        });
      }
    });

    // Añadir manta térmica si es híbrido o BC económica como recomendación?
    // Dejamos opcionales fuera del automático por ahora, o añadimos marcados opcional.

    // 6. Totales
    const subtotalBC = linea.bomba_calor?.subtotal || 0;
    const subtotalSolar = linea.paneles_solares?.subtotal || 0;
    const subtotalAux = linea.componentes_auxiliares.reduce((acc, c) => acc + c.subtotal, 0);

    const costeMateriales = subtotalBC + subtotalSolar + subtotalAux;
    const costeInstalacion = costeMateriales * (config.margen_instalacion_porcentaje / 100);
    const costeSinIva = costeMateriales + costeInstalacion;
    const iva = costeSinIva * (config.iva_porcentaje / 100);
    const costeConIva = costeSinIva + iva;

    linea.calculos.coste_componentes = costeMateriales;
    linea.calculos.coste_instalacion = costeInstalacion;
    linea.calculos.coste_total_sin_iva = costeSinIva;
    linea.calculos.iva = iva;
    linea.calculos.coste_total_con_iva = costeConIva;

    // Estimación consumo
    if (linea.bomba_calor) {
      const costeElec = climatizacionService.calcularCosteAnual(
        linea.bomba_calor.potencia_seleccionada_kw,
        refBC.cop_promedio || 5.5,
        config.precio_electricidad_kwh
      );
      linea.calculos.coste_anual_estimado = {
        incluir: true,
        coste_electricidad: costeElec,
        texto: `Estimado ${costeElec} €/año (Bomba de Calor, Mayo-Sept)`,
      };
    }

    return linea;
  },

  // --- CRUD ADMIN ---

  saveSistema: async (sistema: SistemaClimatizacion): Promise<void> => {
    await setDoc(doc(db, COL_SISTEMAS, sistema.id), sistema, { merge: true });
  },

  deleteSistema: async (id: string): Promise<void> => {
    await deleteDoc(doc(db, COL_SISTEMAS, id));
  },

  // --- SEED / CARGA DATOS ---
  seedClimatizacionData: async () => {
    // 1. Configuración General
    const config: ConfiguracionClimatizacion = {
      id: 'configuracion_general',
      mostrar_personalizacion_presupuestos: true,
      incluir_mantenimiento_opcional: true,
      modo_predefinido_por_defecto: true,
      margen_instalacion_porcentaje: 25,
      iva_porcentaje: 21,
      precio_electricidad_kwh: 0.3,
      componentes_auxiliares_obligatorios: ['bomba_filtracion', 'valvula_selectora', 'termostato'],
      componentes_auxiliares_opcionales: ['manta_termica', 'aislamiento_tuberias'],
    };
    await setDoc(doc(db, COL_CONFIG, config.id), config);

    // 2. Sistemas (9 docs)
    const sistemas: SistemaClimatizacion[] = [
      // Bomba Calor
      {
        id: 'bomba_calor_economica',
        tipo: 'bomba_calor',
        gama: 'economica',
        nombre: 'Bomba de Calor Eco',
        descripcion: 'Serie entrada, COP 5',
        rango_potencia_kw: { minimo: 3, maximo: 9 },
        volumenes_recomendados_m3: { minimo: 0, maximo: 30 },
        precio_base_por_kw: 160,
        cop_promedio: 5.0,
        activo: true,
      },
      {
        id: 'bomba_calor_media',
        tipo: 'bomba_calor',
        gama: 'media',
        nombre: 'Bomba de Calor Standard',
        descripcion: 'Eficiencia balanceada, COP 7',
        rango_potencia_kw: { minimo: 7, maximo: 18 },
        volumenes_recomendados_m3: { minimo: 30, maximo: 70 },
        precio_base_por_kw: 210,
        cop_promedio: 7.0,
        activo: true,
      },
      {
        id: 'bomba_calor_premium',
        tipo: 'bomba_calor',
        gama: 'premium',
        nombre: 'Bomba de Calor Inverter Pro',
        descripcion: 'Máxima eficiencia, silenciosa, COP 12',
        rango_potencia_kw: { minimo: 12, maximo: 30 },
        volumenes_recomendados_m3: { minimo: 60, maximo: 150 },
        precio_base_por_kw: 320,
        cop_promedio: 12.0,
        activo: true,
      },
      // Solar
      {
        id: 'paneles_solares_economicos',
        tipo: 'paneles_solares',
        gama: 'economica',
        nombre: 'Paneles Solares Flexibles',
        descripcion: 'Colectores básicos en EPDM',
        volumenes_recomendados_m3: { minimo: 0, maximo: 40 },
        precio_base_por_m2: 120,
        activo: true,
      },
      {
        id: 'paneles_solares_medios',
        tipo: 'paneles_solares',
        gama: 'media',
        nombre: 'Paneles Solares Rígidos',
        descripcion: 'Colectores polipropileno alta densidad',
        volumenes_recomendados_m3: { minimo: 20, maximo: 80 },
        precio_base_por_m2: 180,
        activo: true,
      },
      {
        id: 'paneles_solares_premium',
        tipo: 'paneles_solares',
        gama: 'premium',
        nombre: 'Paneles Solares Vidrio Vacío',
        descripcion: 'Colectores alto rendimiento invierno',
        volumenes_recomendados_m3: { minimo: 50, maximo: 150 },
        precio_base_por_m2: 350,
        activo: true,
      },
      // Híbridos
      {
        id: 'hibrido_economico',
        tipo: 'hibrido',
        gama: 'economica',
        nombre: 'Pack Híbrido Eco',
        descripcion: 'BC Eco + Solar Flex',
        volumenes_recomendados_m3: { minimo: 0, maximo: 30 },
        precio_base_por_kw: 0,
        activo: true,
      },
      {
        id: 'hibrido_medio',
        tipo: 'hibrido',
        gama: 'media',
        nombre: 'Pack Híbrido Confort',
        descripcion: 'BC Standard + Solar Rígido',
        volumenes_recomendados_m3: { minimo: 30, maximo: 80 },
        precio_base_por_kw: 0,
        activo: true,
      },
      {
        id: 'hibrido_premium',
        tipo: 'hibrido',
        gama: 'premium',
        nombre: 'Pack Híbrido Elite',
        descripcion: 'BC Inverter + Solar Alto Rendimiento',
        volumenes_recomendados_m3: { minimo: 80, maximo: 150 },
        precio_base_por_kw: 0,
        activo: true,
      },
    ];

    for (const s of sistemas) {
      await setDoc(doc(db, COL_SISTEMAS, s.id), s);
    }

    // 3. Componentes Auxiliares
    const auxiliares: ComponenteAuxiliarClimatizacion[] = [
      {
        id: 'bomba_filtracion_economica',
        nombre: 'Bomba Filtración 0.5CV',
        tipo: 'bomba_filtracion',
        gama: 'economica',
        precio: 250,
        aplicable_a: ['bomba_calor', 'paneles_solares', 'hibrido'],
        opcional: false,
        seleccionado_por_defecto: true,
      },
      {
        id: 'bomba_filtracion_media',
        nombre: 'Bomba Filtración 1CV',
        tipo: 'bomba_filtracion',
        gama: 'media',
        precio: 450,
        aplicable_a: ['bomba_calor', 'paneles_solares', 'hibrido'],
        opcional: false,
        seleccionado_por_defecto: true,
      },
      {
        id: 'bomba_filtracion_premium',
        nombre: 'Bomba Filtración Velocidad Variable',
        tipo: 'bomba_filtracion',
        gama: 'premium',
        precio: 950,
        aplicable_a: ['bomba_calor', 'paneles_solares', 'hibrido'],
        opcional: false,
        seleccionado_por_defecto: true,
      },
      {
        id: 'valvula_selectora',
        nombre: 'Válvula Selectora Automática',
        tipo: 'valvula_selectora',
        gama: 'media',
        precio: 350,
        aplicable_a: ['bomba_calor', 'hibrido'],
        opcional: false,
        seleccionado_por_defecto: true,
      },
      {
        id: 'termostato_digital',
        nombre: 'Termostato Wifi',
        tipo: 'termostato',
        gama: 'media',
        precio: 180,
        aplicable_a: ['bomba_calor', 'hibrido'],
        opcional: false,
        seleccionado_por_defecto: true,
      },
      {
        id: 'manta_termica',
        nombre: 'Manta Térmica GeoBubble',
        tipo: 'manta_termica',
        gama: 'media',
        precio: 350,
        aplicable_a: ['bomba_calor', 'paneles_solares', 'hibrido'],
        opcional: true, // Es opcional
        seleccionado_por_defecto: false,
      },
      {
        id: 'aislamiento_tuberias',
        nombre: 'Aislamiento Tuberías (Pack)',
        tipo: 'aislamiento_tuberias',
        gama: 'media',
        precio: 200,
        aplicable_a: ['bomba_calor', 'hibrido'],
        opcional: true,
        seleccionado_por_defecto: false,
      },
    ];

    for (const a of auxiliares) {
      await setDoc(doc(db, COL_AUX, a.id), a);
    }

    console.log('✅ Climatización Seed Completo');
  },
};
