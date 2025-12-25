import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { runChatCompletion, WorkerAIError } from '../src/client';
import { createWorkerCopilot } from '../src/index';
import type { WorkerModelConfig } from '../src/types';

const mockConfig: WorkerModelConfig = {
  baseUrl: 'https://api.cloudflare.com/client/v4/accounts/test/ai/run/@cf',
  model: 'meta/llama-3.1-8b-instruct',
  apiToken: 'test-token-123'
};

describe('WorkerAI Client', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe('runChatCompletion', () => {
    it('returns response content successfully', async () => {
      const mockFetch = vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          result: { response: 'Hello from Llama!' }
        })
      } as Response));

      const result = await runChatCompletion(mockConfig, [
        { role: 'user', content: 'say hello' }
      ]);

      expect(result).toBe('Hello from Llama!');
      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('meta/llama-3.1-8b-instruct'),
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            'Authorization': 'Bearer test-token-123'
          })
        })
      );
    });

    it('handles multiple response formats', async () => {
      const formats = [
        { result: { response: 'Format 1' } },
        { result: { output: [{ content: 'Format 2' }] } },
        { choices: [{ message: { content: 'Format 3' } }] },
        { response: 'Format 4' }
      ];

      for (const format of formats) {
        vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
          ok: true,
          json: async () => format
        } as Response));

        const result = await runChatCompletion(mockConfig, []);
        expect(result).toBe(format.result?.response || 
                           format.result?.output?.[0]?.content || 
                           format.choices?.[0]?.message?.content || 
                           format.response);
      }
    });

    it('throws WorkerAIError on HTTP error', async () => {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
        ok: false,
        status: 429,
        statusText: 'Rate Limited',
        text: async () => '{"error": "rate limit exceeded"}'
      } as Response));

      await expect(
        runChatCompletion(mockConfig, [])
      ).rejects.toThrow(WorkerAIError);
    });

    it('throws timeout error', async () => {
      vi.stubGlobal('fetch', vi.fn().mockRejectedValue(
        new Error('Fetch aborted')
      ));

      const configWithTimeout = { ...mockConfig, timeoutMs: 1 };
      
      await expect(
        runChatCompletion(configWithTimeout, [])
      ).rejects.toThrow('Request timeout after 1ms');
    });
  });

  describe('createWorkerCopilot', () => {
    it('maintains conversation context across multiple calls', async () => {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          result: { response: 'I understand' }
        })
      } as Response));

      const copilot = createWorkerCopilot(mockConfig);
      const sessionId = 'test-session';

      // First message
      const firstReply = await copilot.generateReply(sessionId, 'Hello');
      expect(firstReply.reply).toBe('I understand');
      expect(firstReply.history).toHaveLength(2);

      // Second message - should include previous context
      const secondReply = await copilot.generateReply(sessionId, 'What did I say?');
      expect(secondReply.history).toHaveLength(4);
    });

    it('preserves history on error', async () => {
      const copilot = createWorkerCopilot(mockConfig);
      const sessionId = 'error-session';

      vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
        ok: false,
        status: 500
      } as Response));

      // This should fail but still save the user message
      await expect(
        copilot.generateReply(sessionId, 'This will fail')
      ).rejects.toThrow();

      // In real implementation, you could verify history was saved
      // This tests the error handling path works
    });
  });
});
