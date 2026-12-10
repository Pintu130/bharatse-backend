import { Request, Response } from 'express';
import { Op } from 'sequelize';
import { ApiError } from '../utils/ApiError';
import { ApiResponse } from '../utils/ApiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import { DeliveryPincode, DeliveryZone, DeliveryWeightSlab, DeliveryZoneRate, ensureDefaultDeliverySetup } from '../models';

const n = (v: unknown) => { const x = Number(v); return Number.isFinite(x) ? x : 0; };
const asStr = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

function zoneDto(z: any) {
  return { id: z.id, code: z.code, name: z.name, estimatedDays: z.estimatedDays, isActive: z.isActive !== false, pincodeCount: Number(z.get?.('pincodeCount') ?? z.dataValues?.pincodeCount ?? 0), createdAt: z.createdAt, updatedAt: z.updatedAt };
}
function slabDto(s: any) { return { id: s.id, minWeightKg: n(s.minWeightKg), maxWeightKg: s.maxWeightKg == null ? null : n(s.maxWeightKg), label: s.label, sortOrder: s.sortOrder ?? 0, isActive: s.isActive !== false, createdAt: s.createdAt, updatedAt: s.updatedAt }; }
function rateDto(r: any) { return { id: r.id, zoneId: r.zoneId, weightSlabId: r.weightSlabId, baseRate: n(r.baseRate), additionalRatePerHalfKg: r.additionalRatePerHalfKg == null ? null : n(r.additionalRatePerHalfKg), createdAt: r.createdAt, updatedAt: r.updatedAt }; }
function pinDto(p: any) { const z = p.zone; return { id: p.id, pincode: p.pincode, city: p.city, state: p.state, zoneId: p.zoneId ?? null, zone: z ? { id: z.id, code: z.code, name: z.name } : null, createdAt: p.createdAt, updatedAt: p.updatedAt }; }

async function countMap() {
  const rows = await DeliveryPincode.findAll({ attributes: ['zoneId', [DeliveryPincode.sequelize!.fn('COUNT', DeliveryPincode.sequelize!.col('id')), 'count']], group: ['zoneId'] as any, raw: true as any });
  const map = new Map<string, number>();
  for (const r of rows as any[]) { if (r.zoneId) map.set(String(r.zoneId), Number(r.count || 0)); }
  return map;
}

export const listZones = asyncHandler(async (_req: Request, res: Response) => {
  await ensureDefaultDeliverySetup();
  const [zones, counts] = await Promise.all([DeliveryZone.findAll({ order: [['code', 'ASC']] }), countMap()]);
  res.json(new ApiResponse(200, 'Zones fetched', zones.map((z: any) => ({ ...zoneDto(z), pincodeCount: counts.get(z.id) ?? 0 }))));
});
export const createZone = asyncHandler(async (req: Request, res: Response) => {
  const body = req.body as any;
  const code = asStr(body.code).toUpperCase(); const name = asStr(body.name);
  if (!code || !name) throw new ApiError(400, 'Code and name are required');
  const exists = await DeliveryZone.findOne({ where: { code } });
  if (exists) throw new ApiError(409, 'Zone code already exists');
  const zone = await DeliveryZone.create({ code, name, estimatedDays: Math.max(1, Number(body.estimatedDays) || 5), isActive: true });
  res.status(201).json(new ApiResponse(201, 'Zone created', { ...zoneDto(zone), pincodeCount: 0 }));
});
export const updateZone = asyncHandler(async (req: Request, res: Response) => {
  const zone = await DeliveryZone.findByPk(String(req.params.id));
  if (!zone) throw new ApiError(404, 'Zone not found');
  const body = req.body as any;
  const patch: any = {};
  if (body.code !== undefined) { const code = asStr(body.code).toUpperCase(); if (!code) throw new ApiError(400, 'Code required'); const ex = await DeliveryZone.findOne({ where: { code, id: { [Op.ne]: zone.id } } as any }); if (ex) throw new ApiError(409, 'Zone code already exists'); patch.code = code; }
  if (body.name !== undefined) { const name = asStr(body.name); if (!name) throw new ApiError(400, 'Name required'); patch.name = name; }
  if (body.estimatedDays !== undefined) patch.estimatedDays = Math.max(1, Number(body.estimatedDays) || 1);
  await zone.update(patch);
  const counts = await countMap();
  res.json(new ApiResponse(200, 'Zone updated', { ...zoneDto(zone), pincodeCount: counts.get(zone.id) ?? 0 }));
});
export const deleteZone = asyncHandler(async (req: Request, res: Response) => {
  const zone = await DeliveryZone.findByPk(String(req.params.id));
  if (!zone) throw new ApiError(404, 'Zone not found');
  await DeliveryPincode.update({ zoneId: null }, { where: { zoneId: zone.id } });
  await DeliveryZoneRate.destroy({ where: { zoneId: zone.id } });
  await zone.destroy();
  res.json(new ApiResponse(200, 'Zone deleted', { id: req.params.id }));
});

