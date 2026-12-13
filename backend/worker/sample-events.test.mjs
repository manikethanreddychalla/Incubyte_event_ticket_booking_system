import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

for (const [target, table, schema] of [
  ['sqlite', 'Event', 'prisma/migrations/20261210182020_create_event/migration.sql'],
  ['d1', 'events', 'migrations/0001_schema.sql'],
]) {
  test(target + ' seeds 20 upcoming events once and preserves edits and inventory', () => {
    const db = new DatabaseSync(':memory:');
    db.exec(readFileSync(schema, 'utf8'));
    function seed() {
      const run = spawnSync(process.execPath, ['worker/sample-events.mjs', target], { encoding: 'utf8' });
      assert.equal(run.status, 0, run.stderr);
      db.exec(run.stdout);
    }
    const rows = () => db.prepare('SELECT * FROM ' + table + ' ORDER BY id').all();
    seed();
    const events = rows();
    assert.equal(events.length, 20);
    for (const category of ['CONCERT', 'THEATRE', 'SPORTS', 'CONFERENCE'])
      assert.equal(events.filter(e => e.category === category).length, 5);
    for (const e of events) {
      assert.ok(new Date(e.startsAt).getTime() > Date.now());
      assert.ok(e.priceCents >= 10000 && e.priceCents <= 500000);
    }
    for (const seats of [0, 1, 2]) assert.ok(events.some(e => e.seatsAvailable === seats));
    db.prepare('UPDATE ' + table + " SET code='EDITED', seatsAvailable=7 WHERE id=?").run(events[0].id);
    db.prepare('UPDATE ' + table + " SET id='existing' WHERE id=?").run(events[1].id);
    const before = rows();
    seed();
    assert.deepEqual(rows(), before);
    db.close();
  });
}
