// Request size limits: 64 KB for JSON, 2 MB for images.
import { bodyLimit } from 'hono/body-limit';

const tooLarge = (c: { json: (body: object, status: 413) => Response }) =>
  c.json({ error: 'payload_too_large' }, 413);

export const jsonLimit = bodyLimit({ maxSize: 64 * 1024, onError: tooLarge });
export const imageLimit = bodyLimit({ maxSize: 2 * 1024 * 1024, onError: tooLarge });
