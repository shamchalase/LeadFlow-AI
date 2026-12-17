import IORedis from 'ioredis';
import { env } from './env';
import { logger } from './logger';

let redisClient: IORedis | null = null;

export const getRedisClient = (): IORedis | null => {
  if (!env.enableRedis || env.isTest) {
    return null;
  }

  if (!redisClient) {
    redisClient = new IORedis(env.redisUrl, {
      maxRetriesPerRequest: null,
      lazyConnect: true,
    });

    redisClient.on('error', (err) => {
      logger.warn('Redis connection error, background jobs falling back to in-process scheduler', {
        error: err.message,
      });
    });

    redisClient.on('connect', () => {
      logger.info('Connected to Redis');
    });
  }

  return redisClient;
};

export const closeRedisClient = async (): Promise<void> => {
  if (redisClient) {
    await redisClient.quit();
    redisClient = null;
  }
};
