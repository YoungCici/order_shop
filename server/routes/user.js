import Router from 'koa-router';
import {
  register,
  login,
  getCurrentUser,
  getAllUsers,
  assignUserRoles,
} from '../controllers/userController.js';
import { authenticate } from '../middleware/auth.js';

const router = new Router({
  prefix: '/api/users',
});

router.post('/register', register);
router.post('/login', login);

router.get('/me', authenticate, getCurrentUser);
router.get('/all', authenticate, getAllUsers);

router.put('/:id/roles', authenticate, assignUserRoles);

export default router;
