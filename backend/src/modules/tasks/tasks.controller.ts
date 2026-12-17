import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/ApiResponse';
import * as tasksService from './tasks.service';

export const listTasks = asyncHandler(async (req: Request, res: Response) => {
  const tasks = await tasksService.listTasks(
    req.auth!,
    req.query as Record<string, unknown>
  );
  return sendSuccess(res, 200, 'Tasks fetched successfully', tasks);
});

export const createTask = asyncHandler(async (req: Request, res: Response) => {
  const task = await tasksService.createTask(req.auth!, req.body);
  return sendSuccess(res, 201, 'Task created successfully', task);
});

export const updateTask = asyncHandler(async (req: Request, res: Response) => {
  const task = await tasksService.updateTask(req.auth!, req.params.id, req.body);
  return sendSuccess(res, 200, 'Task updated successfully', task);
});

export const deleteTask = asyncHandler(async (req: Request, res: Response) => {
  const result = await tasksService.deleteTask(req.auth!, req.params.id);
  return sendSuccess(res, 200, result.message);
});
