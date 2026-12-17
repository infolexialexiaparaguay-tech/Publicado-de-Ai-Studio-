import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { db } from './db';

export type ProviderId = 'ollama' | 'gemini' | 'none';

export interface ProviderHealthStatus {
  status: 'ok' | 'unreachable' | 'model_missing' | 'disabled';
  provider: ProviderId;
  baseUrl?: string;
  configuredModel: string;
  researchModel?: string;
  embedModel?: string;
  availableModels: string[];
  missingModels: string[];
  externalBlocked: boolean;
  detail: string;
}

export interface ChatTurnMessage {
  role: 'user' | 'ai' | 'assistant' | 'system';
  text: string;
}

export interface GenerateTextParams {
  mode?: 'Fast' | 'Pro' | 'Research' | 'AnalisisDocumental' | 'RedactorForense';
  systemInstruction: string;
  messages?: ChatTurnMessage[];
  prompt?: string;
  temperature?: number;
  signal?: AbortSignal;
  tenantId?: string | null;
  endpoint?: string;
}

export interface GenerateJsonParams extends GenerateTextParams {
  schema?: Record<string, unknown>;
}

export class AIProviderUnavailableError extends Error {
  readonly code: string;
  readonly provider: ProviderId;
  readonly statusCode: number;

  constructor(message: string, code = 'AI_PROVIDER_UNAVAILABLE', provider: ProviderId = 'none', statusCode = 503) {
    super(message);
    this.name = 'AIProviderUnavailableError';
    this.code = code;
    this.provider = provider;
    this.statusCode = statusCode;
  }
}

// Semáforo acotado de concurrencia para no saturar CPU/VRAM ni exceder colas locales
class BoundedSemaphore {
  private active = 0;
  private queue: Array<() => void> = [];

  constructor(private readonly maxConcurrency: number) {}

  async run<T>(fn: () => Promise<T>): Promise<T> {
    if (this.active >= this.maxConcurrency) {
      await new Promise<void>((resolve) => this.queue.push(resolve));
    }
    this.active += 1;
    try {
      return await fn();
    } finally {
      this.active -= 1;
      const next = this.queue.shift();
      if (next) next();
    }
  }

  getQueueDepth(): number {
    return this.queue.length;
  }
}

function getConcurrencyLimit(): number {
  const n = Number(process.env.AI_MAX_CONCURRENCY);
  return Number.isFinite(n) && n >= 1 && n <= 32 ? Math.floor(n) : 3;
}

function getAiTimeoutMs(): number {
  const n = Number(process.env.AI_TIMEOUT_MS);
  return Number.isFinite(n) && n >= 2000 && n <= 180_000 ? Math.floor(n) : 45_000;
}

const aiSemaphore = new BoundedSemaphore(getConcurrencyLimit());

export function getAiQueueDepth(): number {
  return aiSemaphore.getQueueDepth();
}

export interface AIProvider {
  readonly id: ProviderId;
  checkHealth(): Promise<ProviderHealthStatus>;
  generateText(params: GenerateTextParams): Promise<{ text: string; modelUsed: string; provider: ProviderId }>;
  generateJson<T>(params: GenerateJsonParams): Promise<{ data: T; modelUsed: string; provider: ProviderId }>;
  streamChat(params: GenerateTextParams): AsyncGenerator<{ delta: string; modelUsed: string; provider: ProviderId }>;
  embed(text: string): Promise<number[] | null>;
}

function sanitizeOllamaBaseUrl(raw?: string): string {
  const candidate = (raw || 'http://127.0.0.1:11434').trim().replace(/\/+$/, '');
  const parsed = new URL(candidate);
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('OLLAMA_BASE_URL debe usar protocolo http:// o https://');
  }
  return parsed.toString().replace(/\/+$/, '');
}

function extractJsonObject(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) return trimmed;
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) return fenced[1].trim();
  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

function combineSignals(timeoutMs: number, externalSignal?: AbortSignal): AbortSignal {
  const timeoutSignal = AbortSignal.timeout(timeoutMs);
  if (!externalSignal) return timeoutSignal;
  if (typeof AbortSignal.any === 'function') {
    return AbortSignal.any([externalSignal, timeoutSignal]);
  }
  const controller = new AbortController();
  const onAbort = () => controller.abort();
  externalSignal.addEventListener('abort', onAbort, { once: true });
  timeoutSignal.addEventListener('abort', onAbort, { once: true });
  return controller.signal;
}

