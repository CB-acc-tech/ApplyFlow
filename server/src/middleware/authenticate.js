import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { AUTH_COOKIE_NAME, verifyToken } from '../utils/generateToken.js';

export async function authenticate(req, _res, next) {
  try {
    const token = req.cookies?.[AUTH_COOKIE_NAME];
    if (!token) {
      return next(new AppError('Authentication required. Please sign in.', 401, 'UNAUTHORIZED'));
    }

    let payload;
    try {
      payload = verifyToken(token);
    } catch (error) {
      const message =
        error?.name === 'TokenExpiredError'
          ? 'Your session has expired. Please sign in again.'
          : 'Invalid authentication token. Please sign in again.';
      return next(new AppError(message, 401, 'UNAUTHORIZED'));
    }

    const user = await User.findById(payload.sub);
    if (!user) {
      return next(new AppError('Account no longer exists. Please sign in.', 401, 'UNAUTHORIZED'));
    }

    req.user = user;
    return next();
  } catch (error) {
    return next(error);
  }
}
