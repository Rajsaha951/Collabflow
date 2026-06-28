import { AppError } from '../utils/AppError.js';
import { ZodError } from 'zod';
import { logger } from '../config/logger.js';
import { config } from '../config/index.js';

export const errorHandler = (err, req, res, next) => {
  logger.error({ message: err.message, stack: err.stack, url: req.url, method: req.method, ip: req.ip });

  // Zod validation errors — return 400 with a readable message
  if (err instanceof ZodError) {
    const message = err.errors.map(e => `${e.path.join('.')}: ${e.message}`).join(', ');
    return res.status(400).json({ success: false, message, code: 'VALIDATION_ERROR' });
  }

  // Mongoose duplicate key (e.g. email already registered)
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    return res.status(409).json({ success: false, message: `${field} already in use`, code: 'DUPLICATE_KEY' });
  }

  // Mongoose cast error (invalid ObjectId)
  if (err.name === 'CastError') {
    return res.status(400).json({ success: false, message: `Invalid value for ${err.path}`, code: 'INVALID_ID' });
  }

  let statusCode = 500;
  let message = 'Internal server error';
  let code;

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
    code = err.code;
  }

  const response = { success: false, message, code };
  if (config.isDevelopment) response.stack = err.stack;

  res.status(statusCode).json(response);
};
