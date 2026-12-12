import { hashPassword } from './password.mjs';
import { z } from 'zod';
const email = z.email().parse(process.env.ADMIN_EMAIL?.trim().toLowerCase());
const password = process.env.ADMIN_PASSWORD;
if (!password || password.length < 12 || password === 'change-me-please')
  throw Error('Set a unique ADMIN_PASSWORD of at least 12 characters');
const hash = await hashPassword(password);
// A conflicting customer account must never be promoted. Abort on such a collision.
console.log(`INSERT INTO users(id,email,name,passwordHash,role)
VALUES ('${crypto.randomUUID()}','${email.replaceAll("'", "''")}','Admin','${hash}','ADMIN')
ON CONFLICT(email) DO UPDATE SET role=CASE WHEN users.role='ADMIN' THEN 'ADMIN' ELSE NULL END;`);
