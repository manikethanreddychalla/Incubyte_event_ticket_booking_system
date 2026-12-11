/** Dashboard filters as the form holds them (all strings, '' meaning "not set"). */
export type Filters = {
  name: string;
  venue: string;
  category: string;
};

export const emptyFilters: Filters = { name: '', venue: '', category: '' };

/** The API query for these filters; empty when nothing is set. */
export function toSearchParams(filters: Filters): URLSearchParams {
  const params = new URLSearchParams();
  const text = { name: filters.name, venue: filters.venue, category: filters.category };
  for (const [key, value] of Object.entries(text)) if (value.trim()) params.set(key, value.trim());
  return params;
}
