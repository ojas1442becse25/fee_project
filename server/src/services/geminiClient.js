import { GoogleGenAI } from '@google/genai';
import { env } from '../config/env.js';

let cachedClient = null;
let cachedKey = '';

function getClient(clientOverride = null) {
  if (clientOverride) return clientOverride;
  if (!env.gemini.apiKey) return null;
  if (!cachedClient || cachedKey !== env.gemini.apiKey) {
    cachedKey = env.gemini.apiKey;
    cachedClient = new GoogleGenAI({
      apiKey: env.gemini.apiKey,
      httpOptions: { timeout: env.gemini.timeoutMs },
    });
  }
  return cachedClient;
}

export function isGeminiConfigured() {
  return Boolean(env.gemini.apiKey);
}

export function activeGeminiModel() {
  return env.gemini.model;
}

export function classifyGeminiError(error) {
  const status = Number(error?.status ?? error?.httpStatus ?? error?.code);
  const rawMessage = String(error?.message ?? '');
  const lower = rawMessage.toLowerCase();

  if (error?.name === 'AbortError' || lower.includes('abort') || lower.includes('timed out') || lower.includes('timeout')) {
    return { reason: 'timeout', httpStatus: 504, publicMessage: 'Gemini request timed out. Using deterministic guidance instead.' };
  }
  if (status === 429 || lower.includes('quota') || lower.includes('resource_exhausted') || lower.includes('rate limit')) {
    return { reason: 'quota_exceeded', httpStatus: 429, publicMessage: 'Gemini rate or quota limit reached. Using grounded fallback guidance instead.' };
  }
  if (status === 401 || status === 403 || lower.includes('api key') || lower.includes('permission') || lower.includes('unauthorized')) {
    return { reason: 'invalid_api_key', httpStatus: 503, publicMessage: 'Gemini API authentication failed. Please check the server GEMINI_API_KEY configuration.' };
  }
  if (status === 404 || (lower.includes('model') && (lower.includes('not found') || lower.includes('unsupported')))) {
    return { reason: 'unavailable_model', httpStatus: 503, publicMessage: 'Configured Gemini model is unavailable. Verify GEMINI_MODEL on the server.' };
  }
  if (lower.includes('json') || lower.includes('schema') || lower.includes('zod') || lower.includes('malformed')) {
    return { reason: 'malformed_response', httpStatus: 502, publicMessage: 'AI response could not be validated cleanly. Showing verified database guidance instead.' };
  }
  return { reason: 'network_or_provider_error', httpStatus: 503, publicMessage: 'Gemini service is temporarily unavailable. Showing verified database guidance instead.' };
}

function logSafeError(context, reason, error) {
  // Never log API keys or sensitive user payloads.
  const status = error?.status ?? error?.httpStatus ?? 'unknown';
  console.warn(`[gemini:${context}] reason=${reason} status=${status}`);
}

export async function generateGeminiText({
  systemInstruction,
  contents,
  temperature = 0.4,
  maxOutputTokens = 900,
  context = 'chat',
  clientOverride = null,
}) {
  const client = getClient(clientOverride);
  if (!client) {
    return { ok: false, reason: 'missing_api_key', model: env.gemini.model };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), env.gemini.timeoutMs);

  try {
    const response = await client.models.generateContent({
      model: env.gemini.model,
      contents,
      config: {
        systemInstruction,
        temperature,
        maxOutputTokens,
        abortSignal: controller.signal,
      },
    });
    const text = typeof response?.text === 'string' ? response.text.trim() : '';
    if (!text) {
      return {
        ok: false,
        reason: 'malformed_response',
        model: env.gemini.model,
        publicMessage: 'Gemini returned an empty response. Showing verified database guidance instead.',
      };
    }
    return { ok: true, text, model: env.gemini.model };
  } catch (error) {
    const classified = classifyGeminiError(error);
    logSafeError(context, classified.reason, error);
    return {
      ok: false,
      reason: classified.reason,
      model: env.gemini.model,
      publicMessage: classified.publicMessage,
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function generateGeminiStructured({
  systemInstruction,
  contents,
  jsonSchema,
  zodSchema,
  temperature = 0.3,
  maxOutputTokens = 1400,
  context = 'structured',
  clientOverride = null,
}) {
  const client = getClient(clientOverride);
  if (!client) {
    return { ok: false, reason: 'missing_api_key', model: env.gemini.model };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), env.gemini.timeoutMs);

  try {
    const response = await client.models.generateContent({
      model: env.gemini.model,
      contents,
      config: {
        systemInstruction,
        temperature,
        maxOutputTokens,
        responseMimeType: 'application/json',
        responseJsonSchema: jsonSchema,
        abortSignal: controller.signal,
      },
    });

    const rawText = typeof response?.text === 'string' ? response.text.trim() : '';
    if (!rawText) {
      return {
        ok: false,
        reason: 'malformed_response',
        model: env.gemini.model,
        publicMessage: 'AI returned an empty structured payload. Showing database-backed fallback.',
      };
    }

    let parsedJson;
    try {
      parsedJson = JSON.parse(rawText);
    } catch {
      return {
        ok: false,
        reason: 'malformed_response',
        model: env.gemini.model,
        publicMessage: 'AI response was not valid JSON. Showing database-backed fallback.',
      };
    }

    const validated = zodSchema.safeParse(parsedJson);
    if (!validated.success) {
      logSafeError(context, 'schema_validation_failed', { status: 422 });
      return {
        ok: false,
        reason: 'malformed_response',
        model: env.gemini.model,
        publicMessage: 'AI structured output failed validation. Showing database-backed fallback.',
      };
    }

    return { ok: true, data: validated.data, model: env.gemini.model };
  } catch (error) {
    const classified = classifyGeminiError(error);
    logSafeError(context, classified.reason, error);
    return {
      ok: false,
      reason: classified.reason,
      model: env.gemini.model,
      publicMessage: classified.publicMessage,
    };
  } finally {
    clearTimeout(timer);
  }
}
