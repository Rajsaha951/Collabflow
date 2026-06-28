import { aiService } from '../services/ai.service.js';
import { catchAsync } from '../utils/catchAsync.js';
import { aiCompleteSchema, aiSummarizeSchema, aiDiagramSchema, aiImproveSchema } from '../middleware/validation.middleware.js';

export const completeText = catchAsync(async (req, res) => {
  const { prompt, context, history } = aiCompleteSchema.parse(req.body);
  const result = await aiService.completeText(prompt, context, history);
  res.json({ success: true, data: { result } });
});

export const summarizeText = catchAsync(async (req, res) => {
  const { text } = aiSummarizeSchema.parse(req.body);
  const summary = await aiService.summarizeText(text);
  res.json({ success: true, data: { summary } });
});

export const textToDiagram = catchAsync(async (req, res) => {
  const { text } = aiDiagramSchema.parse(req.body);
  const diagram = await aiService.textToDiagram(text);
  res.json({ success: true, data: { diagram } });
});

export const improveWriting = catchAsync(async (req, res) => {
  const { text, tone } = aiImproveSchema.parse(req.body);
  const improved = await aiService.improveWriting(text, tone);
  res.json({ success: true, data: { improved } });
});
