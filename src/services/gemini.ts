import { GoogleGenAI, Type } from '@google/genai';
import { getFunctions, httpsCallable } from 'firebase/functions';
import app from './firebase';
import { resolveGeminiTransportMode } from './geminiTransport';

// En desarrollo local se usa GEMINI_API_KEY de .env.local salvo que VITE_USE_GEMINI_PROXY=true.
// En compilación de producción (npm run build), Vite fuerza USE_GEMINI_PROXY='true' y no incrusta clave privada.
const apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY || '';
const transportMode = resolveGeminiTransportMode({
  useProxyFlag: process.env.USE_GEMINI_PROXY,
  isProduction: process.env.NODE_ENV === 'production',
  hasDirectApiKey: Boolean(apiKey && apiKey.trim().length > 0),
});

if (transportMode === 'direct' && !apiKey) {
  console.warn('Gemini API Key is missing. AI features will use Cloud Functions proxy or fail.');
}

const getDirectGenAI = (): GoogleGenAI => {
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY no configurada en entorno local.');
  }
  return new GoogleGenAI({ apiKey });
};

export const genAI = apiKey ? new GoogleGenAI({ apiKey }) : null;

export const getActiveGeminiTransport = () => transportMode;

export const isGeminiConfigured = (): boolean =>
  transportMode === 'proxy' || Boolean(apiKey && apiKey.trim().length > 0);

const callProxyFunction = async <TReq, TRes>(name: string, payload: TReq): Promise<TRes> => {
  const fns = getFunctions(app);
  const fn = httpsCallable<TReq, TRes>(fns, name);
  const result = await fn(payload);
  return result.data;
};

const parseDataUrlParts = (
  input: string,
  fallbackMime: string = 'image/jpeg'
): { mimeType: string; data: string } => {
  const match = /^data:([^;]+);base64,(.+)$/i.exec(input.trim());
  if (match) {
    return { mimeType: match[1], data: match[2] };
  }
  const commaIdx = input.indexOf(',');
  return {
    mimeType: fallbackMime,
    data: commaIdx >= 0 ? input.slice(commaIdx + 1) : input,
  };
};

const extractFirstImageDataUrl = (response: any): { dataUrl: string; text?: string } => {
  let textOut: string | undefined;
  let imageOut: string | undefined;

  const candidates = response?.candidates || [];
  for (const cand of candidates) {
    const parts = cand?.content?.parts || [];
    for (const part of parts) {
      if (part?.text && !textOut) {
        textOut = part.text;
      }
      if (part?.inlineData?.data && !imageOut) {
        const mime = part.inlineData.mimeType || 'image/png';
        imageOut = `data:${mime};base64,${part.inlineData.data}`;
      }
    }
  }

  return { dataUrl: imageOut || '', text: textOut };
};

const TERRAIN_ANALYSIS_MODELS = [
  'gemini-flash-latest',
  'gemini-3.5-flash-lite',
  'gemini-3.5-flash',
  'gemini-pro-latest',
];
const IMAGE_EDIT_MODELS = [
  'gemini-3.1-flash-image',
  'gemini-2.5-flash-image',
  'gemini-3-pro-image',
  'gemini-3.1-flash-lite-image',
];
const IMAGE_GEN_MODELS = [
  'gemini-3.1-flash-image',
  'gemini-2.5-flash-image',
  'gemini-3-pro-image',
  'gemini-3.1-flash-lite-image',
];

const isQuotaOrRateError = (error: unknown): boolean => {
  const errAny = error as any;
  const status = errAny?.status ?? errAny?.error?.code;
  const msg = String(errAny?.message || errAny || '').toLowerCase();
  return (
    status === 429 ||
    msg.includes('429') ||
    msg.includes('resource_exhausted') ||
    msg.includes('quota') ||
    msg.includes('rate limit')
  );
};

