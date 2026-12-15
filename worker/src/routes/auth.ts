// Login with a code sent by email: POST /auth/request-code, POST /auth/verify-code, GET /auth/me.
import { type LoginResponse, RequestCodeSchema, VerifyCodeSchema } from '@librarie/shared';
import { Hono } from 'hono';
import type { AppEnv } from '../env';
import { AppError } from '../lib/errors';
import { signSession } from '../lib/session';
import { parseOrThrow } from '../lib/validate';
import { requireAuth } from '../middleware/auth';
import { jsonLimit } from '../middleware/body-limit';
import { loginGate } from '../services/login-gate';
import { sendMail } from '../services/mailer';
import { findUser } from '../services/users';

const codeMail = (to: string, code: string) => ({
  to,
  subject: `${code} este codul tău pentru PhilaBooks`,
  text: `Codul tău de intrare în PhilaBooks este: ${code}\n\nEste valabil 10 minute. Dacă nu ai cerut tu codul, ignoră acest mesaj.`,
});

export const authRoutes = new Hono<AppEnv>()
  // Unknown emails get the same answer, so the list of users stays private.
  .post('/request-code', jsonLimit, async (c) => {
    const { email } = parseOrThrow(RequestCodeSchema, await c.req.json().catch(() => null));
    if (!(await findUser(c.env, email))) return c.json({ ok: true });
    const gate = loginGate(c.env.LOGIN_GATE, email);
    const result = await gate.issue();
    if (result.status === 'too_many') throw new AppError(429, 'too_many_attempts');
    if (result.status === 'issued') {
      try {
        await sendMail(c.env, codeMail(email, result.code));
      } catch (error) {
        await gate.cancel();
        throw error;
      }
    }
    return c.json({ ok: true });
  })
  .post('/verify-code', jsonLimit, async (c) => {
    const { email, code } = parseOrThrow(VerifyCodeSchema, await c.req.json().catch(() => null));
    const user = await findUser(c.env, email);
    const result = user ? await loginGate(c.env.LOGIN_GATE, email).verify(code) : null;
    if (!user || result?.status !== 'ok') throw new AppError(401, 'bad_code');
    const response: LoginResponse = {
      ...user,
      token: await signSession(email, c.env.JWT_SECRET),
    };
    return c.json(response);
  })
  .get('/me', requireAuth, (c) => c.json(c.get('user')));
