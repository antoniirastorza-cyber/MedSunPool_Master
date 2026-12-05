import { ConfiguracionGeneral } from '../../../types';
import {
  ExcavacionDetalle,
  ImpermeabilizacionSeleccion,
  ObraCivilConfig,
  Piscina,
  TipoTerrenoExcavacion,
} from '../types/presupuestos';
import { normalizePoolDimensions } from './presupuestoAdapter';

const round2 = (n: number): number =>
  Math.round((Number(n.toFixed(6)) + Number.EPSILON) * 100) / 100;

/**
 * Márgenes constructivos según TABLA-GUNITA-ARMADURA-ESTRUCTURA.md:
 * - Encofrado ladrillo tocho (10 cm) + Gunita paredes (15 cm) = 0,25 m por lado.
 * - Gunita solera/suelo = 0,20 m de espesor bajo fondo.
 */
export const MARGEN_EXCAVACION_PARED_M = 0.25;
export const MARGEN_EXCAVACION_SUELO_M = 0.2;
export const EXCAVACION_TARIFA_REFERENCIA_M3 = 25;

export const FACTORES_TERRENO: Record<
  TipoTerrenoExcavacion,
  { label: string; factorEsponjamiento: number; coeficienteDificultad: number }
> = {
  normal: {
    label: 'Terreno normal / tierra',
    factorEsponjamiento: 1.2,
    coeficienteDificultad: 1.0,
  },
  arcilloso: {
    label: 'Terreno arcilloso / compacto',
    factorEsponjamiento: 1.25,
    coeficienteDificultad: 1.15,
  },
  rocoso: {
    label: 'Terreno rocoso / picado',
    factorEsponjamiento: 1.35,
    coeficienteDificultad: 1.45,
  },
};

export interface ResultadoExcavacion {
  importe: number;
  detalle: ExcavacionDetalle;
}

export const calcularExcavacion = (
  piscina?: Piscina,
  obraCivil?: ObraCivilConfig,
  config?: ConfiguracionGeneral | null
): ResultadoExcavacion => {
  if (!piscina || !obraCivil?.incluirExcavacion) {
    return {
      importe: 0,
      detalle: {
        volumenBancoM3: 0,
        volumenEsponjadoM3: 0,
        factorEsponjamiento: 1,
        coeficienteTerreno: 1,
        precioUnitarioM3: 0,
        fuenteTarifa: 'no_aplica',
      },
    };
  }

  const dims = normalizePoolDimensions(piscina.dimensiones);
  const areaPlanta =
    piscina.superficieEspejo !== undefined && piscina.superficieEspejo > 0
      ? Number(piscina.superficieEspejo)
      : Number(dims.largo || 0) * Number(dims.ancho || 0);
  const perimetro = Number(piscina.metrosLineales || 0);
  const profMedia = Number(dims.profundidadMedia || 0);

  if (areaPlanta <= 0 || profMedia <= 0) {
    return {
      importe: 0,
      detalle: {
        volumenBancoM3: 0,
        volumenEsponjadoM3: 0,
        factorEsponjamiento: 1,
        coeficienteTerreno: 1,
        precioUnitarioM3: 0,
        fuenteTarifa: 'no_aplica',
      },
    };
  }

  const terrenoCfg = FACTORES_TERRENO[obraCivil.tipoTerreno || 'normal'] || FACTORES_TERRENO.normal;
  const areaExcavada =
    areaPlanta +
    perimetro * MARGEN_EXCAVACION_PARED_M +
    4 * MARGEN_EXCAVACION_PARED_M * MARGEN_EXCAVACION_PARED_M;
  const profExcavada = profMedia + MARGEN_EXCAVACION_SUELO_M;

  const rawVolumenBanco = areaExcavada * profExcavada;
  const volumenBancoM3 = round2(rawVolumenBanco);
  const volumenEsponjadoM3 = round2(rawVolumenBanco * terrenoCfg.factorEsponjamiento);

  let tarifaBaseM3 = EXCAVACION_TARIFA_REFERENCIA_M3;
  let fuenteTarifa: ExcavacionDetalle['fuenteTarifa'] = 'referencia_obra';

  if (obraCivil.precioExcavacionM3 !== undefined && obraCivil.precioExcavacionM3 > 0) {
    tarifaBaseM3 = Number(obraCivil.precioExcavacionM3);
    fuenteTarifa = 'personalizada';
  } else if (config?.precioBaseM3 !== undefined && Number(config.precioBaseM3) > 0) {
    tarifaBaseM3 = Number(config.precioBaseM3);
    fuenteTarifa = 'config_general';
  }

  const precioUnitarioM3 = round2(tarifaBaseM3 * terrenoCfg.coeficienteDificultad);
  const importe = round2(volumenEsponjadoM3 * precioUnitarioM3);

  return {
    importe,
    detalle: {
      volumenBancoM3,
      volumenEsponjadoM3,
      factorEsponjamiento: terrenoCfg.factorEsponjamiento,
      coeficienteTerreno: terrenoCfg.coeficienteDificultad,
      precioUnitarioM3,
      fuenteTarifa,
    },
  };
};

export interface ResultadoImpermeabilizacion {
  costeBase: number;
  costeMallaExtra: number;
  total: number;
  sustituyeRecubrimiento: boolean;
}

export const calcularImpermeabilizacion = (
  superficieMojada: number,
  seleccion?: ImpermeabilizacionSeleccion | null
): ResultadoImpermeabilizacion => {
  if (!seleccion || superficieMojada <= 0) {
    return {
      costeBase: 0,
      costeMallaExtra: 0,
      total: 0,
      sustituyeRecubrimiento: false,
    };
  }

  const costeBase = round2(superficieMojada * Number(seleccion.precioM2 || 0));

  // Regla anti-doble-conteo: si el sistema ya incluye malla (ej. Epoxi + Malla PP, Microcemento + Fibra vidrio),
  // nunca se vuelve a cobrar malla adicional.
  const costeMallaExtra =
    !seleccion.mallaIncluida && seleccion.mallaAdicional && Number(seleccion.mallaAdicional.precioM2) > 0
      ? round2(superficieMojada * Number(seleccion.mallaAdicional.precioM2))
      : 0;

  return {
    costeBase,
    costeMallaExtra,
    total: round2(costeBase + costeMallaExtra),
    sustituyeRecubrimiento: Boolean(seleccion.esAcabadoIntegral),
  };
};
