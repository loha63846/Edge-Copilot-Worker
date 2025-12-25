import type { ChatMessage, ContextStore } from './types';

export class InMemoryContextStore implements ContextStore {
  private store = new Map<string, ChatMessage[]>();

  async load(sessionId: string): Promise<ChatMessage[]> {
    return this.store.get(sessionId) ?? [];
  }

  async save(sessionId: string, messages: ChatMessage[]): Promise<void> {
    this.store.set(sessionId, [...messages]);
  }

  /**
   * Clear conversation history for a session
   */
  clear(sessionId: string): void {
    this.store.delete(sessionId);
  }

  /**
   * Get all active sessions
   */
  getSessions(): string[] {
    return Array.from(this.store.keys());
  }
}
