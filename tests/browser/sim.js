// CPU against CPU on the test fighters: no page errors, every round ends, and which moves and mechanics come up
const { chromium } = require('playwright');
const url = process.argv[2] || 'http://127.0.0.1:8811/index.html';
const matches = +(process.argv[3] || 3);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 6).join('\n')));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.type() + ' ' + m.text()); });
  await p.goto(url);
  await p.waitForFunction(() => window.__ready, null, { timeout: 60000 });
  await p.evaluate(() => {
    window.__noRender = true;
    window.__ev = {}; window.__mv = {};
    new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.textContent && !/^\d+$/.test(n.textContent)) { const k = n.textContent.replace(/\d+/g, '#'); window.__ev[k] = (window.__ev[k] || 0) + 1; } }).observe(document.querySelector('#floats'), { childList: true });
  });
  const res = [];
  for (let k = 0; k < matches; k++) {
    await p.evaluate(([k, PA, PB]) => { const g = window.__game; g.settings.cpu = ['normal', 'hard', 'easy'][k % 3]; g.settings.rounds = 2; g.startMatch({ mode: 'watch', A: { pt: PA, as: null }, B: { pt: PB, as: null } }); }, [k, process.env.PA || 'testbed', process.env.PB || 'testbed2']);
    await p.waitForTimeout(3500);
    const t0 = Date.now();
    let out = null;
    for (let i = 0; i < 4000 && !out; i++) {
      out = await p.evaluate(async () => {
        const g = window.__game, B = g.battle;
        for (let j = 0; j < 10; j++) {
          g.simulate(1 / 20);
          const D = B.duel;
          if (D && D.f.A) for (const s of ['A', 'B']) { const F = D.f[s]; if (F.mv && F.mv.uid && !F.mv.__seen) { F.mv.__seen = 1; window.__mv[F.mv.id] = (window.__mv[F.mv.id] || 0) + 1; } }
          await new Promise(r => setTimeout(r, 0));
        }
        if (B.over || document.querySelector('#result.show')) return { wins: B.wins, round: B.round, best: B.best, dealt: B.dealt };
        return null;
      });
      if (Date.now() - t0 > 240000) { out = { timeout: true }; break; }
    }
    res.push(out); console.log('match', k, JSON.stringify(out));
  }
  const ev = await p.evaluate(() => window.__ev), mv = await p.evaluate(() => window.__mv);
  console.log('events', JSON.stringify(Object.entries(ev).sort((a, b) => b[1] - a[1])));
  console.log('moves', JSON.stringify(Object.entries(mv).sort((a, b) => b[1] - a[1])));
  console.log(errs.slice(0, 10).join('\n') || 'no errors');
  await b.close();
})();
