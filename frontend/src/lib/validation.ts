/** Form rules shared by the auth pages; each returns an error message or undefined. */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(value: string): string | undefined {
  if (!value.trim()) return 'Email is required';
  if (!EMAIL.test(value.trim())) return 'Enter a valid email address';
  return undefined;
}

export function requireValue(label: string, value: string): string | undefined {
  return value.trim() ? undefined : `${label} is required`;
}

export const MIN_PASSWORD_LENGTH = 8;

export function validateNewPassword(value: string): string | undefined {
  if (!value) return 'Password is required';
  if (value.length < MIN_PASSWORD_LENGTH) return `Password must be at least ${MIN_PASSWORD_LENGTH} characters`;
  return undefined;
}

export type FieldErrors<K extends string> = Partial<Record<K, string>>;

export const hasErrors = (errors: Record<string, string | undefined>): boolean => Object.values(errors).some(Boolean);
