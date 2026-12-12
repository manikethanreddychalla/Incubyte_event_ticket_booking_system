import { useState } from 'react';
import { activeFilterLabels, emptyFilters, type Filters } from '../lib/search';
import { categoryOptions } from '../lib/categories';
import { SelectField } from './SelectField';
import { TextField } from './TextField';

type Props = {
  filters: Filters;
  /** Messages from the API, shown under the matching field. */
  errors?: Partial<Record<keyof Filters, string>>;
  onChange: (filters: Filters) => void;
};

export function SearchFilters({ filters, errors = {}, onChange }: Props) {
  const [expanded, setExpanded] = useState(false);
  const showAdvanced = expanded || Boolean(errors.from || errors.to || errors.minPrice || errors.maxPrice || errors.category);
  const set = (field: keyof Filters) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    onChange({ ...filters, [field]: e.target.value });

  const active = activeFilterLabels(filters);

  return (
    <form role="search" aria-label="Filter events" onSubmit={(e) => e.preventDefault()} className="mb-6 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <div className="col-span-2 lg:col-span-1">
          <TextField label="Name" placeholder="Search by name" value={filters.name} onChange={set('name')} error={errors.name} />
        </div>
        <div className="col-span-2 sm:col-span-1">
          <TextField label="Venue" placeholder="Any venue" value={filters.venue} onChange={set('venue')} error={errors.venue} />
        </div>
        <button type="button" aria-expanded={showAdvanced} onClick={() => setExpanded(v => !v)} className="self-end rounded-lg border border-slate-200 px-4 py-2.5 text-sm">Advanced filters {showAdvanced ? "−" : "+"}</button>
      </div>
      <div hidden={!showAdvanced} className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="col-span-2 lg:col-span-4">
          <SelectField
          label="Category"
          value={filters.category}
          onChange={set('category')} error={errors.category}
          options={[{ value: '', label: 'All categories' }, ...categoryOptions]}
          />
        </div>
        <TextField label="From" type="date" value={filters.from} onChange={set('from')} error={errors.from} />
        <TextField label="To" type="date" value={filters.to} onChange={set('to')} error={errors.to} />
        <TextField label="Min price (₹)" inputMode="decimal" placeholder="0" value={filters.minPrice} onChange={set('minPrice')} error={errors.minPrice} />
        <TextField label="Max price (₹)" inputMode="decimal" placeholder="Any" value={filters.maxPrice} onChange={set('maxPrice')} error={errors.maxPrice} />
      </div>
      {active.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <ul aria-label="Active filters" className="flex flex-wrap gap-2">
            {active.map((label) => (
              <li key={label} className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">
                {label}
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => onChange(emptyFilters)}
            className="rounded-md px-2 py-1 text-xs font-semibold text-slate-600 underline hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-indigo-500"
          >
            Clear all
          </button>
        </div>
      )}
    </form>
  );
}
