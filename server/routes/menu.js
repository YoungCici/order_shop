import Router from 'koa-router';
import {
  getMenuList,
  getMenuById,
  createMenu,
  updateMenu,
  deleteMenu,
  toggleMenuStatus,
} from '../controllers/menuController.js';
import { authenticate } from '../middleware/auth.js';

const router = new Router({
  prefix: '/api/menus',
});

router.get('/', getMenuList);
router.get('/:id', getMenuById);

router.post('/', authenticate, createMenu);
router.put('/:id', authenticate, updateMenu);
router.delete('/:id', authenticate, deleteMenu);
router.patch('/:id/status', authenticate, toggleMenuStatus);

export default router;
