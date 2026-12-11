import { useCallback } from 'react';
import type { BookingDto } from '../api/types';
import { useAuth } from '../auth/AuthContext';

/** POST /api/bookings/:id/cancel; resolves with the updated booking or throws ApiError. */
export function useCancelBooking() {
  const { api } = useAuth();
  return useCallback(
    async (bookingId: string) => (await api.post<{ booking: BookingDto }>(`/api/bookings/${bookingId}/cancel`)).booking,
    [api],
  );
}