// ============================================================================
// PROVEEDOR 1: OLLAMA LOCAL / AUTOALOJADO (PRIORIDAD GRATUITA Y CONFIDENCIAL)
// ============================================================================
export class OllamaProvider implements AIProvider {
  readonly id: ProviderId = 'ollama';

  private getConfig() {
    const baseUrl = sanitizeOllamaBaseUrl(process.env.OLLAMA_BASE_URL);
    const defaultModel = (process.env.OLLAMA_MODEL || 'qwen2.5:7b-instruct').trim();
    const researchModel = (process.env.OLLAMA_RESEARCH_MODEL || defaultModel).trim();
    const embedModel = (process.env.OLLAMA_EMBED_MODEL || 'nomic-embed-text').trim();
    return { baseUrl, defaultModel, researchModel, embedModel };
  }

  private pickModel(mode?: GenerateTextParams['mode']): string {
    const cfg = this.getConfig();
    return mode === 'Research' ? cfg.researchModel : cfg.defaultModel;
  }

  private formatMessages(params: GenerateTextParams) {
    const msgs: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [
      { role: 'system', content: params.systemInstruction },
    ];
    if (params.messages && params.messages.length > 0) {
      for (const m of params.messages) {
        msgs.push({
          role: m.role === 'ai' || m.role === 'assistant' ? 'assistant' : 'user',
          content: m.text.slice(0, 12000),
        });
      }
    } else if (params.prompt) {
      msgs.push({ role: 'user', content: params.prompt.slice(0, 22000) });
    }
    return msgs;
  }

  async checkHealth(): Promise<ProviderHealthStatus> {
    const cfg = this.getConfig();
    const externalBlocked = process.env.AI_DISABLE_EXTERNAL === 'true';
    try {
      const res = await fetch(`${cfg.baseUrl}/api/tags`, {
        signal: AbortSignal.timeout(2500),
      });
      if (!res.ok) {
        return {
          status: 'unreachable',
          provider: 'ollama',
          baseUrl: cfg.baseUrl,
          configuredModel: cfg.defaultModel,
          researchModel: cfg.researchModel,
          embedModel: cfg.embedModel,
          availableModels: [],
          missingModels: [cfg.defaultModel],
          externalBlocked,
          detail: `Ollama respondió HTTP ${res.status} en ${cfg.baseUrl}/api/tags.`,
        };
      }
      const data = (await res.json()) as { models?: Array<{ name?: string; model?: string }> };
      const availableModels = (data.models || [])
        .map((m) => m.name || m.model || '')
        .filter(Boolean);
      const hasModel = (target: string) =>
        availableModels.some((m) => m === target || m.startsWith(`${target.split(':')[0]}:`));
      const missingModels: string[] = [];
      if (!hasModel(cfg.defaultModel)) missingModels.push(cfg.defaultModel);

      return {
        status: missingModels.length > 0 ? 'model_missing' : 'ok',
        provider: 'ollama',
        baseUrl: cfg.baseUrl,
        configuredModel: cfg.defaultModel,
        researchModel: cfg.researchModel,
        embedModel: cfg.embedModel,
        availableModels,
        missingModels,
        externalBlocked,
        detail:
          missingModels.length > 0
            ? `Ollama activo en ${cfg.baseUrl}, pero falta descargar el modelo ${missingModels.join(', ')} (ollama pull ${cfg.defaultModel}).`
            : `Ollama local operativo en ${cfg.baseUrl} con ${availableModels.length} modelo(s) disponibles.`,
      };
    } catch (err) {
      return {
        status: 'unreachable',
        provider: 'ollama',
        baseUrl: cfg.baseUrl,
        configuredModel: cfg.defaultModel,
        researchModel: cfg.researchModel,
        embedModel: cfg.embedModel,
        availableModels: [],
        missingModels: [cfg.defaultModel],
        externalBlocked,
        detail: `No se pudo conectar con Ollama en ${cfg.baseUrl}: ${err instanceof Error ? err.message : 'conexión rechazada'}.`,
      };
    }
  }

