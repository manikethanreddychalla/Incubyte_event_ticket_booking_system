import express from 'express';
import request from 'supertest';
import { errorHandler } from '../../src/middleware/errorHandler';

describe('errorHandler for unexpected errors', () => {
  beforeEach(() => jest.spyOn(console, 'error').mockImplementation(() => undefined));
  afterEach(() => jest.restoreAllMocks());

  it.each([
    ['an Error with internal details', new Error('connect ECONNREFUSED db.internal:5432 password=hunter2')],
    ['a thrown string', 'raw failure'],
  ])('responds 500 INTERNAL_ERROR and leaks nothing for %s', async (_case, thrown) => {
    const app = express();
    app.get('/boom', () => {
      throw thrown;
    });
    app.use(errorHandler);

    const res = await request(app).get('/boom');

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' } });
    expect(res.text).not.toMatch(/hunter2|ECONNREFUSED|raw failure|at .*\.ts/);
    expect(console.error).toHaveBeenCalledWith(thrown);
  });
});
