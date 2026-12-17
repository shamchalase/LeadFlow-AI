import { LeadPriority, LeadSource, LeadStatus, TaskType } from '@/types';

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

export const SOCKET_URL =
  process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:5000';

export const BACKEND_ORIGIN =
  process.env.NEXT_PUBLIC_BACKEND_ORIGIN || 'http://localhost:5000';

export const LEAD_SOURCES: LeadSource[] = [
  'Website',
  'Facebook',
  'Instagram',
  'LinkedIn',
  'Referral',
  'Google Ads',
  'WhatsApp',
  'Manual Entry',
  'Other',
];

export const LEAD_STATUSES: LeadStatus[] = [
  'New',
  'Contacted',
  'Interested',
  'Qualified',
  'Negotiation',
  'Converted',
  'Lost',
];

export const LEAD_PRIORITIES: LeadPriority[] = ['Low', 'Medium', 'High', 'Urgent'];

export const TASK_TYPES: TaskType[] = [
  'Phone Call',
  'Email',
  'Meeting',
  'WhatsApp',
  'Follow-up',
  'Other',
];

export const STATUS_COLORS: Record<LeadStatus, string> = {
  New: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300',
  Contacted: 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300',
  Interested: 'bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300',
  Qualified: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  Negotiation: 'bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300',
  Converted: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
  Lost: 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300',
};

export const PRIORITY_COLORS: Record<LeadPriority, string> = {
  Low: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  Medium: 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300',
  High: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  Urgent: 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300',
};
