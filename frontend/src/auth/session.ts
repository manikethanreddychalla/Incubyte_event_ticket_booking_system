export type Role = 'USER' | 'ADMIN';
export type User = { id: string; name: string; email: string; role: Role };
export type Session = { token: string; user: User };

const KEY = 'eventBooking.session';

/** The signed-in session, kept in localStorage so a refresh keeps you logged in. */
export const sessionStore = {
  load(): Session | null {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return null;
      const parsed: unknown = JSON.parse(raw);
      if (
        typeof parsed !== 'object' || parsed === null ||
        !('token' in parsed) || typeof parsed.token !== 'string' || !parsed.token ||
        !('user' in parsed) || typeof parsed.user !== 'object' || parsed.user === null
      ) {
        localStorage.removeItem(KEY);
        return null;
      }
      const user = parsed.user as Record<string, unknown>;
      if (
        typeof user.id !== 'string' || !user.id ||
        typeof user.name !== 'string' ||
        typeof user.email !== 'string' ||
        (user.role !== 'ADMIN' && user.role !== 'USER')
      ) {
        localStorage.removeItem(KEY);
        return null;
      }
      return parsed as Session;
    } catch {
      try { localStorage.removeItem(KEY); } catch { /* unavailable storage */ }
      return null;
    }
  },
  save(session: Session): void {
    localStorage.setItem(KEY, JSON.stringify(session));
  },
  clear(): void {
    localStorage.removeItem(KEY);
  },
};
