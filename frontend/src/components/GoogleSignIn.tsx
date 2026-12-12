import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { ApiError } from '../api/client';
import { FormAlert, SubmitButton } from './AuthCard';

type GoogleIdentity = {
  initialize(options: {
    client_id: string;
    callback: (result: { credential: string }) => void;
  }): void;
  renderButton(
    target: HTMLElement,
    options: { text: 'continue_with'; theme: 'outline'; size: 'large' },
  ): void;
};
declare global {
  interface Window {
    google?: { accounts: { id: GoogleIdentity } };
  }
}
let loading: Promise<GoogleIdentity> | undefined;
function loadGoogle() {
  if (window.google?.accounts.id) return Promise.resolve(window.google.accounts.id);
  return (loading ??= new Promise<GoogleIdentity>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.onload = () =>
      window.google?.accounts.id ? resolve(window.google.accounts.id) : reject();
    script.onerror = () => {
      loading = undefined;
      script.remove();
      reject();
    };
    document.head.append(script);
  }));
}

export function GoogleSignIn() {
  const client = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  const target = useRef<HTMLDivElement>(null);
  const { googleLogin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [pending, setPending] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = useCallback(
    async (credential: string, password?: string) => {
      setBusy(true);
      setError('');
      try {
        await googleLogin(credential, password);
        navigate(location.state?.from ?? '/', { replace: true });
      } catch (err) {
        if (err instanceof ApiError && err.code === 'GOOGLE_LINK_REQUIRED') setPending(credential);
        else
          setError(
            err instanceof ApiError ? err.message : 'Google sign-in failed. Please try again.',
          );
      } finally {
        setBusy(false);
      }
    },
    [googleLogin, location.state, navigate],
  );
  useEffect(() => {
    if (!client) return;
    let active = true;
    loadGoogle()
      .then((id) => {
        if (!active || !target.current) return;
        id.initialize({
          client_id: client,
          callback: ({ credential }) => {
            if (active) void submit(credential);
          },
        });
        id.renderButton(target.current, { text: 'continue_with', theme: 'outline', size: 'large' });
      })
      .catch(() => {
        if (active) setError('Google sign-in is unavailable. Please try again later.');
      });
    return () => {
      active = false;
    };
  }, [client, submit]);
  if (!client) return null;
  return (
    <div className="mb-5 space-y-3">
      <div hidden={!!pending || busy}>
        <div className="flex justify-center" ref={target} />
      </div>
      {busy && <p role="status">Signing in…</p>}
      {pending && (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            const password = String(new FormData(e.currentTarget).get('existing'));
            void submit(pending, password);
          }}
        >
          <p>Enter your EVENTORA password to link this Google account and keep your bookings.</p>
          <label>
            Existing password
            <input
              className="block w-full rounded border p-2"
              type="password"
              name="existing"
              autoComplete="current-password"
              required
            />
          </label>
          <SubmitButton busy={busy}>Link Google account</SubmitButton>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setPending('');
              setError('');
            }}
          >
            Cancel
          </button>
        </form>
      )}
      <FormAlert message={error} />
      <p className="text-center text-sm text-slate-600">or continue with email</p>
    </div>
  );
}
