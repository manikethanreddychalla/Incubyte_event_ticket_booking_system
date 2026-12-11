import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '../api/client';
import type { MyBookingDto } from '../api/types';
import { useAuth } from '../auth/AuthContext';

type State =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; bookings: MyBookingDto[] };

const newestFirst = (a: MyBookingDto, b: MyBookingDto) => b.bookedAt.localeCompare(a.bookedAt);

/** Loads GET /api/bookings/me, newest first; `replace` swaps in a booking the API returned. */
export function useMyBookings() {
  const { api } = useAuth();
  const [state, setState] = useState<State>({ status: 'loading' });

  const load = useCallback(async () => {
    setState({ status: 'loading' });
    try {
      const { bookings } = await api.get<{ bookings: MyBookingDto[] }>('/api/bookings/me');
      setState({ status: 'ready', bookings: [...bookings].sort(newestFirst) });
    } catch (err) {
      setState({ status: 'error', message: err instanceof ApiError ? err.message : 'Could not load your bookings' });
    }
  }, [api]);

  useEffect(() => {
    void load();
  }, [load]);

  const update = useCallback((id: string, change: Partial<MyBookingDto>) => {
    setState((s) => (s.status === 'ready' ? { ...s, bookings: s.bookings.map((b) => (b.id === id ? { ...b, ...change } : b)) } : s));
  }, []);

  return { state, reload: load, update };
}
