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

  console.log('[DB] Migrations applied');
}
