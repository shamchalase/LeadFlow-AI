export type UserRole =
  | 'super_admin'
  | 'organization_owner'
  | 'manager'
  | 'employee';

export type LeadSource =
  | 'Website'
  | 'Facebook'
  | 'Instagram'
  | 'LinkedIn'
  | 'Referral'
  | 'Google Ads'
  | 'WhatsApp'
  | 'Manual Entry'
  | 'Other';

export type LeadStatus =
  | 'New'
  | 'Contacted'
  | 'Interested'
  | 'Qualified'
  | 'Negotiation'
  | 'Converted'
  | 'Lost';

export type LeadPriority = 'Low' | 'Medium' | 'High' | 'Urgent';

export type TaskType =
  | 'Phone Call'
  | 'Email'
  | 'Meeting'
  | 'WhatsApp'
  | 'Follow-up'
  | 'Other';

export type PlanCode = 'free' | 'basic' | 'pro' | 'enterprise';

export interface AuthUser {
  id: string;
  organizationId: string;
  name: string;
  email: string;
  role: UserRole;
  phone?: string;
  avatarUrl?: string;
  jobTitle?: string;
  isActive: boolean;
  isEmailVerified: boolean;
}

export interface OrganizationSummary {
  id: string;
  name: string;
  slug: string;
  logoUrl?: string;
  industry?: string;
  timezone?: string;
  currency?: string;
  planCode: PlanCode;
  status: 'active' | 'suspended';
  aiSettings?: {
    provider: 'ollama';
    model: string;
    enabled: boolean;
  };
  preferences?: {
    autoAssignLeads: boolean;
    followUpReminderMinutes: number;
    allowEmployeeCsvExport: boolean;
  };
}

export interface LeadRecord {
  id: string;
  organizationId: string;
  fullName: string;
  email: string;
  phone: string;
  companyName: string;
  source: LeadSource;
  industry: string;
  budget: number;
  location: string;
  description: string;
  status: LeadStatus;
  priority: LeadPriority;
  assignedTo?: { id: string; name: string; email: string; role?: UserRole } | null;
  createdBy?: { id: string; name: string; email: string };
  lastActivityAt?: string;
  nextFollowUpAt?: string;
  whatsappOptIn: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TaskRecord {
  id: string;
  title: string;
  description: string;
  type: TaskType;
  priority: LeadPriority;
  status: 'pending' | 'completed' | 'overdue';
  dueDate: string;
  reminderAt?: string;
  lead?: { id: string; fullName: string; companyName?: string; status?: LeadStatus } | null;
  assignedTo?: { id: string; name: string; email: string } | null;
  createdAt: string;
}

export interface NotificationRecord {
  id: string;
  type: string;
  title: string;
  message: string;
  link?: string;
  isRead: boolean;
  createdAt: string;
}

export interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
}
