import { Request, Response } from 'express';
import { Op } from 'sequelize';
import { ApiError } from '../utils/ApiError';
import { ApiResponse } from '../utils/ApiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import { DeliveryPincode, DeliveryZone, ensureDefaultDeliverySetup } from '../models';

const asStr = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
function pinDto(p: any) { const z = p.zone; return { id: p.id, pincode: p.pincode, city: p.city, state: p.state, zoneId: p.zoneId ?? null, zone: z ? { id: z.id, code: z.code, name: z.name } : null, createdAt: p.createdAt, updatedAt: p.updatedAt }; }

async function resolveZoneId(zoneId: unknown, state?: string) {
  const raw = asStr(zoneId);
  if (raw) { const z = await DeliveryZone.findByPk(raw); if (!z) throw new ApiError(400, 'Zone not found'); return z.id; }
  if (state) {
    const all = await DeliveryZone.findOne({ where: { code: 'ALL' } });
    if (all) return all.id;
  }
  return null;
}

export const listPincodes = asyncHandler(async (req: Request, res: Response) => {
  await ensureDefaultDeliverySetup();
  const search = asStr(req.query.search);
  const state = asStr(req.query.state);
  const city = asStr(req.query.city);
  const zoneId = asStr(req.query.zoneId);
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 15));
  const where: any = {};
  if (search) {
    const like = { [Op.iLike]: `%${search}%` } as any;
    where[Op.or] = [{ pincode: like }, { city: like }, { state: like }];
  }
  if (state) where.state = { [Op.iLike]: state };
  if (city) where.city = { [Op.iLike]: city };
  if (zoneId && zoneId !== 'all') where.zoneId = zoneId;
  const { rows, count } = await DeliveryPincode.findAndCountAll({ where, include: [{ model: DeliveryZone, as: 'zone', attributes: ['id', 'code', 'name'] }], order: [['createdAt', 'DESC']], limit, offset: (page - 1) * limit });
  const totalPages = Math.ceil(count / limit) || 0;
  res.json(new ApiResponse(200, 'Pincodes fetched', { pincodes: rows.map(pinDto), pagination: { page, limit, total: count, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 } }));
});

export const createPincode = asyncHandler(async (req: Request, res: Response) => {
  const body = req.body as any;
  const pincode = asStr(body.pincode); const city = asStr(body.city); const state = asStr(body.state);
  if (!/^\d{6}$/.test(pincode)) throw new ApiError(400, 'Pincode must be 6 digits');
  if (!city || !state) throw new ApiError(400, 'City and state are required');
  const exists = await DeliveryPincode.findOne({ where: { pincode } });
  if (exists) throw new ApiError(409, 'Pincode already exists');
  const zoneId = await resolveZoneId(body.zoneId, state);
  const row = await DeliveryPincode.create({ pincode, city, state, zoneId });
  const full = await DeliveryPincode.findByPk(row.id, { include: [{ model: DeliveryZone, as: 'zone', attributes: ['id', 'code', 'name'] }] });
  res.status(201).json(new ApiResponse(201, 'Pincode created', pinDto(full)));
});

export const updatePincode = asyncHandler(async (req: Request, res: Response) => {
  const row = await DeliveryPincode.findByPk(String(req.params.id), { include: [{ model: DeliveryZone, as: 'zone', attributes: ['id', 'code', 'name'] }] });
  if (!row) throw new ApiError(404, 'Pincode not found');
  const body = req.body as any; const patch: any = {};
  if (body.pincode !== undefined) { const pincode = asStr(body.pincode); if (!/^\d{6}$/.test(pincode)) throw new ApiError(400, 'Pincode must be 6 digits'); const ex = await DeliveryPincode.findOne({ where: { pincode, id: { [Op.ne]: row.id } } as any }); if (ex) throw new ApiError(409, 'Pincode already exists'); patch.pincode = pincode; }
  if (body.city !== undefined) { const city = asStr(body.city); if (!city) throw new ApiError(400, 'City required'); patch.city = city; }
  if (body.state !== undefined) { const state = asStr(body.state); if (!state) throw new ApiError(400, 'State required'); patch.state = state; }
  if (body.zoneId !== undefined) patch.zoneId = await resolveZoneId(body.zoneId, patch.state || row.state);
  await row.update(patch);
  await row.reload({ include: [{ model: DeliveryZone, as: 'zone', attributes: ['id', 'code', 'name'] }] });
  res.json(new ApiResponse(200, 'Pincode updated', pinDto(row)));
});

