import { Request, Response } from 'express';
import { ApiError } from '../../utils/ApiError';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/ApiResponse';
import * as notificationsService from './notifications.service';

export const listNotifications = asyncHandler(async (req: Request, res: Response) => {
  const result = await notificationsService.listUserNotifications(
    req.auth!.organizationId,
    req.auth!.userId,
    Number(req.query.limit || 30)
  );
  return sendSuccess(res, 200, 'Notifications fetched', result);
});

export const markAsRead = asyncHandler(async (req: Request, res: Response) => {
  const notification = await notificationsService.markNotificationRead(
    req.auth!.organizationId,
    req.auth!.userId,
    req.params.id
  );
  if (!notification) {
    throw new ApiError(404, 'Notification not found');
  }
  return sendSuccess(res, 200, 'Notification marked as read', notification);
});

export const markAllAsRead = asyncHandler(async (req: Request, res: Response) => {
  const result = await notificationsService.markAllNotificationsRead(
    req.auth!.organizationId,
    req.auth!.userId
  );
  return sendSuccess(res, 200, 'All notifications marked as read', result);
});
