import { Router } from 'express';
import {
  createCheckoutSession,
  processPayment,
  cancelAndRefundOrder,
  getOrderHistory,
  getOrderById,
} from '../controllers/orderController';

const router = Router();

router.get('/', getOrderHistory);
router.get('/:id', getOrderById);
router.post('/checkout', createCheckoutSession);
router.post('/:id/payment', processPayment);
router.post('/:id/cancel', cancelAndRefundOrder);

export default router;
