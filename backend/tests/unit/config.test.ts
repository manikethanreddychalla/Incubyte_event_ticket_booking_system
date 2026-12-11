import { createApp } from '../../src/app';

describe('startup configuration', () => {
  const original = process.env.JWT_SECRET;
  afterEach(() => {
    process.env.JWT_SECRET = original;
  });

  it.each([
    ['missing', undefined],
    ['blank', '   '],
  ])('refuses to build the app when JWT_SECRET is %s', (_case, value) => {
    if (value === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = value;

    expect(() => createApp()).toThrow('Missing required environment variable JWT_SECRET');
  });
});
