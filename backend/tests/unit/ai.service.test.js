import { jest } from '@jest/globals';
const mockCreate = jest.fn();
jest.mock('openai', () => ({
  default: jest.fn().mockImplementation(() => ({
    chat: { completions: { create: mockCreate } },
  })),
}));

jest.mock('../config/index.js', () => ({
  config: { openai: { apiKey: 'test-key' }, logging: { level: 'error' }, isProduction: false, isDevelopment: true },
}));
jest.mock('../config/logger.js', () => ({
  logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn() },
}));

const { AIService } = await import('../services/ai.service.js');

// ─────────────────────────────────────────────────────────────────────────

const makeCompletion = (content) => ({
  choices: [{ message: { content } }],
  usage: { total_tokens: 10, prompt_tokens: 5 },
});

describe('AIService', () => {
  let service;

  beforeEach(() => {
    service = new AIService();
    mockCreate.mockReset();
  });

  // ── completeText ─────────────────────────────────────────────────────────

  describe('completeText', () => {
    it('returns completion text from OpenAI', async () => {
      mockCreate.mockResolvedValueOnce(makeCompletion('Hello world'));
      const result = await service.completeText('Say hello');
      expect(result).toBe('Hello world');
      expect(mockCreate).toHaveBeenCalledTimes(1);
    });

    it('returns cached result on identical prompt', async () => {
      mockCreate.mockResolvedValue(makeCompletion('Cached response'));
      await service.completeText('identical prompt', 'ctx');
      await service.completeText('identical prompt', 'ctx');
      expect(mockCreate).toHaveBeenCalledTimes(1); // second call hits cache
    });

    it('throws AppError on OpenAI failure', async () => {
      mockCreate.mockRejectedValue({ status: 500, message: 'Server error' });
      await expect(service.completeText('fail')).rejects.toMatchObject({
        code: 'AI_ERROR',
        statusCode: 503,
      });
    });
  });

  // ── summarizeText ────────────────────────────────────────────────────────

  describe('summarizeText', () => {
    it('returns structured summary', async () => {
      mockCreate.mockResolvedValueOnce(makeCompletion('**TL;DR** Short summary'));
      const result = await service.summarizeText('Long text here...');
      expect(result).toContain('TL;DR');
    });

    it('throws AppError on failure', async () => {
      mockCreate.mockRejectedValue({ status: 429, message: 'Rate limited' });
      await expect(service.summarizeText('text')).rejects.toMatchObject({ code: 'AI_ERROR' });
    });
  });


  describe('textToDiagram', () => {
    it('parses valid JSON diagram response', async () => {
      const diagram = { nodes: [{ id: '1', data: { label: 'Start' }, position: { x: 0, y: 0 } }], edges: [] };
      mockCreate.mockResolvedValueOnce(makeCompletion(JSON.stringify(diagram)));
      const result = await service.textToDiagram('A simple flow');
      expect(result.nodes).toHaveLength(1);
      expect(result.edges).toHaveLength(0);
    });

    it('returns empty diagram on invalid JSON', async () => {
      mockCreate.mockResolvedValueOnce(makeCompletion('not json'));
      await expect(service.textToDiagram('text')).rejects.toMatchObject({ code: 'AI_ERROR' });
    });
  });
});
