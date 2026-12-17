import { Prisma } from '@prisma/client';
import { Request } from 'express';
import { prisma } from '../config/database';
import { logger } from '../config/logger';

interface RecordAuditParams {
  req?: Request;
  organizationId?: string;
  actorId?: string;
  actorEmail?: string;
  actorRole?: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  details?: Record<string, unknown>;
}

export const recordAuditLog = async (params: RecordAuditParams): Promise<void> => {
  try {
    await prisma.auditLog.create({
      data: {
        organizationId: params.organizationId || params.req?.auth?.organizationId || null,
        actorId: params.actorId || params.req?.auth?.userId || null,
        actorEmail: params.actorEmail || params.req?.auth?.email || null,
        actorRole: params.actorRole || params.req?.auth?.role || null,
        action: params.action,
        resourceType: params.resourceType,
        resourceId: params.resourceId || null,
        details: (params.details || {}) as Prisma.InputJsonValue,
        ipAddress: params.req?.ip || null,
        userAgent: params.req?.get('user-agent') || null,
      },
    });
  } catch (error) {
    logger.warn('Failed to write audit log', { action: params.action, error });
  }
};
