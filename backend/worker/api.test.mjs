import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { build } from 'esbuild';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';

test('Worker API against isolated D1', async (t) => {
  const config = JSON.parse(readFileSync('wrangler.json'));
  const bundle = await build({
    entryPoints: [config.main],
    bundle: true,
    format: 'esm',
    write: false,
  });
  const origin = 'https://ui.example.org';
  const mf = new Miniflare(
    await convertV4MiniflareOptions({
      modules: true,
      script: bundle.outputFiles[0].text,
      compatibilityDate: config.compatibility_date,
      d1Databases: ['DB'],
      bindings: { JWT_SECRET: crypto.randomUUID(), CORS_ORIGIN: origin },
    }),
  );
  t.after(() => mf.dispose());
  const db = await mf.getD1Database('DB');
  const sql = readdirSync('migrations').filter(f=>f.endsWith('.sql')).sort().map(f=>readFileSync('migrations/'+f,'utf8')).join('\n-- statement\n');
  await db.batch(sql.split('-- statement').map((s) => db.prepare(s.trim())));
  const email = 'admin@example.org',
    password = crypto.randomUUID();
  const seed = () =>
    db
      .prepare(
        execFileSync(process.execPath, ['worker/seed.mjs'], {
          env: { ADMIN_EMAIL: email, ADMIN_PASSWORD: password },
          encoding: 'utf8',
        }).trim(),
      )
      .run();
  await seed();
  await seed();
  const call = (path, token, body, method = body ? 'POST' : 'GET', site = origin) =>
    mf.dispatchFetch('https://api.example.org/api/' + path, {
      method,
      headers: {
        origin: site,
        authorization: 'Bearer ' + (token || ''),
        'content-type': 'application/json',
      },
      body: JSON.stringify(body),
    });
  async function ok(...args) {
    const res = await call(...args);
    const json = await res.json();
    assert.ok(res.ok, JSON.stringify(json));
    return json;
  }
  await t.test('CORS and authentication', async () => {
    assert.equal((await call('events')).status, 401);
    assert.equal(
      (await call('events', null, undefined, 'OPTIONS')).headers.get('access-control-allow-origin'),
      origin,
    );
    assert.equal(
      (await call('events', null, undefined, 'OPTIONS', 'https://evil.example')).headers.get(
        'access-control-allow-origin',
      ),
      null,
    );
    assert.equal((await call('auth/login', null, { email, password: 'bad' })).status, 401);
  });
  const admin = (await ok('auth/login', null, { email, password })).token;
  const customer = { name: 'Test', email: 'user@example.org', password, role: 'ADMIN' };
  const { user } = await ok('auth/register', null, customer);
  assert.equal(user.role, 'USER');
  assert.equal(user.passwordHash, undefined);
  const token = (await ok('auth/login', null, customer)).token;
  const data = {
    code: 'T1',
    name: 'Final',
    venue: 'Hall',
    category: 'SPORTS',
    price: 12.34,
    seatsAvailable: 1,
    startsAt: new Date(Date.now() + 86400000).toISOString(),
  };
  assert.equal((await call('events', token, data)).status, 403);
  const { event } = await ok('events', admin, data);
  const path = 'events/' + event.id;
  await t.test('only admins can set and clear event details', async () => {
    const extra = {posterUrl:'https://example.org/live.jpg',description:'Live jazz'};
    assert.equal((await call(path,token,extra,'PUT')).status,403);
    await ok(path,admin,extra,'PUT');
    const saved = (await ok('events',token)).events[0];
    assert.equal(saved.posterUrl,extra.posterUrl);
    assert.equal(saved.description,extra.description);
    assert.equal((await call(path,admin,{posterUrl:'http://unsafe.test'},'PUT')).status,400);
    assert.equal((await ok(path,admin,{posterUrl:null},'PUT')).event.posterUrl,null);
  });
  await t.test('small uploaded JPEGs persist with the event and reject unsafe or oversized data', async () => {
    const posterUrl = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAMCAgICAgMCAgIDAwMDBAYEBAQEBAgGBgUGCQgKCgkICQkKDA8MCgsOCwkJDRENDg8QEBEQCgwSExIQEw8QEBD/2wBDAQMDAwQDBAgEBAgQCwkLEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBD/wAARCAACAAIDAREAAhEBAxEB/8QAFAABAAAAAAAAAAAAAAAAAAAACP/EABQQAQAAAAAAAAAAAAAAAAAAAAD/xAAVAQEBAAAAAAAAAAAAAAAAAAAHCf/EABQRAQAAAAAAAAAAAAAAAAAAAAD/2gAMAwEAAhEDEQA/AGKmeY3/2Q==';
    assert.equal((await call(path,token,{posterUrl},'PUT')).status,403);
    await ok(path,admin,{posterUrl},'PUT');
    assert.equal((await ok('events',token)).events[0].posterUrl,posterUrl);
    for (const bad of ['data:image/svg+xml;base64,PHN2Zz4=', 'data:image/jpeg;base64,AAAA', posterUrl + 'A'.repeat(82000)]) {
      assert.equal((await call(path,admin,{posterUrl:bad},'PUT')).status,400);
    }
    await ok(path,admin,{posterUrl:null},'PUT');
  });
  await t.test('admin changes, filters and validation', async () => {
    assert.equal((await call('events', admin, data)).status, 409);
    assert.equal((await ok(path, admin, { name: 'Finals' }, 'PUT')).event.name, 'Finals');
    assert.equal((await ok(path + '/add-seats', admin, { seats: 1 })).event.seatsAvailable, 2);
    assert.equal((await ok('events/search?name=final&minPrice=12.34', token)).events.length, 1);
    assert.equal((await ok('events/search?maxPrice=12', token)).events.length, 0);
    assert.equal((await call(path + '/book', token, { tickets: -1 })).status, 400);
  });
  const seats = async () => (await ok('events', token)).events[0].seatsAvailable;
  const race = async (fn) =>
    (await Promise.all(Array.from({ length: 8 }, fn))).map((r) => r.status).sort();
  await t.test('only one concurrent purchase takes the last two seats', async () => {
    assert.deepEqual(await race(() => call(path + '/book', token, { tickets: 2 })), [
      201,
      ...Array(7).fill(409),
    ]);
    assert.equal(await seats(), 0);
    assert.equal((await call(path, admin, undefined, 'DELETE')).status, 409);
  });
  await t.test('only the owner can cancel, once', async () => {
    const { bookings } = await ok('bookings/me', token);
    assert.equal(bookings.length, 1);
    assert.equal(bookings[0].totalPrice, 24.68);
    assert.equal(bookings[0].event.name, 'Finals');
    assert.deepEqual((await ok('bookings/me', admin)).bookings, []);
    const cancel = (who) => call('bookings/' + bookings[0].id + '/cancel', who, undefined, 'POST');
    assert.equal((await cancel(admin)).status, 403);
    assert.equal(await seats(), 0);
    assert.deepEqual(await race(() => cancel(token)), [200, ...Array(7).fill(409)]);
    assert.equal(await seats(), 2);
    assert.equal((await call(path, admin, undefined, 'DELETE')).status, 204);
  });

  await t.test('a failed seat update rolls back the booking', async () => {
    const { event } = await ok('events', admin, data);
    await db
      .prepare(
        "CREATE TRIGGER fail_change BEFORE UPDATE OF seatsAvailable ON events BEGIN SELECT RAISE(ABORT,'test rollback'); END",
      )
      .run();
    try {
      assert.equal((await call('events/' + event.id + '/book', token, { tickets: 1 })).status, 500);
      assert.equal(await seats(), 1);
      assert.deepEqual((await ok('bookings/me', token)).bookings, []);
    } finally {
      await db.prepare('DROP TRIGGER fail_change').run();
    }
  });
  await t.test('started events reject purchases and cancellations', async () => {
    const [event] = (await ok('events', token)).events;
    const buy = 'events/' + event.id + '/book';
    const { booking } = await ok(buy, token, { tickets: 1 });
    await db
      .prepare("UPDATE events SET startsAt='2000-01-01T00:00:00.000Z' WHERE id=?")
      .bind(event.id)
      .run();
    for (const response of [
      await call(buy, token, { tickets: 1 }),
      await call('bookings/' + booking.id + '/cancel', token, undefined, 'POST'),
    ]) {
      assert.equal(response.status, 409);
      assert.equal((await response.json()).error.code, 'EVENT_STARTED');
    }
    assert.equal((await ok('bookings/me', token)).bookings[0].status, 'CONFIRMED');
  });
  await t.test('access reflects role changes and removed accounts', async () => {
    await db.prepare("UPDATE users SET role='USER' WHERE email=?").bind(email).run();
    assert.equal((await call('events', admin, data)).status, 403);
    await assert.rejects(seed, /NOT NULL/);
    await db.prepare('DELETE FROM users WHERE email=?').bind(email).run();
    assert.equal((await call('events', admin)).status, 401);
  });
});
