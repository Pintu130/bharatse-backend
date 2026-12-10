import app from './app';
import { syncDatabase, seedDefaultAdmin, ensureDefaultCmsPages, ensureDefaultHero, ensureDefaultDeliverySetup } from './models';
import { runMigrations } from './config/migrations';
import { ENV } from './config/env';

async function start() {
  await syncDatabase(false, ENV.NODE_ENV !== 'production');
  await runMigrations();
  await seedDefaultAdmin();
  await ensureDefaultCmsPages();
  await ensureDefaultHero();
  await ensureDefaultDeliverySetup();

  app.listen(ENV.PORT, () => {
    console.log(`[Server] Running on ${ENV.APP_BASE_URL} (${ENV.NODE_ENV})`);
  });
}

start().catch((err) => {
  console.error('[Server] Failed to start:', err);
  process.exit(1);
});
