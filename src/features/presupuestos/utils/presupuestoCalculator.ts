import {
  ConfiguracionGeneral,
  LineaDetallePresupuesto,
  LineaDetalleTipo,
  PrecioBaseVaso,
} from '../../../types';
import {
  AnalisisTerreno,
  CalidadPresupuesto,
  ComponentePresupuesto,
  Presupuesto,
  PresupuestoDesglose,
  VasoTarifaFuente,
} from '../types/presupuestos';

const round2 = (n: number): number => Math.round((n + Number.EPSILON) * 100) / 100;

export const QUALITY_MULTIPLIERS: Record<CalidadPresupuesto, number> = {
  Económica: 0.9,
  Estándar: 1.0,
  Premium: 1.15,
};

export interface CalcularDesgloseOpciones {
  preciosBase?: PrecioBaseVaso[];
  config?: ConfiguracionGeneral | null;
  analisisTerreno?: AnalisisTerreno | null;
}

const isFiltrationItem = (item: ComponentePresupuesto): boolean =>
  item.categoria === 'filtracion' ||
  (item.categoria === 'tratamiento' && item.nombre.startsWith('Grupo de Filtración'));

const isStairItem = (item: ComponentePresupuesto): boolean =>
  item.categoria === 'escalera' || item.id.startsWith('escalera-');

const mapItemToLineaTipo = (item: ComponentePresupuesto): LineaDetalleTipo => {
  if (isFiltrationItem(item)) return 'FILTRACION';
  if (isStairItem(item)) return 'ESCALERA';
  switch (item.categoria) {
    case 'climatizacion':
      return 'CLIMATIZACION';
    case 'iluminacion':
      return 'ILUMINACION';
    case 'limpieza':
      return 'LIMPIEZA';
    case 'tratamiento':
      return 'TRATAMIENTO_AGUA';
    case 'accesorio':
    case 'otro':
    default:
      return 'EXTRAS';
  }
};

export const calcularCosteVaso = (
  superficieVaso: number,
  volumen: number,
  preciosBase: PrecioBaseVaso[] = [],
  config?: ConfiguracionGeneral | null
): { importe: number; fuente: VasoTarifaFuente } => {
  if (superficieVaso <= 0 && volumen <= 0) {
    return { importe: 0, fuente: 'sin_tarifa' };
  }

  const exactRange = preciosBase.find(
    r => volumen >= Number(r.rangoMinM3) && volumen <= Number(r.rangoMaxM3)
  );
  if (exactRange && Number(exactRange.precioGunite) > 0) {
    return {
      importe: round2(superficieVaso * Number(exactRange.precioGunite)),
      fuente: 'precios_base_vaso',
    };
  }

  const precioM2 = Number(config?.precioBaseM2 || 0);
  const precioM3 = Number(config?.precioBaseM3 || 0);
  if (precioM2 > 0 || precioM3 > 0) {
    return {
      importe: round2(superficieVaso * precioM2 + volumen * precioM3),
      fuente: 'config_general',
    };
  }

  const validRanges = [...preciosBase]
    .filter(r => Number(r.precioGunite) > 0)
    .sort((a, b) => Number(a.rangoMinM3) - Number(b.rangoMinM3));

  if (validRanges.length > 0) {
    const closest =
      volumen < Number(validRanges[0].rangoMinM3)
        ? validRanges[0]
        : validRanges[validRanges.length - 1];
    return {
      importe: round2(superficieVaso * Number(closest.precioGunite)),
      fuente: 'tramo_aproximado',
    };
  }

  return { importe: 0, fuente: 'sin_tarifa' };
};