  async generateText(params: GenerateTextParams) {
    const cfg = this.getConfig();
    const model = this.pickModel(params.mode);
    const messages = this.formatMessages(params);
    const t0 = Date.now();

    return aiSemaphore.run(async () => {
      const execute = async () => {
        const res = await fetch(`${cfg.baseUrl}/api/chat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model,
            messages,
            stream: false,
            options: {
              temperature: params.temperature ?? (params.mode === 'Fast' ? 0.15 : 0.2),
            },
          }),
          signal: combineSignals(getAiTimeoutMs(), params.signal),
        });
        if (!res.ok) {
          const errText = await res.text().catch(() => '');
          if (res.status === 404) {
            throw new AIProviderUnavailableError(
              `Modelo Ollama "${model}" no instalado en ${cfg.baseUrl}. Ejecuta: ollama pull ${model}`,
              'OLLAMA_MODEL_MISSING',
              'ollama',
              503
            );
          }
          throw new AIProviderUnavailableError(
            `Error de Ollama (${res.status}): ${errText.slice(0, 180)}`,
            'AI_PROVIDER_ERROR',
            'ollama',
            503
          );
        }
        const json = (await res.json()) as { message?: { content?: string }; response?: string };
        return (json.message?.content || json.response || '').trim();
      };

      try {
        let text: string;
        try {
          text = await execute();
        } catch (err) {
          if (err instanceof AIProviderUnavailableError && err.code === 'OLLAMA_MODEL_MISSING') {
            throw err;
          }
          if (params.signal?.aborted) throw err;
          // 1 reintento acotado para errores transitorios
          await new Promise((r) => setTimeout(r, 350));
          text = await execute();
        }

        await db
          .recordAiExecution({
            tenantId: params.tenantId ?? null,
            provider: 'ollama',
            model,
            endpoint: params.endpoint || 'generateText',
            durationMs: Date.now() - t0,
            status: 'ok',
          })
          .catch(() => {});

        return { text, modelUsed: model, provider: 'ollama' as const };
      } catch (err) {
        const code = err instanceof AIProviderUnavailableError ? err.code : 'OLLAMA_UNREACHABLE';
        await db
          .recordAiExecution({
            tenantId: params.tenantId ?? null,
            provider: 'ollama',
            model,
            endpoint: params.endpoint || 'generateText',
            durationMs: Date.now() - t0,
            status: 'error',
            errorCode: code,
          })
          .catch(() => {});

        if (err instanceof AIProviderUnavailableError) throw err;
        throw new AIProviderUnavailableError(
          `El servicio Ollama local no está disponible en ${cfg.baseUrl}. Verifica que Ollama esté iniciado y que el modelo ${model} esté descargado.`,
          'AI_PROVIDER_UNAVAILABLE',
          'ollama',
          503
        );
      }
    });
  }

  async generateJson<T>(params: GenerateJsonParams) {
    const cfg = this.getConfig();
    const model = this.pickModel(params.mode);
    const schemaHint = params.schema
      ? `\n\nResponde ÚNICAMENTE con un objeto JSON válido que respete este esquema:\n${JSON.stringify(params.schema)}`
      : '\n\nResponde ÚNICAMENTE con un objeto JSON válido.';

    const messages = this.formatMessages({
      ...params,
      systemInstruction: `${params.systemInstruction}${schemaHint}`,
    });
    const t0 = Date.now();

    return aiSemaphore.run(async () => {
      try {
        const res = await fetch(`${cfg.baseUrl}/api/chat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model,
            messages,
            stream: false,
            format: params.schema || 'json',
            options: { temperature: 0.1 },
          }),
          signal: combineSignals(getAiTimeoutMs(), params.signal),
        });
        if (!res.ok) {
          throw new AIProviderUnavailableError(
            `Ollama JSON HTTP ${res.status} en ${cfg.baseUrl}.`,
            res.status === 404 ? 'OLLAMA_MODEL_MISSING' : 'AI_PROVIDER_UNAVAILABLE',
            'ollama',
            503
          );
        }
        const json = (await res.json()) as { message?: { content?: string }; response?: string };
        const raw = extractJsonObject(json.message?.content || json.response || '{}');
        const data = JSON.parse(raw) as T;

        await db
          .recordAiExecution({
            tenantId: params.tenantId ?? null,
            provider: 'ollama',
            model,
            endpoint: params.endpoint || 'generateJson',
            durationMs: Date.now() - t0,
            status: 'ok',
          })
          .catch(() => {});

        return { data, modelUsed: model, provider: 'ollama' as const };
      } catch (err) {
        await db
          .recordAiExecution({
            tenantId: params.tenantId ?? null,
            provider: 'ollama',
            model,
            endpoint: params.endpoint || 'generateJson',
            durationMs: Date.now() - t0,
            status: 'error',
            errorCode: err instanceof AIProviderUnavailableError ? err.code : 'OLLAMA_JSON_ERROR',
          })
          .catch(() => {});
        if (err instanceof AIProviderUnavailableError) throw err;
        throw new AIProviderUnavailableError(
          `No se pudo obtener respuesta JSON válida desde Ollama (${cfg.baseUrl}).`,
          'AI_PROVIDER_UNAVAILABLE',
          'ollama',
          503
        );
      }
    });
  }

  async *streamChat(params: GenerateTextParams) {
    const cfg = this.getConfig();
    const model = this.pickModel(params.mode);
    const messages = this.formatMessages(params);
    const t0 = Date.now();

    const res = await fetch(`${cfg.baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        messages,
        stream: true,
        options: {
          temperature: params.temperature ?? (params.mode === 'Fast' ? 0.15 : 0.2),
        },
      }),
      signal: combineSignals(getAiTimeoutMs(), params.signal),
    }).catch(() => {
      throw new AIProviderUnavailableError(
        `No se pudo iniciar streaming con Ollama en ${cfg.baseUrl}.`,
        'AI_PROVIDER_UNAVAILABLE',
        'ollama',
        503
      );
    });

    if (!res.ok || !res.body) {
      throw new AIProviderUnavailableError(
        res.status === 404
          ? `Modelo Ollama "${model}" no encontrado. Ejecuta: ollama pull ${model}`
          : `Ollama devolvió estado HTTP ${res.status}.`,
        res.status === 404 ? 'OLLAMA_MODEL_MISSING' : 'AI_PROVIDER_UNAVAILABLE',
        'ollama',
        503
      );
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    try {
      while (true) {
        if (params.signal?.aborted) break;
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const clean = line.trim();
          if (!clean) continue;
          try {
            const parsed = JSON.parse(clean) as {
              message?: { content?: string };
              response?: string;
              done?: boolean;
            };
            const delta = parsed.message?.content || parsed.response || '';
            if (delta) {
              yield { delta, modelUsed: model, provider: 'ollama' as const };
            }
          } catch {
            // Ignora fragmentos incompletos si llegan cortados
          }
        }
      }
      await db
        .recordAiExecution({
          tenantId: params.tenantId ?? null,
          provider: 'ollama',
          model,
          endpoint: params.endpoint || 'streamChat',
          durationMs: Date.now() - t0,
          status: 'ok',
        })
        .catch(() => {});
    } catch (err) {
      await db
        .recordAiExecution({
          tenantId: params.tenantId ?? null,
          provider: 'ollama',
          model,
          endpoint: params.endpoint || 'streamChat',
          durationMs: Date.now() - t0,
          status: 'error',
          errorCode: 'OLLAMA_STREAM_ERROR',
        })
        .catch(() => {});
      throw err;
    } finally {
      reader.releaseLock();
    }
  }

  async embed(text: string): Promise<number[] | null> {
    const cfg = this.getConfig();
    try {
      const res = await fetch(`${cfg.baseUrl}/api/embeddings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: cfg.embedModel,
          prompt: text.slice(0, 2000),
        }),
        signal: AbortSignal.timeout(3000),
      });
      if (!res.ok) return null;
      const json = (await res.json()) as { embedding?: number[] };
      return Array.isArray(json.embedding) && json.embedding.length > 0 ? json.embedding : null;
    } catch {
      return null;
    }
  }
}

