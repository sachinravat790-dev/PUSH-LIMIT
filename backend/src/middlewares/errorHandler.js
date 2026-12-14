import { env } from '../config/env.js';

export class AppError extends Error {
  constructor(statusCode, message, code = 'APP_ERROR') {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function notFoundHandler(_req, res) {
  res.status(404).json({
    success: false,
    error: 'Route not found',
  });
}

/**
 * Global error handler that never leaks stack traces or DB internals in production.
 */
export function errorHandler(err, _req, res, _next) {
  if (err?.message === 'Origin not allowed by CORS policy') {
    return res.status(403).json({ success: false, error: 'CORS access denied' });
  }

  if (err?.name === 'MulterError') {
    const msg =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Uploaded file exceeds the 3 MB size limit'
        : 'File upload failed';
    return res.status(400).json({ success: false, error: msg });
  }

  if (err?.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      error: 'Validation failed',
    });
  }

  if (err?.code === 11000) {
    return res.status(409).json({
      success: false,
      error: 'Resource already exists',
    });
  }

  const statusCode = err instanceof AppError ? err.statusCode : 500;
  const message =
    err instanceof AppError
      ? err.message
      : env.NODE_ENV === 'production'
        ? 'Internal server error'
        : err.message || 'Internal server error';

  return res.status(statusCode).json({
    success: false,
    error: message,
  });
}
