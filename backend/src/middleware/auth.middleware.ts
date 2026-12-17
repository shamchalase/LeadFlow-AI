import { NextFunction, Request, Response } from 'express';
import { prisma } from '../config/database';
import { ApiError } from '../utils/ApiError';
import { verifyAccessToken } from '../utils/jwt';

export const authenticate = async (
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    const token =
      authHeader && authHeader.startsWith('Bearer ')
        ? authHeader.slice(7).trim()
        : undefined;

    if (!token) {
      throw new ApiError(401, 'Authentication token is required');
    }

    let decoded;
    try {
      decoded = verifyAccessToken(token);
    } catch {
      throw new ApiError(401, 'Invalid or expired access token');
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.sub },
      include: { organization: true },
    });

    if (!user || !user.isActive) {
      throw new ApiError(401, 'User account is inactive or no longer exists');
    }

    if (!user.organization) {
      throw new ApiError(403, 'Organization no longer exists');
    }

    if (user.organization.status === 'suspended' && user.role !== 'super_admin') {
      throw new ApiError(
        403,
        'This organization is currently suspended. Contact platform support.'
      );
    }

    // Derive tenant context strictly from authenticated database record
    req.auth = {
      userId: user.id,
      organizationId: user.organizationId,
      role: user.role,
      email: user.email,
      name: user.name,
    };

    next();
  } catch (error) {
    next(error);
  }
};
