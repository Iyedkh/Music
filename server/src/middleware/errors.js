import { ZodError } from 'zod';
import mongoose from 'mongoose';

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const notFound = (req, _res, next) => next(new HttpError(404, `Not found: ${req.method} ${req.path}`));

// Express identifies error handlers by arity, so all four params are required.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: 'ValidationError',
      details: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
    });
  }
  if (err instanceof mongoose.Error.ValidationError) {
    return res.status(400).json({
      error: 'ValidationError',
      details: Object.values(err.errors).map((e) => ({ path: e.path, message: e.message })),
    });
  }
  if (err instanceof mongoose.Error.CastError) {
    return res.status(400).json({ error: 'InvalidId', message: `Invalid ${err.path}` });
  }
  if (err?.code === 11000) {
    return res
      .status(409)
      .json({ error: 'Conflict', message: `Duplicate ${Object.keys(err.keyValue ?? {}).join(', ')}` });
  }
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'BadJSON', message: 'Malformed JSON body' });
  }
  const status = err.status ?? err.statusCode ?? 500;
  if (status >= 500) console.error(err);
  res.status(status).json({
    error: status >= 500 ? 'ServerError' : 'Error',
    message: status >= 500 ? 'Internal server error' : err.message,
  });
}
