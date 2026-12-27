import { Router } from 'express';
import { authenticateAdmin } from '../middlewares/auth.middleware';
import {
  listPromoCodes,
  getPromoCode,
  createPromoCode,
  updatePromoCode,
  setPromoCodeStatus,
  deletePromoCode,
  validatePromo,
} from '../controllers/promoCode.controller';

export const adminPromoCodeRouter = Router();
adminPromoCodeRouter.use(authenticateAdmin);
adminPromoCodeRouter.get('/', listPromoCodes);
adminPromoCodeRouter.get('/:id', getPromoCode);
adminPromoCodeRouter.post('/', createPromoCode);
adminPromoCodeRouter.patch('/:id', updatePromoCode);
adminPromoCodeRouter.patch('/:id/status', setPromoCodeStatus);
adminPromoCodeRouter.delete('/:id', deletePromoCode);

export const publicPromoCodeRouter = Router();
publicPromoCodeRouter.post('/validate', validatePromo);
publicPromoCodeRouter.get('/validate', validatePromo);
