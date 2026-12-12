// Bulwark on screen: select, stance, move list (every move listed), the cinematics and shots
const { chromium } = require('playwright');
const OUTDIR = d => { const p = require('path').join(__dirname, '..', 'out', d); require('fs').mkdirSync(p, { recursive: true }); return p; };
const url = process.argv[2] || 'http://127.0.0.1:8810/index.html';
const out = OUTDIR('bw') + '/';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 5).join('\n')));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.type() + ' ' + m.text()); });
  await p.goto(url);
  await p.waitForFunction(() => window.__ready, null, { timeout: 60000 });
  await p.screenshot({ path: out + 'title.png' });
  await p.evaluate(() => window.__game.openSelect('training')); await p.waitForTimeout(600);
  await p.screenshot({ path: out + 'select.png' });
  await p.keyboard.press('Escape'); await p.waitForTimeout(300); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  await p.evaluate(() => window.__game.startMatch({ mode: 'training', A: { pt: 'bulwark', as: null }, B: { pt: 'bulwark', as: null } }));
  await p.waitForFunction(() => { const B = window.__game.battle; return B && B.duel && B.duel.live; }, null, { timeout: 30000 });
  await p.waitForTimeout(1500);
  await p.screenshot({ path: out + 'stance.png' });
  // the move list: every move's name is in it
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  await p.evaluate(() => document.querySelector('[data-p="moves"]').click()); await p.waitForTimeout(500);
  const ml = await p.evaluate(() => { const txt = document.querySelector('#moves').innerText; const C = window.__game.battle.duel.f.A.C; const miss = C.list.filter(m => !m.sysMove && !txt.includes(m.name)).map(m => m.id + ':' + m.name); return { miss, len: txt.length, techniques: /Kara Titan Buster/.test(txt), traits: /No forward dash/.test(txt) }; });
  console.log('move list', JSON.stringify(ml));
  for (let i = 0; i < 5; i++) { await p.screenshot({ path: out + 'moves' + i + '.png' }); await p.evaluate(() => document.querySelector('#moves .mbody').scrollBy(0, 560)); await p.waitForTimeout(150); }
  await p.keyboard.press('Escape'); await p.waitForTimeout(200); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  // a move by the player-1 fighter, with shots along the way
  const run = async (name, setup, id, shots) => {
    await p.evaluate(([setup, id]) => {
      const g = window.__game, D = g.battle.duel, A = D.f.A, B = D.f.B;
      g.battle.tension.A = 100; A.u.hp = A.u.max; B.u.hp = B.u.max;
      A.x = -0.7; B.x = 0.7; A.y = B.y = 0; A.vx = B.vx = A.vy = B.vy = 0; A.mv = B.mv = null; A.mode = B.mode = 'idle'; A.dir = 1; B.dir = -1; A.inv = B.inv = 0;
      if (setup) new Function('g', 'D', 'A', 'B', setup)(g, D, A, B);
      g.aiDo(A, id, 'neutral');
    }, [setup, id]);
    let t = 0;
    for (const at of shots) { await p.waitForTimeout(at - t); t = at; await p.screenshot({ path: out + name + '_' + at + '.png' }); }
    await p.waitForTimeout(2500);
  };
  await run('buster', '', 'buster', [250, 500, 700, 900]);
  await run('skyfall', "B.mode = 'air'; B.y = 0.4; B.vy = 6;", 'skyfall', [500, 900, 1400, 1900]);
  await run('apoc', '', 'apocalypse', [1300, 2000, 2700, 3000, 3300, 3600, 3900, 4300]);
  await run('quake', 'A.x = -4; B.x = 3;', 'slide', [350, 600, 900]);
  await run('rampart', 'A.x = -3; B.x = 3;', 'rampart', [600, 1200]);
  await run('ram', 'A.x = -3; B.x = 2;', 'ram', [250, 450]);
  await run('breach', '', 'breach', [420, 560]);
  await run('knuckle', "B.mode = 'air'; B.y = 0.8; B.vy = 5;", 'knuckle', [180, 320]);
  console.log(errs.join('\n') || 'no errors');
  await b.close();
})();