export const deletePincode = asyncHandler(async (req: Request, res: Response) => {
  const row = await DeliveryPincode.findByPk(String(req.params.id)); if (!row) throw new ApiError(404, 'Pincode not found');
  await row.destroy();
  res.json(new ApiResponse(200, 'Pincode deleted', { id: req.params.id }));
});

export const bulkAssignZone = asyncHandler(async (req: Request, res: Response) => {
  const body = req.body as any;
  const zoneId = asStr(body.zoneId); const zone = await DeliveryZone.findByPk(zoneId); if (!zone) throw new ApiError(400, 'Zone not found');
  const states = Array.isArray(body.states) ? body.states.map((s: any) => asStr(s)).filter(Boolean) : [];
  const cities = Array.isArray(body.cities) ? body.cities.map((s: any) => asStr(s)).filter(Boolean) : [];
  const pincodes = Array.isArray(body.pincodes) ? body.pincodes.map((s: any) => asStr(s)).filter(Boolean) : [];
  const ors: any[] = [];
  if (states.length) ors.push({ state: { [Op.in]: states } });
  if (cities.length) ors.push({ city: { [Op.in]: cities } });
  if (pincodes.length) ors.push({ pincode: { [Op.in]: pincodes } });
  if (!ors.length) throw new ApiError(400, 'Select at least one state, city, or pincode');
  const [affected] = await DeliveryPincode.update({ zoneId }, { where: { [Op.or]: ors } as any });
  res.json(new ApiResponse(200, 'Pincodes assigned', { affected: Number(affected) || 0 }));
});

export const importPincodes = asyncHandler(async (req: Request, res: Response) => {
  const body = req.body as any;
  const csv = typeof body.csv === 'string' ? body.csv : '';
  const defaultZoneId = asStr(body.zoneId) || null;
  if (defaultZoneId) { const z = await DeliveryZone.findByPk(defaultZoneId); if (!z) throw new ApiError(400, 'Zone not found'); }
  if (!csv.trim()) throw new ApiError(400, 'CSV is required');
  const lines = csv.split(/\r?\n/).map((l: string) => l.trim()).filter(Boolean);
  let imported = 0; let invalid = 0;
  for (const [index, line] of lines.entries()) {
    if (index === 0 && line.toLowerCase().startsWith('pincode,')) continue;
    const [pincodeRaw = '', cityRaw = '', stateRaw = '', zoneCodeRaw = ''] = line.split(',').map((c: string) => c.trim());
    const pincode = pincodeRaw; const city = cityRaw; const state = stateRaw; const zoneCode = zoneCodeRaw;
    if (!/^\d{6}$/.test(pincode) || !city || !state) { invalid += 1; continue; }
    let zoneId = defaultZoneId;
    if (zoneCode) {
      const z = await DeliveryZone.findOne({ where: { code: zoneCode.toUpperCase() } });
      if (!z) { invalid += 1; continue; }
      zoneId = z.id;
    } else if (!zoneId) {
      zoneId = (await DeliveryZone.findOne({ where: { code: 'ALL' } }))?.id ?? null;
    }
    const existing = await DeliveryPincode.findOne({ where: { pincode } });
    if (existing) await existing.update({ city, state, zoneId });
    else await DeliveryPincode.create({ pincode, city, state, zoneId });
    imported += 1;
  }
  res.json(new ApiResponse(200, 'Pincodes imported', { imported, invalid, totalLines: lines.length }));
});

export const lookupPincode = asyncHandler(async (req: Request, res: Response) => {
  await ensureDefaultDeliverySetup();
  const pincode = asStr(req.params.pincode);
  if (!/^\d{6}$/.test(pincode)) throw new ApiError(400, 'Invalid pincode');
  const row = await DeliveryPincode.findOne({ where: { pincode }, include: [{ model: DeliveryZone, as: 'zone', attributes: ['id', 'code', 'name', 'estimatedDays'] }] });
  if (!row) { res.json(new ApiResponse(200, 'Pincode not serviceable', { serviceable: false, pincode })); return; }
  res.json(new ApiResponse(200, 'Pincode found', { serviceable: true, pincode: row.pincode, city: row.city, state: row.state, zone: (row as any).zone ? { id: (row as any).zone.id, code: (row as any).zone.code, name: (row as any).zone.name, estimatedDays: (row as any).zone.estimatedDays } : null }));
});
