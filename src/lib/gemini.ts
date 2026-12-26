import { GoogleGenAI, type GenerateContentParameters } from "@google/genai";

/**
 * Tier-aware, clinic-latency & cost-optimized model routing:
 * - Set GEMINI_TIER=paid in .env.local once Tier 1 billing is enabled to automatically
 *   upgrade Deep GI Analyst (/api/analyze) and Assistant Doctor (/api/ask) to full
 *   gemini-3.5-flash reasoning while keeping Live Listener on ultra-fast Flash-Lite.
 * - On Free Tier (default GEMINI_TIER=free), prioritizes fast Flash-Lite models that
 *   avoid free-tier 40s stalls, with instant JSON-validated failover.
 */
const IS_PAID_TIER =
  (process.env.GEMINI_TIER ?? "free").trim().toLowerCase() === "paid";

export const LIVE_LISTENER_MODELS = [
  "gemini-3.1-flash-lite",
  "gemini-3.5-flash-lite",
  "gemini-3.5-flash",
];

export const DEEP_ANALYST_MODELS = IS_PAID_TIER
  ? [
      "gemini-3.5-flash",
      "gemini-3.1-flash-lite",
      "gemini-3.5-flash-lite",
      "gemini-4-hydrogen",
    ]
  : [
      "gemini-3.1-flash-lite",
      "gemini-3.5-flash-lite",
      "gemini-3.5-flash",
      "gemini-4-hydrogen",
    ];

let cachedClient: GoogleGenAI | null = null;
// 60-second circuit breaker for models currently returning 503/429 so we skip them in 0ms
const MODEL_COOLDOWN_UNTIL = new Map<string, number>();

function orderModelsByHealth(models: string[]): string[] {
  const now = Date.now();
  const healthy: string[] = [];
  const cooling: string[] = [];
  for (const m of models) {
    const until = MODEL_COOLDOWN_UNTIL.get(m) ?? 0;
    if (now < until) {
      cooling.push(m);
    } else {
      healthy.push(m);
    }
  }
  return [...healthy, ...cooling];
}

export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "Missing GEMINI_API_KEY in environment. Add it to .env.local and restart the server."
    );
  }
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({ apiKey });
  }
  return cachedClient;
}

export async function generateWithFallback(
  models: string[],
  params: Omit<GenerateContentParameters, "model">,
  perModelTimeoutMs = 20000
) {
  const ai = getGeminiClient();
  let lastError: unknown = null;

  for (const model of models) {
    try {
      return await ai.models.generateContent({
        ...params,
        model,
        config: {
          ...params.config,
          abortSignal:
            params.config?.abortSignal ??
            AbortSignal.timeout(perModelTimeoutMs),
        },
      });
    } catch (err) {
      lastError = err;
      console.warn(
        `[Roomside Gemini] Model "${model}" failed or timed out, trying fallback:`,
        err instanceof Error ? err.message : err
      );
    }
  }

  throw lastError ?? new Error("All Gemini models failed to respond.");
}

function stripJsonCodeFences(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("```")) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();
  }
  return trimmed;
}

export interface GeminiTokenUsage {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
}

/**
 * Generates and parses strict JSON with automatic model failover on BOTH
 * HTTP/network errors (503/429/timeout) AND truncated/malformed JSON outputs
 * (e.g., if a lighter fallback model hits MAX_TOKENS or loops mid-string).
 */
