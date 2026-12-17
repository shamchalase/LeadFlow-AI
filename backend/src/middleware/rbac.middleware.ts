import { NextFunction, Request, Response } from 'express';
import { UserRole } from '../types/common';
import { ApiError } from '../utils/ApiError';

export const requireRoles = (...allowedRoles: UserRole[]) => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.auth) {
      return next(new ApiError(401, 'Authentication required'));
    }

    if (!allowedRoles.includes(req.auth.role)) {
      return next(
        new ApiError(403, 'You do not have permission to perform this action')
      );
    }

    next();
  };
};

export const isManagementRole = (role: UserRole): boolean => {
  return role === 'super_admin' || role === 'organization_owner' || role === 'manager';
};
