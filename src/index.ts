import type { 
  WorkerModelConfig, 
  ChatCompletionOptions, 
  CopilotInstance,
  ContextStore 
} from './types';
import { InMemoryContextStore } from './context';
import { runChatCompletion } from './client';

export function createWorkerCopilot(
  config: WorkerModelConfig,
  store: ContextStore = new InMemoryContextStore()
): CopilotInstance {
  return {
    async generateReply(sessionId: string, userInput: string, options?: ChatCompletionOptions) {
      // Load conversation history
      const history = await store.load(sessionId);
      
      // Append user message
      const messages = [
        ...history,
        { role: 'user' as const, content: userInput }
      ];

      try {
        // Get AI response
        const reply = await runChatCompletion(config, messages, options);
        
        // Append assistant response
        const updatedHistory = [
          ...messages,
          { role: 'assistant' as const, content: reply }
        ];
        
        // Save updated history
        await store.save(sessionId, updatedHistory);
        
        return { reply, history: updatedHistory };
      } catch (error) {
        // Preserve history even on error (user message was sent)
        const updatedHistory = [
          ...messages
        ];
        await store.save(sessionId, updatedHistory);
        throw error;
      }
    }
  };
}

// Re-export types and utilities
export * from './types';
export * from './client';
export * from './context';
export { WorkerAIError } from './client';

// Default export for convenience
export default createWorkerCopilot;