export const calcularDesglosePresupuesto = (
  presupuesto: Partial<Presupuesto>,
  opciones: CalcularDesgloseOpciones = {}
): PresupuestoDesglose => {
  const { preciosBase = [], config = null, analisisTerreno = null } = opciones;
  const isProductoSuelto = presupuesto.modo === 'producto_suelto';
  const items = presupuesto.items || [];
  const lineasDetalle: LineaDetallePresupuesto[] = [];

  // 1. Vaso, recubrimiento y coronación (solo en flujo de piscina)
  let vaso = 0;
  let vasoFuente: VasoTarifaFuente = 'sin_tarifa';
  let recubrimiento = 0;
  let coronacion = 0;

  if (!isProductoSuelto && presupuesto.piscina) {
    const superficieVaso = Number(presupuesto.piscina.metrosCuadrados || 0);
    const perimetro = Number(presupuesto.piscina.metrosLineales || 0);
    const volumen = Number(presupuesto.piscina.volumen || 0);

    const vasoCalc = calcularCosteVaso(superficieVaso, volumen, preciosBase, config);
    vaso = vasoCalc.importe;
    vasoFuente = vasoCalc.fuente;

    if (vaso > 0) {
      lineasDetalle.push({
        concepto: `Vaso y Estructura (${presupuesto.piscina.forma || 'personalizada'})`,
        tipo: 'VASO',
        cantidad: superficieVaso > 0 ? round2(superficieVaso) : 1,
        unidad: superficieVaso > 0 ? 'm²' : 'ud',
        base: superficieVaso,
        precioUnitario: superficieVaso > 0 ? round2(vaso / superficieVaso) : vaso,
        subtotal: vaso,
        descripcion: `Volumen ${round2(volumen)} m³ (${vasoFuente})`,
      });
    }

    if (presupuesto.recubrimiento) {
      const precioM2 = Number(presupuesto.recubrimiento.precio || 0);
      recubrimiento = round2(superficieVaso * precioM2);
      lineasDetalle.push({
        concepto: `Recubrimiento: ${presupuesto.recubrimiento.nombre}`,
        tipo: 'RECUBRIMIENTO',
        cantidad: round2(superficieVaso),
        unidad: 'm²',
        base: superficieVaso,
        precioUnitario: round2(precioM2),
        subtotal: recubrimiento,
      });
    }

    if (presupuesto.coronacion) {
      const precioML = Number(presupuesto.coronacion.precio || 0);
      coronacion = round2(perimetro * precioML);
      lineasDetalle.push({
        concepto: `Coronación: ${presupuesto.coronacion.nombre}`,
        tipo: 'CORONACION',
        cantidad: round2(perimetro),
        unidad: 'ml',
        base: perimetro,
        precioUnitario: round2(precioML),
        subtotal: coronacion,
      });
    }
  }

  // 2. Equipamiento y carrito (filtración, escaleras, clima, iluminación, limpieza, tratamiento, otros)
  let filtracion = 0;
  let escaleras = 0;
  let climatizacion = 0;
  let iluminacion = 0;
  let limpieza = 0;
  let tratamientoAgua = 0;
  let accesoriosOtros = 0;
  let hasStairItem = false;

  items.forEach(item => {
    const qty = Number(item.cantidad || 0);
    const unitPrice = Number(item.precioUnitario || 0);
    const lineTotal = round2(qty * unitPrice);

    if (isFiltrationItem(item)) {
      filtracion = round2(filtracion + lineTotal);
    } else if (isStairItem(item)) {
      hasStairItem = true;
      escaleras = round2(escaleras + lineTotal);
    } else if (item.categoria === 'climatizacion') {
      climatizacion = round2(climatizacion + lineTotal);
    } else if (item.categoria === 'iluminacion') {
      iluminacion = round2(iluminacion + lineTotal);
    } else if (item.categoria === 'limpieza') {
      limpieza = round2(limpieza + lineTotal);
    } else if (item.categoria === 'tratamiento') {
      tratamientoAgua = round2(tratamientoAgua + lineTotal);
    } else {
      accesoriosOtros = round2(accesoriosOtros + lineTotal);
    }

    lineasDetalle.push({
      concepto: item.variante ? `${item.nombre} (${item.variante})` : item.nombre,
      tipo: mapItemToLineaTipo(item),
      cantidad: qty,
      unidad: 'ud',
      precioUnitario: round2(unitPrice),
      subtotal: lineTotal,
    });
  });

  if (!isProductoSuelto && !hasStairItem && presupuesto.escalera && presupuesto.escalera.tipo !== 'sin_escalera') {
    const escaleraPrecio = round2(Number(presupuesto.escalera.precio || 0));
    if (escaleraPrecio > 0) {
      escaleras = round2(escaleras + escaleraPrecio);
      lineasDetalle.push({
        concepto: presupuesto.escalera.nombre || `Escalera (${presupuesto.escalera.tipo})`,
        tipo: 'ESCALERA',
        cantidad: 1,
        unidad: 'ud',
        precioUnitario: escaleraPrecio,
        subtotal: escaleraPrecio,
      });
    }
  }

  // 3. Playas, jacuzzis y cubierta (solo en piscina completa)
  let playas = 0;
  let jacuzzis = 0;
  let cubierta = 0;
  let sobrecostesTerreno = 0;

  if (!isProductoSuelto) {
    (presupuesto.playas || []).forEach(p => {
      const importe = round2(
        p.costeTotal !== undefined ? Number(p.costeTotal) : Number(p.superficie || 0) * Number(p.precioM2 || 0)
      );
      playas = round2(playas + importe);
      lineasDetalle.push({
        concepto: `Playa: ${p.nombre || p.tipo}`,
        tipo: 'PLAYA',
        cantidad: round2(Number(p.superficie || 0)),
        unidad: 'm²',
        precioUnitario: round2(Number(p.precioM2 || 0)),
        subtotal: importe,
      });
    });

    (presupuesto.jacuzzis || []).forEach(j => {
      const importe = round2(Number(j.precio || 0));
      jacuzzis = round2(jacuzzis + importe);
      lineasDetalle.push({
        concepto: `Wellness / Jacuzzi: ${j.nombre}`,
        tipo: 'JACUZZI',
        cantidad: 1,
        unidad: 'ud',
        precioUnitario: importe,
        subtotal: importe,
      });
    });

    if (presupuesto.cubierta && presupuesto.cubierta.tipo !== 'ninguna') {
      const cob = presupuesto.cubierta;
      const unit = (cob.unidad || '').toLowerCase();
      const unitPrice = Number(cob.precioUnitario || 0);
      const piscina = presupuesto.piscina;
      const supEspejo =
        cob.superficieCalculada ||
        piscina?.superficieEspejo ||
        (piscina?.dimensiones ? Number(piscina.dimensiones.largo || 0) * Number(piscina.dimensiones.ancho || 0) : 0);

      if ((unit === 'm2' || unit === 'm²') && unitPrice > 0 && supEspejo > 0) {
        cubierta = round2(supEspejo * unitPrice);
        lineasDetalle.push({
          concepto: `Cubierta: ${cob.nombre || cob.modelo || cob.tipo}`,
          tipo: 'CUBIERTA',
          cantidad: round2(supEspejo),
          unidad: 'm²',
          precioUnitario: round2(unitPrice),
          subtotal: cubierta,
        });
      } else {
        cubierta = round2(Number(cob.costeTotal ?? unitPrice ?? 0));
        lineasDetalle.push({
          concepto: `Cubierta: ${cob.nombre || cob.modelo || cob.tipo}`,
          tipo: 'CUBIERTA',
          cantidad: 1,
          unidad: cob.unidad || 'ud',
          precioUnitario: cubierta,
          subtotal: cubierta,
        });
      }
    }

    const extrasTerreno =
      analisisTerreno?.costesExtraSugeridos && analisisTerreno.costesExtraSugeridos.length > 0
        ? analisisTerreno.costesExtraSugeridos
        : presupuesto.sobrecostesTerreno || [];

    extrasTerreno.forEach(extra => {
      const importe = round2(Number(extra.importe || 0));
      if (importe > 0) {
        sobrecostesTerreno = round2(sobrecostesTerreno + importe);
        lineasDetalle.push({
          concepto: `Terreno: ${extra.concepto}`,
          tipo: 'TERRENO',
          cantidad: 1,
          unidad: 'ud',
          precioUnitario: importe,
          subtotal: importe,
        });
      }
    });
  }

  // 4. Totales, multiplicador de calidad, descuento e IVA
  const subtotalPartidas = round2(
    vaso +
      recubrimiento +
      coronacion +
      filtracion +
      escaleras +
      climatizacion +
      iluminacion +
      limpieza +
      tratamientoAgua +
      playas +
      jacuzzis +
      cubierta +
      accesoriosOtros +
      sobrecostesTerreno
  );

  const calidad: CalidadPresupuesto = presupuesto.calidad || 'Estándar';
  const multiplicadorCalidad = isProductoSuelto ? 1.0 : QUALITY_MULTIPLIERS[calidad] ?? 1.0;
  const subtotalConCalidad = round2(subtotalPartidas * multiplicadorCalidad);
  const ajusteCalidad = round2(subtotalConCalidad - subtotalPartidas);

  let importeDescuento = 0;
  if (presupuesto.descuento && Number(presupuesto.descuento.valor) > 0) {
    const rawVal = Number(presupuesto.descuento.valor);
    if (presupuesto.descuento.tipo === '%') {
      const pct = Math.min(100, Math.max(0, rawVal));
      importeDescuento = round2(subtotalConCalidad * (pct / 100));
    } else {
      importeDescuento = round2(Math.min(subtotalConCalidad, Math.max(0, rawVal)));
    }
  }

  const baseImponible = round2(Math.max(0, subtotalConCalidad - importeDescuento));
  const ivaPorcentaje = Number(config?.iva ?? 21);
  const iva = round2(baseImponible * (ivaPorcentaje / 100));
  const total = round2(baseImponible + iva);

  return {
    vaso,
    vasoFuente,
    recubrimiento,
    coronacion,
    filtracion,
    escaleras,
    climatizacion,
    iluminacion,
    limpieza,
    tratamientoAgua,
    playas,
    jacuzzis,
    cubierta,
    accesoriosOtros,
    sobrecostesTerreno,
    subtotalPartidas,
    calidad,
    multiplicadorCalidad,
    ajusteCalidad,
    subtotalConCalidad,
    importeDescuento,
    baseImponible,
    ivaPorcentaje,
    iva,
    total,
    lineasDetalle,
  };
};
