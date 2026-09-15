import { Request, Response, NextFunction } from 'express';

export interface AppError extends Error {
  statusCode?: number;
  status?: string;
  isOperational?: boolean;
}

export function errorHandler(
  err: AppError,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction
): void {
  const statusCode = err.statusCode || 500;
  const message = err.message || 'Internal Server Error';

  // Log full error in non-production
  if (process.env.NODE_ENV !== 'production') {
    console.error(`❌ [${req.method} ${req.path}] ${statusCode}: ${message}`);
    if (err.stack) console.error(err.stack);
  }

  // Handle MongoDB duplicate key error (e.g., duplicate idempotencyKey)
  if ((err as any).code === 11000) {
    res.status(409).json({
      success: false,
      message: 'A request with this idempotency key already exists.',
    });
    return;
  }

  // Handle Mongoose validation errors
  if (err.name === 'ValidationError') {
    res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: Object.values((err as any).errors || {}).map((e: any) => e.message),
    });
    return;
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV !== 'production' && { stack: err.stack }),
  });
}

export function notFound(req: Request, res: Response): void {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}
