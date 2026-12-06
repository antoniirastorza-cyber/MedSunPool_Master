export type GeminiTransportMode = 'proxy' | 'direct';

export interface GeminiTransportConfigInput {
  useProxyFlag?: string | boolean;
  isProduction?: boolean;
  hasDirectApiKey?: boolean;
}

/**
 * Determina si las llamadas a Gemini deben ir por el proxy seguro en Cloud Functions
 * o directamente con clave local en desarrollo.
 * En compilación de producción (`isProduction === true`) o si `useProxyFlag` está activo,
 * siempre fuerza el modo `proxy` (cero claves privadas en el bundle cliente).
 */
export function resolveGeminiTransportMode(
  input: GeminiTransportConfigInput = {}
): GeminiTransportMode {
  const proxyRequested =
    input.useProxyFlag === true ||
    String(input.useProxyFlag || '').toLowerCase() === 'true';

  if (input.isProduction || proxyRequested) {
    return 'proxy';
  }

  return input.hasDirectApiKey ? 'direct' : 'proxy';
}
