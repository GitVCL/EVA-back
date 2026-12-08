import { Router } from 'express';
import { PublicController } from './public.controller';

export const publicRouter = Router();

publicRouter.get('/:slug', PublicController.getProvider);
