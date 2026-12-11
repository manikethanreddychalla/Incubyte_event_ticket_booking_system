import type { Filters } from '../lib/search';
import { categoryOptions } from '../lib/categories';
import { SelectField } from './SelectField';
import { TextField } from './TextField';

type Props = {
  filters: Filters;
  onChange: (filters: Filters) => void;
};

export function SearchFilters({ filters, onChange }: Props) {
  const set = (field: keyof Filters) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    onChange({ ...filters, [field]: e.target.value });

  return (
    <form role="search" aria-label="Filter events" onSubmit={(e) => e.preventDefault()} className="mb-6 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <TextField label="Name" placeholder="Search by name" value={filters.name} onChange={set('name')} />
        <TextField label="Venue" placeholder="Any venue" value={filters.venue} onChange={set('venue')} />
        <SelectField
          label="Category"
          value={filters.category}
          onChange={set('category')}
          options={[{ value: '', label: 'All categories' }, ...categoryOptions]}
        />
        <TextField label="From" type="date" value={filters.from} onChange={set('from')} />
        <TextField label="To" type="date" value={filters.to} onChange={set('to')} />
        <TextField label="Min price (₹)" inputMode="decimal" placeholder="0" value={filters.minPrice} onChange={set('minPrice')} />
        <TextField label="Max price (₹)" inputMode="decimal" placeholder="Any" value={filters.maxPrice} onChange={set('maxPrice')} />
      </div>
    </form>
  );
}
