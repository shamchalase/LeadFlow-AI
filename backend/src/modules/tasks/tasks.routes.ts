import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware';
import { validateRequest } from '../../middleware/validate.middleware';
import * as tasksController from './tasks.controller';
import { createTaskSchema, updateTaskSchema } from './tasks.validator';

const router = Router();

router.use(authenticate);

router.get('/', tasksController.listTasks);
router.post('/', validateRequest(createTaskSchema), tasksController.createTask);
router.patch('/:id', validateRequest(updateTaskSchema), tasksController.updateTask);
router.delete('/:id', tasksController.deleteTask);

export default router;
