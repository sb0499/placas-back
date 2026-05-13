import { Router } from 'express';
import { getRecords, createRecord, downloadExcel, getMyRecords, deleteRecord } from '../controllers/recordController';
import { authenticateToken, requireAdmin, requireAdminOrUrba } from '../middlewares/authMiddleware';

const router = Router();

router.use(authenticateToken);

router.post('/', createRecord);

router.get('/', requireAdminOrUrba, getRecords);
router.get('/my-records', getMyRecords);
router.delete('/:id', deleteRecord);
router.get('/export/excel', requireAdminOrUrba, downloadExcel);

export default router;
