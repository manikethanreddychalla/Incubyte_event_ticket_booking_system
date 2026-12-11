import { useState, type FormEvent } from 'react';
import { ApiError } from '../api/client';
import type { EventDto } from '../api/types';
import { FormAlert, SubmitButton } from './AuthCard';
import { Dialog } from './Dialog';
import { TextField } from './TextField';

type Props = {
  event: EventDto;
  onClose: () => void;
  /** Adds the seats; resolves when saved, or rejects with an ApiError. */
  onSubmit: (seats: number) => Promise<void>;
};

const WHOLE_AT_LEAST_ONE = /^[1-9]\d*$/;

export function AddSeatsDialog({ event, onClose, onSubmit }: Props) {
  const [seats, setSeats] = useState('');
  const [error, setError] = useState<string>();
  const [formError, setFormError] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setFormError(undefined);
    if (!WHOLE_AT_LEAST_ONE.test(seats.trim())) {
      setError('Enter a whole number of at least 1');
      return;
    }
    setError(undefined);
    setBusy(true);
    try {
      await onSubmit(Number(seats.trim()));
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Could not add seats. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog title={`Add seats to ${event.name}`} onClose={onClose}>
      <form noValidate onSubmit={submit} className="space-y-4">
        <FormAlert message={formError} />
        <p className="text-sm text-slate-600">{`${event.seatsAvailable} seats are available now.`}</p>
        <TextField label="Seats to add" inputMode="numeric" value={seats} onChange={(e) => setSeats(e.target.value)} error={error} />
        <SubmitButton busy={busy}>{busy ? 'Adding…' : 'Add seats'}</SubmitButton>
      </form>
    </Dialog>
  );
}
