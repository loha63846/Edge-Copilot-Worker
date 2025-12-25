export type Role = 'system' | 'user' | 'assistant';

export interface ChatMessage {
  role: Role;
  content: string;
}

export interface WorkerModelConfig {
  /**
   * Base URL for Workers AI endpoint
   * @example "https://api.cloudflare.com/client/v4/accounts/{accountId}/ai/run/@cf"
   */
  baseUrl: string;
  
  /**
   * Model identifier
   * @example "@cf/meta/llama-3.1-8b-instruct"
   */
  model: string;
  
  /**
   * API authentication token
   */
  apiToken: string;
  
  /**
   * Request timeout in milliseconds (default: 30000)
   */
  timeoutMs?: number;
}

export interface ChatCompletionOptions {
  /**
   * Sampling temperature (default: 0.7)
   * @default 0.7
   */
  temperature?: number;
  
  /**
   * Maximum output tokens
   */
  maxTokens?: number;
  
  /**
   * Stop sequences
   */
  stop?: string[];
}

export interface ContextStore {
  /**
   * Load conversation history for a session
   */
  load(sessionId: string): Promise<ChatMessage[]>;
  
  /**
   * Save conversation history for a session
   */
  save(sessionId: string, messages: ChatMessage[]): Promise<void>;
}

export interface CopilotInstance {
  /**
   * Generate AI reply with conversation context
   */
  generateReply(
    sessionId: string,
    userInput: string,
    options?: ChatCompletionOptions
  ): Promise<{
    reply: string;
    history: ChatMessage[];
  }>;
}
