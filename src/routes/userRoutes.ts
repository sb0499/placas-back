import { Router } from 'express';
import { getUsers, createUser, deleteUser } from '../controllers/userController';
import { authenticateToken, requireSuperadmin } from '../middlewares/authMiddleware';

const router = Router();

router.use(authenticateToken, requireSuperadmin);

router.get('/', getUsers);
router.post('/', createUser);
router.delete('/:id', deleteUser);

export default router;
