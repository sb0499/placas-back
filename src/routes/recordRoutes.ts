import { Router } from 'express';
import { getRecords, createRecord, downloadExcel } from '../controllers/recordController';
import { authenticateToken, requireAdmin, requireAdminOrUrba } from '../middlewares/authMiddleware';

const router = Router();

router.use(authenticateToken);

router.post('/', createRecord);

router.get('/', requireAdminOrUrba, getRecords);
router.get('/export/excel', requireAdminOrUrba, downloadExcel);

export default router;
