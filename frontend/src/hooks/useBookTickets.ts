import { useCallback } from 'react';
import type { BookingDto } from '../api/types';
import { useAuth } from '../auth/AuthContext';

/** POST /api/events/:id/book; resolves with the booking or throws ApiError. */
export function useBookTickets() {
  const { api } = useAuth();
  return useCallback(
    async (eventId: string, tickets: number) =>
      (await api.post<{ booking: BookingDto }>(`/api/events/${eventId}/book`, { tickets })).booking,
    [api],
  );
}
