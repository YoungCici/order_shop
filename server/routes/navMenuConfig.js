import Router from 'koa-router';
import {
  getNavMenuConfigList,
  getNavMenuConfigAll,
  getNavMenuConfigTree,
  getNavMenuConfigTreePublic,
  getNavMenuConfigById,
  createNavMenuConfig,
  updateNavMenuConfig,
  deleteNavMenuConfig,
} from '../controllers/navMenuConfigController.js';
import { authenticate } from '../middleware/auth.js';

const router = new Router({
  prefix: '/api/nav-menu-configs',
});

router.get('/public-tree', getNavMenuConfigTreePublic);
router.get('/tree', authenticate, getNavMenuConfigTree);
router.get('/all', authenticate, getNavMenuConfigAll);
router.get('/', authenticate, getNavMenuConfigList);
router.get('/:id', authenticate, getNavMenuConfigById);
router.post('/', authenticate, createNavMenuConfig);
router.put('/:id', authenticate, updateNavMenuConfig);
router.delete('/:id', authenticate, deleteNavMenuConfig);

export default router;