const formatImageQuotaError = (modelsTried: string[]): Error =>
  new Error(
    `Límite de cuota alcanzado (HTTP 429) en la clave de Gemini API para los modelos de imagen (${modelsTried.join(', ')}). Verifica el plan/cuota en Google AI Studio; mientras tanto puedes usar el Encaje 3D sobre tu foto para el Paso 14 y el PDF.`
  );

// --- Helper Types ---
export interface GenerationResult {
  text?: string;
  imageUri?: string;
  videoUri?: string;
  error?: string;
}

// --- Services ---

/**
 * Chat with Gemini Pro
 * Supports context injection via systemInstructionOverride
 */
export const sendChatMessage = async (
  message: string,
  history: any[] = [],
  systemInstructionOverride?: string
): Promise<string> => {
  try {
    if (transportMode === 'proxy') {
      const res = await callProxyFunction<any, { text: string }>('geminiChat', {
        message,
        history,
        systemInstruction: systemInstructionOverride,
      });
      return res.text || 'No response generated.';
    }

    const defaultInstruction =
      'You are a helpful assistant for MedSunPool, a swimming pool company. You help with design ideas, technical questions, and sales support.';

    const chat = getDirectGenAI().chats.create({
      model: 'gemini-flash-latest',
      history: history,
      config: {
        systemInstruction: systemInstructionOverride || defaultInstruction,
      },
    });

    const result = await chat.sendMessage({ message });
    return result.text || 'No response generated.';
  } catch (error) {
    console.error('Chat Error:', error);
    throw error;
  }
};

/**
 * Generate Images (Pool Designs)
 */
export const generatePoolDesign = async (
  prompt: string,
  aspectRatio: string = '16:9',
  size: string = '1K'
): Promise<string[]> => {
  if (transportMode === 'proxy') {
    const res = await callProxyFunction<any, { images: string[] }>('geminiGeneratePoolDesign', {
      prompt,
      aspectRatio,
      size,
    });
    return res.images || [];
  }

  if (!isGeminiConfigured()) {
    throw new Error('Falta configurar GEMINI_API_KEY en el entorno local.');
  }

  let lastError: unknown;
  let quotaFailures = 0;
  for (const modelName of IMAGE_GEN_MODELS) {
    try {
      const response = await getDirectGenAI().models.generateContent({
        model: modelName,
        contents: {
          parts: [{ text: `A photorealistic swimming pool design: ${prompt}` }],
        },
        config: {
          responseModalities: ['IMAGE', 'TEXT'],
          imageConfig: {
            aspectRatio: aspectRatio,
            ...(modelName.includes('3-pro-image') ? { imageSize: size } : {}),
          },
        },
      });

      const images: string[] = [];
      if (response.candidates && response.candidates[0]?.content?.parts) {
        for (const part of response.candidates[0].content.parts) {
          if (part.inlineData && part.inlineData.data) {
            const mime = part.inlineData.mimeType || 'image/png';
            images.push(`data:${mime};base64,${part.inlineData.data}`);
          }
        }
      }
      if (images.length > 0) return images;
    } catch (error) {
      console.warn(`Image Gen fallback after error on ${modelName}:`, error);
      if (isQuotaOrRateError(error)) quotaFailures++;
      lastError = error;
    }
  }

  if (quotaFailures > 0 && quotaFailures === IMAGE_GEN_MODELS.length) {
    throw formatImageQuotaError(IMAGE_GEN_MODELS);
  }

  throw lastError instanceof Error
    ? lastError
    : new Error('Ningún modelo de generación de imagen pudo generar el render.');
};

/**
 * Edit Image (Gemini Image Multimodal)
 */
export const editPoolImage = async (
  imageBase64: string,
  prompt: string
): Promise<string | null> => {
  const result = await integratePoolWithGemini({
    prompt,
    baseImageBase64: imageBase64,
  });
  return result.imageDataUrl || null;
};

