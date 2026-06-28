import { z } from 'zod';
import { ValidationError } from '../utils/AppError.js';

export const validate = (schema) => (req, res, next) => {
  try {
    schema.parse(req.body);
    next();
  } catch (error) {
    if (error instanceof z.ZodError) {
      const message = error.errors.map(e => `${e.path.join('.')}: ${e.message}`).join(', ');
      next(new ValidationError(message));
    } else {
      next(error);
    }
  }
};

// ─── Project schemas ──────────────────────────────────────────────────────

export const createProjectSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  owner: z.string().min(1, 'Owner is required'),
  content: z.string().optional().default(''),
  diagram: z.object({
    nodes: z.array(z.any()).optional().default([]),
    edges: z.array(z.any()).optional().default([]),
  }).optional().default({}),
});

export const updateProjectSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  content: z.string().optional(),
  diagram: z.object({
    nodes: z.array(z.any()),
    edges: z.array(z.any()),
  }).optional(),
  userId: z.string().optional(), // passed from client when no auth middleware
});

// ─── AI schemas ───────────────────────────────────────────────────────────

const historyMessageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string(),
});

export const aiCompleteSchema = z.object({
  prompt: z.string().min(1, 'Prompt is required'),
  context: z.string().max(2000).optional().default(''),
  history: z.array(historyMessageSchema).max(20).optional().default([]),
});

export const aiSummarizeSchema = z.object({
  text: z.string().min(10, 'Text must be at least 10 characters'),
});

export const aiDiagramSchema = z.object({
  text: z.string().min(1, 'Description is required'),
});

export const aiImproveSchema = z.object({
  text: z.string().min(1, 'Text is required'),
  tone: z.enum(['professional', 'casual', 'academic', 'concise']).optional().default('professional'),
});
