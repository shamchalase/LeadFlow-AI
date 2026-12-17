export const USER_ROLES = [
  'super_admin',
  'organization_owner',
  'manager',
  'employee',
] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const LEAD_SOURCES = [
  'Website',
  'Facebook',
  'Instagram',
  'LinkedIn',
  'Referral',
  'Google Ads',
  'WhatsApp',
  'Manual Entry',
  'Other',
] as const;

export type LeadSource = (typeof LEAD_SOURCES)[number];

export const LEAD_STATUSES = [
  'New',
  'Contacted',
  'Interested',
  'Qualified',
  'Negotiation',
  'Converted',
  'Lost',
] as const;

export type LeadStatus = (typeof LEAD_STATUSES)[number];

export const LEAD_PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'] as const;

export type LeadPriority = (typeof LEAD_PRIORITIES)[number];

export const TASK_TYPES = [
  'Phone Call',
  'Email',
  'Meeting',
  'WhatsApp',
  'Follow-up',
  'Other',
] as const;

export type TaskType = (typeof TASK_TYPES)[number];

export const PLAN_CODES = ['free', 'basic', 'pro', 'enterprise'] as const;

export type PlanCode = (typeof PLAN_CODES)[number];

export interface AuthContext {
  userId: string;
  organizationId: string;
  role: UserRole;
  email: string;
  name: string;
}
