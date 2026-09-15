"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const orderController_1 = require("../controllers/orderController");
const router = (0, express_1.Router)();
router.get('/', orderController_1.getOrderHistory);
router.get('/:id', orderController_1.getOrderById);
router.post('/checkout', orderController_1.createCheckoutSession);
router.post('/:id/payment', orderController_1.processPayment);
router.post('/:id/cancel', orderController_1.cancelAndRefundOrder);
exports.default = router;
//# sourceMappingURL=orders.js.map