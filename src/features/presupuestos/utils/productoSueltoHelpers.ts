import { LineaClimatizacion } from '../../../types/climatizacion';
import { LineaIluminacion } from '../../../types/iluminacion';
import { LineaLimpieza } from '../../../types/limpieza';
import { TratamientoAguaItem } from '../../../types/tratamiento';
import { ComponentePresupuesto } from '../types/presupuestos';

const round2 = (n: number): number => Math.round((n + Number.EPSILON) * 100) / 100;

export interface ExistingPoolDimensions {
  largo: number;
  ancho: number;
  profundidadMedia: number;
}

export interface ExistingPoolMetrics extends ExistingPoolDimensions {
  superficie: number;
  volumen: number;
}

export const computeExistingPoolMetrics = (
  dims: Partial<ExistingPoolDimensions>
): ExistingPoolMetrics => {
  const largo = Math.max(0, Number(dims.largo) || 0);
  const ancho = Math.max(0, Number(dims.ancho) || 0);
  const profundidadMedia = Math.max(0, Number(dims.profundidadMedia) || 0);
  const superficie = round2(largo * ancho);
  const volumen = round2(superficie * profundidadMedia);

  return {
    largo,
    ancho,
    profundidadMedia,
    superficie,
    volumen,
  };
};

export const lineaClimatizacionToPresupuestoItem = (
  linea: LineaClimatizacion
): ComponentePresupuesto => {
  const netPrice = round2(Number(linea.calculos?.coste_total_sin_iva || 0));
  const gamaLabel =
    linea.bomba_calor?.gama || linea.paneles_solares?.gama || 'estándar';
  const tipoLabel =
    linea.tipo_sistema === 'hibrido'
      ? 'Climatización Híbrida (Bomba Calor + Solar)'
      : linea.tipo_sistema === 'bomba_calor'
        ? 'Bomba de Calor para Piscina'
        : 'Paneles Solares Térmicos';

  const specs: string[] = [`${linea.volumen_piscina_m3} m³`, `Gama ${gamaLabel}`];
  if (linea.bomba_calor) {
    specs.push(`BC ${linea.bomba_calor.potencia_seleccionada_kw} kW`);
  }
  if (linea.paneles_solares) {
    specs.push(`Solar ${linea.paneles_solares.superficie_seleccionada_m2} m²`);
  }
  if (linea.componentes_auxiliares?.length) {
    specs.push(`${linea.componentes_auxiliares.length} aux. + instalación`);
  }

  return {
    id: linea.id || `clim-${Date.now()}`,
    categoria: 'climatizacion',
    nombre: tipoLabel,
    cantidad: 1,
    precioUnitario: netPrice,
    variante: specs.join(' · '),
  };
};

export const lineaIluminacionToPresupuestoItem = (
  linea: LineaIluminacion
): ComponentePresupuesto => {
  const netPrice = round2(Number(linea.calculos?.coste_total_sin_iva || 0));
  const tipoFoco = linea.focos_led?.tipo === 'rgb' ? 'RGB' : 'Blanco';
  const numFocos = linea.focos_led?.cantidad_seleccionada || 1;
  const gamaLabel = linea.focos_led?.gama || 'media';

  return {
    id: linea.id || `ilum-${Date.now()}`,
    categoria: 'iluminacion',
    nombre: `Kit Iluminación LED ${tipoFoco} (${numFocos} focos)`,
    cantidad: 1,
    precioUnitario: netPrice,
    variante: `Gama ${gamaLabel} · ${linea.piscina_superficie_m2} m² · Incl. transformador e instalación`,
  };
};

export const lineaLimpiezaToPresupuestoItem = (
  linea: LineaLimpieza
): ComponentePresupuesto => {
  const netPrice = round2(Number(linea.calculos?.coste_total_sin_iva || 0));
  const nombre = linea.robot_limpiador
    ? `Limpieza: ${linea.robot_limpiador.nombre} + Sistema Base`
    : `Limpieza: ${linea.sistema_basico?.nombre || 'Sistema Tradicional'}`;

  const specs: string[] = [`${linea.volumen_piscina_m3} m³`, `Gama ${linea.gama_usuario}`];
  if (linea.robot_limpiador?.tiempo_ciclo) {
    specs.push(`Ciclo ${linea.robot_limpiador.tiempo_ciclo}`);
  }
  if (linea.componentes_auxiliares?.length) {
    specs.push(`${linea.componentes_auxiliares.length} comp.`);
  }

  return {
    id: linea.id || `limp-${Date.now()}`,
    categoria: 'limpieza',
    nombre,
    cantidad: 1,
    precioUnitario: netPrice,
    variante: specs.join(' · '),
  };
};

export const isTratamientoCompatibleConVolumen = (
  item: TratamientoAguaItem,
  volumenM3: number
): boolean => {
  if (!Number.isFinite(volumenM3) || volumenM3 <= 0) return true;
  const min = item.volumenMin ?? 0;
  const max = item.volumenMax ?? Infinity;
  return volumenM3 >= min && volumenM3 <= max;
};

export const tratamientoItemToPresupuestoItem = (
  item: TratamientoAguaItem,
  volumenM3?: number
): ComponentePresupuesto => {
  const specs: string[] = [item.tipo || 'Tratamiento'];
  if (typeof item.volumenMin === 'number' || typeof item.volumenMax === 'number') {
    specs.push(`${item.volumenMin ?? 0}-${item.volumenMax ?? '∞'} m³`);
  } else if (volumenM3 && volumenM3 > 0) {
    specs.push(`Para ${volumenM3} m³`);
  }

  return {
    id: `trat-${item.id}`,
    categoria: 'tratamiento',
    nombre: item.nombre,
    cantidad: 1,
    precioUnitario: round2(Number(item.precio || 0)),
    variante: specs.join(' · '),
  };
};
