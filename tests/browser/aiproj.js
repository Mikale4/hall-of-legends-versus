// CPU against CPU: how the CPU answers projectiles (shots, creatures, shockwaves, drops). For every projectile
// that reaches a CPU it records the outcome (hit, blocked, ...) and what the CPU was doing then; ordinary
// strikes are counted alongside for comparison. PA/PB pick the fighters, LV the difficulties (comma list).
// node tests/browser/aiproj.js <url> [matches per difficulty]
const { chromium } = require('playwright');
const url = process.argv[2] || 'http://127.0.0.1:8811/index.html';
const per = +(process.argv[3] || 1);
const levels = (process.env.LV || 'easy,normal,hard').split(',');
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
    const isProj = m => !!(m.beast || m.proj || m.type === 'shot' || m.type === 'drop' || m.quake || m.ground);
    window.__onResolve = (side, m, r, mode) => {
      const S = window.__st; if (!S) return;
      const k = isProj(m) ? 'proj' : 'other', def = side === 'A' ? 'B' : 'A';
      const o = S[k][r] = S[k][r] || 0; S[k][r] = o + 1;
      if (k === 'proj' && r === 'hit') S.hitIn[mode] = (S.hitIn[mode] || 0) + 1;
      if (k === 'proj') S.by[(m.beast ? m.beast.k : m.id || m.name) + ':' + r] = (S.by[(m.beast ? m.beast.k : m.id || m.name) + ':' + r] || 0) + 1;
      S.def[def] = (S.def[def] || 0) + (k === 'proj' ? 1 : 0);
    };
  });
  const total = {};
  for (const lv of levels) for (let k = 0; k < per; k++) {
    await p.evaluate(([lv, PA, PB]) => {
      const g = window.__game; g.settings.cpu = lv; g.settings.rounds = 2;
      window.__st = { proj: {}, other: {}, hitIn: {}, by: {}, def: {}, frames: 0 };
      g.startMatch({ mode: 'watch', A: { pt: PA, as: null }, B: { pt: PB, as: null } });
    }, [lv, process.env.PA || 'myriad', process.env.PB || 'bulwark']);
    await p.waitForFunction(() => window.__game.battle && window.__game.battle.duel && window.__game.battle.duel.f.A, null, { timeout: 60000 });
    const t0 = Date.now(); let out = null;
    while (!out) {
      out = await p.evaluate(() => {
        const g = window.__game, S = window.__st;
        for (let j = 0; j < 120; j++) { const B = g.battle; if (!B || B.over) break; S.wins = { ...B.wins }; g.simulate(1 / 60); S.frames++; }
        const B = g.battle;
        if (!B || B.over || document.querySelector('#result.show')) return { wins: B ? B.wins : S.wins, sec: Math.round(S.frames / 60), proj: S.proj, other: S.other, hitIn: S.hitIn, by: S.by };
        return null;
      });
      if (Date.now() - t0 > 400000) { out = { timeout: true }; break; }
    }
    const pr = out.proj || {}, n = Object.values(pr).reduce((a, b) => a + b, 0);
    const ot = out.other || {}, no = Object.values(ot).reduce((a, b) => a + b, 0);
    console.log(lv, process.env.PA || 'myriad', 'vs', process.env.PB || 'bulwark', JSON.stringify({ wins: out.wins, sec: out.sec }),
      '\n  projectiles reaching a CPU:', n, JSON.stringify(pr), 'hit rate', n ? (100 * (pr.hit || 0) / n).toFixed(0) + '%' : '-',
      '\n  hit while:', JSON.stringify(out.hitIn), '\n  by:', JSON.stringify(out.by),
      '\n  other strikes:', no, JSON.stringify(ot), 'hit rate', no ? (100 * (ot.hit || 0) / no).toFixed(0) + '%' : '-');
    const T = total[lv] = total[lv] || { n: 0, hit: 0, no: 0, ohit: 0 };
    T.n += n; T.hit += pr.hit || 0; T.no += no; T.ohit += ot.hit || 0;
  }
  for (const [lv, T] of Object.entries(total)) console.log('TOTAL', lv, 'projectile hit rate', T.n ? (100 * T.hit / T.n).toFixed(0) + '%' : '-', `(${T.hit}/${T.n})`, ' strike hit rate', T.no ? (100 * T.ohit / T.no).toFixed(0) + '%' : '-', `(${T.ohit}/${T.no})`);
  console.log(errs.slice(0, 10).join('\n') || 'no errors');
  await b.close();
})();
