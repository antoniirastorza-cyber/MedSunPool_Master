jest.mock('../firebase', () => ({
  db: {},
}));

jest.mock('firebase/firestore', () => ({
  collection: jest.fn(),
  getDocs: jest.fn(),
  where: jest.fn(),
  query: jest.fn(),
}));

import { obtenerComponentesValidos, validarComponenteParaVolumen } from '../componentesService';

describe('Validación de Componentes', () => {
  const bombaPequeña = {
    id: 'bomba_05cv',
    nombre: 'Bomba 0.5CV',
    especificaciones: {
      volumen_piscina_minimo: 5,
      volumen_piscina_maximo: 15,
    },
  };

  const bombaMedia = {
    id: 'bomba_1cv',
    nombre: 'Bomba 1CV',
    especificaciones: {
      volumen_piscina_minimo: 15,
      volumen_piscina_maximo: 40,
    },
  };

  const bombaGrande = {
    id: 'bomba_2cv',
    nombre: 'Bomba 2CV',
    especificaciones: {
      volumen_piscina_minimo: 80,
      volumen_piscina_maximo: 120,
    },
  };

  describe('validarComponenteParaVolumen', () => {
    test('Bomba pequeña debe RECHAZAR piscina de 50m³', () => {
      const resultado = validarComponenteParaVolumen(bombaPequeña, 50);
      expect(resultado.valido).toBe(false);
      expect(resultado.mensaje).toContain('Máximo');
    });

    test('Bomba pequeña debe ACEPTAR piscina de 10m³', () => {
      const resultado = validarComponenteParaVolumen(bombaPequeña, 10);
      expect(resultado.valido).toBe(true);
    });

    test('Bomba grande debe RECHAZAR piscina de 50m³', () => {
      const resultado = validarComponenteParaVolumen(bombaGrande, 50);
      expect(resultado.valido).toBe(false);
      expect(resultado.mensaje).toContain('Mínimo');
    });

    test('Bomba grande debe ACEPTAR piscina de 100m³', () => {
      const resultado = validarComponenteParaVolumen(bombaGrande, 100);
      expect(resultado.valido).toBe(true);
    });

    test('Componente sin especificaciones debe ACEPTAR cualquier volumen', () => {
      const componente = { especificaciones: {} };
      const resultado = validarComponenteParaVolumen(componente, 999);
      expect(resultado.valido).toBe(true);
    });
  });

  describe('obtenerComponentesValidos', () => {
    test('Debe filtrar solo bombas válidas para 25m³', () => {
      const todasBombas = [bombaPequeña, bombaMedia, bombaGrande];
      const validas = obtenerComponentesValidos(todasBombas, 25);
      expect(validas).toEqual([bombaMedia]);
    });

    test('Debe retornar empty si ninguna esta en rango', () => {
      const todasBombas = [bombaPequeña, bombaMedia, bombaGrande];
      const validas = obtenerComponentesValidos(todasBombas, 50);
      expect(validas.length).toBe(0);
    });
  });
});
