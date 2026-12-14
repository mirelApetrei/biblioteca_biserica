// Tests for login codes: expiry, single use, attempt limit and resend limits.
import { describe, expect, it } from 'vitest';
import { createFakeLoginGate } from '../../test/fake-login-gate';
import { CODE_TTL_MS, loginGate, MAX_ATTEMPTS, RESEND_WAIT_MS, randomCode } from './login-gate';

const T0 = 1_800_000_000_000;
const other = (code: string) => (code === '000000' ? '111111' : '000000');

async function issued() {
  const gate = loginGate(createFakeLoginGate(), 'ana@example.com');
  const result = await gate.issue(T0);
  if (result.status !== 'issued') throw new Error('expected a code');
  return { gate, code: result.code };
}

describe('login gate', () => {
  it('makes 6-digit codes', () => {
    for (let i = 0; i < 100; i++) expect(randomCode()).toMatch(/^\d{6}$/);
  });

  it('accepts the right code once', async () => {
    const { gate, code } = await issued();
    expect((await gate.verify(code, T0 + 1000)).status).toBe('ok');
    expect((await gate.verify(code, T0 + 2000)).status).toBe('expired');
  });

  it('rejects the code after 10 minutes', async () => {
    const { gate, code } = await issued();
    expect((await gate.verify(code, T0 + CODE_TTL_MS)).status).toBe('expired');
  });

  it('burns the code after 5 wrong attempts', async () => {
    const { gate, code } = await issued();
    for (let i = 0; i < MAX_ATTEMPTS; i++) {
      expect((await gate.verify(other(code), T0 + i)).status).toBe('wrong');
    }
    expect((await gate.verify(code, T0 + 100)).status).toBe('expired');
  });

  it('waits a minute between codes and allows 5 per hour', async () => {
    const { gate } = await issued();
    expect((await gate.issue(T0 + 1000)).status).toBe('wait');
    for (let i = 1; i < 5; i++) {
      expect((await gate.issue(T0 + i * RESEND_WAIT_MS)).status).toBe('issued');
    }
    expect((await gate.issue(T0 + 10 * RESEND_WAIT_MS)).status).toBe('too_many');
    expect((await gate.issue(T0 + 61 * RESEND_WAIT_MS)).status).toBe('issued');
  });

  it('allows an immediate retry when the email could not be sent', async () => {
    const { gate, code } = await issued();
    await gate.cancel();
    expect((await gate.verify(code, T0 + 1)).status).toBe('expired');
    expect((await gate.issue(T0 + 2)).status).toBe('issued');
  });
});
