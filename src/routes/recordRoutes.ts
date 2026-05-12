import { Router } from 'express';
import { getRecords, createRecord, downloadExcel } from '../controllers/recordController';
import { authenticateToken, requireAdmin } from '../middlewares/authMiddleware';

const router = Router();

router.use(authenticateToken);

router.post('/', createRecord);

router.get('/', requireAdmin, getRecords);
router.get('/export/excel', requireAdmin, downloadExcel);

export default router;
