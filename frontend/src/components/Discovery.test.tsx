import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { anEvent, asha, storeSession, type EventFixture } from '../test/fixtures';
import { API, server } from '../test/server';
import { renderApp } from '../test/renderApp';
import { fireEvent } from '@testing-library/react';

function show(...events: EventFixture[]) {
  storeSession(asha);
  server.use(http.get(`${API}/api/events`, () => HttpResponse.json({ events })));
  return renderApp('/');
}

it('uses a poster only for a sample ID and falls back on image failure', async () => {
  show(anEvent({ id: 'b14722ec-60c7-41cb-850e-000000000001' }));
  const card = await screen.findByRole('article');
  const image = card.querySelector('img')!;
  expect(image).toHaveAttribute('src', '/posters/1.webp');
  fireEvent.error(image);
  expect(card.querySelector('svg[data-art="CONCERT"]')).toBeInTheDocument();
});

it.each(['SPORTS', 'THEATRE', 'CONFERENCE', 'CONCERT'])(
  'generates %s artwork for admin events even with sample codes',
  async (category) => {
    show(anEvent({ category, code: 'DEMO-01' }));
    const card = await screen.findByRole('article');
    expect(card.querySelector(`svg[data-art="${category}"]`)).toBeInTheDocument();
    expect(card.querySelector('img')).toBeNull();
  },
);

it('cycles featured events and opens static details without previews', async () => {
  const { user } = show(anEvent({ name: 'First' }), anEvent({ name: 'Second' }));
  const hero = within(await screen.findByRole('region', { name: 'Featured events' }));
  expect(hero.getByText('First')).toBeVisible();
  await user.click(hero.getByRole('button', { name: 'Next event' }));
  expect(hero.getByText('Second')).toBeVisible();
  expect(screen.queryByText(/watch preview/i)).toBeNull();
  await user.click(hero.getByRole('button', { name: 'Event details' }));
  const details = await screen.findByRole('dialog', { name: 'Second' });
  expect(details).toHaveTextContent('Shilpakala Vedika');
  expect(details.querySelector('svg, video, iframe')).toBeNull();
  expect(details).not.toHaveTextContent(/preview/i);
  await user.keyboard('{Escape}');
  expect(details).not.toBeInTheDocument();
});

it('shows details for sold out events without enabling a purchase', async () => {
  const { user } = show(anEvent({ name: 'Encore', seatsAvailable: 0 }));
  await user.click(await screen.findByRole('button', { name: 'View details' }));
  const dialog = within(screen.getByRole('dialog'));
  expect(dialog.getByText('Shilpakala Vedika')).toBeVisible();
  expect(dialog.queryByRole('button', { name: 'Book tickets' })).toBeNull();
});

it('allows pausing rotation and routes the featured booking to the correct picker', async () => {
  const { user } = show(anEvent(), anEvent());
  const hero = within(await screen.findByRole('region', { name: 'Featured events' }));
  await user.click(hero.getByRole('button', { name: 'Pause rotation' }));
  expect(hero.getByRole('button', { name: 'Resume rotation' })).toBeVisible();
  await user.click(hero.getByRole('button', { name: 'Next event' }));
  await user.click(hero.getByRole('button', { name: 'Book tickets' }));
  expect(screen.getAllByLabelText('Tickets')[1]).toHaveFocus();
});

it('keeps internal codes off customer event cards', async () => {
  show(anEvent({ code: 'DEMO-04' }));
  expect(await screen.findByRole('article')).not.toHaveTextContent('DEMO-04');
});

it('renders custom media and description and recovers on image failure',async()=>{
 const event={...anEvent(),posterUrl:'https://example.org/p.jpg',description:'Jazz and soul'};
 const {user}=show(event);
 const card=await screen.findByRole('article');
 const img=card.querySelector('img')!;
 expect(img).toHaveAttribute('src',event.posterUrl);
 fireEvent.error(img);
 expect(card.querySelector('svg[data-art]')).toBeTruthy();
 await user.click(within(card).getByText('View details'));
 expect(screen.getByRole('dialog')).toHaveTextContent(event.description);
});

it('refreshes availability on return without discarding the selected quantity',async()=>{
 const event=anEvent({seatsAvailable:8});
 const {user}=show(event);
 const picker=await screen.findByLabelText('Tickets');
 await user.selectOptions(picker,'2');
 event.seatsAvailable=4;
 fireEvent.focus(window);
 await screen.findByText('4 seats left');
 expect(picker).toHaveValue('2');
});
