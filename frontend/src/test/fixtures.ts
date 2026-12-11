export const asha = { id: 'u1', name: 'Asha', email: 'asha@example.com', role: 'USER' as const };
export const admin = { id: 'a1', name: 'Admin', email: 'admin@example.com', role: 'ADMIN' as const };

/** Puts a signed-in session in localStorage, as a previous visit would have left it. */
export function storeSession(user: typeof asha | typeof admin = asha, token = 'tok-stored') {
  localStorage.setItem('eventBooking.session', JSON.stringify({ token, user }));
}

export type EventFixture = {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: string;
  startsAt: string;
  price: number;
  seatsAvailable: number;
};

let n = 0;
/** An upcoming event as GET /api/events returns it. */
export function anEvent(overrides: Partial<EventFixture> = {}): EventFixture {
  n += 1;
  return {
    id: `e${n}`,
    code: `EVT-${n}`,
    name: `Event ${n}`,
    venue: 'Shilpakala Vedika',
    category: 'CONCERT',
    startsAt: '2099-02-10T13:30:00.000Z',
    price: 500,
    seatsAvailable: 50,
    ...overrides,
  };
}

/** A booking as GET /api/bookings/me returns it (with its event summary). */
export function aBooking(overrides: Record<string, unknown> = {}, event: Partial<EventFixture> = {}) {
  n += 1;
  const ev = { id: `e${n}`, code: `EVT-${n}`, name: `Event ${n}`, venue: 'HITEX', category: 'CONCERT', startsAt: '2099-02-10T13:30:00.000Z', ...event };
  return {
    id: `b${n}`,
    eventId: ev.id,
    userId: 'u1',
    tickets: 2,
    totalPrice: 1000,
    status: 'CONFIRMED',
    bookedAt: '2026-12-01T04:30:00.000Z',
    cancelledAt: null,
    event: ev,
    ...overrides,
  };
}
