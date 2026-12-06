import { AnalisisTerreno, Presupuesto } from '../types/presupuestos';

export const DRAFT_STORAGE_PREFIX = 'medsunpool_presupuesto_draft_v1_';
const IDB_DB_NAME = 'medsunpool_drafts_db';
const IDB_STORE_NAME = 'draft_media';
const IMAGE_FIELDS = [
  'fotoTerrenoUrl',
  'captura3dUrl',
  'composicion3dUrl',
  'renderIaUrl',
] as const;

export interface PersistedPresupuestoDraft {
  version: 1;
  savedAt: string;
  step: number;
  presupuesto: Partial<Presupuesto>;
  analisisTerreno: AnalisisTerreno | null;
  hasOffloadedMedia?: boolean;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const getDraftStorageKey = (uid?: string | null): string =>
  `${DRAFT_STORAGE_PREFIX}${uid || 'anon'}`;

const isInlineDataUrl = (val: unknown): val is string =>
  typeof val === 'string' && val.startsWith('data:');

const reviveDates = (presupuesto: Partial<Presupuesto>): Partial<Presupuesto> => ({
  ...presupuesto,
  fechaCreacion: presupuesto.fechaCreacion
    ? new Date(presupuesto.fechaCreacion)
    : new Date(),
  fechaActualizacion: presupuesto.fechaActualizacion
    ? new Date(presupuesto.fechaActualizacion)
    : new Date(),
});

export function stripHeavyMediaFromPresupuesto(
  presupuesto: Partial<Presupuesto>
): { slim: Partial<Presupuesto>; offloaded: Record<string, string> } {
  const slim: Record<string, any> = { ...presupuesto };
  const offloaded: Record<string, string> = {};

  for (const field of IMAGE_FIELDS) {
    const val = slim[field];
    if (isInlineDataUrl(val)) {
      offloaded[field] = val;
      delete slim[field];
    }
  }

  return { slim: slim as Partial<Presupuesto>, offloaded };
}

export function serializeDraft(
  draft: Omit<PersistedPresupuestoDraft, 'version' | 'savedAt'> & { savedAt?: string },
  stripHeavyMedia = false
): string {
  const { slim, offloaded } = stripHeavyMedia
    ? stripHeavyMediaFromPresupuesto(draft.presupuesto)
    : { slim: draft.presupuesto, offloaded: {} };

  const payload: PersistedPresupuestoDraft = {
    version: 1,
    savedAt: draft.savedAt || new Date().toISOString(),
    step: Number.isFinite(draft.step) && draft.step >= 1 ? draft.step : 1,
    presupuesto: slim,
    analisisTerreno: draft.analisisTerreno || null,
    hasOffloadedMedia: Object.keys(offloaded).length > 0,
  };

  return JSON.stringify(payload);
}

export function deserializeDraft(raw: string | null): PersistedPresupuestoDraft | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as PersistedPresupuestoDraft;
    if (!parsed || parsed.version !== 1 || !parsed.presupuesto) return null;
    return {
      ...parsed,
      step: Number.isFinite(parsed.step) && parsed.step >= 1 ? parsed.step : 1,
      presupuesto: reviveDates(parsed.presupuesto),
      analisisTerreno: parsed.analisisTerreno || null,
    };
  } catch {
    return null;
  }
}

function openMediaDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise(resolve => {
    try {
      const req = indexedDB.open(IDB_DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE_NAME)) {
          db.createObjectStore(IDB_STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function saveMediaToIdb(key: string, media: Record<string, string>): Promise<void> {
  const db = await openMediaDb();
  if (!db) return;
  await new Promise<void>(resolve => {
    try {
      const tx = db.transaction(IDB_STORE_NAME, 'readwrite');
      tx.objectStore(IDB_STORE_NAME).put(media, key);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

async function loadMediaFromIdb(key: string): Promise<Record<string, string> | null> {
  const db = await openMediaDb();
  if (!db) return null;
  return new Promise(resolve => {
    try {
      const tx = db.transaction(IDB_STORE_NAME, 'readonly');
      const req = tx.objectStore(IDB_STORE_NAME).get(key);
      req.onsuccess = () => {
        db.close();
        resolve((req.result as Record<string, string>) || null);
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    } catch {
      db.close();
      resolve(null);
    }
  });
}

async function clearMediaFromIdb(key: string): Promise<void> {
  const db = await openMediaDb();
  if (!db) return;
  await new Promise<void>(resolve => {
    try {
      const tx = db.transaction(IDB_STORE_NAME, 'readwrite');
      tx.objectStore(IDB_STORE_NAME).delete(key);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

const getSafeLocalStorage = (custom?: StorageLike | null): StorageLike | null => {
  if (custom !== undefined) return custom;
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
};

export async function savePresupuestoDraft(
  uid: string | undefined | null,
  draft: {
    step: number;
    presupuesto: Partial<Presupuesto>;
    analisisTerreno: AnalisisTerreno | null;
  },
  storageOverride?: StorageLike | null
): Promise<{ saved: boolean; savedAt: string; offloadedMedia: boolean }> {
  const savedAt = new Date().toISOString();
  const storage = getSafeLocalStorage(storageOverride);
  if (!storage) return { saved: false, savedAt, offloadedMedia: false };

  const key = getDraftStorageKey(uid);
  const { offloaded } = stripHeavyMediaFromPresupuesto(draft.presupuesto);
  const hasInlineImages = Object.keys(offloaded).length > 0;

  // Si hay DataURLs grandes, siempre los descargamos a IndexedDB para no saturar localStorage (~5MB)
  if (!hasInlineImages) {
    try {
      const raw = serializeDraft({ ...draft, savedAt }, false);
      storage.setItem(key, raw);
      return { saved: true, savedAt, offloadedMedia: false };
    } catch {
      // Fallback al modo ligero si localStorage está casi lleno
    }
  }

  try {
    const slimRaw = serializeDraft({ ...draft, savedAt }, true);
    storage.setItem(key, slimRaw);
    if (hasInlineImages) {
      await saveMediaToIdb(key, offloaded);
    }
    return { saved: true, savedAt, offloadedMedia: hasInlineImages };
  } catch {
    return { saved: false, savedAt, offloadedMedia: false };
  }
}

export async function loadPresupuestoDraft(
  uid: string | undefined | null,
  storageOverride?: StorageLike | null
): Promise<PersistedPresupuestoDraft | null> {
  const storage = getSafeLocalStorage(storageOverride);
  if (!storage) return null;

  const key = getDraftStorageKey(uid);
  const parsed = deserializeDraft(storage.getItem(key));
  if (!parsed) return null;

  if (parsed.hasOffloadedMedia) {
    const media = await loadMediaFromIdb(key);
    if (media) {
      parsed.presupuesto = {
        ...parsed.presupuesto,
        ...media,
      };
    }
  }
  return parsed;
}

export async function clearPresupuestoDraft(
  uid: string | undefined | null,
  storageOverride?: StorageLike | null
): Promise<void> {
  const key = getDraftStorageKey(uid);
  const storage = getSafeLocalStorage(storageOverride);
  try {
    storage?.removeItem(key);
  } catch {
    // ignore
  }
  await clearMediaFromIdb(key);
}
