import { CallableRequest, HttpsError, onCall } from 'firebase-functions/v2/https';
import { defineSecret } from 'firebase-functions/params';

const geminiApiKey = defineSecret('GEMINI_API_KEY');

const TERRAIN_ANALYSIS_MODELS = [
  'gemini-flash-latest',
  'gemini-3.5-flash-lite',
  'gemini-3.5-flash',
  'gemini-pro-latest',
];

const IMAGE_MODELS = [
  'gemini-3.1-flash-image',
  'gemini-2.5-flash-image',
  'gemini-3-pro-image',
  'gemini-3.1-flash-lite-image',
];

function requireAuth(request: CallableRequest<unknown>): string {
  if (!request.auth?.uid) {
    throw new HttpsError(
      'unauthenticated',
      'Debes iniciar sesión para utilizar los servicios de IA.'
    );
  }
  return request.auth.uid;
}

function getApiKey(): string {
  const key = geminiApiKey.value() || process.env.GEMINI_API_KEY || '';
  if (!key.trim()) {
    throw new HttpsError(
      'failed-precondition',
      'GEMINI_API_KEY no está configurada en los secretos de Cloud Functions.'
    );
  }
  return key.trim();
}

function parseDataUrlParts(
  input: string,
  fallbackMime = 'image/jpeg'
): { mimeType: string; data: string } {
  const match = /^data:([^;]+);base64,(.+)$/i.exec(input.trim());
  if (match) {
    return { mimeType: match[1], data: match[2] };
  }
  const commaIdx = input.indexOf(',');
  return {
    mimeType: fallbackMime,
    data: commaIdx >= 0 ? input.slice(commaIdx + 1) : input,
  };
}

