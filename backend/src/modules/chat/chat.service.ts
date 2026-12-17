import { prisma } from '../../config/database';
import { emitToUser } from '../../sockets/socketRegistry';
import { AuthContext } from '../../types/common';
import { ApiError } from '../../utils/ApiError';
import { createNotification } from '../notifications/notifications.service';

const participantInclude = {
  participants: {
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          avatarUrl: true,
          isOnline: true,
          lastSeenAt: true,
        },
      },
    },
  },
};

const formatConversation = (
  conv: {
    id: string;
    organizationId: string;
    type: string;
    name: string;
    createdById: string;
    lastMessageText: string;
    lastMessageAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
    participants: Array<{
      user: {
        id: string;
        name: string;
        email: string;
        role: string;
        avatarUrl: string;
        isOnline: boolean;
        lastSeenAt: Date | null;
      };
    }>;
  },
  unreadCount = 0
) => ({
  id: conv.id,
  organizationId: conv.organizationId,
  type: conv.type,
  name: conv.name,
  createdById: conv.createdById,
  lastMessageText: conv.lastMessageText,
  lastMessageAt: conv.lastMessageAt,
  createdAt: conv.createdAt,
  updatedAt: conv.updatedAt,
  participants: conv.participants.map((p) => p.user),
  unreadCount,
});

export const listConversations = async (auth: AuthContext) => {
  const conversations = await prisma.conversation.findMany({
    where: {
      organizationId: auth.organizationId,
      participants: { some: { userId: auth.userId } },
    },
    include: participantInclude,
    orderBy: [{ lastMessageAt: 'desc' }, { updatedAt: 'desc' }],
  });

  return Promise.all(
    conversations.map(async (conv) => {
      const messages = await prisma.message.findMany({
        where: {
          organizationId: auth.organizationId,
          conversationId: conv.id,
          senderId: { not: auth.userId },
        },
        select: { readBy: true },
      });
      const unreadCount = messages.filter(
        (m) => !m.readBy.includes(auth.userId)
      ).length;
      return formatConversation(conv, unreadCount);
    })
  );
};

export const createOrGetConversation = async (
  auth: AuthContext,
  input: {
    type: 'direct' | 'group';
    name?: string;
    participantIds: string[];
  }
) => {
  const uniqueIds = Array.from(new Set([auth.userId, ...input.participantIds]));

  if (uniqueIds.length < 2) {
    throw new ApiError(400, 'At least two organization members are required');
  }

  const validUsers = await prisma.user.findMany({
    where: {
      id: { in: uniqueIds },
      organizationId: auth.organizationId,
      isActive: true,
    },
  });

  if (validUsers.length !== uniqueIds.length) {
    throw new ApiError(
      403,
      'All conversation participants must be active members of your organization'
    );
  }

  if (input.type === 'direct' && uniqueIds.length === 2) {
    const candidates = await prisma.conversation.findMany({
      where: {
        organizationId: auth.organizationId,
        type: 'direct',
        participants: { some: { userId: auth.userId } },
      },
      include: participantInclude,
    });

    const existing = candidates.find((c) => {
      const ids = c.participants.map((p) => p.user.id);
      return ids.length === 2 && uniqueIds.every((uid) => ids.includes(uid));
    });

    if (existing) {
      return formatConversation(existing, 0);
    }
  }

  if (input.type === 'group' && (!input.name || !input.name.trim())) {
    throw new ApiError(400, 'Group conversation name is required');
  }

  const conversation = await prisma.conversation.create({
    data: {
      organizationId: auth.organizationId,
      type: input.type,
      name: input.type === 'group' ? input.name?.trim() || '' : '',
      createdById: auth.userId,
      participants: {
        create: uniqueIds.map((userId) => ({ userId })),
      },
    },
    include: participantInclude,
  });

  return formatConversation(conversation, 0);
};

export const getConversationMessages = async (
  auth: AuthContext,
  conversationId: string,
  limit = 100
) => {
  const conversation = await prisma.conversation.findFirst({
    where: {
      id: conversationId,
      organizationId: auth.organizationId,
      participants: { some: { userId: auth.userId } },
    },
  });

  if (!conversation) {
    throw new ApiError(404, 'Conversation not found');
  }

  return prisma.message.findMany({
    where: {
      organizationId: auth.organizationId,
      conversationId: conversation.id,
    },
    include: {
      sender: { select: { id: true, name: true, email: true, role: true, avatarUrl: true } },
    },
    orderBy: { createdAt: 'asc' },
    take: Math.min(300, limit),
  });
};

export const sendMessage = async (
  auth: AuthContext,
  conversationId: string,
  content: string
) => {
  const conversation = await prisma.conversation.findFirst({
    where: {
      id: conversationId,
      organizationId: auth.organizationId,
      participants: { some: { userId: auth.userId } },
    },
    include: { participants: true },
  });

  if (!conversation) {
    throw new ApiError(404, 'Conversation not found');
  }

  const trimmed = content.trim();
  const [message] = await prisma.$transaction([
    prisma.message.create({
      data: {
        organizationId: auth.organizationId,
        conversationId: conversation.id,
        senderId: auth.userId,
        content: trimmed,
        readBy: [auth.userId],
      },
      include: {
        sender: { select: { id: true, name: true, email: true, role: true, avatarUrl: true } },
      },
    }),
    prisma.conversation.update({
      where: { id: conversation.id },
      data: {
        lastMessageText: trimmed.slice(0, 120),
        lastMessageAt: new Date(),
      },
    }),
  ]);

  for (const participant of conversation.participants) {
    const pid = participant.userId;
    emitToUser(pid, 'chat:message', {
      conversationId: conversation.id,
      message,
    });

    if (pid !== auth.userId) {
      await createNotification({
        organizationId: auth.organizationId,
        userId: pid,
        type: 'new_chat_message',
        title: `New message from ${auth.name}`,
        message: trimmed.slice(0, 80),
        link: '/dashboard/conversations',
        metadata: { conversationId: conversation.id },
      });
    }
  }

  return message;
};

export const markConversationAsRead = async (
  auth: AuthContext,
  conversationId: string
) => {
  const conversation = await prisma.conversation.findFirst({
    where: {
      id: conversationId,
      organizationId: auth.organizationId,
      participants: { some: { userId: auth.userId } },
    },
    include: { participants: true },
  });

  if (!conversation) {
    throw new ApiError(404, 'Conversation not found');
  }

  const unreadMessages = await prisma.message.findMany({
    where: {
      organizationId: auth.organizationId,
      conversationId: conversation.id,
    },
    select: { id: true, readBy: true },
  });

  const toUpdate = unreadMessages.filter((m) => !m.readBy.includes(auth.userId));
  for (const msg of toUpdate) {
    await prisma.message.update({
      where: { id: msg.id },
      data: { readBy: { push: auth.userId } },
    });
  }

  for (const participant of conversation.participants) {
    emitToUser(participant.userId, 'chat:read', {
      conversationId: conversation.id,
      userId: auth.userId,
    });
  }

  return { success: true };
};
