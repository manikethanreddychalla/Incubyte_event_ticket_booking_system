import type { RequestHandler } from 'express';
import { TokenExpiredError } from 'jsonwebtoken';
import { UnauthorizedError } from '../lib/errors';
import { prisma } from '../lib/prisma';
import { verifyAccessToken, type Role } from '../lib/tokens';

export type AuthUser = { id: string; role: Role };

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      /** Set by `authenticate` once the bearer token is verified. */
      user?: AuthUser;
    }
  }
}

const missingToken = () => new UnauthorizedError('UNAUTHENTICATED', 'Authentication token is missing');
const invalidToken = () => new UnauthorizedError('INVALID_TOKEN', 'Authentication token is invalid');
const accountGone = () =>
  new UnauthorizedError('ACCOUNT_NOT_FOUND', 'The account for this token no longer exists');
const expiredToken = () => new UnauthorizedError('TOKEN_EXPIRED', 'Authentication token has expired');

/** Pulls the token out of an `Authorization: Bearer <token>` header. */
function extractBearerToken(header: string): string {
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) throw invalidToken();
  return token;
}

/** Looks up the caller's current account; the token alone can outlive the user. */
export type FindAuthUser = (id: string) => Promise<AuthUser | null>;

const findUserInDb: FindAuthUser = (id) =>
  prisma.user.findUnique({ where: { id }, select: { id: true, role: true } }) as Promise<AuthUser | null>;

/**
 * Rejects the request unless it carries a valid, unexpired JWT for an account that still
 * exists; exposes the caller as req.user with the role currently stored for them.
 */
export function createAuthenticate(findUser: FindAuthUser = findUserInDb): RequestHandler {
  return async (req, _res, next) => {
    const header = req.headers.authorization;
    if (!header) throw missingToken();

    const token = extractBearerToken(header);
    let userId: string;
    try {
      userId = verifyAccessToken(token).sub;
    } catch (err) {
      throw err instanceof TokenExpiredError ? expiredToken() : invalidToken();
    }
    const user = await findUser(userId);
    if (!user) throw accountGone();
    req.user = { id: user.id, role: user.role };
    next();
  };
}

export const authenticate = createAuthenticate();
