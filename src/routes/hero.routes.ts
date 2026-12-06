import { Router } from 'express';
import { getHero, getPublicHero, updateHero } from '../controllers/hero.controller';
import { authenticateAdmin } from '../middlewares/auth.middleware';

export const adminHeroRouter = Router();
adminHeroRouter.use(authenticateAdmin);
adminHeroRouter.get('/', getHero);
adminHeroRouter.put('/', updateHero);

export const publicHeroRouter = Router();
publicHeroRouter.get('/', getPublicHero);
