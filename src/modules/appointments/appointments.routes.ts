import { Router } from 'express';
import { AppointmentsController } from './appointments.controller';
import { authenticate, requireRoles } from '../../middleware/jwt.middleware';

export const appointmentsRouter = Router();

appointmentsRouter.post('/', AppointmentsController.create);
appointmentsRouter.get('/', authenticate, requireRoles('admin', 'super', 'user'), AppointmentsController.list);
appointmentsRouter.patch('/:id/status', authenticate, requireRoles('admin', 'super', 'user'), AppointmentsController.updateStatus);
