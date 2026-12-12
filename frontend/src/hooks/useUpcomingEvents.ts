import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '../api/client';
import type { EventDto } from '../api/types';
import { useAuth } from '../auth/AuthContext';

type State =
  | { status: 'loading' }
  | { status: 'error'; code: string; message: string }
  | { status: 'ready'; events: EventDto[] };

/** Loads upcoming events (GET /api/events, or /api/events/search when filtered); `updateEvent` lets a card reflect a booking without refetching. */
export function useUpcomingEvents(query = '') {
  const { api } = useAuth();
  const [state, setState] = useState<State>({ status: 'loading' });

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setState({ status: 'loading' });
    try {
      const path = query ? `/api/events/search?${query}` : '/api/events';
      const { events } = await api.get<{ events: EventDto[] }>(path);
      setState({ status: 'ready', events });
    } catch (err) {
      setState(
        err instanceof ApiError
          ? { status: 'error', code: err.code, message: err.message }
          : { status: 'error', code: 'UNKNOWN', message: 'Could not load events' },
      );
    }
  }, [api, query]);

  useEffect(() => {
    // Preserve keyed cards and their open dialogs while filters settle.
    void load({ silent: true });
  }, [load]);

  const updateEvent = useCallback((id: string, change: Partial<EventDto>) => {
    setState((s) => (s.status === 'ready' ? { ...s, events: s.events.map((e) => (e.id === id ? { ...e, ...change } : e)) } : s));
  }, []);

  /** Adds or replaces an event, keeping the list in start-time order. */
  const upsertEvent = useCallback((event: EventDto) => {
    setState((s) => {
      if (s.status !== 'ready') return s;
      const others = s.events.filter((e) => e.id !== event.id);
      return { ...s, events: [...others, event].sort((a, b) => a.startsAt.localeCompare(b.startsAt)) };
    });
  }, []);

  const removeEvent = useCallback((id: string) => {
    setState((s) => (s.status === 'ready' ? { ...s, events: s.events.filter((e) => e.id !== id) } : s));
  }, []);

  /** Refetches without the loading state, so cards (and their messages) stay on screen. */
  const refresh = useCallback(() => load({ silent: true }), [load]);

  return { state, reload: () => load(), refresh, updateEvent, upsertEvent, removeEvent };
}
