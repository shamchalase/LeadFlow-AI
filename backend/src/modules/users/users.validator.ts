import { z } from 'zod';

export const updateProfileSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2).max(100).optional(),
    phone: z.string().trim().max(30).optional(),
    jobTitle: z.string().trim().max(80).optional(),
  }),
});

export const inviteEmployeeSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2).max(100),
    email: z.string().trim().email().toLowerCase(),
    role: z.enum(['organization_owner', 'manager', 'employee']).default('employee'),
    jobTitle: z.string().trim().max(80).optional(),
    temporaryPassword: z.string().min(8).max(128).optional(),
  }),
});

export const updateEmployeeSchema = z.object({
  params: z.object({
    id: z.string().trim().min(1),
  }),
  body: z.object({
    name: z.string().trim().min(2).max(100).optional(),
    role: z.enum(['organization_owner', 'manager', 'employee']).optional(),
    jobTitle: z.string().trim().max(80).optional(),
    phone: z.string().trim().max(30).optional(),
    isActive: z.boolean().optional(),
  }),
});
