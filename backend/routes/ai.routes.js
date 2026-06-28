import { Router } from 'express';
import { completeText, summarizeText, textToDiagram, improveWriting } from '../controllers/ai.controller.js';
import { aiLimiter } from '../middleware/rateLimit.middleware.js';

const router = Router();

router.use(aiLimiter);
router.post('/complete', completeText);
router.post('/summarize', summarizeText);
router.post('/suggest-diagram', textToDiagram);
router.post('/improve', improveWriting);

export default router;
