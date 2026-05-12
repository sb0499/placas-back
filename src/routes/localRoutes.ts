import { Router } from 'express';
import { getLocals, createLocal, updateLocal, deleteLocal, getMyLocal } from '../controllers/localController';
import { authenticateToken, requireAdmin } from '../middlewares/authMiddleware';

const router = Router();

router.use(authenticateToken);

router.get('/my-local', getMyLocal);

router.get('/', requireAdmin, getLocals);
router.post('/', requireAdmin, createLocal);
router.put('/:id', requireAdmin, updateLocal);
router.delete('/:id', requireAdmin, deleteLocal);

export default router;
