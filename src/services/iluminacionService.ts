import { collection, deleteDoc, doc, getDoc, getDocs, setDoc } from 'firebase/firestore';
import {
  ComponenteAuxiliarIluminacion,
  ConfiguracionIluminacion,
  GamaIluminacion,
  LineaIluminacion,
  SistemaIluminacion,
  TipoIluminacion,
} from '../types/iluminacion';
import { db } from './firebase';

const COL_SISTEMAS = 'iluminacion_sistemas';
const COL_COMPONENTES = 'iluminacion_componentes_auxiliares';
const COL_CONFIG = 'configuracion_iluminacion';

export const iluminacionService = {
  // --- CÁLCULOS ---

  /**
   * Calcula cantidad de focos necesarios
   * Fórmula: ceil(superficie / 15)
   * Donde 15 = m² que ilumina cada foco LED típico
   */
  calcularCantidadFocos: (largo_m: number, ancho_m: number): number => {
    const superficie = largo_m * ancho_m;
    const cantidad = Math.ceil(superficie / 15);
    // Mínimo 1, máximo 10
    return Math.max(1, Math.min(10, cantidad));
  },

  /**
   * Recomienda tipo de iluminación según gama
   */
  recomendarTipoIluminacion: (
    gama: GamaIluminacion
  ): { tipo: TipoIluminacion; sistema_id: string } => {
    switch (gama) {
      case 'economica':
        return { tipo: 'blanco', sistema_id: 'led_blanco_economica' };
      case 'media':
        return { tipo: 'rgb', sistema_id: 'led_rgb_media' };
      case 'premium':
        return { tipo: 'rgb', sistema_id: 'led_rgb_premium' };
      default:
        return { tipo: 'blanco', sistema_id: 'led_blanco_media' };
    }
  },

  /**
   * Calcula metros de cable requeridos (por defecto 30m)
   */
  calcularCableRequerido: (_largo_m: number, _ancho_m: number): number => {
    // Estimación por defecto
    return 30;
  },

  /**
   * Selecciona transformador adecuado según potencia total
   */
  seleccionarTransformador: (potencia_total_w: number, gama: GamaIluminacion): string => {
    if (potencia_total_w <= 300 || gama === 'economica') {
      return 'transformador_12v_economica';
    } else if (potencia_total_w <= 500 || gama === 'media') {
      return 'transformador_12v_media';
    } else {
      return 'transformador_12v_premium';
    }
  },

  // --- FIRESTORE FETCH ---

  getSistemas: async (): Promise<SistemaIluminacion[]> => {
    const ref = collection(db, COL_SISTEMAS);
    const snap = await getDocs(ref);
    return snap.docs.map(d => ({ id: d.id, ...d.data() }) as SistemaIluminacion);
  },

  getSistemaById: async (id: string): Promise<SistemaIluminacion | null> => {
    const ref = doc(db, COL_SISTEMAS, id);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return { id: snap.id, ...snap.data() } as SistemaIluminacion;
    }
    return null;
  },

  getComponentesAuxiliares: async (): Promise<ComponenteAuxiliarIluminacion[]> => {
    const ref = collection(db, COL_COMPONENTES);
    const snap = await getDocs(ref);
    return snap.docs.map(d => ({ id: d.id, ...d.data() }) as ComponenteAuxiliarIluminacion);
  },

  getConfiguracion: async (): Promise<ConfiguracionIluminacion> => {
    const ref = doc(db, COL_CONFIG, 'configuracion_general');
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as ConfiguracionIluminacion;
    }
    // Default fallback
    return {
      id: 'configuracion_general',
      mostrar_personalizacion_presupuestos: true,
      cantidad_focos_por_superficie_m2: 15,
      metros_cable_promedio: 30,
      margen_instalacion_porcentaje: 15,
      iva_porcentaje: 21,
      componentes_obligatorios: ['transformador_12v', 'protector_diferencial'],
      componentes_opcionales: ['mando_distancia', 'controlador_wifi', 'sincronizador'],
    };
  },

  // --- CRUD ADMIN ---

  saveSistema: async (sistema: SistemaIluminacion): Promise<void> => {
    await setDoc(doc(db, COL_SISTEMAS, sistema.id), sistema, { merge: true });
  },

  deleteSistema: async (id: string): Promise<void> => {
    await deleteDoc(doc(db, COL_SISTEMAS, id));
  },

  saveConfiguracion: async (config: ConfiguracionIluminacion): Promise<void> => {
    await setDoc(doc(db, COL_CONFIG, config.id), config);
  },

  // --- LÓGICA DE NEGOCIO ---

  /**
   * Genera presupuesto completo de iluminación
   */
  generarPresupuestoIluminacion: async (
    largo_m: number,
    ancho_m: number,
    gamaPreferida: GamaIluminacion = 'media',
    tipoPreferido?: TipoIluminacion
  ): Promise<LineaIluminacion | null> => {
    // 1. Obtener datos maestros
    const sistemas = await iluminacionService.getSistemas();
    const auxiliares = await iluminacionService.getComponentesAuxiliares();
    const config = await iluminacionService.getConfiguracion();

    // 2. Calcular necesidades
    const superficie = largo_m * ancho_m;
    const cantidadFocos = iluminacionService.calcularCantidadFocos(largo_m, ancho_m);
    const metrosCable = iluminacionService.calcularCableRequerido(largo_m, ancho_m);

    // 3. Determinar tipo y sistema
    const recomendacion = iluminacionService.recomendarTipoIluminacion(gamaPreferida);
    const tipoFinal = tipoPreferido || recomendacion.tipo;

    // 4. Buscar sistema
    let sistema = sistemas.find(s => s.tipo === tipoFinal && s.gama === gamaPreferida && s.activo);
    if (!sistema) {
      sistema = sistemas.find(s => s.gama === gamaPreferida && s.activo);
    }
    if (!sistema) {
      sistema = sistemas.find(s => s.activo);
    }
    if (!sistema) return null;

    const precioPorFoco = Number(sistema.precio_por_foco ?? (sistema as any).precio ?? 0) || 0;
    const potenciaUnitariaW = Number(sistema.potencia_w ?? 18) || 18;
    const margenInstalacion = Number(config.margen_instalacion_porcentaje ?? 15) || 0;
    const ivaPorcentaje = Number(config.iva_porcentaje ?? 21) || 0;

    // 5. Calcular potencia total
    const potenciaTotal = cantidadFocos * potenciaUnitariaW;

    // 6. Seleccionar transformador
    const transformadorId = iluminacionService.seleccionarTransformador(
      potenciaTotal,
      gamaPreferida
    );

    // 7. Construir línea
    const linea: LineaIluminacion = {
      id: `ilum_${Date.now()}`,
      modo: 'recomendacion_automatica',
      piscina_largo_m: largo_m,
      piscina_ancho_m: ancho_m,
      piscina_superficie_m2: superficie,

      focos_led: {
        sistema_id: sistema.id,
        tipo: sistema.tipo,
        gama: sistema.gama,
        cantidad_calculada: superficie / 15,
        cantidad_seleccionada: cantidadFocos,
        potencia_unitaria_w: potenciaUnitariaW,
        precio_por_foco: precioPorFoco,
        subtotal: cantidadFocos * precioPorFoco,
      },

      componentes_auxiliares: [],

      calculos: {
        coste_focos: 0,
        coste_auxiliares_obligatorios: 0,
        coste_auxiliares_opcionales: 0,
        subtotal_componentes: 0,
        margen_instalacion_porcentaje: margenInstalacion,
        coste_instalacion: 0,
        coste_total_sin_iva: 0,
        iva_porcentaje: ivaPorcentaje,
        iva: 0,
        coste_total_con_iva: 0,
      },

      fecha_creacion: new Date().toISOString(),
    };

    // 8. Añadir componentes obligatorios
    // Transformador
    const transformador = auxiliares.find(a => a.id === transformadorId);
    if (transformador) {
      const precioTrans = Number(transformador.precio ?? 0) || 0;
      linea.componentes_auxiliares.push({
        id: transformador.id,
        nombre: transformador.nombre,
        precio: precioTrans,
        cantidad: 1,
        obligatorio: true,
        subtotal: precioTrans,
      });
    }

    // Protector diferencial
    const protector = auxiliares.find(a => a.tipo === 'protector_diferencial');
    if (protector) {
      const precioProt = Number(protector.precio ?? 0) || 0;
      linea.componentes_auxiliares.push({
        id: protector.id,
        nombre: protector.nombre,
        precio: precioProt,
        cantidad: 1,
        obligatorio: true,
        subtotal: precioProt,
      });
    }

    // Cable
    const cable = auxiliares.find(a => a.tipo === 'cable');
    if (cable) {
      const precioMetro = Number(cable.precio_por_metro ?? cable.precio ?? 0) || 0;
      if (precioMetro > 0) {
        const subtotalCable = precioMetro * metrosCable;
        linea.componentes_auxiliares.push({
          id: cable.id,
          nombre: cable.nombre,
          precio: subtotalCable,
          cantidad: 1,
          metros: metrosCable,
          obligatorio: true,
          subtotal: subtotalCable,
        });
      }
    }

    // Caja conexiones
    const caja = auxiliares.find(a => a.tipo === 'caja_conexiones');
    if (caja) {
      const precioCaja = Number(caja.precio ?? 0) || 0;
      linea.componentes_auxiliares.push({
        id: caja.id,
        nombre: caja.nombre,
        precio: precioCaja,
        cantidad: 1,
        obligatorio: true,
        subtotal: precioCaja,
      });
    }

    // 9. Calcular totales
    const costeFocos = Number(linea.focos_led.subtotal) || 0;
    const costeObligatorios = linea.componentes_auxiliares
      .filter(c => c.obligatorio)
      .reduce((acc, c) => acc + (Number(c.subtotal) || 0), 0);
    const costeOpcionales = linea.componentes_auxiliares
      .filter(c => c.opcional && c.seleccionado)
      .reduce((acc, c) => acc + (Number(c.subtotal) || 0), 0);

    const subtotalComponentes = costeFocos + costeObligatorios + costeOpcionales;
    const costeInstalacion = subtotalComponentes * (margenInstalacion / 100);
    const costeSinIva = subtotalComponentes + costeInstalacion;
    const iva = costeSinIva * (ivaPorcentaje / 100);
    const costeConIva = costeSinIva + iva;

    // Consumo estimado (horas anuales aprox: 4h/día × 180 días = 720h)
    const consumoAnual = (potenciaTotal * 720) / 1000; // kWh
    const costeElectricidad = consumoAnual * 0.3; // 0.30€/kWh

    linea.calculos = {
      coste_focos: costeFocos,
      coste_auxiliares_obligatorios: costeObligatorios,
      coste_auxiliares_opcionales: costeOpcionales,
      subtotal_componentes: subtotalComponentes,
      margen_instalacion_porcentaje: margenInstalacion,
      coste_instalacion: costeInstalacion,
      coste_total_sin_iva: costeSinIva,
      iva_porcentaje: ivaPorcentaje,
      iva: iva,
      coste_total_con_iva: costeConIva,
      consumo_estimado_anual_kwh: Math.round(consumoAnual),
      coste_electricidad_anual: Math.round(costeElectricidad),
    };

    return linea;
  },

  /**
   * Obtiene iluminación adecuada para una piscina nueva
   * Versión simplificada de generarPresupuestoIluminacion para integración en presupuestos
   * @param largo_m - Largo de la piscina en metros
   * @param ancho_m - Ancho de la piscina en metros
   * @param calidad - Calidad del presupuesto
   * @returns LineaIluminacion con cálculos completos o null
   */
  getIluminacionParaPiscina: async (
    largo_m: number,
    ancho_m: number,
    calidad: 'Premium' | 'Estándar' | 'Económica'
  ): Promise<LineaIluminacion | null> => {
    try {
      // Mapear calidad del presupuesto a gama de iluminación
      const gamaMap: Record<string, GamaIluminacion> = {
        Premium: 'premium',
        Estándar: 'media',
        Económica: 'economica',
      };

      const gama = gamaMap[calidad] || 'media';

      console.log(
        `[getIluminacionParaPiscina] Generando iluminación para ${largo_m}m × ${ancho_m}m, ` +
          `calidad: ${calidad} (gama: ${gama})`
      );

      // Usar función existente
      const linea = await iluminacionService.generarPresupuestoIluminacion(largo_m, ancho_m, gama);

      if (!linea) {
        console.warn('[getIluminacionParaPiscina] No se pudo generar iluminación');
        return null;
      }

      console.log(
        `[getIluminacionParaPiscina] Iluminación generada: ` +
          `${linea.focos_led.cantidad_seleccionada} focos ${linea.focos_led.tipo} ${linea.focos_led.gama}, ` +
          `coste total: ${linea.calculos.coste_total_con_iva.toFixed(2)}€`
      );

      return linea;
    } catch (error) {
      console.error('[getIluminacionParaPiscina] Error:', error);
      return null;
    }
  },

  // --- SEED DATA ---

  seedIluminacionData: async () => {
    // 1. Configuración General
    const config: ConfiguracionIluminacion = {
      id: 'configuracion_general',
      mostrar_personalizacion_presupuestos: true,
      cantidad_focos_por_superficie_m2: 15,
      metros_cable_promedio: 30,
      margen_instalacion_porcentaje: 15,
      iva_porcentaje: 21,
      componentes_obligatorios: ['transformador_12v', 'protector_diferencial', 'caja_conexiones'],
      componentes_opcionales: ['mando_distancia_ir', 'controlador_wifi', 'sincronizador_focos'],
    };
    await setDoc(doc(db, COL_CONFIG, config.id), config);

    // 2. Sistemas de Iluminación (7 documentos)
    const sistemas: SistemaIluminacion[] = [
      // LED Blanco
      {
        id: 'led_blanco_economica',
        tipo: 'blanco',
        gama: 'economica',
        nombre: 'LED Blanco Económico',
        descripcion: 'Iluminación blanca fría, 12W, 12V/AC, ideal para piscinas pequeñas',
        activo: true,
        potencia_w: 12,
        cantidad_focos_recomendada_por_50m2: 2,
        temperatura_color_k: 6000,
        ip_rating: 'IP68',
        voltaje: '12V/AC',
        precio_por_foco: 80,
        caracteristicas: {
          tipo_luz: 'blanco_frio',
          control: 'simple_onoff',
          wifi: false,
          app: false,
          memoria_color: false,
        },
      },
      {
        id: 'led_blanco_media',
        tipo: 'blanco',
        gama: 'media',
        nombre: 'LED Blanco Confort',
        descripcion: 'Iluminación blanca neutra, 18W, 12V/AC, con dimmer incluido',
        activo: true,
        potencia_w: 18,
        cantidad_focos_recomendada_por_50m2: 2,
        temperatura_color_k: 4500,
        ip_rating: 'IP68',
        voltaje: '12V/AC',
        precio_por_foco: 135,
        caracteristicas: {
          tipo_luz: 'blanco_calido',
          control: 'dimmer',
          wifi: false,
          app: false,
          memoria_color: false,
        },
      },
      {
        id: 'led_blanco_premium',
        tipo: 'blanco',
        gama: 'premium',
        nombre: 'LED Blanco Premium',
        descripcion: 'Iluminación blanca cálida de alta potencia, 25W, control WiFi',
        activo: true,
        potencia_w: 25,
        cantidad_focos_recomendada_por_50m2: 2,
        temperatura_color_k: 3000,
        ip_rating: 'IP68',
        voltaje: '12V/AC',
        precio_por_foco: 200,
        caracteristicas: {
          tipo_luz: 'blanco_calido',
          control: 'dimmer',
          wifi: true,
          app: true,
          memoria_color: false,
        },
      },
      // LED RGB
      {
        id: 'led_rgb_economica',
        tipo: 'rgb',
        gama: 'economica',
        nombre: 'LED RGB Básico',
        descripcion: 'Iluminación multicolor básica, 15W, mando IR incluido',
        activo: true,
        potencia_w: 15,
        cantidad_focos_recomendada_por_50m2: 2,
        ip_rating: 'IP68',
        voltaje: '12V/AC',
        precio_por_foco: 135,
        caracteristicas: {
          tipo_luz: 'rgb',
          control: 'rgb_basico',
          wifi: false,
          app: false,
          memoria_color: true,
        },
      },
      {
        id: 'led_rgb_media',
        tipo: 'rgb',
        gama: 'media',
        nombre: 'LED RGB Confort',
        descripcion: 'Iluminación RGBW, 20W, mando RF y sincronización',
        activo: true,
        potencia_w: 20,
        cantidad_focos_recomendada_por_50m2: 2,
        ip_rating: 'IP68',
        voltaje: '12V/AC',
        precio_por_foco: 200,
        caracteristicas: {
          tipo_luz: 'rgbw',
          control: 'rgb_avanzado',
          wifi: false,
          app: false,
          memoria_color: true,
        },
      },
      {
        id: 'led_rgb_premium',
        tipo: 'rgb',
        gama: 'premium',
        nombre: 'LED RGB Premium WiFi',
        descripcion: 'Iluminación RGBW profesional, 30W, control WiFi y App',
        activo: true,
        potencia_w: 30,
        cantidad_focos_recomendada_por_50m2: 2,
        ip_rating: 'IP68',
        voltaje: '12V/AC',
        precio_por_foco: 315,
        caracteristicas: {
          tipo_luz: 'rgbw',
          control: 'rgb_avanzado',
          wifi: true,
          app: true,
          memoria_color: true,
        },
      },
      // Flotante
      {
        id: 'led_flotante_economica',
        tipo: 'flotante',
        gama: 'economica',
        nombre: 'LED Flotante Recargable',
        descripcion: 'Luz flotante RGB recargable, sin instalación, ideal decoración',
        activo: true,
        potencia_w: 5,
        ip_rating: 'IP67',
        voltaje: 'Batería recargable',
        precio_por_foco: 60,
        caracteristicas: {
          tipo_luz: 'rgb',
          control: 'simple_onoff',
          wifi: false,
          app: false,
          memoria_color: false,
        },
      },
    ];

    for (const s of sistemas) {
      await setDoc(doc(db, COL_SISTEMAS, s.id), s);
    }

    // 3. Componentes Auxiliares (9 documentos)
    const componentes: ComponenteAuxiliarIluminacion[] = [
      // Transformadores
      {
        id: 'transformador_12v_economica',
        nombre: 'Transformador 12V - 300W',
        tipo: 'transformador',
        gama: 'economica',
        potencia_w: 300,
        precio: 80,
        aplicable_a: ['blanco', 'rgb'],
        obligatorio: true,
        seleccionado_por_defecto: true,
      },
      {
        id: 'transformador_12v_media',
        nombre: 'Transformador 12V - 500W',
        tipo: 'transformador',
        gama: 'media',
        potencia_w: 500,
        precio: 120,
        aplicable_a: ['blanco', 'rgb'],
        obligatorio: true,
        seleccionado_por_defecto: true,
      },
      {
        id: 'transformador_12v_premium',
        nombre: 'Transformador 12V - 750W',
        tipo: 'transformador',
        gama: 'premium',
        potencia_w: 750,
        precio: 150,
        aplicable_a: ['blanco', 'rgb'],
        obligatorio: true,
        seleccionado_por_defecto: true,
      },
      // Cable
      {
        id: 'cable_sumergible',
        nombre: 'Cable sumergible 2.5mm²',
        tipo: 'cable',
        precio: 0, // Se calcula por metro
        precio_por_metro: 2.5,
        aplicable_a: ['blanco', 'rgb'],
        obligatorio: true,
        seleccionado_por_defecto: true,
      },
      // Mandos y controladores
      {
        id: 'mando_distancia_ir',
        nombre: 'Mando a distancia IR',
        tipo: 'mando',
        precio: 35,
        aplicable_a: ['rgb'],
        obligatorio: false,
        seleccionado_por_defecto: false,
      },
      {
        id: 'controlador_wifi',
        nombre: 'Controlador WiFi',
        tipo: 'controlador_wifi',
        precio: 85,
        aplicable_a: ['blanco', 'rgb'],
        obligatorio: false,
        seleccionado_por_defecto: false,
      },
      {
        id: 'sincronizador_focos',
        nombre: 'Sincronizador de focos',
        tipo: 'sincronizador',
        precio: 60,
        aplicable_a: ['rgb'],
        obligatorio: false,
        seleccionado_por_defecto: false,
      },
      // Seguridad
      {
        id: 'protector_diferencial',
        nombre: 'Protector diferencial 30mA',
        tipo: 'protector_diferencial',
        precio: 70,
        aplicable_a: ['blanco', 'rgb', 'flotante'],
        obligatorio: true,
        seleccionado_por_defecto: true,
      },
      // Instalación
      {
        id: 'caja_conexiones',
        nombre: 'Caja de conexiones estanca',
        tipo: 'caja_conexiones',
        precio: 45,
        aplicable_a: ['blanco', 'rgb'],
        obligatorio: true,
        seleccionado_por_defecto: true,
      },
    ];

    for (const c of componentes) {
      await setDoc(doc(db, COL_COMPONENTES, c.id), c);
    }

    // eslint-disable-next-line no-console
    console.log('✅ Iluminación Seed Completo: 7 sistemas + 9 componentes + config');
  },
};