export interface IntegratePoolWithGeminiInput {
  prompt: string;
  baseImageBase64?: string | null;
  referenceImageBase64?: string | null;
  aspectRatio?: string;
}

export interface IntegratePoolWithGeminiOutput {
  imageDataUrl: string;
  modelUsed: string;
  text?: string;
}

/**
 * Integración fotorrealista real con Gemini usando foto compuesta / foto de terreno
 * o generación directa si no se aporta foto base.
 */
export const integratePoolWithGemini = async (
  input: IntegratePoolWithGeminiInput
): Promise<IntegratePoolWithGeminiOutput> => {
  if (transportMode === 'proxy') {
    return callProxyFunction<IntegratePoolWithGeminiInput, IntegratePoolWithGeminiOutput>(
      'geminiIntegratePool',
      input
    );
  }

  if (!isGeminiConfigured()) {
    throw new Error('GEMINI_API_KEY no está configurada en .env.local.');
  }

  const { prompt, baseImageBase64, referenceImageBase64, aspectRatio = '16:9' } = input;
  const models = baseImageBase64 ? IMAGE_EDIT_MODELS : IMAGE_GEN_MODELS;

  const parts: any[] = [];
  if (baseImageBase64) {
    const baseImg = parseDataUrlParts(baseImageBase64, 'image/jpeg');
    parts.push({
      inlineData: {
        mimeType: baseImg.mimeType,
        data: baseImg.data,
      },
    });
  }
  if (referenceImageBase64 && referenceImageBase64 !== baseImageBase64) {
    const refImg = parseDataUrlParts(referenceImageBase64, 'image/png');
    parts.push({
      inlineData: {
        mimeType: refImg.mimeType,
        data: refImg.data,
      },
    });
  }
  parts.push({ text: prompt });

  let lastError: unknown;
  let quotaFailures = 0;

  for (const modelName of models) {
    try {
      const response = await getDirectGenAI().models.generateContent({
        model: modelName,
        contents: { parts },
        config: {
          responseModalities: ['IMAGE', 'TEXT'],
          ...(!baseImageBase64
            ? {
                imageConfig: {
                  aspectRatio,
                },
              }
            : {}),
        },
      });

      const extracted = extractFirstImageDataUrl(response);
      if (extracted.dataUrl) {
        return {
          imageDataUrl: extracted.dataUrl,
          modelUsed: modelName,
          text: extracted.text,
        };
      }
      lastError = new Error(
        `El modelo ${modelName} respondió sin imagen adjunta${extracted.text ? `: ${extracted.text.slice(0, 140)}` : ''}.`
      );
    } catch (error) {
      console.warn(`Gemini image error on ${modelName}:`, error);
      if (isQuotaOrRateError(error)) quotaFailures++;
      lastError = error;
    }
  }

  if (quotaFailures > 0 && quotaFailures === models.length) {
    throw formatImageQuotaError(models);
  }

  throw lastError instanceof Error
    ? lastError
    : new Error('No se pudo generar la integración fotorrealista con Gemini.');
};

/**
 * Generate Video (Veo)
 */
export const generateMarketingVideo = async (
  prompt: string,
  aspectRatio: string = '16:9'
): Promise<string | null> => {
  if (transportMode === 'proxy') {
    throw new Error('La generación de vídeo Veo requiere clave de sesión local o función dedicada.');
  }
  try {
    const directAi = getDirectGenAI();
    let operation = await directAi.models.generateVideos({
      model: 'veo-3.1-fast-generate-preview',
      prompt: `Cinematic marketing video for a swimming pool: ${prompt}`,
      config: {
        numberOfVideos: 1,
        resolution: '720p',
        aspectRatio: aspectRatio,
      },
    });

    while (!operation.done) {
      await new Promise(resolve => setTimeout(resolve, 5000));
      operation = await directAi.operations.getVideosOperation({ operation: operation });
    }

    const videoUri = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (videoUri) {
      return `${videoUri}&key=${apiKey}`;
    }
    return null;
  } catch (error) {
    console.error('Video Gen Error:', error);
    throw error;
  }
};

