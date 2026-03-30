import Router from 'koa-router';
import { uploadImage } from '../controllers/uploadController.js';
import { upload } from '../utils/upload.js';
import { authenticate } from '../middleware/auth.js';

const router = new Router({
  prefix: '/api/upload',
});

router.post('/image', authenticate, upload.single('file'), uploadImage);

export default router;
