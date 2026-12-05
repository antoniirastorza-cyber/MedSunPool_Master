import { ConfiguracionGeneral, PrecioBaseVaso } from '../../../../types';
import { Piscina, Presupuesto } from '../../types/presupuestos';
import {
  calcularExcavacion,
  calcularImpermeabilizacion,
  EXCAVACION_TARIFA_REFERENCIA_M3,
} from '../obraCivilCalculator';
import { presupuestoToQuotePayload } from '../presupuestoAdapter';
import { calcularDesglosePresupuesto } from '../presupuestoCalculator';

const realPreciosBaseDoc: PrecioBaseVaso[] = [
  {
    id: 'l49uuiyj2pdn0KlcUWz4',
    rangoMinM3: 0,
    rangoMaxM3: 50,
    precioGunite: 120,
    grosorMuro: 20,
    mallas: 2,
    descripcion: 'Piscina estándar',
  },
];

const mockConfigSinM3: ConfiguracionGeneral = {
  iva: 21,
  maxDescuento: 5,
  precioBaseM2: 0,
  precioBaseM3: 0,
  datosEmpresa: {
    nombre: 'MedSunPool S.L.',
  },
};

const piscina8x4: Piscina = {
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
  metrosCuadrados: 68, // 32 m² suelo + 36 m² paredes
  metrosLineales: 24,
  volumen: 48,
};

