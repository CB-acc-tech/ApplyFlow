import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/**
 * Defense-in-depth CSRF protection complementing SameSite=Lax HTTP-only cookies.
 * Rejects state-changing requests whose Origin header does not match an allowed origin.
 */
export function csrfOriginCheck(req, _res, next) {
  if (!STATE_CHANGING_METHODS.has(req.method)) {
    return next();
  }

  const origin = req.get('origin');
  if (!origin) {
    return next();
  }

  const host = req.get('host');
  const sameHostOrigins = host ? [`http://${host}`, `https://${host}`] : [];
  const allowed = new Set([...env.allowedOrigins, ...sameHostOrigins]);

  if (!allowed.has(origin)) {
    return next(new AppError('Request origin is not allowed.', 403, 'FORBIDDEN_ORIGIN'));
  }

  return next();
}
