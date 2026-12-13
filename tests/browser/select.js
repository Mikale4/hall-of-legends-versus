// the select screen, through the mouse as a player uses it, in every mode and with every legend on the roster: each
// side's panel draws (the info panel of every legend, as a point and as an assist), the assist pick starts on No
// assist (a legend is never previewed as their own assist), and the match starts. Run against the real roster:
//   node tests/browser/select.js http://127.0.0.1:8810/index.html
const { chromium } = require('playwright');
const url = process.argv[2] || 'http://127.0.0.1:8810/index.html';
let pass = 0, fail = 0;
const ok = (c, what) => { if (c) pass++; else { fail++; console.log('FAIL', what); } };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n')));
  p.on('console', m => { if (m.type() === 'error') errs.push('console ' + m.text()); });
  await p.goto(url);
  await p.waitForFunction(() => window.__ready, null, { timeout: 90000 });
  const keys = await p.evaluate(() => window.__game.KEYS.slice());
  const n = keys.length, NONE = n + 1;
  console.log('roster', keys.join(','));
  const head = () => p.evaluate(() => (document.querySelector('#select .sh h2') || {}).textContent || '');
  const side = s => p.evaluate(s => { const el = document.querySelector(`#select .bs.${s === 'A' ? 'ally' : 'foe'}`); return el ? { name: (el.querySelector('.bn') || {}).textContent || '', as: (el.querySelector('.bas figcaption, .bas span') || {}).textContent || '', info: !!el.querySelector('.ki') } : null; }, s);
  const tile = i => p.click(`#select .sg[data-i="${i}"]`);
  const hover = i => p.hover(`#select .sg[data-i="${i}"]`);
  // every legend's panel, hovered as a point and as an assist (both sides' panels draw)
  await p.evaluate(() => window.__game.openSelect('cpu')); await p.waitForTimeout(200);
  for (let i = 0; i < n; i++) {
    await hover(i); await p.waitForTimeout(40);
    const a = await side('A');
    ok(a && a.name && a.info, `point panel draws for ${keys[i]}`);
  }
  // every mode, every legend as the first pick
  for (const mode of ['cpu', 'watch', 'training', 'vs']) {
    for (let i = 0; i < n; i++) {
      await p.evaluate(m => window.__game.openSelect(m), mode); await p.waitForTimeout(150);
      const e0 = errs.length;
      ok(!!(await side('B')), `${mode}: the other side's panel draws at the start`);
      await tile(i); await p.waitForTimeout(80);
      const h1 = await head(), a1 = await side('A');
      // on to the assist pick
      ok(/assist/i.test(h1) || mode === 'vs', `${mode}/${keys[i]}: on to the assist pick (${h1})`);
      // the cursor stays on the legend just picked: they can't be their own assist, so nothing is previewed as one
      ok(a1 && !a1.as, `${mode}/${keys[i]}: no assist previewed yet (${a1 && a1.as})`);
      // hovering their own tile in the assist pick still shows no self-assist
      await hover(i); await p.waitForTimeout(40);
      const a2 = await side('A');
      ok(a2 && !/\+/.test(a2.as), `${mode}/${keys[i]}: hovering their own tile shows no self-assist (${a2 && a2.as})`);
      // picking their own tile as the assist is refused (the pick stays open)
      if (mode !== 'vs') {
        await p.keyboard.press('Enter'); await p.waitForTimeout(60);
        ok(await p.evaluate(() => window.__game.sel.p.A.ph === 'as' && !window.__game.sel.p.A.as), `${mode}/${keys[i]}: can't be their own assist`);
      }
      // an assist: the next legend along (or No assist for the last one), then the other side
      const asI = i < n - 1 ? i + 1 : NONE;
      await tile(asI); await p.waitForTimeout(80);
      ok(!!(await side('B')), `${mode}/${keys[i]}: the other side's panel draws after the first side is done`);
      const j = (i + 2) % n;
      await tile(j); await p.waitForTimeout(80);
      if (mode !== 'training') {
        const b1 = await side('B');
        ok(b1 && !b1.as.includes('+'), `${mode}/${keys[i]}: the other side isn't previewed as their own assist (${b1 && b1.as})`);
        await tile(NONE);
      }
      // (the screen goes to the fight at once; the battle itself is set up once the stage is ready, after any intro)
      await p.waitForFunction(() => !!window.__game.battle, null, { timeout: 12000 }).catch(() => {});
      const started = await p.evaluate(() => ['fight', 'training'].includes(window.__game.screen) && !!window.__game.battle);
      ok(started, `${mode}/${keys[i]}: the match starts`);
      ok(errs.length === e0, `${mode}/${keys[i]}: no page errors (${errs.slice(e0).join(' | ')})`);
      await p.evaluate(() => window.__game.quitBattle && window.__game.quitBattle());
    }
  }
  console.log(`select: ${pass} passed, ${fail} failed`);
  if (errs.length) console.log(errs.slice(0, 8).join('\n'));
  await b.close();
  process.exit(fail ? 1 : 0);
})();
