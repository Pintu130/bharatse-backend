import { Router } from 'express';
import { authenticateAdmin } from '../middlewares/auth.middleware';
import { getAdminSettings, getPublicSettings, updateSettings } from '../controllers/siteSetting.controller';

export const adminSiteSettingRouter = Router();
adminSiteSettingRouter.use(authenticateAdmin);
adminSiteSettingRouter.get('/', getAdminSettings);
adminSiteSettingRouter.put('/', updateSettings);

export const publicSiteSettingRouter = Router();
publicSiteSettingRouter.get('/', getPublicSettings);
