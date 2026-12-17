import { env } from '../../config/env';

export interface AIProviderGenerateOptions {
  model: string;
  systemPrompt: string;
  userPrompt: string;
  timeoutMs?: number;
}

export interface AIProviderResult {
  text: string;
  model: string;
  provider: string;
}

export interface AIProvider {
  name: string;
  checkHealth(): Promise<{ available: boolean; models: string[]; error?: string }>;
  generate(options: AIProviderGenerateOptions): Promise<AIProviderResult>;
}

export class OllamaProvider implements AIProvider {
  public readonly name = 'ollama';
  private readonly baseUrl: string;

  constructor(baseUrl = env.ollamaBaseUrl) {
    this.baseUrl = baseUrl.replace(/\/$/, '');
  }

  async checkHealth(): Promise<{ available: boolean; models: string[]; error?: string }> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);

    try {
      const response = await fetch(`${this.baseUrl}/api/tags`, {
        method: 'GET',
        signal: controller.signal,
      });

      if (!response.ok) {
        return {
          available: false,
          models: [],
          error: `Ollama returned HTTP ${response.status}`,
        };
      }

      const data = (await response.json()) as {
        models?: Array<{ name: string }>;
      };

      return {
        available: true,
        models: (data.models || []).map((m) => m.name),
      };
    } catch (error) {
      return {
        available: false,
        models: [],
        error:
          error instanceof Error
            ? `Local Ollama unavailable (${error.message})`
            : 'Local Ollama unavailable',
      };
    } finally {
      clearTimeout(timer);
    }
  }

  async generate(options: AIProviderGenerateOptions): Promise<AIProviderResult> {
    const controller = new AbortController();
    const timeout = options.timeoutMs ?? env.ollamaTimeoutMs;
    const timer = setTimeout(() => controller.abort(), timeout);

    try {
      const response = await fetch(`${this.baseUrl}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          model: options.model || env.ollamaDefaultModel,
          system: options.systemPrompt,
          prompt: options.userPrompt,
          stream: false,
          options: {
            temperature: 0.4,
          },
        }),
      });

      if (!response.ok) {
        const errBody = await response.text().catch(() => '');
        throw new Error(`Ollama API error (${response.status}): ${errBody}`);
      }

      const payload = (await response.json()) as { response?: string; model?: string };
      if (!payload.response || typeof payload.response !== 'string') {
        throw new Error('Ollama returned an empty response');
      }

      return {
        text: payload.response.trim(),
        model: payload.model || options.model,
        provider: this.name,
      };
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        throw new Error(`Ollama request timed out after ${timeout}ms`);
      }
      throw error;
    } finally {
      clearTimeout(timer);
    }
  }
}
