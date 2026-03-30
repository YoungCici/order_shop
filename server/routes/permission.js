import Router from 'koa-router';
import {
  getPermissionList,
  getAllPermissions,
  getPermissionById,
  createPermission,
  updatePermission,
  deletePermission,
} from '../controllers/permissionController.js';
import { authenticate } from '../middleware/auth.js';

const router = new Router({
  prefix: '/api/permissions',
});

router.get('/', authenticate, getPermissionList);
router.get('/all', authenticate, getAllPermissions);
router.get('/:id', authenticate, getPermissionById);
router.post('/', authenticate, createPermission);
router.put('/:id', authenticate, updatePermission);
router.delete('/:id', authenticate, deletePermission);

export default router;
