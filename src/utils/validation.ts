import { ComponenteFiltracion } from '../types';

export interface ValidationResult {
  valid: boolean;
  reason?: string;
}

export const validarComponenteParaVolumen = (
  componente: ComponenteFiltracion | any,
  volumen_m3: number
): ValidationResult => {
  if (!componente || !componente.especificaciones) {
    return { valid: true }; // Si no hay especificaciones, asumimos compatible (o manejar como error según regla negocio)
  }

  const specs = componente.especificaciones;
  const min = specs.volumen_piscina_minimo || specs.volumen_minimo;
  const max = specs.volumen_piscina_maximo || specs.volumen_maximo || specs.volumen_maximo_m3;

  if (min !== undefined && volumen_m3 < min) {
    return {
      valid: false,
      reason: `Volumen insuficiente. Mínimo requerido: ${min} m³`,
    };
  }

  if (max !== undefined && volumen_m3 > max) {
    return {
      valid: false,
      reason: `Volumen excedido. Máximo soportado: ${max} m³`,
    };
  }

  return { valid: true };
};
