export type Role = 'USER' | 'ADMIN';
export type User = { id: string; name: string; email: string; role: Role };
export type Session = { token: string; user: User };

const KEY = 'eventBooking.session';

/** The signed-in session, kept in localStorage so a refresh keeps you logged in. */
export const sessionStore = {
  load(): Session | null {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? (JSON.parse(raw) as Session) : null;
    } catch {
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
