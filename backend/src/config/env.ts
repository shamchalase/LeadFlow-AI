import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const parseBoolean = (value: string | undefined, defaultValue: boolean): boolean => {
  if (value === undefined) return defaultValue;
  return value.toLowerCase() === 'true';
};

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  isTest: process.env.NODE_ENV === 'test',
  port: Number(process.env.PORT || 5000),
  appUrl: process.env.APP_URL || 'http://localhost:5000',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',

  databaseUrl:
    process.env.DATABASE_URL ||
    'postgresql://postgres:postgres@localhost:5432/leadflow_ai?schema=public',
  redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',
  enableRedis: parseBoolean(process.env.ENABLE_REDIS, false),

  jwtAccessSecret:
    process.env.JWT_ACCESS_SECRET || 'dev_access_secret_change_me_min_32_characters',
  jwtRefreshSecret:
    process.env.JWT_REFRESH_SECRET || 'dev_refresh_secret_change_me_min_32_characters',
  jwtAccessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
  jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',

  cookieSecure: parseBoolean(process.env.COOKIE_SECURE, false),
  cookieSameSite: (process.env.COOKIE_SAME_SITE as 'lax' | 'strict' | 'none') || 'lax',

  ollamaBaseUrl: process.env.OLLAMA_BASE_URL || 'http://localhost:11434',
  ollamaDefaultModel: process.env.OLLAMA_DEFAULT_MODEL || 'qwen2.5:7b',
  ollamaTimeoutMs: Number(process.env.OLLAMA_TIMEOUT_MS || 25000),

  smtpHost: process.env.SMTP_HOST || 'localhost',
  smtpPort: Number(process.env.SMTP_PORT || 1025),
  smtpSecure: parseBoolean(process.env.SMTP_SECURE, false),
  smtpUser: process.env.SMTP_USER || '',
  smtpPass: process.env.SMTP_PASS || '',
  smtpFromName: process.env.SMTP_FROM_NAME || 'LeadFlow AI',
  smtpFromEmail: process.env.SMTP_FROM_EMAIL || 'noreply@leadflow.local',

  whatsappMode: (process.env.WHATSAPP_MODE as 'mock' | 'meta') || 'mock',
  whatsappApiUrl: process.env.WHATSAPP_API_URL || 'https://graph.facebook.com/v20.0',
  whatsappAccessToken: process.env.WHATSAPP_ACCESS_TOKEN || '',
  whatsappPhoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID || '',
  whatsappVerifyToken: process.env.WHATSAPP_VERIFY_TOKEN || 'leadflow_whatsapp_verify_token',
  whatsappAppSecret: process.env.WHATSAPP_APP_SECRET || '',

  billingMode: (process.env.BILLING_MODE as 'demo' | 'live') || 'demo',
  stripeSecretKey: process.env.STRIPE_SECRET_KEY || '',
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET || '',
  razorpayKeyId: process.env.RAZORPAY_KEY_ID || '',
  razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET || '',
  razorpayWebhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || '',

  uploadDir: process.env.UPLOAD_DIR || 'uploads',
  maxUploadSizeMb: Number(process.env.MAX_UPLOAD_SIZE_MB || 5),
} as const;
