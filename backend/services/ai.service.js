import { GoogleGenAI } from '@google/genai';
import { config } from '../config/index.js';
import { logger } from '../config/logger.js';
import { AppError } from '../utils/AppError.js';
import { aiRequestTotal, aiRequestDuration } from '../middleware/metrics.middleware.js';

const ai = new GoogleGenAI({ apiKey: config.gemini.apiKey });

const cache = new Map();
const CACHE_TTL = 60_000;

function cacheGet(key) {
  const e = cache.get(key);
  if (!e) return null;
  if (Date.now() > e.exp) { cache.delete(key); return null; }
  return e.val;
}

function cachePut(key, val) {
  if (cache.size > 200) cache.delete(cache.keys().next().value);
  cache.set(key, { val, exp: Date.now() + CACHE_TTL });
}

// General text generation (no JSON enforcement)
async function callGemini(prompt, type, opts = {}) {
  const end = aiRequestDuration.startTimer({ type });
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        temperature:     opts.temperature ?? 0.7,
        maxOutputTokens: opts.maxTokens   ?? 1024,
      },
    });
    const text = response.text.trim();
    aiRequestTotal.inc({ type, status: 'success' });
    end();
    return text;
  } catch (err) {
    aiRequestTotal.inc({ type, status: 'error' });
    end();
    logger.error(`[AI] ${type} error:`, err.message);
    throw new AppError(`AI ${type} failed. Please try again.`, 503, 'AI_ERROR');
  }
}

// JSON-enforced generation using responseMimeType — guarantees parseable output
async function callGeminiJSON(prompt, type, opts = {}) {
  const end = aiRequestDuration.startTimer({ type });
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        temperature:      opts.temperature ?? 0.2,
        maxOutputTokens:  opts.maxTokens   ?? 1500,
        responseMimeType: 'application/json', // forces Gemini to return valid JSON
      },
    });
    const text = response.text.trim();
    aiRequestTotal.inc({ type, status: 'success' });
    end();
    return text;
  } catch (err) {
    aiRequestTotal.inc({ type, status: 'error' });
    end();
    logger.error(`[AI] ${type} error:`, err.message);
    throw new AppError(`AI ${type} failed. Please try again.`, 503, 'AI_ERROR');
  }
}

export class AIService {
  async completeText(prompt, context = '', history = []) {
    const cacheKey = `complete:${prompt.slice(0, 80)}:${context.slice(0, 40)}`;
    const hit = cacheGet(cacheKey);
    if (hit) return hit;

    const historyText = history.slice(-4)
      .map(m => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`)
      .join('\n');

    const fullPrompt = [
      'You are an AI assistant embedded in CollabFlow, a real-time collaborative document editor.',
      'Be concise, helpful, and match the user\'s tone.',
      context ? `\nDocument context (excerpt):\n"""\n${context.slice(0, 600)}\n"""` : '',
      historyText ? `\nConversation so far:\n${historyText}` : '',
      `\nUser: ${prompt}`,
      'Assistant:',
    ].filter(Boolean).join('\n');

    const result = await callGemini(fullPrompt, 'complete', { temperature: 0.7, maxTokens: 600 });
    cachePut(cacheKey, result);
    return result;
  }

  async summarizeText(text) {
    const cacheKey = `sum:${text.slice(0, 120)}`;
    const hit = cacheGet(cacheKey);
    if (hit) return hit;

    const prompt = [
      'Summarize the following text. Use markdown formatting.',
      'Structure your response exactly as:',
      '**TL;DR** — one clear sentence.',
      '**Key Points** — 3 to 5 bullet points.',
      '**Action Items** — list any implied tasks, or skip this section if there are none.',
      '',
      `Text to summarize:\n${text}`,
    ].join('\n');

    const result = await callGemini(prompt, 'summarize', { temperature: 0.3, maxTokens: 400 });
    cachePut(cacheKey, result);
    return result;
  }

  async textToDiagram(text) {
    // Use JSON mode so Gemini is forced to return valid JSON — no markdown fences,
    // no prose, no "here is your diagram:" preamble. This is the reliable way.
    const prompt = [
      'You are a diagram generator. Convert the description below into a React Flow diagram.',
      '',
      'Return a JSON object with exactly two keys: "nodes" and "edges".',
      '',
      'Node shape: { "id": "1", "data": { "label": "Short Label" }, "position": { "x": 100, "y": 100 }, "type": "default" }',
      'Edge shape: { "id": "e1-2", "source": "1", "target": "2", "animated": true }',
      '',
      'Rules:',
      '- 3 to 8 nodes',
      '- Node labels: max 4 words',
      '- Space nodes 220px apart horizontally, 160px vertically',
      '- Connect nodes in a logical flow',
      '- Edge ids must be unique (e.g. e1-2, e2-3)',
      '',
      `Description: ${text}`,
    ].join('\n');

    const raw = await callGeminiJSON(prompt, 'diagram', { temperature: 0.2, maxTokens: 1500 });

    try {
      // responseMimeType guarantees valid JSON but strip fences just in case
      const clean = raw.replace(/```json|```/g, '').trim();
      const parsed = JSON.parse(clean);
      return { nodes: parsed.nodes || [], edges: parsed.edges || [] };
    } catch (e) {
      logger.error('[AI] Diagram JSON parse failed, raw:', raw.slice(0, 300));
      throw new AppError('Diagram generation returned invalid JSON. Try rephrasing.', 503, 'AI_ERROR');
    }
  }

  async improveWriting(text, tone = 'professional') {
    const prompt = [
      `Rewrite the following text to be clearer and more ${tone}.`,
      'Fix grammar, improve flow, and keep the meaning intact.',
      'Return ONLY the improved text — no explanations.',
      '',
      `Original:\n${text}`,
    ].join('\n');

    return callGemini(prompt, 'improve', { temperature: 0.4, maxTokens: 800 });
  }
}

export const aiService = new AIService();