import { createApp } from 'file:///D:/secret%20santa/lib/app.mjs';
import { startTestDatabase, stopTestDatabase, resetDatabase } from 'file:///D:/secret%20santa/test/db.mjs';
import puppeteer from 'puppeteer-core';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const S = process.argv[2];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const external = process.env.E2E_DATABASE_URL;   // set to a throwaway database (e.g. a Neon test branch)
const databaseUrl = external || await startTestDatabase();
await resetDatabase(databaseUrl);
const { server, store } = createApp({
  databaseUrl,
  limits: { createEvent: { windowMs: 6e4, max: 100 }, authFailures: { windowMs: 6e4, max: 100 } },
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;
store.publicBaseUrl = base;

const browser = await puppeteer.launch({
  executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  headless: true,
  args: ['--no-sandbox'],
});
const errors = [];
const log = (...a) => console.log(...a);

async function until(fn, ms = 10000, label = 'condition') {
  const t = Date.now();
  while (Date.now() - t < ms) {
    if (await fn()) return;
    await sleep(120);
  }
  throw new Error(`timed out waiting for ${label}`);
}
function watch(page) {
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
}
const pageFns = (page) => ({
  text: (sel) => page.$eval(sel, (el) => el.textContent.trim()).catch(() => null),
  visible: (sel) => page.$eval(sel, (el) => !el.hidden && el.offsetParent !== null).catch(() => false),
  count: (sel) => page.$$eval(sel, (els) => els.length),
  click: (sel) => page.$eval(sel, (el) => el.click()),
  type: async (sel, v) => { await page.click(sel, { clickCount: 3 }); await page.type(sel, v); },
});

try {
  // ---------- organiser ----------
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 900 });
  watch(page);
  const P = pageFns(page);
  await page.goto(`${base}/`, { waitUntil: 'networkidle0' });
  await until(() => P.visible('#skipIntro'), 8000, 'intro');
  await P.click('#skipIntro');
  await until(() => P.visible('#beginBtn'), 8000, "LET'S BEGIN");
  log('workshop guide says:', (await P.text('#guideText')).slice(0, 40), '...');
  await page.screenshot({ path: `${S}/e2e-workshop.png` });
  await P.click('#beginBtn');
  await until(() => P.visible('#createForm'), 8000, 'create form');
  log("create form shown after LET'S BEGIN");

  await P.type('#createForm [name=name]', 'Family Santa 2026');
  await P.type('#createForm [name=organizerName]', 'Manas');
  await P.type('#createForm [name=organizerWhatsapp]', '+91 98765 00000');
  await P.click('#createForm button[type=submit]');
  await until(() => page.$eval('#dlg', (d) => d.open), 8000, 'organiser key dialog');
  const key = await P.text('#dlgKey');
  if (!key || key.length < 20) throw new Error('organiser key was not shown');
  log('organiser key shown once, length', key.length);
  await P.click('#dlgYes');
  await until(() => P.visible('#setup'), 8000, 'setup view');
  log('setup view after creating');

  const add = async (name, number) => {
    const before = await P.count('#people li');
    await P.type('#nm', name);
    await P.type('#wa', number);
    await P.click('#addForm button[type=submit]');
    await until(async () => (await P.count('#people li')) === before + 1, 8000, `adding ${name}`);
  };
  await add('Asha', '+91 98765 43210');
  await add('Ben', '+44 7700 900123');
  await add('Chitra', '9000000002');
  log('three people added; count text:', await P.text('#count'), '| chits:', await P.count('#chits .chit'));
  log('guide now says:', (await P.text('#guideText')).slice(0, 50), '...');

  // a reveal link before the draw: gift ideas only, no match yet
  const ashaToken = (await store.pool.query('SELECT reveal_token FROM participants WHERE name = $1', ['Asha'])).rows[0].reveal_token;
  const early = await browser.newPage();
  watch(early);
  const E = pageFns(early);
  await early.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await early.goto(`${base}/reveal/${ashaToken}`, { waitUntil: 'networkidle0' });
  await until(() => E.visible('#prefs'), 8000, 'gift ideas form');
  const introHidden = await early.$eval('#introUI', (el) => el.hidden);
  if (!introHidden) throw new Error('intro should be skipped on a personal link');
  log('personal link before the draw: gift ideas form shown, intro skipped');
  await E.type('#prefs [name=p0]', 'Cute stationery');
  await E.type('#prefs [name=p1]', 'Tea');
  await E.click('#prefsSave');
  await until(async () => (await E.text('#prefsMsg')) === 'Saved. Thank you!', 8000, 'ideas saved');
  await early.screenshot({ path: `${S}/e2e-ideas.png` });
  await early.close();
  log('gift ideas saved before the draw');

  // paste list: one good line, one bad line -> nobody added
  await page.$eval('details.paste', (d) => (d.open = true));
  await page.$eval('#bulk', (el) => (el.value = 'Dev, 9000000003\nthis line is wrong'));
  await P.click('#bulkAdd');
  await until(async () => (await P.text('#msg')).includes('Nobody was added'), 8000, 'bulk error');
  log('bad paste refused:', await P.text('#msg'));
  if ((await P.count('#people li')) !== 3) throw new Error('bad paste must add nobody');
  await page.$eval('#bulk', (el) => (el.value = 'Dev, 9000000003\nEsha, +1 415 555 2671'));
  await P.click('#bulkAdd');
  await until(async () => (await P.count('#people li')) === 5, 8000, 'bulk add');
  log('paste added two; count:', await P.text('#count'));

  await page.screenshot({ path: `${S}/e2e-setup.png` });
  log('chits in the tin:', await P.count('#chits .chit'), '| lid open:', !(await page.$eval('#tinbox', el => el.classList.contains('closed'))));

  // draw
  await P.click('#shake');
  await until(() => page.$eval('#dlg', (d) => d.open), 8000, 'draw confirmation');
  await P.click('#dlgYes');
  await until(async () => (await P.text('#shake')).includes('Finalise'), 10000, 'draw');
  log('drawn; bar now says:', await P.text('#shake'), '| draw again visible:', await P.visible('#redraw'));
  // the organiser page must not contain any pairing text
  const bodyNow = await page.evaluate(() => document.body.innerText);
  if (/buying for/i.test(bodyNow)) throw new Error('organiser page shows a pairing');
  await P.click('#redraw');
  await until(() => page.$eval('#dlg', (d) => d.open), 8000, 'redraw confirmation');
  await P.click('#dlgYes');
  await until(async () => (await P.text('#msg')).includes('Drawn again'), 10000, 'redraw');
  log('redraw:', await P.text('#msg'));

  // finalise
  await P.click('#shake');
  await until(() => page.$eval('#dlg', (d) => d.open), 8000, 'finalise dialog');
  await P.click('#dlgYes');
  await until(() => P.visible('#send'), 10000, 'send view');
  log('finalised; send list has', await P.count('#sendList li'), 'people');
  await page.screenshot({ path: `${S}/e2e-finalised.png` });
  const copyLinks = await page.$$eval('[data-copy]', (els) => els.map((e) => e.dataset.copy));
  if (!copyLinks.every((u) => u.includes('/reveal/'))) throw new Error('links missing');
  await P.click('[data-sent]');
  await until(async () => (await P.text('#msg2')) === 'Recorded. Thank you.', 8000, 'mark sent');
  log('marked one sent:', await P.text('#sendHint'));
  await page.screenshot({ path: `${S}/e2e-send.png` });

  // ---------- a person opens their link ----------
  const mine = await browser.newPage();
  watch(mine);
  const M = pageFns(mine);
  await mine.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await mine.goto(copyLinks[0], { waitUntil: 'networkidle0' });
  await until(() => M.visible('#sweetWrap'), 8000, 'match');
  const hi = await M.text('#hiT');
  const to = await M.text('#to');
  log('person sees:', hi, '| giving to:', to);
  if (to === 'Asha' || !hi.includes('Asha')) throw new Error('wrong person or self-match');
  await mine.screenshot({ path: `${S}/e2e-reveal.png` });
  await M.click('#unwrap');
  await until(async () => (await M.text('#after') || '').includes('Keep it secret'), 8000, 'unwrap');
  await sleep(1200);
  await mine.screenshot({ path: `${S}/e2e-reveal-open.png` });
  log('unwrapped:', await M.text('#after'));
  await mine.close();

  // ---------- organiser can no longer edit ----------
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await page.reload({ waitUntil: 'networkidle0' });
  await until(() => P.visible('#skipIntro'), 8000, 'intro after reload');
  await P.click('#skipIntro');
  await until(() => P.visible('#send'), 8000, 'send view after reload');
  log('after reload the organiser returns to the send view');
  await sleep(300);
  await page.screenshot({ path: `${S}/e2e-send-mobile.png` });

  log('\nerrors on the page:', errors.length ? errors : 'none');
} catch (error) {
  log('FAILED:', error.message);
  log('errors on the page:', errors.length ? errors : 'none');
  process.exitCode = 1;
} finally {
  await browser.close();
  await new Promise((r) => server.close(r));
  await store.close();
  if (!external) await stopTestDatabase();
}
