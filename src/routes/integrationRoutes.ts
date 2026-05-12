import { Router } from 'express';
import { getRecordsForIntegration } from '../controllers/integrationController';
import { requireApiKey } from '../middlewares/apiKeyMiddleware';

const router = Router();

router.use(requireApiKey);

router.get('/urbapark/records', getRecordsForIntegration);

export default router;
