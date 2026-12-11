import { http, HttpResponse } from 'msw';
import { API, server } from './server';

it('runs with jsdom, jest-dom and MSW wired up', async () => {
  server.use(http.get(`${API}/ping`, () => HttpResponse.json({ ok: true })));
  document.body.innerHTML = '<p>hello</p>';

  const res = await fetch(`${API}/ping`);

  expect(await res.json()).toEqual({ ok: true });
  expect(document.querySelector('p')).toHaveTextContent('hello');
});
