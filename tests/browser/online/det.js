// Determinism: two separate browsers (no shared state, different histories: one plays a CPU match first) start the
// same online match, one as side A and one as side B, and step it with the same buttons. Every 30 frames the whole
// fight (netState: every plain field of both fighters, the match, the projectiles and creatures) must match exactly.
// node det.js [url] [frames] [pairs "pt/as:pt/as,..."] [seed]
const { chromium } = require('playwright');
const { bot } = require('./bot.js');
const url = process.argv[2] || 'http://127.0.0.1:8810/index.html';
const FRAMES = +(process.argv[3] || 3600);
const PAIRS = (process.argv[4] || 'bulwark/caprice:ruckus/halcyon').split(',').map(p => p.split(':').map(x => { const [pt, as] = x.split('/'); return { pt, as: as || null }; }));
const SEED = +(process.argv[5] || 7);
const tick = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });
(async () => {
  const br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const pages = [];
  for (let i = 0; i < 2; i++) {
    const ctx = await br.newContext({ viewport: { width: 1280, height: 720 } }), p = await ctx.newPage();
    p.errs = []; p.on('pageerror', e => p.errs.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 4).join(' | ')));
    await p.goto(url); await p.waitForFunction(() => window.__ready, null, { timeout: 90000 });
    await p.evaluate(() => { window.__noRender = true; });
    pages.push(p);
  }
  // a different history on the second screen: a CPU match first
  await pages[1].evaluate(async () => { const g = window.__game; g.startMatch({ mode: 'watch', A: { pt: g.KEYS[3], as: g.KEYS[1] }, B: { pt: g.KEYS[0], as: null } }); await new Promise(r => setTimeout(r, 3000)); for (let i = 0; i < 600; i++) g.simulate(1 / 60); g.openTitle(); });
  let fail = 0;
  for (const [k, [PA, PB]] of PAIRS.entries()) {
    const seed = SEED * 1000 + k, ins = [bot(seed * 2 + 1, FRAMES), bot(seed * 2 + 2, FRAMES)];
    const ok = await Promise.all(pages.map((p, i) => p.evaluate(([PA, PB, i, seed]) => window.__game.net.begin({ A: PA, B: PB, names: { A: 'Ann', B: 'Bo' }, local: i ? 'B' : 'A', seed, rules: { rounds: 2, timer: 99 } }), [PA, PB, i, seed])));
    if (!ok.every(Boolean)) { console.log('FAIL begin', ok); fail++; continue; }
    let first = null, over = null, f = 0;
    const CH = 300;
    while (f < FRAMES && !first) {
      const chunk = [];
      for (let j = f; j < Math.min(FRAMES, f + CH); j++) chunk.push([ins[0][j], ins[1][j]]);
      const res = await Promise.all(pages.map(p => p.evaluate(async ([chunk, f0]) => {
        const g = window.__game, out = [];
        const tick = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });
        for (let j = 0; j < chunk.length; j++) {
          g.net.step(chunk[j][0], chunk[j][1]); await tick();
          if ((f0 + j + 1) % 30 === 0) out.push([f0 + j + 1, g.net.state(null)]);
        }
        const B = g.battle; return { out, over: B && B.over, wins: B && B.wins, round: B && B.round };
      }, [chunk, f])));
      for (let q = 0; q < res[0].out.length; q++) {
        const [fa, sa] = res[0].out[q], sb = res[1].out[q][1];
        if (sa !== sb) {
          const a = sa.split(/[|#,;]/), b = sb.split(/[|#,;]/), diff = [];
          for (let z = 0; z < Math.max(a.length, b.length) && diff.length < 12; z++) if (a[z] !== b[z]) diff.push(a[z] + ' <> ' + b[z]);
          first = { frame: fa, diff }; break;
        }
      }
      over = res[0].over; f += CH;
      if (over && res[1].over) break;
    }
    const st = await pages[0].evaluate(() => { const B = window.__game.battle; return B ? { round: B.round, wins: B.wins, over: B.over, hp: B.duel && B.duel.f.A ? [B.duel.f.A.u.hp, B.duel.f.B.u.hp] : null } : null; });
    console.log(`${PA.pt}/${PA.as} vs ${PB.pt}/${PB.as}: ${first ? 'DESYNC at frame ' + first.frame + '\n   ' + first.diff.join('\n   ') : 'same for ' + Math.min(f, FRAMES) + ' frames'} ${JSON.stringify(st)}`);
    if (first) fail++;
    await Promise.all(pages.map(p => p.evaluate(() => window.__game.net.end(true))));
  }
  for (const [i, p] of pages.entries()) if (p.errs.length) { console.log('page', i, 'errors:', p.errs.slice(0, 5).join('\n')); fail++; }
  console.log(fail ? 'FAILED ' + fail : 'ALL SAME');
  await br.close();
  process.exit(fail ? 1 : 0);
})();
