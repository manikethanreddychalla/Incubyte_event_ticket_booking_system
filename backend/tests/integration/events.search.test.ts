import request from 'supertest';
import { createApp } from '../../src/app';
import { bearerFor } from '../helpers/auth';
import { fixedClock } from '../helpers/clock';
import { disconnectDb, resetDb } from '../helpers/db';
import { createEvent, resetDbWithKnownUsers } from '../helpers/factories';

const app = createApp({ clock: fixedClock('2027-01-01T00:00:00.000Z') });
const userAuth = () => bearerFor('user-1', 'USER');

const search = (query: Record<string, string>) =>
  request(app).get('/api/events/search').query(query).set('Authorization', userAuth());

const codes = (res: { body: { events: { code: string }[] } }) => res.body.events.map((e) => e.code);

describe('GET /api/events/search', () => {
  beforeEach(async () => {
    await resetDbWithKnownUsers();
    await createEvent({ code: 'ROCK', name: 'Rock Night', venue: 'Gachibowli Stadium', category: 'CONCERT', startsAt: new Date('2027-02-10T18:00:00.000Z'), priceCents: 150000 });
    await createEvent({ code: 'JAZZ', name: 'Jazz on the Rocks', venue: 'Shilpakala Vedika', category: 'CONCERT', startsAt: new Date('2027-03-15T18:00:00.000Z'), priceCents: 80000 });
    await createEvent({ code: 'DEVCONF', name: 'DevConf India', venue: 'HITEX', category: 'CONFERENCE', startsAt: new Date('2027-04-20T04:00:00.000Z'), priceCents: 300000 });
    await createEvent({ code: 'IPL', name: 'IPL Final', venue: 'Gachibowli Stadium', category: 'SPORTS', startsAt: new Date('2027-05-30T14:00:00.000Z'), priceCents: 250000 });
  });
  afterAll(disconnectDb);

  it('matches part of the name, ignoring case', async () => {
    const res = await search({ name: 'rOcK' });

    expect(res.status).toBe(200);
    expect(codes(res)).toEqual(['ROCK', 'JAZZ']);
  });

  it('matches part of the venue, ignoring case', async () => {
    const res = await search({ venue: 'gachibowli' });

    expect(codes(res)).toEqual(['ROCK', 'IPL']);
  });

  it('filters by exact category', async () => {
    const res = await search({ category: 'CONCERT' });

    expect(codes(res)).toEqual(['ROCK', 'JAZZ']);
  });

  it('filters by a date range, inclusive at both ends', async () => {
    const res = await search({ from: '2027-03-15T18:00:00.000Z', to: '2027-04-20T04:00:00.000Z' });

    expect(codes(res)).toEqual(['JAZZ', 'DEVCONF']);
  });

  it('filters by a price range in rupees, inclusive at both ends', async () => {
    const res = await search({ minPrice: '800', maxPrice: '2500' });

    expect(codes(res)).toEqual(['ROCK', 'JAZZ', 'IPL']);
  });

  it.each([
    ['minPrice is greater than maxPrice', { minPrice: '3000', maxPrice: '100' }, 'minPrice must not exceed maxPrice'],
    ['from is after to', { from: '2027-05-01T00:00:00.000Z', to: '2027-04-01T00:00:00.000Z' }, 'from must not be after to'],
  ])('responds 400 when %s', async (_case, query, message) => {
    const res = await search(query);

    expect(res.status).toBe(400);
    expect(res.body.error).toEqual({ code: 'VALIDATION_ERROR', message });
  });

  it('combines filters, and never returns events that already started', async () => {
    await createEvent({ code: 'OLD-ROCK', name: 'Rock Night Classic', venue: 'Gachibowli Stadium', category: 'CONCERT', startsAt: new Date('2026-12-01T18:00:00.000Z'), priceCents: 150000 });

    const res = await search({ name: 'rock', venue: 'stadium', category: 'CONCERT', maxPrice: '2000' });

    expect(codes(res)).toEqual(['ROCK']);
  });

  it('responds 401 without a token', async () => {
    const res = await request(app).get('/api/events/search').query({ name: 'rock' });

    expect(res.status).toBe(401);
  });

  it.each([
    ['minPrice is not a number', { minPrice: 'abc' }, 'minPrice'],
    ['minPrice is empty', { minPrice: '' }, 'minPrice'],
    ['maxPrice has more than 2 decimals', { maxPrice: '10.555' }, 'maxPrice'],
    ['category is unknown', { category: 'OPERA' }, 'category'],
    ['from is not an ISO date-time', { from: 'yesterday' }, 'from'],
    ['to has no timezone offset', { to: '2027-04-01T00:00:00' }, 'to'],
    ['name is repeated', { name: ['rock', 'jazz'] }, 'name'],
  ])('responds 400 naming the field when %s', async (_case, query, field) => {
    const res = await search(query as Record<string, string>);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.message).toMatch(new RegExp(`^${field}: `));
  });
});