// ============================================================================
// PROVEEDOR 2: GEMINI API OPCIONAL (NUNCA OBLIGATORIO PARA ARRANQUE)
// ============================================================================
export class GeminiOptionalProvider implements AIProvider {
  readonly id: ProviderId = 'gemini';
  private client: GoogleGenAI | null = null;

  private getClient(): GoogleGenAI | null {
    if (process.env.AI_DISABLE_EXTERNAL === 'true') return null;
    const key = process.env.GEMINI_API_KEY?.trim();
    if (!key) return null;
    if (!this.client) {
      this.client = new GoogleGenAI({
        apiKey: key,
        httpOptions: { headers: { 'User-Agent': 'lexiaparaguay-optional-adapter' } },
      });
    }
    return this.client;
  }

  private pickModel(mode?: GenerateTextParams['mode']) {
    if (mode === 'Fast') {
      return { model: 'gemini-3.5-flash-lite', thinkingLevel: null as ThinkingLevel | null };
    }
    if (mode === 'Research') {
      return { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.HIGH };
    }
    if (mode === 'Pro' || mode === 'AnalisisDocumental' || mode === 'RedactorForense') {
      return { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW };
    }
    return { model: 'gemini-3.5-flash-lite', thinkingLevel: null as ThinkingLevel | null };
  }

