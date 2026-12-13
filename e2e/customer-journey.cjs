const { chromium, request } = require('playwright');
const assert = require('node:assert/strict');

(async () => {
  const api = await request.newContext({ baseURL: 'http://localhost:4000' });
  let browser;
  try {
    const login = await api.post('/api/auth/login', { data: { email: 'admin@example.com', password: 'ci-admin-password' } });
    assert.equal(login.status(), 200);
    const { token } = await login.json();
    assert.ok(token);
    const headers = { Authorization: 'Bearer ' + token };
    const suffix = Date.now();
    const name = 'Browser concert ' + suffix;
    const event = { code: 'E2E-' + suffix, name, venue: 'Test Hall', category: 'CONCERT', startsAt: new Date(Date.now() + 7*86400000).toISOString(), price: 100, seatsAvailable: 5 };
    assert.equal((await api.get('/api/events')).status(), 401);
    const created = await api.post('/api/events', { headers, data: event });
    assert.equal(created.status(), 201, await created.text());
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    await page.goto('http://localhost:4173/register');
    const email = 'browser-' + suffix + '@example.com';
    await page.getByLabel('Name', { exact: true }).fill('Browser Tester');
    await page.getByLabel('Email', { exact: true }).fill(email);
    await page.getByLabel('Password', { exact: true }).fill('BrowserPassword123!');
    await page.getByRole('button', { name: 'Create account' }).click();
    await page.getByRole('heading', { name: 'Upcoming events' }).waitFor();
    const userLogin = await api.post('/api/auth/login', { data: { email, password: 'BrowserPassword123!' } });
    assert.equal(userLogin.status(), 200);
    const userToken = (await userLogin.json()).token;
    assert.ok(userToken);
    assert.equal((await api.post('/api/events', { headers: { Authorization: 'Bearer ' + userToken }, data: event })).status(), 403);
    await page.getByRole('button', { name: 'Concert', exact: true }).click();
    await page.getByLabel('Name', { exact: true }).fill(name);
    const card = page.getByRole('article').filter({ has: page.getByRole('heading', { name, exact: true }) });
    await card.getByText('5 seats left').waitFor();
    await card.getByLabel('Tickets').selectOption('2');
    await card.getByRole('button', { name: 'Book', exact: true }).click();
    await page.getByRole('button', { name: 'Confirm booking' }).click();
    await page.getByRole('dialog', { name: 'Booking confirmed' }).waitFor();
    await page.getByRole('link', { name: 'View My Bookings' }).click();
    const ticket = page.getByRole('article').filter({ has: page.getByRole('heading', { name, exact: true }) });
    const [pdf] = await Promise.all([page.waitForEvent("download", {timeout:8000}),
    ticket.getByRole("button",{name:/download pdf/i}).click({timeout:5000})]);
    assert.ok(pdf.suggestedFilename().endsWith(".pdf"));
    assert.equal(require("node:fs").readFileSync(await pdf.path()).subarray(0,5).toString(),"%PDF-");
    await ticket.getByText('Confirmed', { exact: true }).waitFor();
    async function seats(expected) {
      const response = await api.get('/api/events', { headers });
      assert.equal(response.status(), 200);
      const body = await response.json();
      const events = Array.isArray(body) ? body : body.events;
      assert.equal(events.find(e => e.code === event.code).seatsAvailable, expected);
    }
    await seats(3);
    await ticket.getByRole('button', { name: 'Cancel booking' }).click();
    await page.getByRole('button', { name: 'Yes, cancel' }).click();
    await ticket.getByText('Cancelled', { exact: true }).waitFor();
    await seats(5);
    await page.getByRole('button', { name: 'Account' }).click();
    await page.getByRole('button', { name: 'Log out' }).click();
    await page.getByRole('button', { name: 'Log in', exact: true }).waitFor();
    await page.setViewportSize({ width: 390, height: 844 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    const editor = await browser.newPage({viewport:{width:390,height:730}});
    await editor.addInitScript(session => localStorage.setItem('eventBooking.session',JSON.stringify(session)),await login.json());
    await editor.goto('http://localhost:4173/admin');
    await editor.getByRole('button',{name:'Edit '+name,exact:true}).click();
    const codeBox = await editor.getByLabel('Code',{exact:true}).boundingBox();
    assert.ok(codeBox && codeBox.y>=0, 'The event code must be reachable on mobile');
    await editor.getByLabel(/Description/).fill('Live on stage');
    await editor.getByLabel(/Poster URL/).fill('https://example.org/poster.webp');
    await editor.getByRole('button',{name:'Save changes'}).click();
    await editor.getByRole('dialog').waitFor({state:'hidden'});
    const listing=(await (await api.get('/api/events',{headers})).json()).events.find(e=>e.name===name);
    assert.equal(listing.description,'Live on stage');
    assert.equal(listing.posterUrl,'https://example.org/poster.webp');
    await editor.close();
    console.log('PASS: registration, login API, authorization, search, booking, persistent seat counts, cancellation, logout, mobile login width');
  } finally {
    await browser?.close();
    await api.dispose();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
