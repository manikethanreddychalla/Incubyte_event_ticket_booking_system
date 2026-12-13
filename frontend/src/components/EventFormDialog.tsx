import { PosterField } from './PosterField';
import { useState, type FormEvent } from 'react';
import { ApiError } from '../api/client';
import { categoryOptions } from '../lib/categories';
import { fieldErrorsFrom } from '../lib/fieldErrors';
import { EVENT_FIELDS, emptyEventForm, validateEventForm, type EventField, type EventFormValues } from '../lib/eventForm';
import { hasErrors } from '../lib/validation';
import { FormAlert, SubmitButton } from './AuthCard';
import { Dialog } from './Dialog';
import { SelectField } from './SelectField';
import { TextField } from './TextField';

type Props = {
  mode: 'create' | 'edit';
  initial?: EventFormValues;
  onClose: () => void;
  /** Sends the form; resolves when saved, or rejects with an ApiError. */
  onSubmit: (values: EventFormValues) => Promise<void>;
};

export function EventFormDialog({ mode, initial = emptyEventForm, onClose, onSubmit }: Props) {
  const withSeats = mode === 'create';
  const [values, setValues] = useState(initial);
  const [date, setDate] = useState(initial.startsAt.split('T')[0] ?? '');
  const initialHour = Number(initial.startsAt.slice(11, 13));
  const [hour, setHour] = useState(initial.startsAt ? String(initialHour % 12 || 12).padStart(2, '0') : '');
  const [minute, setMinute] = useState(initial.startsAt ? initial.startsAt.slice(14, 16) : '');
  const [period, setPeriod] = useState(initial.startsAt && initialHour >= 12 ? 'PM' : 'AM');
  const [errors, setErrors] = useState<Partial<Record<EventField, string>>>({});
  const [formError, setFormError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [loadingPoster, setLoadingPoster] = useState(false);

  function clearError(field: EventField) {
    setErrors((previous) => ({ ...previous, [field]: undefined }));
    setFormError(undefined);
  }

  const set = (field: EventField) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const value = e.target.value;
    setValues((v) => ({ ...v, [field]: value }));
    clearError(field);
  };

  function changeTime(setPart: (value: string) => void) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      setPart(e.target.value);
      clearError('startsAt');
    };
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (loadingPoster || busy) return;
    const startsAt = date && hour && minute
      ? `${date}T${String(Number(hour) % 12 + (period === 'PM' ? 12 : 0)).padStart(2, '0')}:${minute}`
      : '';
    const submitted = { ...values, startsAt };
    const next = validateEventForm(submitted, { withSeats });
    setErrors(next);
    setFormError(undefined);
    if (hasErrors(next)) return;
    setBusy(true);
    try {
      await onSubmit(submitted);
    } catch (err) {
      showServerError(err);
    } finally {
      setBusy(false);
    }
  }

  /** Puts an API refusal next to the field it is about, or at the top of the form. */
  function showServerError(err: unknown) {
    if (!(err instanceof ApiError)) {
      setFormError('Something went wrong. Please try again.');
      return;
    }
    if (err.code === 'EVENT_CODE_TAKEN') {
      setErrors({ code: err.message });
      return;
    }
    if (err.code === 'VALIDATION_ERROR') {
      const { byField, other } = fieldErrorsFrom(err.message, EVENT_FIELDS);
      setErrors(byField);
      if (other.length) setFormError(other.join('. '));
      return;
    }
    setFormError(err.message);
  }

  return (
    <Dialog title={mode === 'create' ? 'New event' : 'Edit event'} onClose={onClose}>
      <form noValidate onSubmit={submit} className="space-y-4">
        <FormAlert message={formError} />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Code" value={values.code} onChange={set('code')} error={errors.code} />
          <TextField label="Name" value={values.name} onChange={set('name')} error={errors.name} />
          <label className="block text-sm font-medium">Description (optional)
            <textarea className="block mt-1 p-2 w-full rounded-lg border border-slate-300" rows={3} maxLength={2000} value={values.description ?? ''} onChange={set('description')} />
          </label>
          <PosterField value={values.posterUrl ?? ""} error={errors.posterUrl} disabled={busy || loadingPoster}
            setLoading={setLoadingPoster} onChange={posterUrl => {
              setValues(v => ({ ...v, posterUrl }));
              clearError("posterUrl");
            }} />
          <TextField label="Venue" value={values.venue} onChange={set('venue')} error={errors.venue} />
          <SelectField
            label="Category"
            value={values.category}
            onChange={set('category')}
            error={errors.category}
            options={[{ value: '', label: 'Choose…' }, ...categoryOptions]}
          />
          <TextField label="Starts at (date)" type="date" value={date} onChange={changeTime(setDate)} error={errors.startsAt} />
          <fieldset className="min-w-0">
            <legend className="mb-1 text-sm font-medium text-slate-700">Event time (local)</legend>
            <div className="grid grid-cols-3 gap-2">
              <SelectField label="Hour" value={hour} onChange={changeTime(setHour)} options={[{value: '', label: 'HH'}, ...Array.from({length: 12}, (_, i) => { const value = String(i + 1).padStart(2, '0'); return {value, label: value}; })]} />
              <SelectField label="Minute" value={minute} onChange={changeTime(setMinute)} options={[{value: '', label: 'MM'}, ...Array.from({length: 60}, (_, i) => { const value = String(i).padStart(2, '0'); return {value, label: value}; })]} />
              <SelectField label="AM/PM" value={period} onChange={changeTime(setPeriod)} options={[{value: 'AM', label: 'AM'}, {value: 'PM', label: 'PM'}]} />
            </div>
          </fieldset>
          <TextField label="Price (₹)" inputMode="decimal" value={values.price} onChange={set('price')} error={errors.price} />
          {withSeats && (
            <TextField label="Seats" inputMode="numeric" value={values.seatsAvailable} onChange={set('seatsAvailable')} error={errors.seatsAvailable} />
          )}
        </div>
        <SubmitButton busy={busy || loadingPoster}>{mode === 'create' ? 'Create event' : 'Save changes'}</SubmitButton>
      </form>
    </Dialog>
  );
}
