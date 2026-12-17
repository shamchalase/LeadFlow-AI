import http from 'http';
import { createApp } from './app';
import { connectDatabase, disconnectDatabase } from './config/database';
import { env } from './config/env';
import { logger } from './config/logger';
import { closeRedisClient } from './config/redis';
import { startBackgroundJobs, stopBackgroundJobs } from './jobs/scheduler';
import { ensureDefaultPlans } from './modules/subscriptions/plan.seed';
import { closeReminderQueue } from './queues/reminder.queue';
import { initializeSocketServer } from './sockets';

const bootstrap = async () => {
  await connectDatabase();
  await ensureDefaultPlans();

  const app = createApp();
  const httpServer = http.createServer(app);
  initializeSocketServer(httpServer);

  await startBackgroundJobs();

  httpServer.listen(env.port, () => {
    logger.info(`LeadFlow AI backend running on http://localhost:${env.port}`);
    logger.info(`Swagger API docs available at http://localhost:${env.port}/api-docs`);
  });

  const shutdown = async (signal: string) => {
    logger.info(`Received ${signal}, shutting down gracefully...`);
    stopBackgroundJobs();
    await closeReminderQueue();
    await closeRedisClient();
    httpServer.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
};

bootstrap().catch((err) => {
  logger.error('Failed to start LeadFlow AI backend', err);
  process.exit(1);
});
