"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.errorHandler = errorHandler;
exports.notFound = notFound;
function errorHandler(err, req, res, 
// eslint-disable-next-line @typescript-eslint/no-unused-vars
_next) {
    const statusCode = err.statusCode || 500;
    const message = err.message || 'Internal Server Error';
    // Log full error in non-production
    if (process.env.NODE_ENV !== 'production') {
        console.error(`❌ [${req.method} ${req.path}] ${statusCode}: ${message}`);
        if (err.stack)
            console.error(err.stack);
    }
    // Handle MongoDB duplicate key error (e.g., duplicate idempotencyKey)
    if (err.code === 11000) {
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
            errors: Object.values(err.errors || {}).map((e) => e.message),
        });
        return;
    }
    res.status(statusCode).json({
        success: false,
        message,
        ...(process.env.NODE_ENV !== 'production' && { stack: err.stack }),
    });
}
function notFound(req, res) {
    res.status(404).json({
        success: false,
        message: `Route not found: ${req.method} ${req.originalUrl}`,
    });
}
//# sourceMappingURL=errorHandler.js.map