import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '../api/client';
import type { EventDto } from '../api/types';
import { useAuth } from '../auth/AuthContext';

type State =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; events: EventDto[] };

/** Loads GET /api/events; `updateEvent` lets a card reflect a booking without refetching. */
export function useUpcomingEvents() {
  const { api } = useAuth();
  const [state, setState] = useState<State>({ status: 'loading' });

  const load = useCallback(async () => {
    setState({ status: 'loading' });
    try {
      const { events } = await api.get<{ events: EventDto[] }>('/api/events');
      setState({ status: 'ready', events });
    } catch (err) {
      setState({ status: 'error', message: err instanceof ApiError ? err.message : 'Could not load events' });
    }
  }, [api]);

  useEffect(() => {
    void load();
  }, [load]);

  const updateEvent = useCallback((id: string, change: Partial<EventDto>) => {
    setState((s) => (s.status === 'ready' ? { ...s, events: s.events.map((e) => (e.id === id ? { ...e, ...change } : e)) } : s));
  }, []);

  return { state, reload: load, updateEvent };
}