export async function generateJsonWithFallback<T = Record<string, unknown>>(
  models: string[],
  params: Omit<GenerateContentParameters, "model">,
  perModelTimeoutMs = 25000
): Promise<{ data: T; modelUsed: string; usage: GeminiTokenUsage }> {
  const ai = getGeminiClient();
  const orderedModels = orderModelsByHealth(models);
  let lastError: unknown = null;

  for (let i = 0; i < orderedModels.length; i++) {
    const model = orderedModels[i];
    // Fail over cleanly (11.5s) if the primary model stalls during a Google spike,
    // while giving fallback models the full perModelTimeoutMs budget.
    const effectiveTimeoutMs =
      i === 0 && orderedModels.length > 1
        ? Math.min(perModelTimeoutMs, 11500)
        : perModelTimeoutMs;
    // NOTE: gemini-3.1-flash-lite supports thinkingBudget: 0, whereas gemini-3.5-flash-lite
    // already defaults to ultra-fast lite mode (~350ms) and rejects thinkingBudget: 0 with HTTP 400!
    const supportsZeroThinkingBudget = /^gemini-3\.1-flash-lite/i.test(model);
    const usesThinkingTokens = /^gemini-(3\.5-flash$|4-)/i.test(model);
    const baseMaxTokens = params.config?.maxOutputTokens;
    const adjustedMaxTokens =
      usesThinkingTokens && typeof baseMaxTokens === "number" && baseMaxTokens < 4096
        ? 4096
        : baseMaxTokens;
    try {
      const response = await ai.models.generateContent({
        ...params,
        model,
        config: {
          ...params.config,
          ...(adjustedMaxTokens !== undefined
            ? { maxOutputTokens: adjustedMaxTokens }
            : {}),
          ...(supportsZeroThinkingBudget && !params.config?.thinkingConfig
            ? { thinkingConfig: { thinkingBudget: 0 } }
            : {}),
          abortSignal:
            params.config?.abortSignal ??
            AbortSignal.timeout(effectiveTimeoutMs),
        },
      });

      const rawText = response.text?.trim();
      if (!rawText) {
        throw new Error(`Empty JSON response from model "${model}".`);
      }

      const cleaned = stripJsonCodeFences(rawText);
      const parsed = JSON.parse(cleaned) as T;
      const meta = response.usageMetadata;
      const inputTokens = Number(meta?.promptTokenCount ?? 0);
      const outputTokens =
        Number(meta?.candidatesTokenCount ?? 0) +
        Number(meta?.thoughtsTokenCount ?? 0);
      const totalTokens = Number(
        meta?.totalTokenCount ?? inputTokens + outputTokens
      );
      return {
        data: parsed,
        modelUsed: model,
        usage: { inputTokens, outputTokens, totalTokens },
      };
    } catch (err) {
      lastError = err;
      const errMsg = err instanceof Error ? err.message : String(err);
      if (/file or media data is empty, corrupted, or malformed/i.test(errMsg)) {
        // Unparseable media bytes will fail identically on every model — stop immediately to save quota & latency.
        break;
      }
      console.warn(
        `[Roomside Gemini JSON] Model "${model}" failed or returned incomplete JSON, trying next fallback:`,
        errMsg
      );
      if (/503|429|UNAVAILABLE|RESOURCE_EXHAUSTED/i.test(errMsg)) {
        MODEL_COOLDOWN_UNTIL.set(model, Date.now() + 60_000);
      } else if (/abort|timeout/i.test(errMsg)) {
        MODEL_COOLDOWN_UNTIL.set(model, Date.now() + 30_000);
      }
    }
  }

  throw lastError ?? new Error("All Gemini models failed to return valid JSON.");
}

export function formatFriendlyGeminiError(
  error: unknown,
  fallbackMessage: string
): string {
  const raw = error instanceof Error ? error.message : String(error ?? "");
  if (/429|RESOURCE_EXHAUSTED|quota/i.test(raw)) {
    return "Gemini API rate limit reached momentarily — please wait a few seconds and try again (or switch GEMINI_TIER=paid in .env.local for high-volume clinic shifts).";
  }
  if (/503|UNAVAILABLE|high demand/i.test(raw)) {
    return "Google AI servers are experiencing brief high demand — please retry in a few seconds.";
  }
  if (/AbortError|timed out|timeout/i.test(raw)) {
    return "The AI request timed out on a slow connection — please try again.";
  }
  if (/Missing GEMINI_API_KEY|API_KEY_INVALID|403|401/i.test(raw)) {
    return "Gemini API key is missing or invalid. Please check GEMINI_API_KEY in .env.local.";
  }
  return raw && raw.length < 180 ? raw : fallbackMessage;
}

export function getGeminiErrorHttpStatus(error: unknown): number {
  const raw = error instanceof Error ? error.message : String(error ?? "");
  if (/429|RESOURCE_EXHAUSTED|quota/i.test(raw)) return 429;
  if (/503|UNAVAILABLE|high demand/i.test(raw)) return 503;
  if (/AbortError|timed out|timeout/i.test(raw)) return 504;
  return 500;
}
