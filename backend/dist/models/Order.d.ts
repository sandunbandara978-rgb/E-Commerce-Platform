import mongoose, { Document, Model } from 'mongoose';
export declare const ORDER_STATUSES: readonly ["PENDING_PAYMENT", "PAID", "FAILED", "CANCELLED", "REFUNDED", "TIMED_OUT"];
export type OrderStatus = (typeof ORDER_STATUSES)[number];
export declare const PAYMENT_OUTCOMES: readonly ["SUCCESS", "FAILURE", "TIMEOUT"];
export type PaymentOutcome = (typeof PAYMENT_OUTCOMES)[number];
export interface IOrderItem {
    productId: mongoose.Types.ObjectId;
    name: string;
    quantity: number;
    unitPrice: number;
}
export interface IPaymentDetails {
    transactionRef?: string;
    outcome?: PaymentOutcome;
    paidAt?: Date;
    failureReason?: string;
}
export interface IOrder extends Document {
    _id: mongoose.Types.ObjectId;
    items: IOrderItem[];
    totalAmount: number;
    status: OrderStatus;
    idempotencyKey: string;
    reservedUntil?: Date;
    paymentDetails?: IPaymentDetails;
    createdAt: Date;
    updatedAt: Date;
}
declare const Order: Model<IOrder>;
export default Order;
//# sourceMappingURL=Order.d.ts.map