/**
 * Animate Image (Veo Image-to-Video)
 */
export const animatePoolImage = async (
  imageBase64: string,
  prompt: string
): Promise<string | null> => {
  if (transportMode === 'proxy') {
    throw new Error('La animación de vídeo Veo requiere clave local activa o función dedicada.');
  }
  try {
    const base64Data = imageBase64.split(',')[1] || imageBase64;
    const directAi = getDirectGenAI();

    let operation = await directAi.models.generateVideos({
      model: 'veo-3.1-fast-generate-preview',
      prompt: prompt,
      image: {
        imageBytes: base64Data,
        mimeType: 'image/png',
      },
      config: {
        numberOfVideos: 1,
        resolution: '720p',
        aspectRatio: '16:9', // Usually must match image roughly or be standard
      },
    });

    while (!operation.done) {
      await new Promise(resolve => setTimeout(resolve, 5000));
      operation = await directAi.operations.getVideosOperation({ operation: operation });
    }

    const videoUri = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (videoUri) {
      return `${videoUri}&key=${apiKey}`;
    }
    return null;
  } catch (error) {
    console.error('Image Animation Error:', error);
    throw error;
  }
};

/**
 * Maps Grounding (Location)
 */
export const findPoolLocations = async (
  query: string,
  location: { lat: number; lng: number }
): Promise<any> => {
  try {
    if (transportMode === 'proxy') {
      return callProxyFunction<any, any>('geminiFindLocations', { query, location });
    }

    const response = await getDirectGenAI().models.generateContent({
      model: 'gemini-flash-latest',
      contents: query,
      config: {
        tools: [{ googleMaps: {} }],
        toolConfig: {
          retrievalConfig: {
            latLng: {
              latitude: location.lat,
              longitude: location.lng,
            },
          },
        },
      },
    });

    return {
      text: response.text,
      chunks: response.candidates?.[0]?.groundingMetadata?.groundingChunks,
    };
  } catch (error) {
    console.error('Maps Error:', error);
    throw error;
  }
};

/**
 * Terrain Analysis (Gemini Multimodal)
 */
export const analyzeTerrainMedia = async (
  base64Images: string[],
  locationText: string
): Promise<any> => {
  if (transportMode === 'proxy') {
    return callProxyFunction<any, any>('geminiAnalyzeTerrain', { base64Images, locationText });
  }

  if (!isGeminiConfigured()) {
    throw new Error('GEMINI_API_KEY no está configurada en .env.local.');
  }

  const parts: any[] = [];

  base64Images.forEach(img => {
    const parsed = parseDataUrlParts(img, 'image/jpeg');
    parts.push({
      inlineData: {
        mimeType: parsed.mimeType,
        data: parsed.data,
      },
    });
  });

  const prompt = `
      Act as a Swimming Pool Installation Site Surveyor in Spain.
      Analyze these images of a backyard/plot. Location or client context: ${locationText || 'No especificada'}.
      
      Respond in Spanish inside JSON values, and return ONLY a valid JSON object with these keys:
      1. soilType: "Arcilla", "Arena", "Grava", "Roca", or "Tierra vegetal".
      2. slope: Estimated degrees as a number (0-5 is flat, 5-15 moderate, >15 steep).
      3. accesoMaquinaria: "bueno", "regular", or "malo" (access for mini-excavator and concrete/gunite truck).
      4. drainage: "Bueno", "Regular", or "Malo".
      5. barriers: Array of strings listing physical obstacles visible in the photo.
      6. areaUtil: Estimated usable area in m2 as a number.
      7. recomendacionIA: Concise technical summary in Spanish recommending excavation approach, slope handling, and pool orientation.
      8. advertencias: Array of strings with critical warnings for construction.
      9. costEstimates: Array of objects { "concepto": string, "valor": number } ONLY when real extra works are visible (otherwise []).

      Respond ONLY with the JSON object.
    `;

  parts.push({ text: prompt });

  let lastError: unknown;
  for (const modelName of TERRAIN_ANALYSIS_MODELS) {
    try {
      const response = await getDirectGenAI().models.generateContent({
        model: modelName,
        contents: { parts },
        config: {
          responseMimeType: 'application/json',
        },
      });

      const parsed = JSON.parse(response.text || '{}');
      return { ...parsed, _modelUsed: modelName };
    } catch (error) {
      console.warn(`Terrain Analysis fallback after error on ${modelName}:`, error);
      lastError = error;
    }
  }

  console.error('Terrain Analysis Error:', lastError);
  throw lastError instanceof Error
    ? lastError
    : new Error('No se pudo analizar la fotografía del terreno con Gemini.');
};