async function callGeminiGenerateContent(
  modelName: string,
  payload: Record<string, unknown>,
  apiKey: string
): Promise<any> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    modelName
  )}:generateContent`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify(payload),
  });

  const json = (await response.json().catch(() => ({}))) as any;
  if (!response.ok) {
    const errMsg = json?.error?.message || `HTTP ${response.status} en modelo ${modelName}`;
    const err = new Error(errMsg) as Error & { status?: number };
    err.status = response.status;
    throw err;
  }
  return json;
}

function extractTextAndImages(response: any): {
  text: string;
  images: string[];
} {
  const texts: string[] = [];
  const images: string[] = [];

  const parts = response?.candidates?.[0]?.content?.parts || [];
  for (const part of parts) {
    if (typeof part?.text === 'string' && part.text) {
      texts.push(part.text);
    }
    if (part?.inlineData?.data) {
      const mime = part.inlineData.mimeType || 'image/png';
      images.push(`data:${mime};base64,${part.inlineData.data}`);
    }
  }

  return { text: texts.join('\n').trim(), images };
}

function isQuotaStatus(error: unknown): boolean {
  const e = error as { status?: number; message?: string };
  const msg = String(e?.message || '').toLowerCase();
  return (
    e?.status === 429 ||
    msg.includes('429') ||
    msg.includes('resource_exhausted') ||
    msg.includes('quota')
  );
}

const CALLABLE_OPTS = {
  secrets: [geminiApiKey],
  cors: true,
  timeoutSeconds: 120,
  memory: '512MiB' as const,
};

export const geminiAnalyzeTerrain = onCall(CALLABLE_OPTS, async request => {
  requireAuth(request);
  const apiKey = getApiKey();
  const data = (request.data || {}) as { base64Images?: string[]; locationText?: string };

  const base64Images = Array.isArray(data.base64Images) ? data.base64Images.slice(0, 4) : [];
  if (base64Images.length === 0) {
    throw new HttpsError('invalid-argument', 'Se requiere al menos una imagen para el análisis.');
  }

  const locationText = String(data.locationText || 'Parcela residencial en España').slice(0, 300);
  const parts: any[] = base64Images.map(img => {
    const parsed = parseDataUrlParts(img, 'image/jpeg');
    return { inlineData: { mimeType: parsed.mimeType, data: parsed.data } };
  });

  parts.push({
    text: `
      Act as a Swimming Pool Installation Site Surveyor in Spain.
      Analyze these images of a backyard/plot. Location or client context: ${locationText}.
      Respond in Spanish inside JSON values, and return ONLY a valid JSON object with these keys:
      1. soilType: "Arcilla", "Arena", "Grava", "Roca", or "Tierra vegetal".
      2. slope: Estimated degrees as a number (0-5 is flat, 5-15 moderate, >15 steep).
      3. accesoMaquinaria: "bueno", "regular", or "malo".
      4. drainage: "Bueno", "Regular", or "Malo".
      5. barriers: Array of strings listing physical obstacles visible in the photo.
      6. areaUtil: Estimated usable area in m2 as a number.
      7. recomendacionIA: Concise technical summary in Spanish recommending excavation approach and orientation.
      8. advertencias: Array of strings with critical warnings for construction.
      9. costEstimates: Array of objects { "concepto": string, "valor": number } ONLY when real extra works are visible (otherwise []).
    `,
  });

  let lastError: unknown;
  for (const modelName of TERRAIN_ANALYSIS_MODELS) {
    try {
      const response = await callGeminiGenerateContent(
        modelName,
        {
          contents: [{ role: 'user', parts }],
          generationConfig: { responseMimeType: 'application/json' },
        },
        apiKey
      );
      const { text } = extractTextAndImages(response);
      const parsed = JSON.parse(text || '{}');
      return { ...parsed, _modelUsed: modelName };
    } catch (err) {
      lastError = err;
    }
  }

  throw new HttpsError(
    'internal',
    lastError instanceof Error ? lastError.message : 'Error analizando el terreno en servidor.'
  );
});

export const geminiIntegratePool = onCall(CALLABLE_OPTS, async request => {
  requireAuth(request);
  const apiKey = getApiKey();
  const data = (request.data || {}) as {
    prompt?: string;
    baseImageBase64?: string | null;
    referenceImageBase64?: string | null;
    aspectRatio?: string;
  };

  const prompt = String(data.prompt || '').trim();
  if (!prompt) {
    throw new HttpsError('invalid-argument', 'El prompt es obligatorio.');
  }

  const parts: any[] = [];
  if (data.baseImageBase64) {
    const baseImg = parseDataUrlParts(data.baseImageBase64, 'image/jpeg');
    parts.push({ inlineData: { mimeType: baseImg.mimeType, data: baseImg.data } });
  }
  if (data.referenceImageBase64 && data.referenceImageBase64 !== data.baseImageBase64) {
    const refImg = parseDataUrlParts(data.referenceImageBase64, 'image/png');
    parts.push({ inlineData: { mimeType: refImg.mimeType, data: refImg.data } });
  }
  parts.push({ text: prompt });

  let lastError: unknown;
  let quotaCount = 0;

  for (const modelName of IMAGE_MODELS) {
    try {
      const response = await callGeminiGenerateContent(
        modelName,
        {
          contents: [{ role: 'user', parts }],
          generationConfig: {
            responseModalities: ['IMAGE', 'TEXT'],
            ...(!data.baseImageBase64 && data.aspectRatio
              ? { imageConfig: { aspectRatio: data.aspectRatio } }
              : {}),
          },
        },
        apiKey
      );
      const { images, text } = extractTextAndImages(response);
      if (images.length > 0) {
        return { imageDataUrl: images[0], modelUsed: modelName, text };
      }
      lastError = new Error(`El modelo ${modelName} respondió sin imagen.`);
    } catch (err) {
      if (isQuotaStatus(err)) quotaCount++;
      lastError = err;
    }
  }

  if (quotaCount > 0 && quotaCount === IMAGE_MODELS.length) {
    throw new HttpsError(
      'resource-exhausted',
      `Límite de cuota alcanzado (HTTP 429) en Gemini API para los modelos de imagen (${IMAGE_MODELS.join(', ')}).`
    );
  }

  throw new HttpsError(
    'internal',
    lastError instanceof Error ? lastError.message : 'Error generando integración fotorrealista.'
  );
});

export const geminiGeneratePoolDesign = onCall(CALLABLE_OPTS, async request => {
  requireAuth(request);
  const apiKey = getApiKey();
  const data = (request.data || {}) as {
    prompt?: string;
    aspectRatio?: string;
    size?: string;
  };
  const prompt = String(data.prompt || '').trim();
  if (!prompt) {
    throw new HttpsError('invalid-argument', 'El prompt es obligatorio.');
  }

  let lastError: unknown;
  let quotaCount = 0;

  for (const modelName of IMAGE_MODELS) {
    try {
      const response = await callGeminiGenerateContent(
        modelName,
        {
          contents: [
            { role: 'user', parts: [{ text: `A photorealistic swimming pool design: ${prompt}` }] },
          ],
          generationConfig: {
            responseModalities: ['IMAGE', 'TEXT'],
            imageConfig: {
              aspectRatio: data.aspectRatio || '16:9',
              ...(modelName.includes('3-pro-image') && data.size ? { imageSize: data.size } : {}),
            },
          },
        },
        apiKey
      );
      const { images } = extractTextAndImages(response);
      if (images.length > 0) {
        return { images, modelUsed: modelName };
      }
    } catch (err) {
      if (isQuotaStatus(err)) quotaCount++;
      lastError = err;
    }
  }

  if (quotaCount > 0 && quotaCount === IMAGE_MODELS.length) {
    throw new HttpsError(
      'resource-exhausted',
      'Límite de cuota alcanzado (HTTP 429) en los modelos de generación de imagen.'
    );
  }

  throw new HttpsError(
    'internal',
    lastError instanceof Error ? lastError.message : 'No se pudo generar el diseño.'
  );
});

export const geminiChat = onCall(CALLABLE_OPTS, async request => {
  requireAuth(request);
  const apiKey = getApiKey();
  const data = (request.data || {}) as {
    message?: string;
    history?: { role: string; parts: { text: string }[] }[];
    systemInstruction?: string;
  };
  const message = String(data.message || '').trim();
  if (!message) {
    throw new HttpsError('invalid-argument', 'El mensaje es obligatorio.');
  }

  const contents = [
    ...(Array.isArray(data.history) ? data.history.slice(-20) : []),
    { role: 'user', parts: [{ text: message }] },
  ];

  const response = await callGeminiGenerateContent(
    'gemini-flash-latest',
    {
      contents,
      ...(data.systemInstruction
        ? { systemInstruction: { parts: [{ text: data.systemInstruction }] } }
        : {}),
    },
    apiKey
  );
  const { text } = extractTextAndImages(response);
  return { text: text || 'No se generó respuesta.' };
});

export const geminiFindLocations = onCall(CALLABLE_OPTS, async request => {
  requireAuth(request);
  const apiKey = getApiKey();
  const data = (request.data || {}) as {
    query?: string;
    location?: { lat: number; lng: number };
  };
  const q = String(data.query || '').trim();
  if (!q) {
    throw new HttpsError('invalid-argument', 'La consulta es obligatoria.');
  }

  const payload: Record<string, unknown> = {
    contents: [{ role: 'user', parts: [{ text: q }] }],
    tools: [{ googleMaps: {} }],
  };

  if (data.location && Number.isFinite(data.location.lat) && Number.isFinite(data.location.lng)) {
    payload.toolConfig = {
      retrievalConfig: {
        latLng: {
          latitude: data.location.lat,
          longitude: data.location.lng,
        },
      },
    };
  }

  const response = await callGeminiGenerateContent('gemini-flash-latest', payload, apiKey);
  const { text } = extractTextAndImages(response);
  return {
    text,
    chunks: response?.candidates?.[0]?.groundingMetadata?.groundingChunks || [],
  };
});

export const geminiBusinessInsights = onCall(CALLABLE_OPTS, async request => {
  requireAuth(request);
  const apiKey = getApiKey();
  const data = (request.data || {}) as { quotes?: any[]; products?: any[] };
  const quotes = Array.isArray(data.quotes) ? data.quotes : [];
  const products = Array.isArray(data.products) ? data.products.slice(0, 20) : [];

  const quoteSummary = quotes.map(q => ({
    id: q?.id,
    total: q?.costes?.total,
    margin: Number(q?.costes?.totalNeto || 0) * 0.25,
    status: q?.estado,
    discount: q?.descuentoAprobado ? q.descuentoAprobado.valor : 0,
    quality: q?.calidad,
    poolType: `${q?.largo}x${q?.ancho}`,
  }));

  const productSummary = products.map(p => ({
    name: p?.nombre,
    category: p?.categoria,
    price: p?.precioBase,
  }));

  const prompt = `
    You are a Strategic Business Analyst for MedSunPool.
    Analyze the provided sales quotes and product data to provide actionable insights for the Admin.
    SALES DATA: ${JSON.stringify(quoteSummary)}
    PRODUCT SAMPLE: ${JSON.stringify(productSummary)}
    OUTPUT FORMAT (JSON ONLY):
    {
      "optimizations": [{ "productCategory": string, "currentAvgPrice": number, "suggestedAction": "Increase"|"Decrease"|"Hold", "reasoning": string, "potentialRevenueImpact": "High"|"Medium"|"Low" }],
      "predictions": [{ "quoteId": string, "clientName": string, "closeProbability": number, "keyFactors": string[] }],
      "anomalies": [{ "id": string, "type": "Margin"|"Configuration"|"Discount", "description": string, "severity": "High"|"Medium"|"Low" }],
      "summary": "Executive summary of the analysis."
    }
  `;

  try {
    const response = await callGeminiGenerateContent(
      'gemini-flash-latest',
      {
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json' },
      },
      apiKey
    );
    const { text } = extractTextAndImages(response);
    return JSON.parse(text || '{}');
  } catch {
    return {
      optimizations: [],
      predictions: [],
      anomalies: [],
      summary: 'Error analizando datos de negocio.',
    };
  }
});
