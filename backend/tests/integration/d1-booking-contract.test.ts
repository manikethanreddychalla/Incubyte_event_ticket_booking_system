import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

describe('D1 deployment contract', () => {
  it('provides an explicit D1 database binding for the Worker', () => {
    const config = JSON.parse(readFileSync(resolve(__dirname, '../../wrangler.json'), 'utf8'));
    expect(config.d1_databases).toEqual(expect.arrayContaining([
      expect.objectContaining({ binding: 'DB', database_name: 'eventora-db' }),
    ]));
  });
});
