import { Router } from 'express';
import {
  assistantChatSchema,
  assistantEscalateSchema,
  handleAssistantChat,
  handleAssistantEscalate,
} from '../controllers/assistantController.js';
import { attachOptionalAuth, requireAuth } from '../middlewares/auth.js';
import { validateBody } from '../middlewares/validate.js';

const router = Router();

router.post('/chat', attachOptionalAuth, validateBody(assistantChatSchema), handleAssistantChat);
router.post('/escalate', requireAuth, validateBody(assistantEscalateSchema), handleAssistantEscalate);

export default router;
