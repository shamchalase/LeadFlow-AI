import { Request, Response } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/ApiResponse';
import * as chatService from './chat.service';

export const createConversationSchema = z.object({
  body: z.object({
    type: z.enum(['direct', 'group']).default('direct'),
    name: z.string().trim().max(100).optional(),
    participantIds: z.array(z.string().trim().min(1)).min(1),
  }),
});

export const sendMessageSchema = z.object({
  params: z.object({ id: z.string().trim().min(1) }),
  body: z.object({
    content: z.string().trim().min(1, 'Message cannot be empty').max(4000),
  }),
});

export const listConversations = asyncHandler(async (req: Request, res: Response) => {
  const conversations = await chatService.listConversations(req.auth!);
  return sendSuccess(res, 200, 'Conversations fetched', conversations);
});

export const createConversation = asyncHandler(async (req: Request, res: Response) => {
  const conversation = await chatService.createOrGetConversation(req.auth!, req.body);
  return sendSuccess(res, 201, 'Conversation ready', conversation);
});

export const listMessages = asyncHandler(async (req: Request, res: Response) => {
  const messages = await chatService.getConversationMessages(
    req.auth!,
    req.params.id,
    Number(req.query.limit || 100)
  );
  return sendSuccess(res, 200, 'Messages fetched', messages);
});

export const sendMessage = asyncHandler(async (req: Request, res: Response) => {
  const message = await chatService.sendMessage(
    req.auth!,
    req.params.id,
    req.body.content
  );
  return sendSuccess(res, 201, 'Message sent', message);
});

export const markRead = asyncHandler(async (req: Request, res: Response) => {
  const result = await chatService.markConversationAsRead(req.auth!, req.params.id);
  return sendSuccess(res, 200, 'Conversation marked as read', result);
});
