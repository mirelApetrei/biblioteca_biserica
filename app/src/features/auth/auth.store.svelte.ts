// Who is logged in. The token lives in localStorage so people only log in once per device.
import { canAdd, canManage, canSell, type LoginResponse, type SessionUser } from '@librarie/shared';
import { fetchMe, verifyCode } from '../../api/auth.api';

const KEY = 'librarie.session';

class AuthStore {
  token = $state<string | null>(null);
  user = $state<SessionUser | null>(null);

  get isAdmin(): boolean {
    return this.user !== null && canManage(this.user.role);
  }

  get canAdd(): boolean {
    return this.user !== null && canAdd(this.user.role);
  }

  get canSell(): boolean {
    return this.user !== null && canSell(this.user.role);
  }

  /** Loads a saved session, if any. */
  restore(): void {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as LoginResponse | null;
      if (saved?.token && saved.email) this.save(saved);
    } catch {
      localStorage.removeItem(KEY);
    }
  }

  /** Picks up a changed name or role. Offline or on errors the saved one stays. */
  async refresh(): Promise<void> {
    const token = this.token;
    if (!token) return;
    const me = await fetchMe().catch(() => null);
    if (me && this.token === token) this.save({ ...me, token });
  }

  /** Logs in with the emailed code and saves the session. Throws ApiError on failure. */
  async login(email: string, code: string): Promise<void> {
    this.save(await verifyCode(email, code));
  }

  /** Forgets the session on this device. */
  logout(): void {
    this.token = null;
    this.user = null;
    localStorage.removeItem(KEY);
  }

  private save({ token, email, name, role }: LoginResponse): void {
    this.token = token;
    this.user = { email, name, role };
    localStorage.setItem(KEY, JSON.stringify({ token, email, name, role }));
  }
}

export const auth = new AuthStore();
