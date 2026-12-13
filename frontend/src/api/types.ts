/** Shapes returned by the backend API. */
export type EventDto = {
  id: string;
  code: string;
  name: string;
  venue: string;
  description?: string | null;
  posterUrl?: string | null;
  category: string;
  startsAt: string;
  price: number;
  seatsAvailable: number;
};

export type BookingDto = {
  id: string;
  eventId: string;
  userId: string;
  tickets: number;
  totalPrice: number;
  status: 'CONFIRMED' | 'CANCELLED';
  bookedAt: string;
  cancelledAt: string | null;
};

export type MyBookingDto = BookingDto & {
  event: Pick<EventDto, 'id' | 'code' | 'name' | 'venue' | 'category' | 'startsAt'>;
};
