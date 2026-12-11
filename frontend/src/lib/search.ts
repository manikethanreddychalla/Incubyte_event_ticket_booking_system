/** Dashboard filters as the form holds them (all strings, '' meaning "not set"). */
export type Filters = {
  name: string;
  venue: string;
};

export const emptyFilters: Filters = { name: '', venue: '' };

/** The API query for these filters; empty when nothing is set. */
export function toSearchParams(filters: Filters): URLSearchParams {
  const params = new URLSearchParams();
  const text = { name: filters.name, venue: filters.venue };
  for (const [key, value] of Object.entries(text)) if (value.trim()) params.set(key, value.trim());
  return params;
}