/**
 * Business Insights (Gemini 2.5 Flash Thinking)
 * Uses "Thinking" to analyze complex sales data and suggest optimizations.
 */
export const generateBusinessInsights = async (quotes: any[], products: any[]): Promise<any> => {
  try {
    if (transportMode === 'proxy') {
      return callProxyFunction<any, any>('geminiBusinessInsights', { quotes, products });
    }

    // 1. Sanitize and summarize data to fit context window efficiently
    // We strip PII and keep only relevant metrics.
    const quoteSummary = quotes.map(q => ({
      id: q.id,
      total: q.costes.total,
      margin: q.costes.totalNeto * 0.25, // Simplified margin assumption for AI reasoning
      status: q.estado,
      discount: q.descuentoAprobado ? q.descuentoAprobado.valor : 0,
      quality: q.calidad,
      poolType: `${q.largo}x${q.ancho}`,
    }));

    const productSummary = products.slice(0, 20).map(p => ({
      // Limit top products
      name: p.nombre,
      category: p.categoria,
      price: p.precioBase,
    }));

    const prompt = `
      You are a Strategic Business Analyst for MedSunPool. 
      Analyze the provided sales quotes and product data to provide actionable insights for the Admin.
      
      Use your reasoning capabilities to detect patterns, anomalies, and opportunities.
      
      SALES DATA:
      ${JSON.stringify(quoteSummary)}
      
      PRODUCT SAMPLE:
      ${JSON.stringify(productSummary)}
      
      TASKS:
      1. Price Optimization: Suggest categories/items where we could increase/decrease prices based on win rates/margins.
      2. Sales Predictions: Predict close probability for "Pendiente" quotes based on patterns (e.g., high discounts usually close, or specific sizes).
      3. Anomalies: Detect quotes with suspicious margins, excessive discounts, or weird configurations.
      
      OUTPUT FORMAT (JSON ONLY):
      {
        "optimizations": [{ "productCategory": string, "currentAvgPrice": number, "suggestedAction": "Increase"|"Decrease"|"Hold", "reasoning": string, "potentialRevenueImpact": "High"|"Medium"|"Low" }],
        "predictions": [{ "quoteId": string, "clientName": string (use ID if name missing), "closeProbability": number (0-100), "keyFactors": string[] }],
        "anomalies": [{ "id": string, "type": "Margin"|"Configuration"|"Discount", "description": string, "severity": "High"|"Medium"|"Low" }],
        "summary": "Executive summary of the analysis."
      }
    `;

    const response = await getDirectGenAI().models.generateContent({
      model: 'gemini-flash-latest', // Supports thinking
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        // Enable Thinking for deeper reasoning on business logic
        thinkingConfig: { thinkingBudget: 2048 },
      },
    });

    return JSON.parse(response.text || '{}');
  } catch (error) {
    console.error('Business Insights Error:', error);
    // Return empty structure to prevent UI crash
    return { optimizations: [], predictions: [], anomalies: [], summary: 'Error analyzing data.' };
  }
};
