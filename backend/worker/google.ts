import { createRemoteJWKSet, jwtVerify } from 'jose';
import { z } from 'zod';
import { AppError, ConflictError, ForbiddenError, UnauthorizedError } from '../src/lib/errors';
import { issueSession, matches, type Env, type User } from './auth';

const keys = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));
const identity = z.object({
  sub: z.string().min(1).max(255),
  email: z.email().toLowerCase(),
  email_verified: z.literal(true),
  name: z.string().trim().optional(),
});
async function verify(credential: string, audience: string) {
  try {
    const { payload } = await jwtVerify(credential, keys, {
      issuer: ['https://accounts.google.com', 'accounts.google.com'],
      audience,
      algorithms: ['RS256'],
      requiredClaims: ['exp', 'sub'],
    });
    if (payload.azp !== undefined && payload.azp !== audience) throw Error();
    return identity.parse(payload);
  } catch {
    throw new UnauthorizedError('INVALID_GOOGLE_TOKEN', 'Google sign-in failed. Please try again.');
  }
}
const fields = 'id,name,email,role';
const conflict = () =>
  new ConflictError(
    'GOOGLE_CONFLICT',
    'This email is already linked. Use your original sign-in method.',
  );
export async function googleLogin(env: Env, body: unknown) {
  if (!env.GOOGLE_CLIENT_ID)
    throw new AppError(503, 'GOOGLE_DISABLED', 'Google sign-in is unavailable.');
  const { credential, password } = z
    .object({ credential: z.string().min(1).max(16384), password: z.string().optional() })
    .parse(body);
  const { email, sub, name } = await verify(credential, env.GOOGLE_CLIENT_ID);
  const db = env.DB;
  // A returning user is identified by Google's stable subject, never by email alone.
  const linked = () =>
    db
      .prepare('SELECT ' + fields + ' FROM users WHERE googleSub=?')
      .bind(sub)
      .first<User>();
  const session = (user: User) => {
    if (user.role !== 'USER') throw new ForbiddenError('Administrators must use their password.');
    return issueSession(env, user);
  };
  const known = await linked();
  if (known) return session(known);
  // A sentinel cannot match a password hash. Both unique indexes guard concurrent first logins.
  const created = await db
    .prepare(
      "INSERT INTO users(id,email,name,passwordHash,googleSub) VALUES(?,?,?,'!',?) ON CONFLICT DO NOTHING RETURNING " +
        fields,
    )
    .bind(crypto.randomUUID(), email, name || email.split('@')[0], sub)
    .first<User>();
  if (created) return session(created);
  const concurrent = await linked();
  if (concurrent) return session(concurrent);
  const existing = await db
    .prepare('SELECT id,role,passwordHash,googleSub FROM users WHERE email=?')
    .bind(email)
    .first<{ id: string; role: string; passwordHash: string; googleSub: string | null }>();
  if (!existing || existing.googleSub) throw conflict();
  if (existing.role !== 'USER') throw new ForbiddenError('Administrators must use their password.');
  if (!password)
    throw new ConflictError(
      'GOOGLE_LINK_REQUIRED',
      'Confirm your EVENTORA password to link Google.',
    );
  if (!(await matches(password, existing.passwordHash)))
    throw new UnauthorizedError('INVALID_CREDENTIALS', 'Incorrect password');
  const user = await db
    .prepare(
      "UPDATE OR IGNORE users SET googleSub=? WHERE id=? AND email=? AND passwordHash=? AND role='USER' AND googleSub IS NULL RETURNING " +
        fields,
    )
    .bind(sub, existing.id, email, existing.passwordHash)
    .first<User>();
  if (!user) throw conflict();
  return session(user);
}
