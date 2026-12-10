import { Router } from 'express';
import userAuthRoutes from './auth/userAuth.routes';
import adminAuthRoutes from './auth/adminAuth.routes';
import userProfileRoutes from './userProfile.routes';
import cartRoutes from './cart.routes';
import adminCustomerRoutes from './adminCustomer.routes';
import adminCategoryRoutes from './adminCategory.routes';
import adminSizeRoutes from './adminSize.routes';
import adminBrandRoutes from './adminBrand.routes';
import adminProductRoutes from './adminProduct.routes';
import adminReviewRoutes from './adminReview.routes';
import adminOrderRoutes from './adminOrder.routes';
import orderRoutes from './order.routes';
import productRoutes from './product.routes';
import reviewRoutes from './review.routes';
import categoryRoutes from './category.routes';
import adminCmsRoutes from './adminCms.routes';
import cmsRoutes from './cms.routes';
import { adminHeroRouter, publicHeroRouter } from './hero.routes';
import uploadRoutes from './upload.routes';
import { adminDeliveryRouter, publicDeliveryRouter } from './delivery.routes';
import { ApiResponse } from '../utils/ApiResponse';

const router = Router();

router.get('/health', (_req, res) => {
  res.json(new ApiResponse(200, 'Server is healthy', { uptime: process.uptime() }));
});

router.use('/auth', userAuthRoutes);
router.use('/admin/auth', adminAuthRoutes);
router.use('/users', userProfileRoutes);
router.use('/cart', cartRoutes);
router.use('/admin/customers', adminCustomerRoutes);
router.use('/admin/categories', adminCategoryRoutes);
router.use('/admin/sizes', adminSizeRoutes);
router.use('/admin/brands', adminBrandRoutes);
router.use('/admin/products', adminProductRoutes);
router.use('/admin/reviews', adminReviewRoutes);
router.use('/admin/orders', adminOrderRoutes);
router.use('/admin/delivery', adminDeliveryRouter);
router.use('/orders', orderRoutes);
router.use('/products', productRoutes);
router.use('/products', reviewRoutes);
router.use('/categories', categoryRoutes);
router.use('/admin/cms', adminCmsRoutes);
router.use('/admin/hero', adminHeroRouter);
router.use('/cms', cmsRoutes);
router.use('/hero', publicHeroRouter);
router.use('/upload', uploadRoutes);
router.use('/delivery', publicDeliveryRouter);

export default router;
