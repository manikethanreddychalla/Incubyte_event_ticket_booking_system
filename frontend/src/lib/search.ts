/** Dashboard filters as the form holds them (all strings, '' meaning "not set"). */
export type Filters = {
  name: string;
};

export const emptyFilters: Filters = { name: '' };

/** The API query for these filters; empty when nothing is set. */
export function toSearchParams(filters: Filters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.name.trim()) params.set('name', filters.name.trim());
  return params;
}
