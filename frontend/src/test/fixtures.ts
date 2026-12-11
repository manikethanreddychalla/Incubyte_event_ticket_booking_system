export const asha = { id: 'u1', name: 'Asha', email: 'asha@example.com', role: 'USER' as const };
export const admin = { id: 'a1', name: 'Admin', email: 'admin@example.com', role: 'ADMIN' as const };

/** Puts a signed-in session in localStorage, as a previous visit would have left it. */
export function storeSession(user: typeof asha | typeof admin = asha, token = 'tok-stored') {
  localStorage.setItem('eventBooking.session', JSON.stringify({ token, user }));
}
