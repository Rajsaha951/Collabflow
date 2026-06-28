import jwt from 'jsonwebtoken';
import { UnauthorizedError } from '../utils/AppError.js';
import { config } from '../config/index.js';

/**
 * authenticate — verifies Bearer JWT on protected routes.
 * Attaches decoded payload to req.user.
 */
export const authenticate = (req, res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    throw new UnauthorizedError('Missing or malformed Authorization header');
  }

  const token = header.slice(7);
  try {
    const payload = jwt.verify(token, config.jwt.secret);
    req.user = payload; // { userId, email, iat, exp }
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') throw new UnauthorizedError('Token expired');
    throw new UnauthorizedError('Invalid token');
  }
};

/**
 * optionalAuth — same as authenticate but does not block unauthenticated requests.
 * Used on routes that support both authenticated and guest access.
 */
export const optionalAuth = (req, res, next) => {
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) {
    try {
      req.user = jwt.verify(header.slice(7), config.jwt.secret);
    } catch {
      // silently ignore — req.user stays undefined
    }
  }
  next();
};
