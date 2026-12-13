// Smoke: the Online screen opens (local net), a room can be hosted, no page errors.
const { chromium } = require('playwright');
const URL = process.argv[2] || 'http://127.0.0.1:8810/';
const OUT = process.argv[3] || '/tmp';
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } });
  await ctx.addInitScript(() => { window.HLV_NET = { local: true }; });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(URL); await p.waitForFunction(() => window.__ready && window.__game.online, null, { timeout: 60000 });
  console.log('version', await p.evaluate(() => window.__game.online.version()));
  await p.click('[data-go="online"]');
  await p.waitForSelector('#online .olpanel');
  await p.screenshot({ path: OUT + '/ol-menu.png' });
  await p.click('text=Host a room'); await p.screenshot({ path: OUT + '/ol-create.png' });
  await p.click('text=Create room');
  await p.waitForFunction(() => window.__game.online._t.info().stage === 'room');
  await p.waitForTimeout(500);
  await p.screenshot({ path: OUT + '/ol-room.png', fullPage: true });
  console.log(JSON.stringify(await p.evaluate(() => window.__game.online._t.info())));
  console.log('errors', errs);
  await b.close();
})();
