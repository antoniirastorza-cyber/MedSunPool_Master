import { getDownloadURL, ref, uploadString } from 'firebase/storage';
import { auth, storage } from './firebase';

export type PresupuestoMediaKind =
  | 'terreno'
  | 'captura3d'
  | 'composicion3d'
  | 'render_ia';

export interface CompressImageOptions {
  maxWidth?: number;
  quality?: number;
  mimeType?: 'image/jpeg' | 'image/png';
}

export interface UploadPresupuestoImageResult {
  url: string;
  storageUploaded: boolean;
  storageError?: string;
}

const loadImageElement = (src: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('No se pudo leer la imagen para procesarla.'));
    img.src = src;
  });

const readFileAsDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('No se pudo leer el archivo seleccionado.'));
      }
    };
    reader.onerror = () => reject(new Error('Error leyendo archivo local.'));
    reader.readAsDataURL(file);
  });

/**
 * Convierte un File o DataURL a un DataURL comprimido (nunca blob:) seguro para Gemini, Konva y PDF.
 */
export async function compressImageToDataUrl(
  input: File | string,
  options: CompressImageOptions = {}
): Promise<string> {
  const { maxWidth = 1400, quality = 0.86, mimeType = 'image/jpeg' } = options;

  const rawDataUrl = typeof input === 'string' ? input : await readFileAsDataUrl(input);

  if (typeof document === 'undefined') {
    return rawDataUrl;
  }

  const img = await loadImageElement(rawDataUrl);
  const naturalW = img.naturalWidth || img.width || maxWidth;
  const naturalH = img.naturalHeight || img.height || maxWidth;

  const scale = naturalW > maxWidth ? maxWidth / naturalW : 1;
  const targetW = Math.max(1, Math.round(naturalW * scale));
  const targetH = Math.max(1, Math.round(naturalH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return rawDataUrl;

  if (mimeType === 'image/jpeg') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, targetW, targetH);
  }

  ctx.drawImage(img, 0, 0, targetW, targetH);
  return canvas.toDataURL(mimeType, quality);
}

/**
 * Sube una imagen DataURL a Firebase Storage bajo presupuestos_media/{uid}/{presupuestoId}/.
 * Si Storage devuelve error de permisos (storage/unauthorized) o red, mantiene el DataURL comprimido
 * en sesión sin romper el wizard ni la exportación PDF.
 */
export async function uploadPresupuestoImage(params: {
  dataUrl: string;
  presupuestoId?: string;
  kind: PresupuestoMediaKind;
}): Promise<UploadPresupuestoImageResult> {
  const { dataUrl, presupuestoId, kind } = params;

  const isPng = dataUrl.startsWith('data:image/png');
  const ext = isPng ? 'png' : 'jpg';
  const uid = auth.currentUser?.uid || 'anon';
  const folderId = (presupuestoId || 'borrador').replace(/[^a-zA-Z0-9_-]/g, '_');
  const path = `presupuestos_media/${uid}/${folderId}/${kind}_${Date.now()}.${ext}`;

  try {
    const storageRef = ref(storage, path);
    const snapshot = await uploadString(storageRef, dataUrl, 'data_url');
    const url = await getDownloadURL(snapshot.ref);
    return {
      url,
      storageUploaded: true,
    };
  } catch (err: any) {
    const code = err?.code ? String(err.code) : '';
    const msg = err?.message ? String(err.message) : 'Error al subir a Firebase Storage';
    const detail = code ? `${code}: ${msg}` : msg;
    console.warn(`[presupuestoMediaService] Fallback local para ${kind} (${detail})`);
    return {
      url: dataUrl,
      storageUploaded: false,
      storageError: detail,
    };
  }
}
