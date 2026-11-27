import { createApp } from './app.js';
import { connectDB, disconnectDB } from './db.js';
import { config } from './config.js';

await connectDB();
const server = createApp().listen(config.port, () =>
  console.log(`API listening on http://localhost:${config.port}`),
);

const shutdown = (signal) => {
  console.log(`${signal} received, shutting down`);
  server.close(async () => {
    await disconnectDB();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000).unref();
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
