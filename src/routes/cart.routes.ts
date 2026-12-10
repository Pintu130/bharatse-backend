import { Router } from 'express';
import { authenticateUser } from '../middlewares/auth.middleware';
import { addCartItem, clearMyCart, getMyCart, removeCartItem, syncMyCart, updateCartItem } from '../controllers/cart.controller';

const router = Router();
router.use(authenticateUser);

router.get('/', getMyCart);
router.post('/items', addCartItem);
router.post('/sync', syncMyCart);
router.patch('/items/:id', updateCartItem);
router.delete('/items/:id', removeCartItem);
router.delete('/', clearMyCart);

export default router;
