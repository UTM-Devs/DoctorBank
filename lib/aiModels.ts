import { getGenAIConfigStatus, type ProviderMode } from "./geminiClient";

export type ModelId =
  | "gemini-2.5-flash"
  | "gemini-2.5-pro"
  | "gemini-2.5-flash-lite"
  | "gemma-3-27b-it";

export interface ModelConfig {
  id: ModelId;
  name: string;
  model: string;
  label: string;
  family: "Gemini" | "Gemma";
  badge: string;
  description: string;
  supportsMultimodalPdf: boolean;
  supportsFunctionCalling: boolean;
}

export const DEFAULT_MODEL_ID: ModelId = "gemini-2.5-flash";

export const LIVE_VOICE_MODEL =
  process.env.GEMINI_LIVE_MODEL || "gemini-2.5-flash-native-audio-preview-12-2025";

const MODELS: ModelConfig[] = [
  {
    id: "gemini-2.5-flash",
    name: "Gemini 2.5 Flash",
    model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
    label: "Gemini 2.5 Flash",
    family: "Gemini",
    badge: "Recommended",
    description:
      "Fast multimodal reasoning with native PDF vision, structured JSON extraction, and ADK function calling.",
    supportsMultimodalPdf: true,
    supportsFunctionCalling: true,
  },
  {
    id: "gemini-2.5-pro",
    name: "Gemini 2.5 Pro",
    model: "gemini-2.5-pro",
    label: "Gemini 2.5 Pro",
    family: "Gemini",
    badge: "Deep Reasoning",
    description:
      "Highest accuracy for multi-page commercial loan applications, complex amortization, and financial risk checks.",
    supportsMultimodalPdf: true,
    supportsFunctionCalling: true,
  },
  {
    id: "gemini-2.5-flash-lite",
    name: "Gemini 2.5 Flash-Lite",
    model: "gemini-2.5-flash-lite",
    label: "Gemini 2.5 Flash-Lite",
    family: "Gemini",
    badge: "Ultra Fast",
    description:
      "Lowest-latency Gemini tier for rapid rate lookups, simple forms, and high-throughput Q&A.",
    supportsMultimodalPdf: true,
    supportsFunctionCalling: true,
  },
  {
    id: "gemma-3-27b-it",
    name: "Gemma 3 27B",
    model: "gemma-3-27b-it",
    label: "Gemma 3 27B",
    family: "Gemma",
    badge: "Open Model",
    description:
      "Google's open-weights model paired with our extracted PDF field map for transparent, fine-tunable workflows.",
    supportsMultimodalPdf: false,
    supportsFunctionCalling: false,
  },
];

export const isModelId = (value: unknown): value is ModelId =>
  typeof value === "string" && MODELS.some((m) => m.id === value);

export function getModelConfig(id?: string | null): ModelConfig {
  const match = MODELS.find((m) => m.id === id);
  return match ?? MODELS[0];
}

export function isModelAvailable(config: ModelConfig, mode: ProviderMode, configured: boolean): boolean {
  if (!configured) return false;
  // Gemma 3 via Gemini Developer API is available when AI Studio key is configured; Vertex AI focuses on Gemini models.
  if (mode === "vertex" && config.family === "Gemma") return false;
  return true;
}

/** Public-safe list of active models for the Chat Studio selector. */
export function availableModels(): {
  id: ModelId;
  label: string;
  badge: string;
  family: "Gemini" | "Gemma";
  provider: ProviderMode;
}[] {
  const status = getGenAIConfigStatus();
  return MODELS.filter((m) => isModelAvailable(m, status.mode, status.configured)).map(
    ({ id, label, badge, family }) => ({
      id,
      label,
      badge,
      family,
      provider: status.mode,
    })
  );
}

/** Full list for Settings view (never includes secrets). */
export function allModels(): {
  id: ModelId;
  name: string;
  model: string;
  family: "Gemini" | "Gemma";
  badge: string;
  description: string;
  available: boolean;
  provider: ProviderMode;
}[] {
  const status = getGenAIConfigStatus();
  return MODELS.map((m) => ({
    id: m.id,
    name: m.name,
    model: m.model,
    family: m.family,
    badge: m.badge,
    description: m.description,
    available: isModelAvailable(m, status.mode, status.configured),
    provider: status.mode,
  }));
}
