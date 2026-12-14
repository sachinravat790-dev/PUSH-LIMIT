import { AppError } from '../middlewares/errorHandler.js';

/**
 * Validates req.body (or specified request property) with a Zod schema.
 * Strips unknown fields to block mass-assignment attacks.
 */
export function validateBody(schema) {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const firstIssue = result.error.issues[0];
      const msg = firstIssue
        ? `${firstIssue.path.join('.') || 'input'}: ${firstIssue.message}`
        : 'Invalid request payload';
      return next(new AppError(400, msg, 'VALIDATION_ERROR'));
    }
    req.body = result.data;
    return next();
  };
}
