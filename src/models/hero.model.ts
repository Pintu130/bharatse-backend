import { DataTypes, Model, type CreationOptional } from 'sequelize';
import { sequelize } from '../config/db';

export type HeroSlide = { image: string; link: string; title: string; isActive: boolean };

class HeroSetting extends Model {
  declare id: CreationOptional<string>;
  declare slides: HeroSlide[];
  declare readonly createdAt: CreationOptional<Date>;
  declare readonly updatedAt: CreationOptional<Date>;
}

HeroSetting.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    slides: { type: DataTypes.JSONB, allowNull: false, defaultValue: [] },
  },
  { sequelize, modelName: 'HeroSetting', tableName: 'hero_settings', timestamps: true }
);

export const HERO_DEFAULT_SLIDES: HeroSlide[] = [
  { image: '/images/hero/bathroom.jpg', title: 'Bathroom accessories', link: '#categories', isActive: true },
  { image: '/images/hero/designer.jpg', title: 'Designer products', link: '#bestsellers', isActive: true },
  { image: '/images/hero/kitchen.jpg', title: 'Kitchen collection', link: '#categories', isActive: true },
];

export async function ensureDefaultHero(): Promise<void> {
  const count = await HeroSetting.count();
  if (count === 0) await HeroSetting.create({ slides: HERO_DEFAULT_SLIDES });
}

export default HeroSetting;
