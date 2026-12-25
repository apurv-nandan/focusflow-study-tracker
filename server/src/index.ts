import './utils/loadEnv.js';
import { createApp } from './app.js';
import { storageService } from './services/storageService.js';

const PORT = Number(process.env.PORT ?? 4000);
const HOST = process.env.HOST ?? '0.0.0.0';
const app = createApp();

const server = app.listen(PORT, HOST, () => {
  console.log(`[FocusFlow API] Listening on http://${HOST}:${PORT}`);
});

const shutdown = (signal: string) => {
  console.log(`[FocusFlow API] Received ${signal}, shutting down gracefully...`);
  server.close(() => {
    storageService.close();
    process.exit(0);
  });
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
