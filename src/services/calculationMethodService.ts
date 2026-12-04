import { CalculationMethod } from '../types';

// The 'calculationMethods' collection has been deprecated/deleted.
// We provide static methods instead to ensure app stability.

const STATIC_METHODS: CalculationMethod[] = [
  { name: 'unidad', label: 'Unidad', active: true, order: 1 },
  { name: 'm2', label: 'Metros Cuadrados (m²)', active: true, order: 2 },
  { name: 'ml', label: 'Metros Lineales (ml)', active: true, order: 3 },
  { name: 'global', label: 'Global', active: true, order: 4 },
];

export const getCalculationMethods = async (onlyActive = true): Promise<CalculationMethod[]> => {
  return STATIC_METHODS.filter(m => (onlyActive ? m.active : true));
};
