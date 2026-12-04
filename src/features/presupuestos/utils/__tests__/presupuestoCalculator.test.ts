import { ConfiguracionGeneral, PrecioBaseVaso } from '../../../../types';
import { AnalisisTerreno, Presupuesto } from '../../types/presupuestos';
import { presupuestoToQuotePayload } from '../presupuestoAdapter';
import { calcularDesglosePresupuesto } from '../presupuestoCalculator';

const mockConfig: ConfiguracionGeneral = {
  iva: 21,
  maxDescuento: 10,
  precioBaseM2: 120,
  precioBaseM3: 45,
  datosEmpresa: {
    nombre: 'MedSunPool S.L.',
    cif: 'B12345678',
    direccion: 'Calle Sol 1',
    email: 'info@medsunpool.com',
    telefono: '600000000',
  },
};

const mockPreciosBase: PrecioBaseVaso[] = [
  { id: 't1', rangoMinM3: 0, rangoMaxM3: 30, precioGunite: 210 },
  { id: 't2', rangoMinM3: 30.01, rangoMaxM3: 70, precioGunite: 180 },
];

describe('Motor de Presupuestos Unificado', () => {
  test('calcula desglose completo con vaso, recubrimiento, coronación, equipamiento, playas, jacuzzis, cubierta, terreno, calidad, descuento e IVA', () => {
    const presupuesto: Partial<Presupuesto> = {
      id: 'pres_001',
      modo: 'piscina_completa',
      calidad: 'Premium', // +15%
      descuento: { tipo: '%', valor: 10, motivo: 'Promo verano' },
      piscina: {
        tipo: 'personalizada',
        forma: 'rectangular',
        dimensiones: {
          largo: 8,
          ancho: 4,
          profundidadMin: 1.2,
          profundidadMax: 1.6,
          profundidadMedia: 1.4,
        },
        metrosCuadrados: 65.6, // 32 + 24 * 1.4
        superficieEspejo: 32,
        metrosLineales: 24,
        volumen: 44.8,
      },
      recubrimiento: {
        id: 'rec_1',
        nombre: 'Gresite Azul',
        tipo: 'gresite',
        precio: 45,
      },
      coronacion: {
        id: 'cor_1',
        nombre: 'Piedra Crema',
        tipo: 'piedra',
        precio: 60,
      },
      cubierta: {
        id: 'cub_1',
        tipo: 'motorizada',
        nombre: 'Cubierta Lamas PVC',
        precioUnitario: 110,
        unidad: 'm2',
      },
      playas: [
        {
          id: 'pl_1',
          nombre: 'Playa Tumbonas',
          tipo: 'tumbonas',
          superficie: 6,
          precioM2: 150,
          costeTotal: 900,
        },
      ],
      jacuzzis: [
        {
          id: 'jac_1',
          nombre: 'Spa Integrado',
          tipo: 'burbuja',
          personas: 4,
          precio: 2500,
        },
      ],
      items: [
        {
          id: 'filt_1',
          categoria: 'filtracion',
          nombre: 'Grupo de Filtración Pro 600',
          cantidad: 1,
          precioUnitario: 1450,
        },
        {
          id: 'esc_1',
          categoria: 'escalera',
          nombre: 'Escalera Interior Recta',
          cantidad: 1,
          precioUnitario: 650,
        },
        {
          id: 'clim_1',
          categoria: 'climatizacion',
          nombre: 'Bomba de Calor 12kW',
          cantidad: 1,
          precioUnitario: 2200,
        },
        {
          id: 'ilum_1',
          categoria: 'iluminacion',
          nombre: 'Foco LED RGB',
          cantidad: 2,
          precioUnitario: 180,
        },
        {
          id: 'limp_1',
          categoria: 'limpieza',
          nombre: 'Robot Dolphin X55',
          cantidad: 1,
          precioUnitario: 1100,
        },
        {
          id: 'trat_1',
          categoria: 'tratamiento',
          nombre: 'Electrolisis Salina',
          cantidad: 1,
          precioUnitario: 950,
        },
        {
          id: 'acc_1',
          categoria: 'accesorio',
          nombre: 'Ducha Solar',
          cantidad: 1,
          precioUnitario: 320,
        },
      ],
    };

    const analisisTerreno: AnalisisTerreno = {
      id: 'ana_1',
      presupuestoId: 'pres_001',
      desnivelDetectado: true,
      tipoSueloEstimado: 'Rocoso',
      accesoMaquinaria: 'regular',
      observacionesIA: 'Desnivel moderado',
      costesExtraSugeridos: [{ concepto: 'Picado roca', importe: 800 }],
    };

    const desglose = calcularDesglosePresupuesto(presupuesto, {
      preciosBase: mockPreciosBase,
      config: mockConfig,
      analisisTerreno,
    });

    // Verificación partida por partida
    expect(desglose.vasoFuente).toBe('precios_base_vaso');
    expect(desglose.vaso).toBe(11808); // 65.6 * 180
    expect(desglose.recubrimiento).toBe(2952); // 65.6 * 45
    expect(desglose.coronacion).toBe(1440); // 24 * 60
    expect(desglose.cubierta).toBe(3520); // 32 * 110
    expect(desglose.playas).toBe(900);
    expect(desglose.jacuzzis).toBe(2500);
    expect(desglose.filtracion).toBe(1450);
    expect(desglose.escaleras).toBe(650);
    expect(desglose.climatizacion).toBe(2200);
    expect(desglose.iluminacion).toBe(360);
    expect(desglose.limpieza).toBe(1100);
    expect(desglose.tratamientoAgua).toBe(950);
    expect(desglose.accesoriosOtros).toBe(320);
    expect(desglose.sobrecostesTerreno).toBe(800);

    const expectedSubtotalPartidas =
      11808 + 2952 + 1440 + 3520 + 900 + 2500 + 1450 + 650 + 2200 + 360 + 1100 + 950 + 320 + 800;
    expect(expectedSubtotalPartidas).toBe(30950);
    expect(desglose.subtotalPartidas).toBe(30950);

    // Calidad Premium: 30950 * 1.15 = 35592.5
    expect(desglose.subtotalConCalidad).toBe(35592.5);
    expect(desglose.ajusteCalidad).toBe(4642.5);

    // Descuento 10%: 3559.25 -> Base Imponible: 32033.25
    expect(desglose.importeDescuento).toBe(3559.25);
    expect(desglose.baseImponible).toBe(32033.25);

    // IVA 21%: 6726.98 -> Total: 38760.23
    expect(desglose.iva).toBe(6726.98);
    expect(desglose.total).toBe(38760.23);

    // Verificar paridad exacta con adaptador PDF
    const pdfPayload = presupuestoToQuotePayload(presupuesto, desglose, mockConfig);
    expect(pdfPayload.desgloseCompleto).toBe(true);
    expect(pdfPayload.costes.vaso).toBe(desglose.vaso);
    expect(pdfPayload.costes.totalNeto).toBe(desglose.baseImponible);
    expect(pdfPayload.costes.iva).toBe(desglose.iva);
    expect(pdfPayload.costes.total).toBe(desglose.total);
    expect(pdfPayload.lineasDetalle?.length).toBe(desglose.lineasDetalle.length);
  });

  test('usa fallback controlado cuando falta tramo en precios_base_vaso', () => {
    const presupuesto: Partial<Presupuesto> = {
      modo: 'piscina_completa',
      piscina: {
        tipo: 'personalizada',
        forma: 'rectangular',
        dimensiones: { largo: 12, ancho: 6, profundidadMedia: 2.0 },
        metrosCuadrados: 144,
        metrosLineales: 36,
        volumen: 144, // Fuera de rango [0..70]
      },
      playas: [],
      jacuzzis: [],
      items: [],
    };

    // Fallback a config_general cuando existe precioBaseM2 / precioBaseM3
    const withConfig = calcularDesglosePresupuesto(presupuesto, {
      preciosBase: mockPreciosBase,
      config: mockConfig,
    });
    expect(withConfig.vasoFuente).toBe('config_general');
    expect(withConfig.vaso).toBe(144 * 120 + 144 * 45); // 23760

    // Fallback a tramo_aproximado cuando config tiene base 0
    const withZeroConfig = calcularDesglosePresupuesto(presupuesto, {
      preciosBase: mockPreciosBase,
      config: { ...mockConfig, precioBaseM2: 0, precioBaseM3: 0 },
    });
    expect(withZeroConfig.vasoFuente).toBe('tramo_aproximado');
    expect(withZeroConfig.vaso).toBe(144 * 180); // 25920
  });

  test('en modo producto_suelto ignora partidas de piscina y suma solo productos', () => {
    const presupuesto: Partial<Presupuesto> = {
      modo: 'producto_suelto',
      calidad: 'Premium', // No aplica multiplicador de obra en producto suelto
      piscina: {
        tipo: 'estandar',
        forma: 'rectangular',
        dimensiones: { largo: 8, ancho: 4, profundidadMedia: 1.5 },
        metrosCuadrados: 68,
        metrosLineales: 24,
        volumen: 48,
      },
      playas: [
        { tipo: 'progresiva', superficie: 5, precioM2: 100, costeTotal: 500 },
      ],
      jacuzzis: [],
      items: [
        {
          id: 'robot_1',
          categoria: 'limpieza',
          nombre: 'Robot Limpiafondos',
          cantidad: 2,
          precioUnitario: 900,
        },
      ],
    };

    const desglose = calcularDesglosePresupuesto(presupuesto, {
      preciosBase: mockPreciosBase,
      config: mockConfig,
    });

    expect(desglose.vaso).toBe(0);
    expect(desglose.playas).toBe(0);
    expect(desglose.limpieza).toBe(1800);
    expect(desglose.baseImponible).toBe(1800);
    expect(desglose.iva).toBe(378);
    expect(desglose.total).toBe(2178);
  });
});
