import Router from 'koa-router';
import { getDictList, createDict, updateDict, deleteDict } from '../controllers/dictController.js';
import { authenticate } from '../middleware/auth.js';

const router = new Router({ prefix: '/api/dict-entries' });

router.get('/', authenticate, getDictList);
router.post('/', authenticate, createDict);
router.put('/:id', authenticate, updateDict);
router.delete('/:id', authenticate, deleteDict);

export default router;
