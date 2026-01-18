
import { GoogleGenAI } from "@google/genai";

// For Veo/Gemini 3 Pro features requiring manual key selection
export const checkApiKey = async () => {
  if (typeof window.aistudio?.hasSelectedApiKey === 'function') {
    const hasKey = await window.aistudio.hasSelectedApiKey();
    if (!hasKey) {
      await window.aistudio.openSelectKey();
    }
    // As per guidelines, assume selection was successful after triggering openSelectKey
    return true;
  }
  return true; // Fallback for local development or if bridge is missing
};

// Error handler to re-prompt for API key if requested entity is not found
const handleAiError = async (error: any) => {
  if (error.message?.includes("Requested entity was not found") && typeof window.aistudio?.openSelectKey === 'function') {
    await window.aistudio.openSelectKey();
  }
  throw error;
};

export async function editPokemonImage(base64Image: string, prompt: string, mimeType: string) {
  // Always create a new instance right before making an API call to ensure current key is used
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          { inlineData: { data: base64Image, mimeType } },
          { text: prompt },
        ],
      },
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    throw new Error("No image generated");
  } catch (error) {
    return handleAiError(error);
  }
}

export async function generateHighResPokemon(prompt: string, size: "1K" | "2K" | "4K" = "1K") {
  await checkApiKey();
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-image-preview',
      contents: { 
        parts: [{ text: `A high quality, official artwork style Pokémon: ${prompt}` }] 
      },
      config: {
        imageConfig: { aspectRatio: "1:1", imageSize: size }
      },
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    throw new Error("Generation failed");
  } catch (error) {
    return handleAiError(error);
  }
}

export async function animatePokemon(imageBytes: string, mimeType: string, prompt: string) {
  await checkApiKey();
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  try {
    let operation = await ai.models.generateVideos({
      model: 'veo-3.1-fast-generate-preview',
      prompt: `Animate this Pokémon: ${prompt}`,
      image: { imageBytes, mimeType },
      config: { numberOfVideos: 1, resolution: '720p', aspectRatio: '16:9' }
    });

    while (!operation.done) {
      await new Promise(resolve => setTimeout(resolve, 10000));
      operation = await ai.operations.getVideosOperation({ operation: operation });
    }

    const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
    // Must append an API key when fetching from the download link
    const res = await fetch(`${downloadLink}&key=${process.env.API_KEY}`);
    const blob = await res.blob();
    return URL.createObjectURL(blob);
  } catch (error) {
    return handleAiError(error);
  }
}