export const listSlabs = asyncHandler(async (_req: Request, res: Response) => {
  await ensureDefaultDeliverySetup();
  const slabs = await DeliveryWeightSlab.findAll({ order: [['sortOrder', 'ASC'], ['createdAt', 'ASC']] });
  res.json(new ApiResponse(200, 'Slabs fetched', slabs.map(slabDto)));
});
export const createSlab = asyncHandler(async (req: Request, res: Response) => {
  const body = req.body as any;
  const label = asStr(body.label); if (!label) throw new ApiError(400, 'Label is required');
  const min = n(body.minWeightKg); const max = body.maxWeightKg === null || body.maxWeightKg === '' || body.maxWeightKg === undefined ? null : n(body.maxWeightKg);
  if (max !== null && max <= min) throw new ApiError(400, 'Max weight must be greater than min weight');
  const slab = await DeliveryWeightSlab.create({ label, minWeightKg: min, maxWeightKg: max, sortOrder: Number(body.sortOrder) || 0, isActive: body.isActive !== false });
  res.status(201).json(new ApiResponse(201, 'Slab created', slabDto(slab)));
});
export const updateSlab = asyncHandler(async (req: Request, res: Response) => {
  const slab = await DeliveryWeightSlab.findByPk(String(req.params.id)); if (!slab) throw new ApiError(404, 'Slab not found');
  const body = req.body as any; const patch: any = {};
  if (body.label !== undefined) { const label = asStr(body.label); if (!label) throw new ApiError(400, 'Label required'); patch.label = label; }
  if (body.minWeightKg !== undefined) patch.minWeightKg = n(body.minWeightKg);
  if (body.maxWeightKg !== undefined) patch.maxWeightKg = body.maxWeightKg === null || body.maxWeightKg === '' ? null : n(body.maxWeightKg);
  if (body.sortOrder !== undefined) patch.sortOrder = Number(body.sortOrder) || 0;
  if (body.isActive !== undefined) patch.isActive = Boolean(body.isActive);
  const min = patch.minWeightKg ?? n(slab.minWeightKg); const max = patch.maxWeightKg === undefined ? slab.maxWeightKg : patch.maxWeightKg;
  if (max !== null && max !== undefined && n(max) <= n(min)) throw new ApiError(400, 'Max weight must be greater than min weight');
  await slab.update(patch);
  res.json(new ApiResponse(200, 'Slab updated', slabDto(slab)));
});
export const setSlabStatus = asyncHandler(async (req: Request, res: Response) => {
  const slab = await DeliveryWeightSlab.findByPk(String(req.params.id)); if (!slab) throw new ApiError(404, 'Slab not found');
  await slab.update({ isActive: Boolean((req.body as any)?.isActive) });
  res.json(new ApiResponse(200, 'Slab updated', slabDto(slab)));
});
export const deleteSlab = asyncHandler(async (req: Request, res: Response) => {
  const slab = await DeliveryWeightSlab.findByPk(String(req.params.id)); if (!slab) throw new ApiError(404, 'Slab not found');
  await DeliveryZoneRate.destroy({ where: { weightSlabId: slab.id } });
  await slab.destroy();
  res.json(new ApiResponse(200, 'Slab deleted', { id: req.params.id }));
});

export const listRateMatrix = asyncHandler(async (_req: Request, res: Response) => {
  await ensureDefaultDeliverySetup();
  const [zones, slabs, rates, counts] = await Promise.all([
    DeliveryZone.findAll({ order: [['code', 'ASC']] }),
    DeliveryWeightSlab.findAll({ order: [['sortOrder', 'ASC'], ['createdAt', 'ASC']] }),
    DeliveryZoneRate.findAll(),
    countMap(),
  ]);
  res.json(new ApiResponse(200, 'Rate matrix fetched', { zones: zones.map((z: any) => ({ ...zoneDto(z), pincodeCount: counts.get(z.id) ?? 0 })), slabs: slabs.map(slabDto), rates: rates.map(rateDto) }));
});
export const saveRates = asyncHandler(async (req: Request, res: Response) => {
  const body = req.body as any; const rates = Array.isArray(body.rates) ? body.rates : []; const replace = body.replace !== false;
  const zoneIds = new Set((await DeliveryZone.findAll({ attributes: ['id'] })).map((z: any) => z.id));
  const slabIds = new Set((await DeliveryWeightSlab.findAll({ attributes: ['id'] })).map((s: any) => s.id));
  const clean = rates.map((r: any) => {
    const zoneId = asStr(r.zoneId); const weightSlabId = asStr(r.weightSlabId);
    if (!zoneIds.has(zoneId) || !slabIds.has(weightSlabId)) throw new ApiError(400, 'Invalid zone or slab');
    return { zoneId, weightSlabId, baseRate: Math.max(0, n(r.baseRate)), additionalRatePerHalfKg: r.additionalRatePerHalfKg === null || r.additionalRatePerHalfKg === '' || r.additionalRatePerHalfKg === undefined ? null : Math.max(0, n(r.additionalRatePerHalfKg)) };
  });
  if (replace) {
    const kept = new Set(clean.map((r: any) => `${r.zoneId}|${r.weightSlabId}`));
    const all = await DeliveryZoneRate.findAll();
    await Promise.all(all.filter((r: any) => !kept.has(`${r.zoneId}|${r.weightSlabId}`)).map((r: any) => r.destroy()));
  }
  for (const r of clean) {
    const existing = await DeliveryZoneRate.findOne({ where: { zoneId: r.zoneId, weightSlabId: r.weightSlabId } });
    if (existing) await existing.update({ baseRate: r.baseRate, additionalRatePerHalfKg: r.additionalRatePerHalfKg });
    else await DeliveryZoneRate.create(r);
  }
  res.json(new ApiResponse(200, 'Rates saved', { count: clean.length }));
});
