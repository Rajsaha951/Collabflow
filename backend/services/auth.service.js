import jwt from 'jsonwebtoken';
import { userRepository } from '../repositories/user.repository.js';
import { config } from '../config/index.js';
import { AppError, UnauthorizedError } from '../utils/AppError.js';
import { logger } from '../config/logger.js';

const sign = (payload, secret, expiresIn) =>
  jwt.sign(payload, secret, { expiresIn });

export class AuthService {
  async register({ name, email, password }) {
    const exists = await userRepository.existsByEmail(email);
    if (exists) throw new AppError('Email already registered', 409, 'EMAIL_TAKEN');

    const user = await userRepository.create({ name, email, password });
    logger.info(`New user registered: ${email}`);
    return { user: this._safe(user), ...this._tokens(user) };
  }

  async login({ email, password }) {
    const user = await userRepository.findByEmailWithPassword(email);
    if (!user) throw new UnauthorizedError('Invalid email or password');

    const valid = await user.comparePassword(password);
    if (!valid) throw new UnauthorizedError('Invalid email or password');

    logger.info(`User logged in: ${email}`);
    return { user: this._safe(user.toObject()), ...this._tokens(user) };
  }

  async refresh(refreshToken) {
    let payload;
    try {
      payload = jwt.verify(refreshToken, config.jwt.refreshSecret);
    } catch {
      throw new UnauthorizedError('Invalid or expired refresh token');
    }

    const user = await userRepository.findById(payload.userId);
    if (!user) throw new UnauthorizedError('User not found');

    const accessToken = sign(
      { userId: user._id.toString(), email: user.email },
      config.jwt.secret,
      config.jwt.accessExpiry
    );
    return { accessToken };
  }

  async getProfile(userId) {
    const user = await userRepository.findById(userId);
    if (!user) throw new AppError('User not found', 404, 'NOT_FOUND');
    return user;
  }

  _tokens(user) {
    const payload = { userId: user._id.toString(), email: user.email };
    return {
      accessToken:  sign(payload, config.jwt.secret, config.jwt.accessExpiry),
      refreshToken: sign({ userId: user._id.toString() }, config.jwt.refreshSecret, config.jwt.refreshExpiry),
    };
  }

  _safe(user) {
    const { password, ...safe } = user;
    return safe;
  }
}

export const authService = new AuthService();
