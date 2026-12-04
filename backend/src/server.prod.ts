import path from 'node:path';
import express from 'express';
import app, { notFound } from './app';
import { config } from './config/env';
import { store } from './repositories/Store';

const DIST_DIR = path.resolve(process.cwd(), 'dist');

// Serve built frontend static files
app.use(express.static(DIST_DIR));

// All non-API routes → index.html (SPA fallback)
app.get('*', (_req, res) => {
  res.sendFile(path.join(DIST_DIR, 'index.html'));
});

const server = app.listen(config.port, () => {
  console.log(`[Grantha] Server running on port ${config.port}`);
  console.log(`[Grantha] Database: data/grantha-db.json`);
  console.log(`[Grantha] Admin passcode: ${config.adminPasscode ? 'configured' : 'not set (use setup form)'}`);
});

// Graceful shutdown
const shutdown = (signal: string) => {
  console.log(`\n[Grantha] ${signal} received. Shutting down...`);
  server.close(() => {
    store.save();
    console.log('[Grantha] Database saved. Bye.');
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000);
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