  async checkHealth(): Promise<ProviderHealthStatus> {
    const externalBlocked = process.env.AI_DISABLE_EXTERNAL === 'true';
    const hasKey = Boolean(process.env.GEMINI_API_KEY?.trim());
    if (externalBlocked) {
      return {
        status: 'disabled',
        provider: 'gemini',
        configuredModel: 'gemini-4-hydrogen',
        availableModels: [],
        missingModels: [],
        externalBlocked: true,
        detail: 'Gemini externo bloqueado por política de confidencialidad (AI_DISABLE_EXTERNAL=true).',
      };
    }
    if (!hasKey) {
      return {
        status: 'disabled',
        provider: 'gemini',
        configuredModel: 'gemini-4-hydrogen',
        availableModels: [],
        missingModels: ['GEMINI_API_KEY'],
        externalBlocked: false,
        detail: 'GEMINI_API_KEY no configurada (proveedor externo opcional desactivado).',
      };
    }
    return {
      status: 'ok',
      provider: 'gemini',
      configuredModel: 'gemini-4-hydrogen / gemini-3.5-flash-lite',
      availableModels: ['gemini-4-hydrogen', 'gemini-3.5-flash-lite'],
      missingModels: [],
      externalBlocked: false,
      detail: 'Gemini externo opcional configurado vía GEMINI_API_KEY en servidor.',
    };
  }

