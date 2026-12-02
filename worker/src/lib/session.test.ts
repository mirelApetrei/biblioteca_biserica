// Tests for signing and verifying login tokens.
import { describe, expect, it } from 'vitest';
import { signSession, verifySession } from './session';

const SECRET = 'test-secret-with-enough-length-1234567890';

describe('session tokens', () => {
  it('round-trips a user', async () => {
    const token = await signSession({ name: 'Mirel', role: 'admin' }, SECRET);
    expect(await verifySession(token, SECRET)).toEqual({ name: 'Mirel', role: 'admin' });
  });

  it('rejects a token signed with another secret', async () => {
    const token = await signSession(
      { name: 'Ana', role: 'staff' },
      'other-secret-other-secret-1234567',
    );
    expect(await verifySession(token, SECRET)).toBeNull();
  });

  it('rejects a tampered token', async () => {
    const token = await signSession({ name: 'Ana', role: 'staff' }, SECRET);
    const [h, p, s] = token.split('.');
    const forged = btoa(JSON.stringify({ sub: 'Ana', role: 'admin', exp: 9999999999 }));
    expect(await verifySession(`${h}.${forged}.${s}`, SECRET)).toBeNull();
    expect(p).toBeTruthy();
  });

  it('rejects an expired token', async () => {
    const longAgo = Math.floor(Date.now() / 1000) - 60 * 24 * 3600;
    const token = await signSession({ name: 'Ana', role: 'staff' }, SECRET, longAgo);
    expect(await verifySession(token, SECRET)).toBeNull();
  });

  it('rejects garbage', async () => {
    expect(await verifySession('not-a-token', SECRET)).toBeNull();
  });
});
