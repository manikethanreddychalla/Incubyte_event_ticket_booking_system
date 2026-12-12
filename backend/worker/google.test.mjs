import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { build } from 'esbuild';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';
import { generateKeyPair, exportJWK, SignJWT } from 'jose';

test('Google customer authentication on D1', async (t) => {
  const { privateKey, publicKey } = await generateKeyPair('RS256');
  const key = { ...(await exportJWK(publicKey)), kid: 'test', alg: 'RS256' };
  const aud = 'test.apps.googleusercontent.com';
  const origin = 'https://ui.example.org';
  const bundle = await build({
    entryPoints: ['worker/index.ts'],
    format: 'esm',
    bundle: true,
    write: false,
  });
  const mf = new Miniflare(
    await convertV4MiniflareOptions({
      modules: true,
      script: bundle.outputFiles[0].text,
      compatibilityDate: '2026-06-01',
      d1Databases: ['DB'],
      bindings: { JWT_SECRET: crypto.randomUUID(), GOOGLE_CLIENT_ID: aud, CORS_ORIGIN: origin },
      outboundService: async (request) => {
        assert.equal(request.url, 'https://www.googleapis.com/oauth2/v3/certs');
        return Response.json({ keys: [key] });
      },
    }),
  );
  t.after(() => mf.dispose());
  const db = await mf.getD1Database('DB');
  for (const file of readdirSync('migrations')
    .filter((f) => f.endsWith('.sql'))
    .sort()) {
    await db.batch(
      readFileSync('migrations/' + file, 'utf8')
        .split('-- statement')
        .map((s) => db.prepare(s.trim())),
    );
  }
  const email = 'person@example.org',
    password = crypto.randomUUID();
  const sign = (claims = {}, signer = privateKey) =>
    new SignJWT({
      aud,
      iss: 'https://accounts.google.com',
      sub: 'one',
      email,
      email_verified: true,
      name: 'Person',
      exp: Math.floor(Date.now() / 1000) + 300,
      ...claims,
    })
      .setProtectedHeader({ alg: 'RS256', kid: 'test' })
      .sign(signer);
  const post = (path, body) =>
    mf.dispatchFetch('https://api.example.org/api/auth/' + path, {
      method: 'POST',
      headers: { origin, 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
  const google = (credential, password) => post('google', { credential, password });
  await t.test(
    'invalid signature, audience, issuer, expiry and unverified email cannot register',
    async () => {
      for (const claims of [
        { aud: 'other' },
        { iss: 'https://example.org' },
        { exp: 1 },
        { email_verified: false },
        { sub: '' },
      ]) {
        const res = await google(await sign(claims));
        assert.equal((await res.json()).error.code, 'INVALID_GOOGLE_TOKEN');
      }
      assert.equal(
        (await google(await sign({}, (await generateKeyPair('RS256')).privateKey))).status,
        401,
      );
      assert.equal(await db.prepare('SELECT count(*) AS n FROM users').first('n'), 0);
    },
  );
  await t.test(
    'creates a customer once, issues a usable session and blocks password fallback',
    async () => {
      const credential = await sign({ role: 'ADMIN' });
      const res = await google(credential);
      assert.equal(res.status, 200);
      const { token, user } = await res.json();
      assert.deepEqual(user, { id: user.id, name: 'Person', email, role: 'USER' });
      assert.equal(
        (
          await mf.dispatchFetch('https://api.example.org/api/events', {
            headers: { Authorization: 'Bearer ' + token },
          })
        ).status,
        200,
      );
      assert.equal((await (await google(credential)).json()).user.id, user.id);
      assert.equal((await post('login', { email, password })).status, 401);
      assert.equal((await google(await sign({ sub: 'different' }), password)).status, 409);
    },
  );
  await t.test(
    'requires password proof to link an existing customer and retains password login',
    async () => {
      const email = 'existing@example.org';
      const { user } = await (await post('register', { email, password, name: 'Original' })).json();
      const id = await sign({ sub: 'two', email });
      assert.equal((await (await google(id)).json()).error.code, 'GOOGLE_LINK_REQUIRED');
      assert.equal((await google(id, 'wrong')).status, 401);
      assert.deepEqual((await (await google(id, password)).json()).user, user);
      assert.deepEqual((await (await google(id)).json()).user, user);
      assert.deepEqual((await (await post('login', { email, password })).json()).user, user);
    },
  );
  await t.test(
    'admins remain password only even with a matching verified Google account',
    async () => {
      const email = 'admin@example.org';
      await post('register', { email, password, name: 'Owner' });
      await db.prepare("UPDATE users SET role='ADMIN' WHERE email=?").bind(email).run();
      assert.equal((await google(await sign({ email, sub: 'three' }), password)).status, 403);
      assert.equal((await post('login', { email, password })).status, 200);
    },
  );
});
