import app from './app';
import { syncDatabase, seedDefaultAdmin } from './models';
import { ENV } from './config/env';

async function start() {
  await syncDatabase(false, ENV.NODE_ENV !== 'production');
  await seedDefaultAdmin();

  app.listen(ENV.PORT, () => {
    console.log(`[Server] Running on ${ENV.APP_BASE_URL} (${ENV.NODE_ENV})`);
  });
}

start().catch((err) => {
  console.error('[Server] Failed to start:', err);
  process.exit(1);
});
