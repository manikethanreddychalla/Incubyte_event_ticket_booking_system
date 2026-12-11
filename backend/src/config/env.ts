/** Reads required configuration once, failing fast when a secret is missing. */
function required(name: string): string {
  const value = process.env[name];
  if (!value?.trim()) throw new Error(`Missing required environment variable ${name}`);
  return value;
}

export const env = {
  /** Throws on the first missing secret, so a misconfigured server never starts. */
  assertRequired(): void {
    required('JWT_SECRET');
  },
  get jwtSecret(): string {
    return required('JWT_SECRET');
  },
  get jwtExpiresIn(): string {
    return process.env.JWT_EXPIRES_IN ?? '1h';
  },
  /** Comma-separated list of browser origins allowed to call the API. */
  get corsOrigins(): string[] {
    return (process.env.CORS_ORIGIN ?? '')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean);
  },
};
