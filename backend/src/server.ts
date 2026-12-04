import { createServer as createViteServer } from 'vite';
import app, { notFound } from './app';
import { config } from './config/env';
import { store } from './repositories/Store';

async function startServer() {
  try {
    // Database state auto-loaded on Store instantiation
    console.log(`[Grantha] Database loaded from data/grantha-db.json`);

    // Create Vite dev server in middleware mode
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });

    // Mount backend API under Vite
    app.use(vite.middlewares);

    // After Vite handles HMR and static assets, 404 for unmatched API routes
    app.use(notFound);

    // Start listening
    const server = app.listen(config.port, () => {
      console.log(`[Grantha] Backend server running on http://localhost:${config.port}`);
      console.log(`[Grantha] Session idle timeout: ${config.sessionIdleMs / 1000}s`);
      console.log(`[Grantha] Admin passcode configured: ${config.adminPasscode ? 'Yes' : 'No (use default)'}`);
      console.log(`[Grantha] Reference date for demo: ${config.referenceDate}`);
    });

    // Graceful shutdown
    const shutdown = async (signal: string) => {
      console.log(`\n[Grantha] Received ${signal}. Shutting down gracefully...`);
      server.close(() => {
        store.save();
        console.log('[Grantha] Database saved. Server closed.');
        process.exit(0);
      });
      setTimeout(() => {
        console.error('[Grantha] Forced shutdown after timeout.');
        process.exit(1);
      }, 10000);
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  } catch (err) {
    console.error('[Grantha] Failed to start server:', err);
    process.exit(1);
  }
}

startServer();
