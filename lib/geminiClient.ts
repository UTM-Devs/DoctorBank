import { GoogleGenAI } from "@google/genai";

export type ProviderMode = "vertex" | "ai-studio";

export interface GenAIConfigStatus {
  configured: boolean;
  mode: ProviderMode;
  liveApiSupported: boolean;
  project?: string;
  location?: string;
}

/**
 * Resolves whether the deployment is configured for Google Cloud Vertex AI
 * or Google AI Studio (Gemini Developer API).
 */
export function getGenAIConfigStatus(): GenAIConfigStatus {
  const useVertex = process.env.GOOGLE_GENAI_USE_VERTEXAI === "true";
  const project = process.env.GOOGLE_CLOUD_PROJECT;
  const location = process.env.GOOGLE_CLOUD_LOCATION || "us-central1";
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;

  if (useVertex && project) {
    return {
      configured: true,
      mode: "vertex",
      // Ephemeral browser tokens in @google/genai are Gemini Developer API only unless an API key is also provided.
      liveApiSupported: !!apiKey,
      project,
      location,
    };
  }

  return {
    configured: !!apiKey,
    mode: "ai-studio",
    liveApiSupported: !!apiKey,
  };
}

/**
 * Creates a server-side @google/genai client configured for either
 * Vertex AI or Google AI Studio.
 */
export function createGenAIClient(options?: { apiVersion?: string; forceAiStudio?: boolean }): GoogleGenAI {
  const status = getGenAIConfigStatus();
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  const httpOptions = options?.apiVersion ? { apiVersion: options.apiVersion } : undefined;

  if (status.mode === "vertex" && !options?.forceAiStudio) {
    return new GoogleGenAI({
      vertexai: true,
      project: status.project,
      location: status.location,
      ...(httpOptions ? { httpOptions } : {}),
    });
  }

  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured. Add it in Google AI Studio or enable Vertex AI.");
  }

  return new GoogleGenAI({
    apiKey,
    ...(httpOptions ? { httpOptions } : {}),
  });
}
