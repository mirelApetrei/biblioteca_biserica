// Who is logged in. The token lives in localStorage so staff only log in once per device.
import type { SessionUser } from '@librarie/shared';
import { login } from '../../api/auth.api';

const KEY = 'librarie.session';

interface Stored extends SessionUser {
  token: string;
}

class AuthStore {
  token = $state<string | null>(null);
  user = $state<SessionUser | null>(null);

  get isAdmin(): boolean {
    return this.user?.role === 'admin';
  }

  /** Loads a saved session, if any. */
  restore(): void {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Stored | null;
      if (saved?.token) {
        this.token = saved.token;
        this.user = { name: saved.name, role: saved.role };
      }
    } catch {
      localStorage.removeItem(KEY);
    }
  }

  /** Logs in with name + PIN and saves the session. Throws ApiError on failure. */
  async login(name: string, pin: string): Promise<void> {
    const { token, ...user } = await login(name, pin);
    this.token = token;
    this.user = user;
    localStorage.setItem(KEY, JSON.stringify({ token, ...user }));
  }

  /** Forgets the session on this device. */
  logout(): void {
    this.token = null;
    this.user = null;
    localStorage.removeItem(KEY);
  }
}

export const auth = new AuthStore();
