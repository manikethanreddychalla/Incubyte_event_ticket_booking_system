import { formatCategory } from './format';

/** Must match the backend's EVENT_CATEGORIES. */
export const CATEGORIES = ['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE'] as const;

export const categoryOptions = CATEGORIES.map((value) => ({ value, label: formatCategory(value) }));
