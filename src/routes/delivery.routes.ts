import { Router } from 'express';
import { authenticateAdmin } from '../middlewares/auth.middleware';
import { listZones, createZone, updateZone, deleteZone, listSlabs, createSlab, updateSlab, setSlabStatus, deleteSlab, listRateMatrix, saveRates } from '../controllers/delivery.controller';
import { listPincodes, createPincode, updatePincode, deletePincode, bulkAssignZone, importPincodes, lookupPincode } from '../controllers/deliveryPincode.controller';
import { quoteShipping } from '../services/shipping.service';
import { ApiResponse } from '../utils/ApiResponse';
import { asyncHandler } from '../utils/asyncHandler';

export const adminDeliveryRouter = Router();
adminDeliveryRouter.use(authenticateAdmin);
adminDeliveryRouter.get('/zones', listZones);
adminDeliveryRouter.post('/zones', createZone);
adminDeliveryRouter.patch('/zones/:id', updateZone);
adminDeliveryRouter.delete('/zones/:id', deleteZone);
adminDeliveryRouter.get('/slabs', listSlabs);
adminDeliveryRouter.post('/slabs', createSlab);
adminDeliveryRouter.patch('/slabs/:id', updateSlab);
adminDeliveryRouter.patch('/slabs/:id/status', setSlabStatus);
adminDeliveryRouter.delete('/slabs/:id', deleteSlab);
adminDeliveryRouter.get('/rates/matrix', listRateMatrix);
adminDeliveryRouter.put('/rates/matrix', saveRates);
adminDeliveryRouter.get('/pincodes', listPincodes);
adminDeliveryRouter.post('/pincodes', createPincode);
adminDeliveryRouter.patch('/pincodes/:id', updatePincode);
adminDeliveryRouter.delete('/pincodes/:id', deletePincode);
adminDeliveryRouter.post('/pincodes/bulk-assign', bulkAssignZone);
adminDeliveryRouter.post('/pincodes/import', importPincodes);

export const publicDeliveryRouter = Router();
publicDeliveryRouter.get('/pincodes/:pincode', lookupPincode);
publicDeliveryRouter.get('/quote', asyncHandler(async (req, res) => {
  const pincode = String(req.query.pincode || '').trim();
  const subtotal = Number(req.query.subtotal || 0);
  const discount = Number(req.query.discount || 0);
  const quote = await quoteShipping(subtotal, pincode, discount);
  res.json(new ApiResponse(200, 'Shipping quote', quote));
}));
