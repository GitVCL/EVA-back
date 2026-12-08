import { Router } from 'express';
import { ClassesController } from './classes.controller';
import { authenticate, optionalAuth, requireRoles } from '../../middleware/jwt.middleware';

export const classesRouter = Router();

classesRouter.get('/', optionalAuth, ClassesController.list);
classesRouter.post('/', authenticate, requireRoles('admin', 'super', 'user'), ClassesController.create);
classesRouter.patch('/:id', authenticate, requireRoles('admin', 'super', 'user'), ClassesController.update);
classesRouter.delete('/:id', authenticate, requireRoles('admin', 'super', 'user'), ClassesController.remove);
