import { GoogleGenAI, Type } from '@google/genai';

// Ensure API Key is available
const apiKey = process.env.API_KEY || '';

if (!apiKey) {
  console.warn('Gemini API Key is missing. AI features will not function correctly.');
}

export const genAI = new GoogleGenAI({ apiKey });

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
    const defaultInstruction =
      'You are a helpful assistant for MedSunPool, a swimming pool company. You help with design ideas, technical questions, and sales support.';

    const chat = genAI.chats.create({
      model: 'gemini-3-pro-preview',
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
  try {
    const response = await genAI.models.generateContent({
      model: 'gemini-3-pro-image-preview',
      contents: {
        parts: [{ text: `A photorealistic swimming pool design: ${prompt}` }],
      },
      config: {
        imageConfig: {
          aspectRatio: aspectRatio,
          imageSize: size,
        },
      },
    });

    const images: string[] = [];
    if (response.candidates && response.candidates[0]?.content?.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData && part.inlineData.data) {
          images.push(`data:image/png;base64,${part.inlineData.data}`);
        }
      }
    }
    return images;
  } catch (error) {
    console.error('Image Gen Error:', error);
    throw error;
  }
};

/**
 * Edit Image (Gemini Flash Image)
 */
export const editPoolImage = async (
  imageBase64: string,
  prompt: string
): Promise<string | null> => {
  try {
    const base64Data = imageBase64.split(',')[1] || imageBase64;

    const response = await genAI.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/png',
              data: base64Data,
            },
          },
          { text: prompt },
        ],
      },
    });

    if (response.candidates?.[0]?.content?.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          return `data:image/png;base64,${part.inlineData.data}`;
        }
      }
    }
    return null;
  } catch (error) {
    console.error('Image Edit Error:', error);
    throw error;
  }
};

/**
 * Generate Video (Veo)
 */
export const generateMarketingVideo = async (
  prompt: string,
  aspectRatio: string = '16:9'
): Promise<string | null> => {
  try {
    let operation = await genAI.models.generateVideos({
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
      operation = await genAI.operations.getVideosOperation({ operation: operation });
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
  try {
    const base64Data = imageBase64.split(',')[1] || imageBase64;

    let operation = await genAI.models.generateVideos({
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
      operation = await genAI.operations.getVideosOperation({ operation: operation });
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
    const response = await genAI.models.generateContent({
      model: 'gemini-2.5-flash',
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
  try {
    const parts: any[] = [];

    base64Images.forEach(img => {
      const cleanBase64 = img.split(',')[1] || img;
      parts.push({
        inlineData: {
          mimeType: 'image/jpeg',
          data: cleanBase64,
        },
      });
    });

    const prompt = `
      Act as a Swimming Pool Installation Site Surveyor.
      Analyze these images of a backyard at location: ${locationText}.
      
      Provide a JSON object with the following analysis:
      1. soilType: "Arcilla", "Arena", "Grava", or "Roca".
      2. slope: Estimated degrees (0-5 is flat, 5-15 moderate, >15 steep).
      3. drainage: "Bueno", "Regular", or "Malo".
      4. barriers: List of physical obstacles (e.g., "Muro", "Árbol grande", "Acceso estrecho").
      5. areaUtil: Estimated usable area in m2.
      6. recomendacionIA: Summary text recommending pool orientation and type.
      7. advertencias: List of critical warnings for construction (e.g., "Posible necesidad de muro contención").
      8. costEstimates: Array of objects {concepto: string, valor: number} for estimated extra costs.

      Respond ONLY with the JSON object.
    `;

    parts.push({ text: prompt });

    const response = await genAI.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: { parts: parts },
      config: {
        responseMimeType: 'application/json',
      },
    });

    return JSON.parse(response.text || '{}');
  } catch (error) {
    console.error('Terrain Analysis Error:', error);
    throw error;
  }
};

/**
 * Business Insights (Gemini 2.5 Flash Thinking)
 * Uses "Thinking" to analyze complex sales data and suggest optimizations.
 */
export const generateBusinessInsights = async (quotes: any[], products: any[]): Promise<any> => {
  try {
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

    const response = await genAI.models.generateContent({
      model: 'gemini-2.5-flash', // Supports thinking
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
