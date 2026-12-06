jest.mock('../../../../services/firebase', () => ({
  db: {},
  auth: {},
}));

import { calcularDesglosePresupuesto } from '../presupuestoCalculator';
import { presupuestoToQuotePayload } from '../presupuestoAdapter';
import {
  computeExistingPoolMetrics,
  isTratamientoCompatibleConVolumen,
  lineaClimatizacionToPresupuestoItem,
  lineaIluminacionToPresupuestoItem,
  lineaLimpiezaToPresupuestoItem,
  tratamientoItemToPresupuestoItem,
} from '../productoSueltoHelpers';
import {
  buildAuditLogsCsv,
  computeReportingKPIs,
  normalizeQuoteForReporting,
} from '../kpiHelpers';
import { LineaClimatizacion } from '../../../../types/climatizacion';
import { LineaIluminacion } from '../../../../types/iluminacion';
import { LineaLimpieza } from '../../../../types/limpieza';
import { Presupuesto } from '../../types/presupuestos';

describe('Configurador Técnico en producto_suelto, KPIs V3 y CSV Auditoría', () => {
  test('Climatización sola en piscina existente 8×4×1,5m cuadra al céntimo en desglose y PDF payload', () => {
    const metrics = computeExistingPoolMetrics({
      largo: 8,
      ancho: 4,
      profundidadMedia: 1.5,
    });
    expect(metrics.superficie).toBe(32);
    expect(metrics.volumen).toBe(48);

    const lineaClima: LineaClimatizacion = {
      id: 'clim_8x4',
      tipo_sistema: 'hibrido',
      modo: 'recomendacion_automatica',
      volumen_piscina_m3: metrics.volumen,
      temperatura_deseada: 28,
      bomba_calor: {
        sistema_id: 'bc_media',
        potencia_calculada_kw: 18.6,
        potencia_seleccionada_kw: 18.6,
        gama: 'media',
        precio_unitario: 3720,
        cantidad: 1,
        subtotal: 3720,
      },
      paneles_solares: {
        sistema_id: 'solar_media',
        superficie_calculada_m2: 14.4,
        superficie_seleccionada_m2: 14.4,
        gama: 'media',
        precio_por_m2: 200,
        cantidad: 14.4,
        subtotal: 2880,
      },
      componentes_auxiliares: [
        {
          id: 'aux_1',
          nombre: 'Válvula 3 vías',
          precio: 140,
          cantidad: 1,
          subtotal: 140,
          opcional: false,
        },
      ],
      calculos: {
        coste_componentes: 6740,
        margen_instalacion_porcentaje: 25,
        coste_instalacion: 1685,
        coste_total_sin_iva: 8425,
        iva_porcentaje: 21,
        iva: 1769.25,
        coste_total_con_iva: 10194.25,
      },
      fecha_creacion: '2026-12-06T20:00:00.000Z',
    };

    const item = lineaClimatizacionToPresupuestoItem(lineaClima);
    expect(item.categoria).toBe('climatizacion');
    expect(item.precioUnitario).toBe(8425);

    const presupuesto: Partial<Presupuesto> = {
      modo: 'producto_suelto',
      calidad: 'Premium', // Producto suelto debe ignorar multiplicador calidad
      items: [item],
    };

    const desglose = calcularDesglosePresupuesto(presupuesto, {
      config: { iva: 21 } as any,
    });

    // Cero costes de vaso/excavación en producto suelto
    expect(desglose.vaso).toBe(0);
    expect(desglose.excavacion).toBe(0);
    expect(desglose.climatizacion).toBe(8425);
    expect(desglose.ajusteCalidad).toBe(0);
    expect(desglose.baseImponible).toBe(8425);
    expect(desglose.iva).toBe(1769.25);
    expect(desglose.total).toBe(10194.25);

    const payload = presupuestoToQuotePayload(presupuesto, desglose);
    expect(payload.costes.totalNeto).toBe(8425);
    expect(payload.costes.iva).toBe(1769.25);
    expect(payload.costes.total).toBe(10194.25);
    expect(payload.lineasDetalle).toHaveLength(1);
    expect(payload.lineasDetalle?.[0].tipo).toBe('CLIMATIZACION');
  });

  test('Iluminación, Limpieza y Tratamiento de Agua convierten correctamente a ComponentePresupuesto', () => {
    const lineaIlum = {
      id: 'ilum_1',
      modo: 'recomendacion_automatica',
      piscina_largo_m: 8,
      piscina_ancho_m: 4,
      piscina_superficie_m2: 32,
      focos_led: {
        sistema_id: 'led_rgb_media',
        tipo: 'rgb',
        gama: 'media',
        cantidad_calculada: 2.13,
        cantidad_seleccionada: 3,
        potencia_unitaria_w: 25,
        precio_por_foco: 180,
        subtotal: 540,
      },
      componentes_auxiliares: [],
      calculos: {
        coste_focos: 540,
        coste_auxiliares_obligatorios: 200,
        coste_auxiliares_opcionales: 0,
        subtotal_componentes: 740,
        margen_instalacion_porcentaje: 15,
        coste_instalacion: 111,
        coste_total_sin_iva: 851,
        iva_porcentaje: 21,
        iva: 178.71,
        coste_total_con_iva: 1029.71,
      },
      fecha_creacion: '2026-12-06',
    } as unknown as LineaIluminacion;

    const ilumItem = lineaIluminacionToPresupuestoItem(lineaIlum);
    expect(ilumItem.categoria).toBe('iluminacion');
    expect(ilumItem.precioUnitario).toBe(851);

    const lineaLimp = {
      id: 'limp_1',
      volumen_piscina_m3: 48,
      gama_usuario: 'media',
      sistema_basico: { id: 'bas', nombre: 'Básico', obligatorio: true, precio: 300, descripcion: '', subtotal: 300 },
      robot_limpiador: { id: 'rob', nombre: 'Dolphin X30', tiempo_ciclo: '2h' } as any,
      componentes_auxiliares: [],
      calculos: {
        coste_total_sin_iva: 1200,
      },
    } as unknown as LineaLimpieza;

    const limpItem = lineaLimpiezaToPresupuestoItem(lineaLimp);
    expect(limpItem.categoria).toBe('limpieza');
    expect(limpItem.precioUnitario).toBe(1200);

    const trat = {
      id: 'clor_50',
      nombre: 'Clorador Salino 50m³',
      tipo: 'dosificador',
      precio: 1450,
      activo: true,
      especificaciones: {},
      volumenMin: 30,
      volumenMax: 60,
    };
    expect(isTratamientoCompatibleConVolumen(trat, 48)).toBe(true);
    expect(isTratamientoCompatibleConVolumen(trat, 90)).toBe(false);
    const tratItem = tratamientoItemToPresupuestoItem(trat, 48);
    expect(tratItem.categoria).toBe('tratamiento');
    expect(tratItem.precioUnitario).toBe(1450);
  });

  test('Agregación de KPIs sobre presupuestos V3 y registros compatibles', () => {
    const rawDocs = [
      {
        id: 'v3-aprobado',
        modo: 'producto_suelto',
        estado: 'APROBADO',
        clienteNombre: 'Hotel Sol',
        subtotal: 8425,
        iva: 1769.25,
        total: 10194.25,
        items: [{ id: '1' }],
        fechaCreacion: new Date('2026-12-02T10:00:00Z'),
      },
      {
        id: 'v3-revision',
        modo: 'piscina_completa',
        estado: 'EN_REVISION',
        clienteNombre: 'Ana García',
        piscina: { dimensiones: { largo: 8, ancho: 4 } },
        subtotal: 20000,
        iva: 4200,
        total: 24200,
        fechaCreacion: new Date('2026-12-03T10:00:00Z'),
      },
      {
        id: 'v3-borrador',
        modo: 'piscina_completa',
        estado: 'BORRADOR',
        clienteNombre: 'Carlos López',
        piscina: { dimensiones: { largo: 6, ancho: 3 } },
        subtotal: 15000,
        iva: 3150,
        total: 18150,
        fechaCreacion: new Date('2026-12-04T10:00:00Z'),
      },
    ];

    const normalized = rawDocs.map(d => normalizeQuoteForReporting(d, d.id));
    const { kpis } = computeReportingKPIs(normalized);

    expect(kpis.total).toBe(3);
    expect(kpis.aprobados).toBe(1);
    expect(kpis.pendientesRevision).toBe(1);
    expect(kpis.borradores).toBe(1);
    expect(kpis.enviados).toBe(2); // excluye BORRADOR
    expect(kpis.acceptanceRate).toBeCloseTo(50, 1);
    expect(kpis.valorAceptado).toBeCloseTo(10194.25, 2);
    expect(kpis.valorTotalPresupuestado).toBeCloseTo(52544.25, 2);
    expect(kpis.modoBreakdown.productoSuelto).toBe(1);
    expect(kpis.modoBreakdown.piscinaCompleta).toBe(2);
  });

  test('buildAuditLogsCsv genera CSV UTF-8 con BOM y escapa comas/comillas', () => {
    const csv = buildAuditLogsCsv([
      {
        id: 'log1',
        userId: 'u1',
        userEmail: 'admin@medsunpool.com',
        accion: 'Actualizar "Método Pago"',
        entidad: 'metodos_pago',
        entidadId: 'mp1',
        detalles: { orden: 1, nota: 'a, b' },
        fecha: { seconds: 1796544000 },
      },
    ]);

    expect(csv.startsWith('\uFEFF')).toBe(true);
    const lines = csv.slice(1).split('\r\n');
    expect(lines).toHaveLength(2);
    expect(lines[0]).toBe('Fecha/Hora,Usuario,Accion,Entidad,ID Entidad,Detalles');
    expect(lines[1]).toContain('admin@medsunpool.com');
    expect(lines[1]).toContain('"Actualizar ""Método Pago"""');
    expect(lines[1]).toContain('metodos_pago');
  });
});
