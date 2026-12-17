export type { User, UserRole } from '@prisma/client';

export interface IRefreshTokenEntry {
  tokenId: string;
  tokenHash: string;
  expiresAt: string;
  createdAt: string;
}
