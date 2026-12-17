import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/ApiResponse';
import * as analyticsService from './analytics.service';

export const getDashboard = asyncHandler(async (req: Request, res: Response) => {
  const data = await analyticsService.getDashboardAndReports(
    req.auth!,
    req.query as Record<string, unknown>
  );
  return sendSuccess(res, 200, 'Analytics fetched successfully', data);
});

export const exportCsv = asyncHandler(async (req: Request, res: Response) => {
  const csv = await analyticsService.exportAnalyticsCsv(
    req.auth!,
    req.query as Record<string, unknown>
  );
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="leadflow-analytics.csv"');
  return res.status(200).send(csv);
});

export const exportPdf = asyncHandler(async (req: Request, res: Response) => {
  const pdfBuffer = await analyticsService.generateAnalyticsPdfBuffer(
    req.auth!,
    req.query as Record<string, unknown>
  );
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'attachment; filename="leadflow-analytics.pdf"');
  return res.status(200).send(pdfBuffer);
});
