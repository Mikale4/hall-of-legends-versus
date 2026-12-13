// CPU against CPU: the projectile rule holds in real matches (never two unresolved projectiles of one fighter's),
// and the CPU still zones (how many projectile moves it uses). PA/PB pick the fighters.
const { chromium } = require('playwright');
const url = process.argv[2] || 'http://127.0.0.1:8811/index.html';
const matches = +(process.argv[3] || 1);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 6).join('\n')));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.type() + ' ' + m.text()); });
  await p.goto(url);
  await p.waitForFunction(() => window.__ready, null, { timeout: 60000 });
  await p.evaluate(() => { window.__noRender = true; window.__fl = []; window.__onFloat = t => { if (!/^\d+$/.test(t)) window.__fl.push(t); }; });
  for (let k = 0; k < matches; k++) {
    await p.evaluate(([k, PA, PB]) => {
      const g = window.__game; g.settings.cpu = ['hard', 'normal'][k % 2]; g.settings.rounds = 2;
      window.__st = { max: { A: 0, B: 0 }, used: { A: 0, B: 0 }, frames: 0, over: { A: 0, B: 0 }, seen: new Set() };
      g.startMatch({ mode: 'watch', A: { pt: PA, as: null }, B: { pt: PB, as: null } });
    }, [k, process.env.PA || 'myriad', process.env.PB || 'myriad']);
    await p.waitForTimeout(3000);
    const t0 = Date.now(); let out = null;
    while (!out) {
      out = await p.evaluate(async () => {
        const g = window.__game, B = g.battle, S = window.__st;
        for (let j = 0; j < 60; j++) {
          g.simulate(1 / 60);
          const D = B.duel; if (!D || !D.f.A) continue;
          S.frames++;
          for (const s of ['A', 'B']) {
            const F = D.f[s];
            // counted by the move that sent them (one move's volley is one move)
            const src = new Set();
            for (const q of D.projs) if (q.F === F && !q.m.asst) src.add('p' + q.m.uid);
            for (const q of D.drops) if (q.F === F && !q.m.asst) src.add('d' + q.m.uid);
            // a creature as the engine counts it (beastPending: a trap till it waits, a garden while it grows, a familiar
            // while it attacks); a gravity field or an impact while it lasts (projsOut)
            for (const e of D.ents) if (e.F === F && (g.beastPending ? g.beastPending(e) : e.st !== 'gone' && !e.def.free && e.st !== 'recover' && e.hitN < ((e.def.m && e.def.m.hits) || 1))) src.add('e' + e.uid);
            for (const f of D.fields || []) if (f.F === F && !f.m.asst) src.add('f' + (f.m.uid ?? f.uid));
            for (const ip of D.imps || []) if (ip.F === F && !ip.m.asst) src.add('i' + (ip.m.uid ?? ip.uid));
            const n = src.size;
            S.max[s] = Math.max(S.max[s], n); if (n > 1) S.over[s]++;
            const m = F.mv; if (m && m.uid && !S.seen.has(m.uid)) { S.seen.add(m.uid); if (m.type === 'shot' || m.type === 'summon' || m.type === 'drop' || m.quake) S.used[s]++; }
          }
        }
        if (B.over || document.querySelector('#result.show')) return { wins: B.wins, max: S.max, over: S.over, used: S.used, sec: Math.round(S.frames / 60) };
        return null;
      });
      if (Date.now() - t0 > 400000) { out = { timeout: true }; break; }
    }
    console.log('match', k, process.env.PA || 'myriad', 'vs', process.env.PB || 'myriad', JSON.stringify(out));
  }
  const fl = await p.evaluate(() => window.__fl.filter(t => t === 'Still out').length);
  console.log('"Still out" pop-ups', fl);
  console.log(errs.slice(0, 10).join('\n') || 'no errors');
  await b.close();
})();
