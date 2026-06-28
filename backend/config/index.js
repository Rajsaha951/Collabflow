import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV:              z.enum(['development', 'production', 'test']).default('development'),
  PORT:                  z.string().transform(Number).default('5000'),
  MONGODB_URI:           z.string().min(1, 'MongoDB URI is required'),
  GEMINI_API_KEY:        z.string().min(1, 'Gemini API key is required'),
  JWT_SECRET:            z.string().min(32, 'JWT_SECRET must be ≥32 chars'),
  JWT_REFRESH_SECRET:    z.string().min(32, 'JWT_REFRESH_SECRET must be ≥32 chars'),
  JWT_ACCESS_EXPIRY:     z.string().default('15m'),
  JWT_REFRESH_EXPIRY:    z.string().default('7d'),
  RATE_LIMIT_WINDOW_MS:  z.string().transform(Number).default('900000'),
  RATE_LIMIT_MAX:        z.string().transform(Number).default('100'),
  CORS_ORIGIN:           z.string().default('http://localhost:5173'),
  LOG_LEVEL:             z.enum(['error','warn','info','debug']).default('info'),
});

const env = envSchema.parse(process.env);

export const config = {
  env:          env.NODE_ENV,
  port:         env.PORT,
  isProduction: env.NODE_ENV === 'production',
  isDevelopment:env.NODE_ENV === 'development',
  database:     { uri: env.MONGODB_URI },
  gemini:       { apiKey: env.GEMINI_API_KEY },
  jwt: {
    secret:       env.JWT_SECRET,
    refreshSecret:env.JWT_REFRESH_SECRET,
    accessExpiry: env.JWT_ACCESS_EXPIRY,
    refreshExpiry:env.JWT_REFRESH_EXPIRY,
  },
  rateLimit: { windowMs: env.RATE_LIMIT_WINDOW_MS, max: env.RATE_LIMIT_MAX },
  cors:      { origin: env.CORS_ORIGIN },
  logging:   { level: env.LOG_LEVEL },
};
