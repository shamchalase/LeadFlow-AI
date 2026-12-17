import { Queue, Worker } from 'bullmq';
import { logger } from '../config/logger';
import { getRedisClient } from '../config/redis';
import { processDueTaskReminders } from '../modules/tasks/tasks.service';

let reminderQueue: Queue | null = null;
let reminderWorker: Worker | null = null;

export const initializeReminderQueue = async (): Promise<boolean> => {
  const connection = getRedisClient();
  if (!connection) {
    return false;
  }

  try {
    await connection.connect();
    reminderQueue = new Queue('task-reminders', { connection });
    reminderWorker = new Worker(
      'task-reminders',
      async () => {
        await processDueTaskReminders();
      },
      { connection }
    );

    reminderWorker.on('failed', (job, err) => {
      logger.error('Reminder worker job failed', { jobId: job?.id, error: err.message });
    });

    await reminderQueue.add(
      'check-due-reminders',
      {},
      { repeat: { pattern: '* * * * *' }, removeOnComplete: true }
    );

    logger.info('BullMQ reminder queue initialized with Redis');
    return true;
  } catch (error) {
    logger.warn('Could not initialize BullMQ Redis queue, using node-cron fallback', error);
    return false;
  }
};

export const closeReminderQueue = async (): Promise<void> => {
  if (reminderWorker) await reminderWorker.close();
  if (reminderQueue) await reminderQueue.close();
};
