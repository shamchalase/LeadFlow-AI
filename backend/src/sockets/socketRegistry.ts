import { Server } from 'socket.io';

let ioInstance: Server | null = null;

export const setSocketServer = (io: Server): void => {
  ioInstance = io;
};

export const getSocketServer = (): Server | null => {
  return ioInstance;
};

export const emitToUser = (userId: string, event: string, payload: unknown): void => {
  if (ioInstance) {
    ioInstance.to(`user:${userId}`).emit(event, payload);
  }
};

export const emitToOrganization = (
  organizationId: string,
  event: string,
  payload: unknown
): void => {
  if (ioInstance) {
    ioInstance.to(`org:${organizationId}`).emit(event, payload);
  }
};
