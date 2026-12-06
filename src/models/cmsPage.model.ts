import { DataTypes, Model, type CreationOptional } from 'sequelize';
import { sequelize } from '../config/db';

export type CmsSlug = 'privacy' | 'terms' | 'refunds';

class CmsPage extends Model {
  declare id: CreationOptional<string>;
  declare slug: CmsSlug;
  declare title: string;
  declare description: string;
  declare content: string;
  declare readonly createdAt: CreationOptional<Date>;
  declare readonly updatedAt: CreationOptional<Date>;
}

CmsPage.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    slug: {
      type: DataTypes.STRING(50),
      allowNull: false,
      unique: true,
    },
    title: {
      type: DataTypes.STRING(200),
      allowNull: false,
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: false,
      defaultValue: '',
    },
    content: {
      type: DataTypes.TEXT('long'),
      allowNull: false,
      defaultValue: '',
    },
  },
  {
    sequelize,
    modelName: 'CmsPage',
    tableName: 'cms_pages',
    timestamps: true,
    indexes: [{ unique: true, fields: ['slug'] }],
  }
);

export const CMS_SLUGS: CmsSlug[] = ['privacy', 'terms', 'refunds'];

export const CMS_DEFAULTS: Record<CmsSlug, { title: string; description: string; content: string }> = {
  privacy: {
    title: 'Privacy Policy',
    description: 'How bharatSe collects, uses, protects and shares your information when you shop with us.',
    content: `<p>Your privacy is important to us. This Privacy Policy explains how BharatSe collects, uses and protects your personal information when you use bharatse.com and our services.</p>
<h2>1. Information We Collect</h2>
<p>Personal information: name, email address, phone number, shipping and billing addresses, and payment details when you create an account or place an order.</p>
<p>Usage data: pages visited, time spent on the site, browser type, device information and IP address.</p>
<p>Cookies: we use cookies and similar technologies to keep your session working, remember your preferences and understand how the store is used.</p>
<h2>2. How We Use Your Information</h2>
<p>To process and fulfil orders, including shipping, returns and refunds. To send order updates and, with your consent, occasional news about new collections. To improve the website, products and services using feedback and aggregate usage patterns. To detect fraud, prevent misuse and meet our legal obligations.</p>
<h2>3. Information Sharing</h2>
<p>We do not sell or rent your personal information. We share only what is needed with payment processors, shipping partners and service providers who help us run the store. We may disclose information when required by law or in response to a valid request from a public authority.</p>
<h2>4. Data Security</h2>
<p>Payment transactions are encrypted, and we do not store card details on our servers. Access to customer information is limited to authorised staff. No method of transmission over the internet is completely secure, but we review our safeguards regularly.</p>
<h2>5. Your Rights</h2>
<p>You may request access to, correction of, or deletion of your personal information by writing to privacy@bharatse.com. You can unsubscribe from marketing emails at any time using the link in the message.</p>
<h2>6. Contact</h2>
<p>Questions about this policy can be sent to privacy@bharatse.com or to BharatSe, Mumbai, Maharashtra, India.</p>`,
  },
  terms: {
    title: 'Terms & Conditions',
    description: 'The rules that apply when you browse bharatSe, create an account or place an order.',
    content: `<p>Welcome to BharatSe. By accessing bharatse.com or placing an order, you agree to the terms below. Please read them carefully before making a purchase.</p>
<h2>1. General</h2>
<p>This website is operated by BharatSe. Throughout the site, "we", "us" and "our" refer to BharatSe. We may update these terms from time to time. The current version is always the one published on this page.</p>
<h2>2. Products & Pricing</h2>
<p>All products are subject to availability. Prices may change without notice, and we may limit quantities where stock is scarce. We take care to show colours and images accurately, but screen settings can affect how a product appears.</p>
<h2>3. Orders & Payment</h2>
<p>Placing an order is an offer to buy. We may accept, decline or cancel an order, particularly where fraud or an unauthorised transaction is suspected. Payment must be received in full before dispatch. We accept UPI, cards, net banking, wallets and cash on delivery where available.</p>
<h2>4. Shipping & Delivery</h2>
<p>Orders are usually dispatched within two to three business days. Delivery estimates depend on the destination and are not guaranteed. Risk and ownership of goods pass to you when the carrier delivers the order.</p>
<h2>5. Returns, Refunds & Replacements</h2>
<p>We offer an easy 7-day return window from the date of delivery for eligible products. Items must be unused, in original condition and in original packaging. Refunds are processed to the original payment method after the returned item is received and verified, normally within 5–7 business days.</p>
<h2>6. Contact</h2>
<p>For questions about these terms, email support@bharatse.com or write to BharatSe, Mumbai, Maharashtra, India.</p>`,
  },
  refunds: {
    title: 'Refund & Return Policy',
    description: 'Returns, exchanges and how refunds are processed for BharatSe orders.',
    content: `<p>At BharatSe we want you to love what you buy. If something is not right, our return and refund process is designed to be straightforward.</p>
<h2>1. Return Eligibility</h2>
<p>Most items can be returned within 7 days of delivery for a refund or exchange. Items must be unworn, unwashed and in original condition with tags attached. Underwear, swimwear, socks and items marked as final sale cannot be returned.</p>
<h2>2. How to Initiate a Return</h2>
<p>Sign in to your BharatSe account and open My Orders, then choose the item and the reason for return. We arrange a pickup within two to three business days. You can also contact support@bharatse.com for help.</p>
<h2>3. Refund Process</h2>
<p>Once the return is received and inspected, we confirm approval by email. Approved refunds are processed within five to seven business days to the original payment method. Cash on delivery refunds are sent to a bank account or store credit, as you prefer. Shipping charges are refundable only when the return is due to our error.</p>
<h2>4. Exchanges</h2>
<p>We offer free exchanges for a different size or colour of the same item, subject to availability. If the replacement is unavailable, we issue a full refund instead.</p>
<h2>5. Damaged or Defective Items</h2>
<p>Contact us within 48 hours of delivery with your order ID and photos. We will arrange a pickup and send a replacement or issue a full refund, including shipping.</p>
<h2>6. Contact</h2>
<p>For any return or refund question, email support@bharatse.com or call 1800-123-4567, Monday to Saturday, 10 AM to 7 PM.</p>`,
  },
};

export async function ensureDefaultCmsPages(): Promise<void> {
  for (const slug of CMS_SLUGS) {
    const exists = await CmsPage.findOne({ where: { slug } });
    if (!exists) await CmsPage.create({ slug, ...CMS_DEFAULTS[slug] });
  }
}

export default CmsPage;
