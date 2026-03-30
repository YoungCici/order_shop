import Router from 'koa-router';
import {
  createOrder,
  getOrderList,
  getOrderById,
  cancelOrder,
  completeOrder,
  updateOrderStatus,
  updateOrder,
  updateOrderItem,
  deleteOrderItem,
  getAllOrders,
  deleteOrdersBatch,
} from '../controllers/orderController.js';
import { authenticate } from '../middleware/auth.js';

const router = new Router({
  prefix: '/api/orders',
});

router.get('/admin/all', authenticate, getAllOrders);
router.post('/admin/batch-delete', authenticate, deleteOrdersBatch);
router.post('/', authenticate, createOrder);
router.get('/', authenticate, getOrderList);
router.put('/:id/status', authenticate, updateOrderStatus);
router.get('/:id', authenticate, getOrderById);
router.put('/:id', authenticate, updateOrder);
router.put('/:id/cancel', authenticate, cancelOrder);
router.put('/:id/complete', authenticate, completeOrder);
router.put('/:id/items/:itemIndex', authenticate, updateOrderItem);
router.delete('/:id/items/:itemIndex', authenticate, deleteOrderItem);

export default router;
