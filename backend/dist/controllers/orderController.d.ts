import { Request, Response, NextFunction } from 'express';
export declare function createCheckoutSession(req: Request, res: Response, next: NextFunction): Promise<void>;
export declare function processPayment(req: Request, res: Response, next: NextFunction): Promise<void>;
export declare function cancelAndRefundOrder(req: Request, res: Response, next: NextFunction): Promise<void>;
export declare function getOrderHistory(req: Request, res: Response, next: NextFunction): Promise<void>;
export declare function getOrderById(req: Request, res: Response, next: NextFunction): Promise<void>;
//# sourceMappingURL=orderController.d.ts.map