describe('Obra Civil (Excavación, Gunita/Armadura) e Impermeabilizaciones - Hito 2', () => {
  test('calcula excavación m³ en banco y esponjados para terreno normal, arcilloso y rocoso (8x4m, 1.20-1.80m)', () => {
    const normal = calcularExcavacion(
      piscina8x4,
      {
        tipoObra: 'nueva',
        incluirExcavacion: true,
        incluirVasoEstructura: true,
        tipoTerreno: 'normal',
      },
      mockConfigSinM3
    );

    // areaExcavada = 32 + 24*0.25 + 4*0.25*0.25 = 38.25 m²
    // profExcavada = 1.5 + 0.20 = 1.70 m
    // V_banco = 38.25 * 1.70 = 65.025 -> 65.03 m³
    // V_esponjado normal = 65.025 * 1.20 = 78.03 m³
    expect(normal.detalle.volumenBancoM3).toBe(65.03);
    expect(normal.detalle.volumenEsponjadoM3).toBe(78.03);
    expect(normal.detalle.precioUnitarioM3).toBe(EXCAVACION_TARIFA_REFERENCIA_M3);
    expect(normal.detalle.fuenteTarifa).toBe('referencia_obra');
    expect(normal.importe).toBe(1950.75); // 78.03 * 25

    const arcilloso = calcularExcavacion(
      piscina8x4,
      {
        tipoObra: 'nueva',
        incluirExcavacion: true,
        incluirVasoEstructura: true,
        tipoTerreno: 'arcilloso',
      },
      mockConfigSinM3
    );
    expect(arcilloso.detalle.volumenEsponjadoM3).toBe(81.28); // 65.025 * 1.25
    expect(arcilloso.detalle.precioUnitarioM3).toBe(28.75); // 25 * 1.15
    expect(arcilloso.importe).toBe(2336.8);

    const rocoso = calcularExcavacion(
      piscina8x4,
      {
        tipoObra: 'nueva',
        incluirExcavacion: true,
        incluirVasoEstructura: true,
        tipoTerreno: 'rocoso',
      },
      mockConfigSinM3
    );
    expect(rocoso.detalle.volumenEsponjadoM3).toBe(87.78); // 65.025 * 1.35
    expect(rocoso.detalle.precioUnitarioM3).toBe(36.25); // 25 * 1.45
    expect(rocoso.importe).toBe(3182.03); // round2(87.78 * 36.25)
  });

  test('calcula vaso gunita desde tramo real precios_base_vaso (0-50 m³, 120 €/m², 20cm, 2 mallas) e impermeabilización sobre 68 m² mojados', () => {
    const presupuesto: Partial<Presupuesto> = {
      id: 'hito2_01',
      modo: 'piscina_completa',
      piscina: piscina8x4,
      obraCivil: {
        tipoObra: 'nueva',
        incluirExcavacion: true,
        incluirVasoEstructura: true,
        tipoTerreno: 'normal',
      },
      impermeabilizacion: {
        id: 'impermeabil-gresite-estandar',
        origen: 'impermeabilizaciones_tipos',
        nombre: 'Gresite Vítreo Estándar 2.5x2.5cm',
        tipo: 'gresite',
        espesor: '2.5x2.5cm',
        durabilidad: '25-30 años',
        instalacionDias: 10,
        precioM2: 62,
        esAcabadoIntegral: true,
        mallaIncluida: false,
      },
      playas: [],
      jacuzzis: [],
      items: [],
    };

    const desglose = calcularDesglosePresupuesto(presupuesto, {
      preciosBase: realPreciosBaseDoc,
      config: mockConfigSinM3,
    });

    expect(desglose.excavacion).toBe(1950.75);
    expect(desglose.vasoFuente).toBe('precios_base_vaso');
    expect(desglose.vaso).toBe(8160); // 68 * 120
    expect(desglose.vasoEspecificacion?.grosorParedesCm).toBe(20);
    expect(desglose.vasoEspecificacion?.capasMalla).toBe(2);
    expect(desglose.impermeabilizacion).toBe(4216); // 68 * 62
    expect(desglose.recubrimiento).toBe(0);
    expect(desglose.recubrimientoIncluidoEnImpermeabilizacion).toBe(true);

    // Verificar paridad exacta con payload PDF
    const subtotalEsperado = 1950.75 + 8160 + 4216; // 14326.75
    const ivaEsperado = 3008.62; // round2(14326.75 * 0.21)
    const totalEsperado = 17335.37;

    expect(desglose.baseImponible).toBe(subtotalEsperado);
    expect(desglose.iva).toBe(ivaEsperado);
    expect(desglose.total).toBe(totalEsperado);

    const payload = presupuestoToQuotePayload(presupuesto, desglose, mockConfigSinM3);
    expect(payload.costes.excavacion).toBe(1950.75);
    expect(payload.costes.vaso).toBe(8160);
    expect(payload.costes.impermeabilizacion).toBe(4216);
    expect(payload.costes.recubrimiento).toBe(0);
    expect(payload.costes.totalNeto).toBe(desglose.baseImponible);
    expect(payload.costes.iva).toBe(desglose.iva);
    expect(payload.costes.total).toBe(desglose.total);
    expect(payload.lineasDetalle?.map(l => l.tipo)).toEqual([
      'EXCAVACION',
      'VASO',
      'IMPERMEABILIZACION',
    ]);
  });

  test('regla anti-doble-conteo: Epoxi con malla incluida ignora malla adicional y sistema integral anula recubrimiento duplicado', () => {
    // 1. Epoxi (102 €/m², mallaIncluida: true) no suma malla extra aunque se pase en el objeto
    const epoxiRes = calcularImpermeabilizacion(68, {
      id: 'impermeabil-epoxi-2mm',
      origen: 'impermeabilizaciones_tipos',
      nombre: 'Pintura Epoxi 2-3mm + Malla Polipropileno',
      tipo: 'epoxi',
      precioM2: 102,
      esAcabadoIntegral: true,
      mallaIncluida: true,
      mallaAdicional: {
        id: 'malla-polipropileno-100g',
        nombre: 'Malla PP',
        precioM2: 4,
      },
    });
    expect(epoxiRes.costeBase).toBe(6936);
    expect(epoxiRes.costeMallaExtra).toBe(0);
    expect(epoxiRes.total).toBe(6936);

    // 2. Liner 0.75mm (35 €/m²) + Malla PP (4 €/m²) suma 272€ extra
    const linerConMalla = calcularImpermeabilizacion(68, {
      id: 'impermeabil-liner-075mm',
      origen: 'impermeabilizaciones_tipos',
      nombre: 'Liner PVC Armado Estándar 0.75mm',
      tipo: 'liner',
      precioM2: 35,
      esAcabadoIntegral: true,
      mallaIncluida: false,
      mallaAdicional: {
        id: 'malla-polipropileno-100g',
        nombre: 'Malla Polipropileno 100g/m²',
        precioM2: 4,
      },
    });
    expect(linerConMalla.costeBase).toBe(2380);
    expect(linerConMalla.costeMallaExtra).toBe(272);
    expect(linerConMalla.total).toBe(2652);

    // 3. Sistema integral + recubrimiento presente en estado -> recubrimiento = 0
    const conRecubrimientoPrevio = calcularDesglosePresupuesto(
      {
        modo: 'piscina_completa',
        piscina: piscina8x4,
        obraCivil: {
          tipoObra: 'nueva',
          incluirExcavacion: false,
          incluirVasoEstructura: true,
          tipoTerreno: 'normal',
        },
        impermeabilizacion: {
          id: 'impermeabil-gresite-estandar',
          origen: 'impermeabilizaciones_tipos',
          nombre: 'Gresite Vítreo Estándar 2.5x2.5cm',
          tipo: 'gresite',
          precioM2: 62,
          esAcabadoIntegral: true,
          mallaIncluida: false,
        },
        recubrimiento: {
          id: 'rec_1',
          nombre: 'Gresite Catálogo',
          tipo: 'gresite',
          precio: 50,
        },
        playas: [],
        jacuzzis: [],
        items: [],
      },
      { preciosBase: realPreciosBaseDoc, config: mockConfigSinM3 }
    );
    expect(conRecubrimientoPrevio.recubrimientoIncluidoEnImpermeabilizacion).toBe(true);
    expect(conRecubrimientoPrevio.recubrimiento).toBe(0);
    expect(conRecubrimientoPrevio.impermeabilizacion).toBe(4216);

    // 4. Impermeabilización base (impermeabilizaciones: 28 €/m², esAcabadoIntegral: false) + recubrimiento -> ambos suman
    const baseMasRecubrimiento = calcularDesglosePresupuesto(
      {
        modo: 'piscina_completa',
        piscina: piscina8x4,
        obraCivil: {
          tipoObra: 'reforma',
          incluirExcavacion: false,
          incluirVasoEstructura: false,
          tipoTerreno: 'normal',
        },
        impermeabilizacion: {
          id: 'impermeabilizacion-epoxi',
          origen: 'impermeabilizaciones',
          nombre: 'Impermeabilización Epoxi',
          tipo: 'epoxi',
          precioM2: 28,
          esAcabadoIntegral: false,
          mallaIncluida: false,
        },
        recubrimiento: {
          id: 'rec_1',
          nombre: 'Gresite Catálogo',
          tipo: 'gresite',
          precio: 50,
        },
        playas: [],
        jacuzzis: [],
        items: [],
      },
      { preciosBase: realPreciosBaseDoc, config: mockConfigSinM3 }
    );
    expect(baseMasRecubrimiento.excavacion).toBe(0);
    expect(baseMasRecubrimiento.vaso).toBe(0);
    expect(baseMasRecubrimiento.impermeabilizacion).toBe(1904); // 68 * 28
    expect(baseMasRecubrimiento.recubrimiento).toBe(3400); // 68 * 50
    expect(baseMasRecubrimiento.recubrimientoIncluidoEnImpermeabilizacion).toBe(false);
    expect(baseMasRecubrimiento.baseImponible).toBe(5304);
  });
});
