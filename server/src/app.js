import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { config } from './config.js';
import recordsRouter from './routes/records.js';
import authRouter from './routes/auth.js';
import { errorHandler, notFound } from './middleware/errors.js';

export const publicDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../public');

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(cors({ origin: config.clientOrigin }));
  app.use(express.json({ limit: '100kb' }));
  if (config.env !== 'test') app.use(morgan('dev'));

  app.use('/covers', express.static(path.join(publicDir, 'covers'), { maxAge: '7d', fallthrough: false }));

  app.get('/api/health', (_req, res) =>
    res.json({ ok: true, db: mongoose.connection.readyState === 1 ? 'up' : 'down' }),
  );
  app.get('/api/store', (_req, res) => res.json({ store: config.store }));
  app.use('/api/auth', authRouter);
  app.use('/api/records', recordsRouter);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
