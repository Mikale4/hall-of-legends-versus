// the screens: title, select (character info), a fight (HUD), training (input display), move list, controls, pause
const { chromium } = require('playwright');
const OUTDIR = d => { const p = require('path').join(__dirname, '..', 'out', d); require('fs').mkdirSync(p, { recursive: true }); return p; };
const url = process.argv[2] || 'http://127.0.0.1:8811/index.html';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 5).join('\n')));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.type() + ' ' + m.text()); });
  await p.goto(url);
  await p.waitForFunction(() => window.__ready, null, { timeout: 60000 });
  await p.screenshot({ path: OUTDIR('ui') + '/u_title.png' });
  // training through the menus
  await p.evaluate(() => window.__game.openSelect('training'));
  await p.waitForTimeout(400);
  await p.screenshot({ path: OUTDIR('ui') + '/u_select.png' });
  await p.keyboard.press('Enter'); await p.waitForTimeout(200);
  await p.keyboard.press('ArrowRight'); await p.keyboard.press('Enter'); await p.waitForTimeout(200);
  await p.keyboard.press('ArrowRight'); await p.keyboard.press('Enter'); await p.waitForTimeout(1500);
  console.log('screen', await p.evaluate(() => window.__game.screen), 'battle', await p.evaluate(() => !!window.__game.battle));
  // real keys: a chain, a motion, a jump
  const k = async (code, ms = 50) => { await p.keyboard.down(code); await p.waitForTimeout(ms); await p.keyboard.up(code); };
  await p.waitForTimeout(500);
  await k('KeyJ'); await p.waitForTimeout(90); await k('KeyK'); await p.waitForTimeout(140); await k('KeyL');
  await p.waitForTimeout(600);
  await p.keyboard.down('KeyS'); await p.waitForTimeout(40); await p.keyboard.down('KeyD'); await p.waitForTimeout(40); await p.keyboard.up('KeyS'); await p.waitForTimeout(30); await k('KeyJ'); await p.keyboard.up('KeyD');
  await p.waitForTimeout(250);
  await p.screenshot({ path: OUTDIR('ui') + '/u_training.png' });
  const tr = await p.evaluate(() => { const D = window.__game.battle.duel; return { log: D.train.log.slice(0, 8), last: D.train.last, trn: document.querySelector('#trn').className }; });
  console.log('training', JSON.stringify(tr));
  // pause, move list, controls
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  await p.screenshot({ path: OUTDIR('ui') + '/u_pause.png' });
  await p.evaluate(() => document.querySelector('[data-p="moves"]').click()); await p.waitForTimeout(400);
  await p.screenshot({ path: OUTDIR('ui') + '/u_moves.png' });
  await p.evaluate(() => document.querySelector('#moves .mbody').scrollBy(0, 600)); await p.waitForTimeout(100);
  await p.screenshot({ path: OUTDIR('ui') + '/u_moves2.png' });
  await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  await p.evaluate(() => document.querySelector('[data-p="how"]').click()); await p.waitForTimeout(400);
  await p.screenshot({ path: OUTDIR('ui') + '/u_how.png' });
  await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  // a CPU fight, for the HUD
  await p.evaluate(() => window.__game.startMatch({ mode: 'cpu', A: { pt: 'testbed', as: 'testbed2' }, B: { pt: 'testbed2', as: 'testbed' } }));
  await p.waitForTimeout(5000);
  await p.evaluate(() => { const g = window.__game; g.battle.tension.A = 62; g.battle.duel.wallG[1] = 70; g.battle.duel.f.A.res = 40; });
  await p.waitForTimeout(1500);
  await p.screenshot({ path: OUTDIR('ui') + '/u_fight.png' });
  // touch layout
  const p2 = await b.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
  p2.on('pageerror', e => errs.push('PAGEERR2 ' + e.message));
  await p2.goto(url); await p2.waitForFunction(() => window.__ready, null, { timeout: 60000 });
  await p2.evaluate(() => { document.body.classList.add('touch'); window.__game.startMatch({ mode: 'training', A: { pt: 'testbed', as: null }, B: { pt: 'testbed2', as: null } }); });
  await p2.waitForTimeout(2500);
  await p2.screenshot({ path: OUTDIR('ui') + '/u_touch.png' });
  // (a page of its own, so the menus above keep their focus)
  const p3 = await b.newPage({ viewport: { width: 1280, height: 720 } });
  await p3.goto(url); await p3.waitForFunction(() => window.__ready, null, { timeout: 60000 });
  // Options: the intros switch flips, is saved, and is put back
  await p3.click('[data-go="options"]'); await p3.waitForTimeout(200);
  const io = [await p3.textContent('[data-o="intros"]')];
  await p3.click('[data-o="intros"]'); io.push(await p3.textContent('[data-o="intros"]'), await p3.evaluate(() => JSON.parse(localStorage.getItem('hall-of-legends-vs')).settings.intros));
  await p3.click('[data-o="intros"]'); io.push(await p3.evaluate(() => window.__game.settings.intros));
  await p3.keyboard.press('Escape'); await p3.waitForTimeout(150);
  console.log('intros option', /On/.test(io[0]) && /Off/.test(io[1]) && io[2] === false && io[3] === true ? 'ok' : 'BAD ' + JSON.stringify(io));
  console.log(errs.join('\n') || 'no errors');
  await b.close();
})();
