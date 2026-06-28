import { authService } from '../services/auth.service.js';
import { catchAsync } from '../utils/catchAsync.js';
import { z } from 'zod';

const registerSchema = z.object({
  name: z.string().min(1).max(60),
  email: z.string().email(),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const register = catchAsync(async (req, res) => {
  const data = registerSchema.parse(req.body);
  const result = await authService.register(data);
  res.status(201).json({ success: true, data: result });
});

export const login = catchAsync(async (req, res) => {
  const data = loginSchema.parse(req.body);
  const result = await authService.login(data);
  res.json({ success: true, data: result });
});

export const refresh = catchAsync(async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) throw new Error('refreshToken is required');
  const result = await authService.refresh(refreshToken);
  res.json({ success: true, data: result });
});

export const getProfile = catchAsync(async (req, res) => {
  const user = await authService.getProfile(req.user.userId);
  res.json({ success: true, data: user });
});
