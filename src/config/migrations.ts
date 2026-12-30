import { sequelize } from './db';

export async function runMigrations(): Promise<void> {
  await sequelize.query(`
    ALTER TABLE "otps"
      ALTER COLUMN "email" DROP NOT NULL,
      ALTER COLUMN "codeHash" DROP NOT NULL,
      ADD COLUMN IF NOT EXISTS "phone" VARCHAR(255),
      ADD COLUMN IF NOT EXISTS "sessionId" VARCHAR(255),
      ADD COLUMN IF NOT EXISTS "attempts" INTEGER NOT NULL DEFAULT 0
  `);

  await sequelize.query(`
    CREATE INDEX IF NOT EXISTS "otps_phone_purpose_idx" ON "otps" ("phone", "purpose")
  `);

  await sequelize.query(`
    ALTER TABLE "users"
      ALTER COLUMN "email" DROP NOT NULL
  `);

  await sequelize.query(`
    CREATE UNIQUE INDEX IF NOT EXISTS "users_phone_unique" ON "users" ("phone")
      WHERE "phone" IS NOT NULL
  `);

  await sequelize.query(`
    CREATE TABLE IF NOT EXISTS "user_addresses" (
      "id" UUID PRIMARY KEY,
      "userId" UUID NOT NULL REFERENCES "users" ("id") ON DELETE CASCADE,
      "label" VARCHAR(255),
      "houseNo" VARCHAR(255) NOT NULL,
      "street" VARCHAR(255) NOT NULL,
      "city" VARCHAR(255) NOT NULL,
      "state" VARCHAR(255) NOT NULL,
      "pincode" VARCHAR(10) NOT NULL,
      "isDefault" BOOLEAN NOT NULL DEFAULT false,
      "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  await sequelize.query(`
    CREATE INDEX IF NOT EXISTS "user_addresses_user_id_idx" ON "user_addresses" ("userId")
  `);

  await sequelize.query(`
    ALTER TYPE "enum_otps_purpose" ADD VALUE IF NOT EXISTS 'email_change'
  `);

  await sequelize.query(`
    ALTER TYPE "enum_otps_purpose" ADD VALUE IF NOT EXISTS 'phone_change'
  `);

  await sequelize.query(`
    ALTER TABLE "products"
      ADD COLUMN IF NOT EXISTS "faqs" JSONB NOT NULL DEFAULT '[]'::jsonb
  `);

  console.log('[DB] Migrations applied');
}
