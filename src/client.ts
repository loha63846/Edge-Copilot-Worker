import type { WorkerModelConfig, ChatMessage, ChatCompletionOptions } from './types';

export class WorkerAIError extends Error {
  public status?: number;
  public details?: unknown;

  constructor(message: string, status?: number, details?: unknown) {
    super(message);
    this.name = 'WorkerAIError';
    this.status = status;
    this.details = details;
  }
}

export async function runChatCompletion(
  config: WorkerModelConfig,
  messages: ChatMessage[],
  options: ChatCompletionOptions = {}
): Promise<string> {
  const url = `${config.baseUrl}/${encodeURIComponent(config.model)}`;
  
  const body = {
    messages,
    temperature: options.temperature ?? 0.7,
    max_tokens: options.maxTokens,
    stop: options.stop ?? undefined
  };

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), config.timeoutMs ?? 30000);

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${config.apiToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Unknown error');
      throw new WorkerAIError(
        `AI request failed: ${response.status} ${response.statusText}`,
        response.status,
        errorText
      );
    }

    const data = await response.json() as any;

    // Handle different response formats
    const content = 
      data?.result?.response ||
      data?.result?.output?.[0]?.content ||
      data?.choices?.[0]?.message?.content ||
      data?.response ||
      '';

    if (!content || typeof content !== 'string') {
      throw new WorkerAIError('Empty or invalid response from AI service', undefined, data);
    }

    return content.trim();
  } catch (error) {
    clearTimeout(timeoutId);
    if (error instanceof Error && 'name' in error && error.name === 'AbortError') {
      throw new WorkerAIError(`Request timeout after ${config.timeoutMs ?? 30000}ms`);
    }
    throw error;
  }
}
