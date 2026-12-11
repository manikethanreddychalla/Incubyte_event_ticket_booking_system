import { useMemo } from 'react';
import type { EventDto } from '../api/types';
import { useAuth } from '../auth/AuthContext';

/** Admin-only event endpoints; each resolves with the API's result or throws ApiError. */
export function useAdminEvents() {
  const { api } = useAuth();
  return useMemo(
    () => ({
      create: async (body: object) => (await api.post<{ event: EventDto }>('/api/events', body)).event,
      update: async (id: string, body: object) => (await api.put<{ event: EventDto }>(`/api/events/${id}`, body)).event,
      remove: (id: string) => api.delete<void>(`/api/events/${id}`),
      addSeats: async (id: string, seats: number) =>
        (await api.post<{ event: EventDto }>(`/api/events/${id}/add-seats`, { seats })).event,
    }),
    [api],
  );
}
