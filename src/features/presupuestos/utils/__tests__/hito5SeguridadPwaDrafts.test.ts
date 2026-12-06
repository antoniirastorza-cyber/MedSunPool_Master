import { resolveGeminiTransportMode } from '../../../../services/geminiTransport';
import { Presupuesto } from '../../types/presupuestos';
import {
  clearPresupuestoDraft,
  getDraftStorageKey,
  loadPresupuestoDraft,
  savePresupuestoDraft,
  StorageLike,
} from '../draftStorage';

function createMemoryStorage(options?: { failOnLarge?: number }): StorageLike {
  const store = new Map<string, string>();
  return {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      if (options?.failOnLarge && v.length > options.failOnLarge) {
        const err = new Error('QuotaExceededError');
        err.name = 'QuotaExceededError';
        throw err;
      }
      store.set(k, v);
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
  };
}

describe('Hito 5: Selector seguro de transporte Gemini (proxy vs local)', () => {
  test('fuerza modo proxy siempre en compilación de producción aunque exista clave local', () => {
    expect(
      resolveGeminiTransportMode({
        isProduction: true,
        useProxyFlag: 'false',
        hasDirectApiKey: true,
      })
    ).toBe('proxy');
  });

  test('fuerza modo proxy si VITE_USE_GEMINI_PROXY está activado en desarrollo', () => {
    expect(
      resolveGeminiTransportMode({
        isProduction: false,
        useProxyFlag: 'true',
        hasDirectApiKey: true,
      })
    ).toBe('proxy');
  });

  test('permite modo direct solo en desarrollo con clave local y proxy desactivado', () => {
    expect(
      resolveGeminiTransportMode({
        isProduction: false,
        useProxyFlag: 'false',
        hasDirectApiKey: true,
      })
    ).toBe('direct');

    expect(
      resolveGeminiTransportMode({
        isProduction: false,
        useProxyFlag: 'false',
        hasDirectApiKey: false,
      })
    ).toBe('proxy');
  });
});

describe('Hito 5: Persistencia automática y limpieza segura de borradores', () => {
  const samplePresupuesto: Partial<Presupuesto> = {
    modo: 'piscina_completa',
    calidad: 'Estándar',
    clienteNombre: 'Cliente Prueba',
    piscina: {
      tipo: 'personalizada',
      forma: 'rectangular',
      dimensiones: {
        largo: 8,
        ancho: 4,
        profundidadMin: 1.1,
        profundidadMax: 2.0,
        profundidadMedia: 1.55,
      },
      metrosCuadrados: 69.2,
      metrosLineales: 24,
      volumen: 49.6,
    },
    escalera: {
      tipo: 'interior_recta',
      nombre: 'Escalera Interior Recta',
      peldaños: 5,
      ancho: 2,
      precio: 1200,
    },
    playas: [],
    jacuzzis: [],
    items: [],
  };

  test('guarda y restaura el borrador completo incluyendo paso, piscina y fechas', async () => {
    const storage = createMemoryStorage();
    const saveRes = await savePresupuestoDraft(
      'uid-test-1',
      {
        step: 6,
        presupuesto: samplePresupuesto,
        analisisTerreno: null,
      },
      storage
    );

    expect(saveRes.saved).toBe(true);
    expect(getDraftStorageKey('uid-test-1')).toContain('uid-test-1');

    const loaded = await loadPresupuestoDraft('uid-test-1', storage);
    expect(loaded).not.toBeNull();
    expect(loaded?.step).toBe(6);
    expect(loaded?.presupuesto.modo).toBe('piscina_completa');
    expect(loaded?.presupuesto.piscina?.dimensiones.largo).toBe(8);
    expect(loaded?.presupuesto.escalera?.tipo).toBe('interior_recta');
    expect(loaded?.presupuesto.fechaCreacion).toBeInstanceOf(Date);
  });

  test('separa borradores por usuario y limpia correctamente con clearPresupuestoDraft', async () => {
    const storage = createMemoryStorage();
    await savePresupuestoDraft(
      'user-a',
      { step: 5, presupuesto: samplePresupuesto, analisisTerreno: null },
      storage
    );

    expect(await loadPresupuestoDraft('user-b', storage)).toBeNull();
    expect((await loadPresupuestoDraft('user-a', storage))?.step).toBe(5);

    await clearPresupuestoDraft('user-a', storage);
    expect(await loadPresupuestoDraft('user-a', storage)).toBeNull();
  });

  test('maneja sin errores DataURLs pesados y cuota limitada de localStorage', async () => {
    const storage = createMemoryStorage({ failOnLarge: 900 });
    const heavyDataUrl = `data:image/jpeg;base64,${'A'.repeat(1200)}`;
    const res = await savePresupuestoDraft(
      'user-heavy',
      {
        step: 13,
        presupuesto: {
          ...samplePresupuesto,
          fotoTerrenoUrl: heavyDataUrl,
        },
        analisisTerreno: null,
      },
      storage
    );

    expect(res.saved).toBe(true);
    expect(res.offloadedMedia).toBe(true);

    const loaded = await loadPresupuestoDraft('user-heavy', storage);
    expect(loaded?.step).toBe(13);
    expect(loaded?.hasOffloadedMedia).toBe(true);
    expect(loaded?.presupuesto.piscina?.dimensiones.largo).toBe(8);
  });
});
