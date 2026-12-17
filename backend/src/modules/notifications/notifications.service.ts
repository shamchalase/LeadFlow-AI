import { NotificationType, Prisma } from '@prisma/client';
import { prisma } from '../../config/database';
import { emitToUser } from '../../sockets/socketRegistry';

export const createNotification = async (input: {
  organizationId: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  link?: string;
  metadata?: Record<string, unknown>;
}) => {
  const notification = await prisma.notification.create({
    data: {
      organizationId: input.organizationId,
      userId: input.userId,
      type: input.type,
      title: input.title,
      message: input.message,
      link: input.link || '',
      metadata: (input.metadata || {}) as Prisma.InputJsonValue,
    },
  });

  emitToUser(input.userId, 'notification:new', notification);
  return notification;
};

export const listUserNotifications = async (
  organizationId: string,
  userId: string,
  limit = 30
) => {
  const [items, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: { organizationId, userId },
      orderBy: { createdAt: 'desc' },
      take: Math.min(100, limit),
    }),
    prisma.notification.count({
      where: { organizationId, userId, isRead: false },
    }),
  ]);

  return { items, unreadCount };
};

export const markNotificationRead = async (
  organizationId: string,
  userId: string,
  notificationId: string
) => {
  const existing = await prisma.notification.findFirst({
    where: { id: notificationId, organizationId, userId },
  });
  if (!existing) return null;

  return prisma.notification.update({
    where: { id: existing.id },
    data: { isRead: true, readAt: new Date() },
  });
};

export const markAllNotificationsRead = async (
  organizationId: string,
  userId: string
) => {
  await prisma.notification.updateMany({
    where: { organizationId, userId, isRead: false },
    data: { isRead: true, readAt: new Date() },
  });
  return { unreadCount: 0 };
};
