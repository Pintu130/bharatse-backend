import { DataTypes, Model, type CreationOptional } from 'sequelize';
import { sequelize } from '../config/db';

export type SiteFaq = {
  question: string;
  answer: string;
};

export type SiteSettingsData = {
  siteName: string;
  siteDescription: string;
  siteTagline: string;
  logo: string;
  announcement: string;
  maintenanceMode: boolean;
  contactEmail: string;
  contactPhone: string;
  businessHours: string;
  wholesaleEmail: string;
  newsletterEmail: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
  deliveryInfo: string;
  packingTime: string;
  returnWindowDays: number;
  socialInstagram: string;
  socialFacebook: string;
  socialX: string;
  socialPinterest: string;
  socialYoutube: string;
  socialTiktok: string;
  freeDeliveryThreshold: number;
  volumetricDivisor: number;
  originPinCode: string;
  defaultFreeShippingNotice: string;
  gstSlabThreshold: number;
  gstLowerRate: number;
  gstUpperRate: number;
  faqs: SiteFaq[];
  [key: string]: unknown;
};

export const SITE_SETTINGS_KEY = 'default';

export const DEFAULT_SITE_SETTINGS: SiteSettingsData = {
  siteName: 'bharatSe',
  siteDescription: 'Shop thoughtfully chosen kitchen, bathroom and household essentials for Indian homes.',
  siteTagline: 'Wear the Difference',
  logo: '',
  announcement: 'Join the list — get 10% off your next order. Sign up',
  maintenanceMode: false,
  contactEmail: 'hello@bharatse.in',
  contactPhone: '+91 90000 00000',
  businessHours: 'Mon–Sat, 9am–7pm',
  wholesaleEmail: 'sales@bharatse.in',
  newsletterEmail: 'hello@bharatse.in',
  addressLine1: '',
  addressLine2: '',
  city: '',
  state: '',
  pincode: '',
  country: 'India',
  deliveryInfo: 'Doorstep delivery in cities & towns',
  packingTime: '1–2 working days',
  returnWindowDays: 7,
  socialInstagram: '',
  socialFacebook: '',
  socialX: '',
  socialPinterest: '',
  socialYoutube: '',
  socialTiktok: '',
  freeDeliveryThreshold: 999,
  volumetricDivisor: 5000,
  originPinCode: '400001',
  defaultFreeShippingNotice: 'Free delivery on orders above ₹999',
  gstSlabThreshold: 2500,
  gstLowerRate: 5,
  gstUpperRate: 18,
  faqs: [
    {
      question: 'Do you offer cash on delivery?',
      answer: 'No. We currently accept online payments only, so every order is paid securely at checkout.',
    },
    {
      question: 'When will my order be shipped?',
      answer: 'Orders are usually packed within {{packingTime}}. Shipping is free on orders above ₹{{freeDeliveryThreshold}}, and delivery timelines are shared with your tracking updates.',
    },
    {
      question: 'How can I track my order?',
      answer: 'Sign in, open My Orders and tap View on the order you want to check. The detail page shows the latest status and a full tracking timeline.',
    },
    {
      question: 'Can I cancel my order?',
      answer: 'Yes, you can cancel from the order detail page before the order ships. Once it has shipped, cancellation is no longer available online.',
    },
    {
      question: 'What is your return policy?',
      answer: 'Eligible items can be returned within {{returnWindowDays}} days of delivery. Please check the Returns & refunds section in our Terms & Conditions for full details.',
    },
    {
      question: 'Do you provide a GST invoice?',
      answer: 'Yes. A GST invoice is included with every order, so your purchase stays clean and easy to record.',
    },
  ],
};

class SiteSetting extends Model {
  declare id: CreationOptional<string>;
  declare key: string;
  declare value: SiteSettingsData;
  declare readonly createdAt: CreationOptional<Date>;
  declare readonly updatedAt: CreationOptional<Date>;
}

SiteSetting.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    key: { type: DataTypes.STRING(40), allowNull: false, unique: true },
    value: { type: DataTypes.JSONB, allowNull: false, defaultValue: {} },
  },
  { sequelize, modelName: 'SiteSetting', tableName: 'site_settings', timestamps: true }
);

export async function ensureDefaultSiteSettings(): Promise<SiteSetting> {
  const [row] = await SiteSetting.findOrCreate({
    where: { key: SITE_SETTINGS_KEY },
    defaults: { key: SITE_SETTINGS_KEY, value: { ...DEFAULT_SITE_SETTINGS } },
  });
  return row;
}

export async function getSiteSettings(): Promise<SiteSettingsData> {
  const row = await ensureDefaultSiteSettings();
  return { ...DEFAULT_SITE_SETTINGS, ...(row.value || {}) };
}

export default SiteSetting;
