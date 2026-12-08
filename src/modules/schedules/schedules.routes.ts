import { Router } from 'express';
import { SchedulesController } from './schedules.controller';
import { authenticate, requireRoles } from '../../middleware/jwt.middleware';

export const schedulesRouter = Router();

schedulesRouter.get('/available', SchedulesController.listAvailable);
schedulesRouter.get('/', authenticate, requireRoles('admin', 'super', 'user'), SchedulesController.listAll);
schedulesRouter.post('/', authenticate, requireRoles('admin', 'super', 'user'), SchedulesController.create);
schedulesRouter.patch('/:id', authenticate, requireRoles('admin', 'super', 'user'), SchedulesController.update);
