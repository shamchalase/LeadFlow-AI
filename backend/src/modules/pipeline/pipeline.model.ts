import { LeadStatus } from '../../types/common';

export interface IPipelineStage {
  name: LeadStatus;
  order: number;
  color: string;
}

export const DEFAULT_PIPELINE_STAGES: IPipelineStage[] = [
  { name: 'New', order: 1, color: '#6366f1' },
  { name: 'Contacted', order: 2, color: '#3b82f6' },
  { name: 'Interested', order: 3, color: '#0ea5e9' },
  { name: 'Qualified', order: 4, color: '#f59e0b' },
  { name: 'Negotiation', order: 5, color: '#8b5cf6' },
  { name: 'Converted', order: 6, color: '#10b981' },
  { name: 'Lost', order: 7, color: '#ef4444' },
];
