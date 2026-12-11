const pad = (n: number, width = 2) => String(Math.abs(n)).padStart(width, '0');

/** ISO 8601 in the browser's local time with its offset, e.g. 2027-03-01T19:30:00.000+05:30. */
export function toOffsetIso(date: Date): string {
  const offset = -date.getTimezoneOffset();
  const sign = offset >= 0 ? '+' : '-';
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}.${pad(date.getMilliseconds(), 3)}` +
    `${sign}${pad(Math.trunc(offset / 60))}:${pad(offset % 60)}`
  );
}

/** "2027-03-01" from a date input → the first or last millisecond of that local day. */
export const startOfLocalDay = (day: string): string => toOffsetIso(new Date(`${day}T00:00:00`));
export const endOfLocalDay = (day: string): string => toOffsetIso(new Date(`${day}T23:59:59.999`));
