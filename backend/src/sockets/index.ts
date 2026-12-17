import http from 'http';
import { Server, Socket } from 'socket.io';
import { prisma } from '../config/database';
import { env } from '../config/env';
import { logger } from '../config/logger';
import { verifyAccessToken } from '../utils/jwt';
import { setSocketServer } from './socketRegistry';

interface AuthenticatedSocket extends Socket {
  data: {
    userId: string;
    organizationId: string;
    name: string;
    role: string;
  };
}

export const initializeSocketServer = (httpServer: http.Server): Server => {
  const io = new Server(httpServer, {
    cors: {
      origin: env.frontendUrl,
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const token =
        (socket.handshake.auth?.token as string | undefined) ||
        (socket.handshake.headers.authorization?.replace('Bearer ', '') as
          | string
          | undefined);

      if (!token) {
        return next(new Error('Authentication required'));
      }

      const decoded = verifyAccessToken(token);
      const user = await prisma.user.findUnique({ where: { id: decoded.sub } });
      if (!user || !user.isActive) {
        return next(new Error('Invalid or inactive user'));
      }

      socket.data = {
        userId: user.id,
        organizationId: user.organizationId,
        name: user.name,
        role: user.role,
      };
      next();
    } catch {
      next(new Error('Invalid socket authentication token'));
    }
  });

  io.on('connection', async (rawSocket: Socket) => {
    const socket = rawSocket as AuthenticatedSocket;
    const { userId, organizationId } = socket.data;

    socket.join(`user:${userId}`);
    socket.join(`org:${organizationId}`);

    await prisma.user.update({
      where: { id: userId },
      data: { isOnline: true, lastSeenAt: new Date() },
    });

    io.to(`org:${organizationId}`).emit('presence:update', {
      userId,
      isOnline: true,
    });

    socket.on(
      'chat:typing',
      async (payload: { conversationId: string; isTyping: boolean }) => {
        if (!payload?.conversationId) return;
        const conv = await prisma.conversation.findFirst({
          where: {
            id: payload.conversationId,
            organizationId,
            participants: { some: { userId } },
          },
          include: { participants: true },
        });
        if (!conv) return;

        for (const participant of conv.participants) {
          if (participant.userId !== userId) {
            io.to(`user:${participant.userId}`).emit('chat:typing', {
              conversationId: conv.id,
              userId,
              userName: socket.data.name,
              isTyping: Boolean(payload.isTyping),
            });
          }
        }
      }
    );

    socket.on('disconnect', async () => {
      await prisma.user.update({
        where: { id: userId },
        data: { isOnline: false, lastSeenAt: new Date() },
      });

      io.to(`org:${organizationId}`).emit('presence:update', {
        userId,
        isOnline: false,
        lastSeenAt: new Date().toISOString(),
      });
      logger.info('Socket disconnected', { userId });
    });
  });

  setSocketServer(io);
  return io;
};
