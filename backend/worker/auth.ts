import { SignJWT, jwtVerify } from 'jose';
import { loginSchema, registerSchema } from '../src/modules/auth/auth.schemas';
import { UnauthorizedError, ConflictError } from '../src/lib/errors';
import { hashPassword } from './password.mjs';

export type Env = {
  DB: D1Database;
  GOOGLE_CLIENT_ID?: string;
  JWT_SECRET: string;
  CORS_ORIGIN: string;
  JWT_EXPIRES_IN?: string;
};
export type User = { id: string; role: string; email: string; name: string };
const encoder = new TextEncoder();
function secret(env: Env) {
  if (!env.JWT_SECRET || env.JWT_SECRET.length < 32) throw Error('Missing signing key');
  return encoder.encode(env.JWT_SECRET);
}
export async function register(env: Env, body: unknown) {
  const { email, password, name } = registerSchema.parse(body);
  const user = await env.DB.prepare(
    'INSERT INTO users(id,email,name,passwordHash) VALUES(?,?,?,?) ON CONFLICT(email) DO NOTHING RETURNING id,email,name,role',
  )
    .bind(crypto.randomUUID(), email, name, await hashPassword(password))
    .first<User>();
  if (!user) throw new ConflictError('EMAIL_TAKEN', 'An account with this email already exists');
  return { user };
}
export async function login(env: Env, body: unknown) {
  const input = loginSchema.parse(body);
  const row = await env.DB.prepare(
    'SELECT id,email,name,role,passwordHash FROM users WHERE email=?',
  )
    .bind(input.email)
    .first<User & { passwordHash: string }>();
  const valid = await matches(input.password, row?.passwordHash ?? '!');
  if (!row || !valid)
    throw new UnauthorizedError('INVALID_CREDENTIALS', 'Email or password is incorrect');
  const { passwordHash, ...user } = row;
  return issueSession(env, user);
}

export async function matches(password: string, stored: string) {
  const candidate = await hashPassword(password, stored.split(':')[0]);
  return (
    stored.length === candidate.length &&
    crypto.subtle.timingSafeEqual(encoder.encode(candidate), encoder.encode(stored))
  );
}

export async function issueSession(env: Env, user: User) {
  const token = await new SignJWT({ role: user.role })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(env.JWT_EXPIRES_IN || '1h')
    .sign(secret(env));
  return { token, user };
}
export async function authenticate(env: Env, request: Request) {
  const header = request.headers.get('Authorization');
  if (!header) throw new UnauthorizedError('UNAUTHENTICATED', 'Authentication token is missing');
  let id;
  const key = secret(env);
  try {
    const { payload } = await jwtVerify(header.match(/^Bearer (\S+)$/)?.[1] ?? '', key, {
      algorithms: ['HS256'],
      requiredClaims: ['sub', 'exp'],
    });
    id = payload.sub;
  } catch (e) {
    if ((e as { code?: string }).code === 'ERR_JWT_EXPIRED')
      throw new UnauthorizedError('TOKEN_EXPIRED', 'Authentication token has expired');
    throw new UnauthorizedError('INVALID_TOKEN', 'Authentication token is invalid');
  }
  const user = await env.DB.prepare('SELECT id,role FROM users WHERE id=?')
    .bind(id)
    .first<Pick<User, 'id' | 'role'>>();
  if (!user)
    throw new UnauthorizedError('ACCOUNT_NOT_FOUND', 'The account for this token no longer exists');
  return user;
}
