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
  const [errors, setErrors] = useState<Partial<Record<EventField, string>>>({});
  const [formError, setFormError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const set = (field: EventField) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setValues((v) => ({ ...v, [field]: e.target.value }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    const next = validateEventForm(values, { withSeats });
    setErrors(next);
    setFormError(undefined);
    if (hasErrors(next)) return;
    setBusy(true);
    try {
      await onSubmit(values);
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
          <TextField label="Venue" value={values.venue} onChange={set('venue')} error={errors.venue} />
          <SelectField
            label="Category"
            value={values.category}
            onChange={set('category')}
            error={errors.category}
            options={[{ value: '', label: 'Choose…' }, ...categoryOptions]}
          />
          <TextField label="Starts at" type="datetime-local" value={values.startsAt} onChange={set('startsAt')} error={errors.startsAt} />
          <TextField label="Price (₹)" inputMode="decimal" value={values.price} onChange={set('price')} error={errors.price} />
          {withSeats && (
            <TextField label="Seats" inputMode="numeric" value={values.seatsAvailable} onChange={set('seatsAvailable')} error={errors.seatsAvailable} />
          )}
        </div>
        <SubmitButton busy={busy}>{mode === 'create' ? 'Create event' : 'Save changes'}</SubmitButton>
      </form>
    </Dialog>
  );
}
