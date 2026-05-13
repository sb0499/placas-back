import { Router } from 'express';
import { getLocals, createLocal, updateLocal, deleteLocal, getMyLocal, getAvailableLocals } from '../controllers/localController';
import { authenticateToken, requireAdmin } from '../middlewares/authMiddleware';

const router = Router();

router.get('/available', getAvailableLocals);

router.use(authenticateToken);

router.get('/my-local', getMyLocal);

router.get('/', requireAdmin, getLocals);
router.post('/', requireAdmin, createLocal);
router.put('/:id', requireAdmin, updateLocal);
router.delete('/:id', requireAdmin, deleteLocal);

export default router;
