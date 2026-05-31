import { Router, Request, Response } from 'express';
import * as decisionService from '../services/decision.js';
import { CreateDecisionRequest, SubmitAnswersRequest } from '../types.js';

const router = Router();

router.post('/decision', async (req: Request, res: Response) => {
  try {
    const { query } = req.body as CreateDecisionRequest;
    if (!query || typeof query !== 'string' || query.trim().length === 0) {
      res.status(400).json({ error: 'Query is required' });
      return;
    }
    const result = await decisionService.createDecision(query.trim());
    res.json(result);
  } catch (err: any) {
    console.error('[routes] createDecision error:', err);
    res.status(500).json({ error: err.message || 'Internal server error' });
  }
});

router.post('/answer', async (req: Request, res: Response) => {
  try {
    const { sessionId, answers } = req.body as SubmitAnswersRequest;
    if (!sessionId || !answers || !Array.isArray(answers) || answers.length === 0) {
      res.status(400).json({ error: 'sessionId and answers array are required' });
      return;
    }
    const result = await decisionService.submitAnswers(sessionId, answers);
    res.json(result);
  } catch (err: any) {
    console.error('[routes] submitAnswers error:', err);
    if (err.message === 'Session not found') {
      res.status(404).json({ error: err.message });
      return;
    }
    res.status(500).json({ error: err.message || 'Internal server error' });
  }
});

router.get('/verdict/:sessionId', (req: Request, res: Response) => {
  try {
    const { sessionId } = req.params;
    const result = decisionService.getVerdict(sessionId);
    res.json(result);
  } catch (err: any) {
    console.error('[routes] getVerdict error:', err);
    if (err.message === 'Session not found') {
      res.status(404).json({ error: err.message });
      return;
    }
    if (err.message === 'Verdict not yet generated') {
      res.status(202).json({ error: err.message, status: 'pending' });
      return;
    }
    res.status(500).json({ error: err.message || 'Internal server error' });
  }
});

router.get('/session/:sessionId', (req: Request, res: Response) => {
  try {
    const { sessionId } = req.params;
    const result = decisionService.getSession(sessionId);
    res.json(result);
  } catch (err: any) {
    console.error('[routes] getSession error:', err);
    if (err.message === 'Session not found') {
      res.status(404).json({ error: err.message });
      return;
    }
    res.status(500).json({ error: err.message || 'Internal server error' });
  }
});

router.get('/history', (_req: Request, res: Response) => {
  try {
    const result = decisionService.getHistory();
    res.json(result);
  } catch (err: any) {
    console.error('[routes] getHistory error:', err);
    res.status(500).json({ error: err.message || 'Internal server error' });
  }
});

export default router;
