import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test_access_secret_min_32_characters_long';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_min_32_characters_long';
process.env.ENABLE_REDIS = 'false';
process.env.BILLING_MODE = 'demo';

if (process.env.TEST_DATABASE_URL) {
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
}