  async generateText(params: GenerateTextParams) {
    const ai = this.getClient();
    if (!ai) {
      throw new AIProviderUnavailableError(
        'El proveedor externo Gemini no está habilitado o falta GEMINI_API_KEY.',
        'MISSING_API_KEY',
        'gemini',
        503
      );
    }
    const { model, thinkingLevel } = this.pickModel(params.mode);
    const contents =
      params.messages && params.messages.length > 0
        ? params.messages.map((m) => ({
            role: m.role === 'ai' || m.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: m.text.slice(0, 12000) }],
          }))
        : (params.prompt || '').slice(0, 22000);

    const config: Record<string, unknown> = {
      systemInstruction: params.systemInstruction,
    };
    if (!thinkingLevel) {
      config.temperature = params.temperature ?? 0.2;
    } else {
      config.thinkingConfig = { thinkingLevel };
    }

    const t0 = Date.now();
    return aiSemaphore.run(async () => {
      try {
        const res = await ai.models.generateContent({ model, contents, config });
        const text = (res.text || '').trim();
        await db
          .recordAiExecution({
            tenantId: params.tenantId ?? null,
            provider: 'gemini',
            model,
            endpoint: params.endpoint || 'generateText',
            durationMs: Date.now() - t0,
            status: 'ok',
          })
          .catch(() => {});
        return { text, modelUsed: model, provider: 'gemini' as const };
      } catch (err) {
        await db
          .recordAiExecution({
            tenantId: params.tenantId ?? null,
            provider: 'gemini',
            model,
            endpoint: params.endpoint || 'generateText',
            durationMs: Date.now() - t0,
            status: 'error',
            errorCode: 'GEMINI_ERROR',
          })
          .catch(() => {});
        throw err;
      }
    });
  }

  async generateJson<T>(params: GenerateJsonParams) {
    const ai = this.getClient();
    if (!ai) {
      throw new AIProviderUnavailableError(
        'El proveedor externo Gemini no está habilitado o falta GEMINI_API_KEY.',
        'MISSING_API_KEY',
        'gemini',
        503
      );
    }
    const model = 'gemini-3.5-flash-lite';
    const inputPayload =
      params.prompt ||
      (params.messages?.map((m) => `${m.role}: ${m.text}`).join('\n') ?? '');
    const t0 = Date.now();

    return aiSemaphore.run(async () => {
      const interaction = await ai.interactions.create({
        model,
        store: false,
        system_instruction: params.systemInstruction,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        input: inputPayload as any,
        generation_config: { temperature: 0.15 },
        ...(params.schema
          ? {
              response_format: {
                type: 'text',
                mime_type: 'application/json',
                schema: params.schema,
              },
            }
          : {}),
      });
      const raw = extractJsonObject(interaction.output_text || '{}');
      const data = JSON.parse(raw) as T;
      await db
        .recordAiExecution({
          tenantId: params.tenantId ?? null,
          provider: 'gemini',
          model,
          endpoint: params.endpoint || 'generateJson',
          durationMs: Date.now() - t0,
          status: 'ok',
        })
        .catch(() => {});
      return { data, modelUsed: model, provider: 'gemini' as const };
    });
  }

  async *streamChat(params: GenerateTextParams) {
    const ai = this.getClient();
    if (!ai) {
      throw new AIProviderUnavailableError(
        'El proveedor externo Gemini no está habilitado o falta GEMINI_API_KEY.',
        'MISSING_API_KEY',
        'gemini',
        503
      );
    }
    const { model, thinkingLevel } = this.pickModel(params.mode);
    const contents =
      params.messages && params.messages.length > 0
        ? params.messages.map((m) => ({
            role: m.role === 'ai' || m.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: m.text.slice(0, 12000) }],
          }))
        : (params.prompt || '').slice(0, 22000);
    const config: Record<string, unknown> = {
      systemInstruction: params.systemInstruction,
    };
    if (!thinkingLevel) config.temperature = params.temperature ?? 0.2;
    else config.thinkingConfig = { thinkingLevel };

    const t0 = Date.now();
    const stream = await ai.models.generateContentStream({ model, contents, config });
    for await (const chunk of stream) {
      if (params.signal?.aborted) break;
      const delta = chunk.text || '';
      if (delta) {
        yield { delta, modelUsed: model, provider: 'gemini' as const };
      }
    }
    await db
      .recordAiExecution({
        tenantId: params.tenantId ?? null,
        provider: 'gemini',
        model,
        endpoint: params.endpoint || 'streamChat',
        durationMs: Date.now() - t0,
        status: 'ok',
      })
      .catch(() => {});
  }

  async embed(text: string): Promise<number[] | null> {
    const ai = this.getClient();
    if (!ai) return null;
    try {
      const embRes = await ai.models.embedContent({
        model: 'gemini-embedding-2',
        contents: text.slice(0, 2000),
      });
      const vals = embRes.embeddings?.[0]?.values;
      return Array.isArray(vals) && vals.length > 0 ? vals : null;
    } catch {
      return null;
    }
  }
}

const ollamaInstance = new OllamaProvider();
const geminiInstance = new GeminiOptionalProvider();

export function resolveAIProvider(): AIProvider {
  const mode = (process.env.AI_PROVIDER || 'auto').trim().toLowerCase();
  const disableExternal = process.env.AI_DISABLE_EXTERNAL === 'true';

  if (mode === 'ollama') {
    return ollamaInstance;
  }
  if (mode === 'gemini') {
    return geminiInstance;
  }

  // Modo auto: prioriza Ollama si OLLAMA_BASE_URL está definido; usa Gemini opcional solo si existe clave y no está bloqueado; si no, Ollama local.
  if (process.env.OLLAMA_BASE_URL?.trim()) {
    return ollamaInstance;
  }
  if (!disableExternal && process.env.GEMINI_API_KEY?.trim()) {
    return geminiInstance;
  }
  return ollamaInstance;
}

export async function getAllProvidersHealth() {
  const active = resolveAIProvider();
  const [ollama, gemini] = await Promise.all([
    ollamaInstance.checkHealth(),
    geminiInstance.checkHealth(),
  ]);
  const activeStatus = active.id === 'gemini' ? gemini : ollama;
  return {
    activeProvider: active.id,
    activeStatus,
    ollama,
    gemini,
    queueDepth: getAiQueueDepth(),
    maxConcurrency: getConcurrencyLimit(),
  };
}
