const mockAddDoc = jest.fn((..._args: any[]) => Promise.resolve({ id: 'quote-mock-123' }));
const mockCollection = jest.fn((..._args: any[]) => 'presupuestos-col');
const mockServerTimestamp = jest.fn(() => ({ __sentinel: 'serverTimestamp' }));
const mockGetIluminacionParaPiscina = jest.fn((..._args: any[]) => Promise.resolve(null));
const mockCalcularEscaleraExteriorEstandar = jest.fn((..._args: any[]) => Promise.resolve(null));
const mockGetGrupoFiltracionParaVolumen = jest.fn((..._args: any[]) => Promise.resolve(null));
const mockNotifyEvent = jest.fn((..._args: any[]) => Promise.resolve(undefined));

jest.mock('../firebase', () => ({
  db: {},
  auth: { currentUser: { uid: 'uid-admin-1' } },
}));

jest.mock('firebase/firestore', () => ({
  addDoc: (...args: any[]) => mockAddDoc(...args),
  collection: (...args: any[]) => mockCollection(...args),
  doc: jest.fn(),
  getDoc: jest.fn(),
  getDocs: jest.fn(),
  limit: jest.fn(),
  query: jest.fn(),
  serverTimestamp: () => mockServerTimestamp(),
  updateDoc: jest.fn(),
  arrayUnion: jest.fn(),
}));

jest.mock('../escalerasService', () => ({
  calcularEscaleraExteriorEstandar: (...args: any[]) =>
    mockCalcularEscaleraExteriorEstandar(...args),
}));

jest.mock('../filtracionService', () => ({
  getGrupoFiltracionParaVolumen: (...args: any[]) => mockGetGrupoFiltracionParaVolumen(...args),
}));

jest.mock('../iluminacionService', () => ({
  iluminacionService: {
    getIluminacionParaPiscina: (...args: any[]) => mockGetIluminacionParaPiscina(...args),
  },
}));

jest.mock('../notificacionesService', () => ({
  notifyEvent: (...args: any[]) => mockNotifyEvent(...args),
}));

import { PiscinaPersonalizadaPayload } from '../../types';
import { saveCustomQuote } from '../presupuestosService';

describe('saveCustomQuote: sanitización, integridad de costes e invariantes isValidPresupuesto', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    if (!globalThis.crypto) {
      (globalThis as any).crypto = {};
    }
    if (typeof globalThis.crypto.randomUUID !== 'function') {
      (globalThis.crypto as any).randomUUID = () => '00000000-0000-4000-8000-000000000001';
    }
  });

  test('con desgloseCompleto=true no altera totales, sanea NaN/undefined y cumple invariantes isValidPresupuesto', async () => {
    const quote: PiscinaPersonalizadaPayload = {
      tipo: 'Personalizada',
      modo: 'piscina_completa',
      desgloseCompleto: true,
      forma: 'rectangular',
      largo: 8,
      ancho: 4,
      largo2: undefined,
      profundidadMin: 1.2,
      profundidadMax: 1.6,
      superficie: 65.6,
      volumen: 44.8,
      perimetro: 24,
      recubrimientoId: 'gresite-niebla',
      coronacionId: 'composite-gris',
      extrasIds: [],
      calidad: 'Estándar',
      costes: {
        vaso: 5200,
        recubrimiento: 1900,
        coronacion: 1152,
        equipamiento: 1153.2,
        filtracion: 1153.2,
        extras: Number.NaN,
        totalNeto: 9405.2,
        iva: 1975.09,
        total: 11380.29,
      },
      comentarios: 'Presupuesto prueba',
      fecha: new Date('2026-12-08T00:00:00Z'),
      usuarioId: 'uid-admin-1',
      clienteNombre: 'Prueba Ronda 1',
      estado: 'Borrador',
    };

    const id = await saveCustomQuote(quote);

    expect(id).toBe('quote-mock-123');
    expect(mockCalcularEscaleraExteriorEstandar).not.toHaveBeenCalled();
    expect(mockGetGrupoFiltracionParaVolumen).not.toHaveBeenCalled();
    expect(mockGetIluminacionParaPiscina).not.toHaveBeenCalled();
    expect(mockAddDoc).toHaveBeenCalledTimes(1);

    const written = mockAddDoc.mock.calls[0][1];

    // Total y totalNeto sin alterar
    expect(written.costes.totalNeto).toBe(9405.2);
    expect(written.costes.total).toBe(11380.29);
    // NaN saneado a 0
    expect(written.costes.extras).toBe(0);
    expect(Number.isFinite(written.costes.extras)).toBe(true);

    // Ninguna clave undefined en root
    expect('largo2' in written).toBe(false);

    // Historial usa Date real, nunca sentinel serverTimestamp() mutilado
    expect(Array.isArray(written.historial)).toBe(true);
    expect(written.historial).toHaveLength(1);
    expect(written.historial[0].fecha).toBeInstanceOf(Date);

    // Invariantes de isValidPresupuesto en firestore.rules + contrato crearPresupuesto
    expect(Object.keys(written).length).toBeLessThanOrEqual(80);
    expect(Object.keys(written.costes).length).toBeLessThanOrEqual(30);
    expect(written.usuarioId).toBe('uid-admin-1');
    expect(written.userId).toBe('uid-admin-1');
    expect(written.total).toBe(11380.29);
    expect(written.fecha).toEqual({ __sentinel: 'serverTimestamp' });
    expect(written.fechaCreacion).toEqual({ __sentinel: 'serverTimestamp' });
    expect(written.updatedAt).toEqual({ __sentinel: 'serverTimestamp' });
  });
});
