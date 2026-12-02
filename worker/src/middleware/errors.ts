// Converts thrown errors into JSON responses without leaking internals.
import type { ErrorHandler } from 'hono';
import { HTTPException } from 'hono/http-exception';
import type { AppEnv } from '../env';
import { AppError } from '../lib/errors';

export const handleError: ErrorHandler<AppEnv> = (err, c) => {
  if (err instanceof AppError) {
    return c.json({ error: err.code, details: err.details }, err.status as 400);
  }
  if (err instanceof HTTPException) return err.getResponse();
  console.error('Unhandled error', err);
  return c.json({ error: 'internal_error' }, 500);
};
