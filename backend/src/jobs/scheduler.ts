import cron, { ScheduledTask } from 'node-cron';
import { prisma } from '../config/database';
import { logger } from '../config/logger';
import { createNotification } from '../modules/notifications/notifications.service';
import { processDueTaskReminders } from '../modules/tasks/tasks.service';
import { initializeReminderQueue } from '../queues/reminder.queue';

const scheduledJobs: ScheduledTask[] = [];

export const checkExpiringSubscriptions = async (): Promise<void> => {
  const now = new Date();
  const threeDaysFromNow = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);

  const expiringSubs = await prisma.subscription.findMany({
    where: {
      status: { in: ['trialing', 'active'] },
      planCode: { not: 'free' },
      currentPeriodEnd: { gte: now, lte: threeDaysFromNow },
    },
    include: { organization: true },
  });

  for (const sub of expiringSubs) {
    if (sub.organization?.ownerId) {
      await createNotification({
        organizationId: sub.organizationId,
        userId: sub.organization.ownerId,
        type: 'subscription_expiring',
        title: 'Subscription Renewing / Expiring Soon',
        message: `Your ${sub.planCode.toUpperCase()} subscription period ends on ${sub.currentPeriodEnd.toDateString()}.`,
        link: '/dashboard/billing',
      });
    }
  }
};

export const startBackgroundJobs = async (): Promise<void> => {
  const usingBullMq = await initializeReminderQueue();

  if (!usingBullMq) {
    const reminderJob = cron.schedule('* * * * *', async () => {
      try {
        const count = await processDueTaskReminders();
        if (count > 0) {
          logger.info(`Dispatched ${count} follow-up reminder(s)`);
        }
      } catch (err) {
        logger.error('Error in task reminder cron job', err);
      }
    });
    scheduledJobs.push(reminderJob);
    logger.info('In-process node-cron reminder scheduler started');
  }

  const subscriptionJob = cron.schedule('0 8 * * *', async () => {
    try {
      await checkExpiringSubscriptions();
    } catch (err) {
      logger.error('Error in subscription expiry cron job', err);
    }
  });
  scheduledJobs.push(subscriptionJob);
};

export const stopBackgroundJobs = (): void => {
  for (const job of scheduledJobs) {
    job.stop();
  }
  scheduledJobs.length = 0;
};
