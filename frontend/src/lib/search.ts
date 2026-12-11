import { endOfLocalDay, startOfLocalDay } from './dates';
import { formatCategory } from './format';

/** Dashboard filters as the form holds them (all strings, '' meaning "not set"). */
export type Filters = {
  name: string;
  venue: string;
  category: string;
  /** yyyy-mm-dd from a date input, in local time. */
  from: string;
  to: string;
  /** Rupees as typed; the API validates the format. */
  minPrice: string;
  maxPrice: string;
};

export const FILTER_FIELDS = ['name', 'venue', 'category', 'from', 'to', 'minPrice', 'maxPrice'] as const;

export const emptyFilters: Filters = { name: '', venue: '', category: '', from: '', to: '', minPrice: '', maxPrice: '' };

/** The API query for these filters; empty when nothing is set. */
export function toSearchParams(filters: Filters): URLSearchParams {
  const params = new URLSearchParams();
  const text = {
    name: filters.name,
    venue: filters.venue,
    category: filters.category,
    minPrice: filters.minPrice,
    maxPrice: filters.maxPrice,
  };
  for (const [key, value] of Object.entries(text)) if (value.trim()) params.set(key, value.trim());
  if (filters.from) params.set('from', startOfLocalDay(filters.from));
  if (filters.to) params.set('to', endOfLocalDay(filters.to));
  return params;
}

const labels: Record<keyof Filters, string> = {
  name: 'Name',
  venue: 'Venue',
  category: 'Category',
  from: 'From',
  to: 'To',
  minPrice: 'Min ₹',
  maxPrice: 'Max ₹',
};

/** "Name: rock"-style labels for every filter that is set, in form order. */
export function activeFilterLabels(filters: Filters): string[] {
  return (Object.keys(labels) as (keyof Filters)[])
    .filter((key) => filters[key].trim())
    .map((key) => `${labels[key]}: ${key === 'category' ? formatCategory(filters[key]) : filters[key].trim()}`);
}
