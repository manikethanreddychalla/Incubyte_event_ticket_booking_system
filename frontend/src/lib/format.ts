/** Display formatting: the user's local time zone, Indian rupees. */
const dateTime = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });

export const formatDateTime = (iso: string): string => dateTime.format(new Date(iso));

export const formatPrice = (amount: number): string => rupees.format(amount);

export const formatCategory = (category: string): string =>
  category.charAt(0) + category.slice(1).toLowerCase();

export function seatsLabel(seats: number): string {
  if (seats === 0) return 'Sold out';
  return `${seats} ${seats === 1 ? 'seat' : 'seats'} left`;
}
