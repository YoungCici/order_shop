import Router from 'koa-router';
import {
  getRoleList,
  getAllRoles,
  getRoleById,
  createRole,
  updateRole,
  deleteRole,
} from '../controllers/roleController.js';
import { authenticate } from '../middleware/auth.js';

const router = new Router({
  prefix: '/api/roles',
});

router.get('/', authenticate, getRoleList);
router.get('/all', authenticate, getAllRoles);
router.get('/:id', authenticate, getRoleById);
router.post('/', authenticate, createRole);
router.put('/:id', authenticate, updateRole);
router.delete('/:id', authenticate, deleteRole);

export default router;
