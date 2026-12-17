// POST /images uploads a cover (auth required); GET /img/:key serves it publicly.
import { COVER_KEY_PATTERN } from '@librarie/shared';
import { Hono } from 'hono';
import type { AppEnv } from '../env';
import { AppError } from '../lib/errors';
import { sha256Hex } from '../lib/hash';
import { requireAuth, requireSeller } from '../middleware/auth';
import { imageLimit } from '../middleware/body-limit';
import { createImageStore } from '../services/image-store';

const isJpeg = (b: Uint8Array) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;

/** Any librarian may upload: a photo does nothing until a book uses it, and that is checked.
 * Upload: `?thumbOf=<hash>` stores the 320 px thumbnail next to the full image. */
export const imageUploadRoutes = new Hono<AppEnv>()
  .use(requireAuth, requireSeller)
  .post('/', imageLimit, async (c) => {
    const bytes = await c.req.arrayBuffer();
    if (bytes.byteLength === 0 || !isJpeg(new Uint8Array(bytes))) {
      throw new AppError(415, 'jpeg_required');
    }
    const thumbOf = c.req.query('thumbOf');
    if (thumbOf && !/^[a-f0-9]{64}$/.test(thumbOf)) throw new AppError(400, 'invalid_request');
    const hash = thumbOf ?? (await sha256Hex(bytes));
    const key = thumbOf ? `${thumbOf}-320.jpg` : `${hash}.jpg`;
    await createImageStore(c.env).put(key, bytes);
    return c.json({ hash, url: `${c.env.PUBLIC_BASE_URL}/img/${hash}.jpg` });
  });

/** Public, immutable, content-addressed images. */
export const imageServeRoutes = new Hono<AppEnv>().get('/:key', async (c) => {
  const key = c.req.param('key');
  if (!COVER_KEY_PATTERN.test(key)) throw new AppError(404, 'not_found');
  const image = await createImageStore(c.env).get(key);
  if (!image) throw new AppError(404, 'not_found');
  return new Response(image.body, {
    headers: {
      'Content-Type': image.contentType,
      'Cache-Control': 'public, max-age=31536000, immutable',
      'Access-Control-Allow-Origin': '*',
    },
  });
});
