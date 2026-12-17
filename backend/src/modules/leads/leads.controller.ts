import { Request, Response } from 'express';
import { ApiError } from '../../utils/ApiError';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/ApiResponse';
import * as leadsService from './leads.service';

export const listLeads = asyncHandler(async (req: Request, res: Response) => {
  const result = await leadsService.listLeads(
    req.auth!,
    req.query as Record<string, unknown>
  );
  return sendSuccess(res, 200, 'Leads fetched successfully', result);
});

export const getLead = asyncHandler(async (req: Request, res: Response) => {
  const result = await leadsService.getLeadById(req.auth!, req.params.id);
  return sendSuccess(res, 200, 'Lead fetched successfully', result);
});

export const createLead = asyncHandler(async (req: Request, res: Response) => {
  const lead = await leadsService.createLead(req.auth!, req.body, req);
  return sendSuccess(res, 201, 'Lead created successfully', lead);
});

export const updateLead = asyncHandler(async (req: Request, res: Response) => {
  const lead = await leadsService.updateLead(req.auth!, req.params.id, req.body, req);
  return sendSuccess(res, 200, 'Lead updated successfully', lead);
});

export const deleteLead = asyncHandler(async (req: Request, res: Response) => {
  const result = await leadsService.deleteLead(req.auth!, req.params.id, req);
  return sendSuccess(res, 200, result.message);
});

export const bulkAssign = asyncHandler(async (req: Request, res: Response) => {
  const result = await leadsService.bulkAssignLeads(
    req.auth!,
    req.body.leadIds,
    req.body.assignedTo
  );
  return sendSuccess(res, 200, 'Leads assigned successfully', result);
});

export const bulkStatus = asyncHandler(async (req: Request, res: Response) => {
  const result = await leadsService.bulkUpdateStatus(
    req.auth!,
    req.body.leadIds,
    req.body.status
  );
  return sendSuccess(res, 200, 'Lead statuses updated', result);
});

export const importCsv = asyncHandler(async (req: Request, res: Response) => {
  if (!req.file) {
    throw new ApiError(400, 'CSV file is required');
  }
  const result = await leadsService.importLeadsFromCsv(req.auth!, req.file.buffer);
  return sendSuccess(res, 200, 'CSV import completed', result);
});

export const exportCsv = asyncHandler(async (req: Request, res: Response) => {
  const csv = await leadsService.exportLeadsToCsv(
    req.auth!,
    req.query as Record<string, unknown>
  );
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="leadflow-leads.csv"');
  return res.status(200).send(csv);
});
