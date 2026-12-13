// Films a character's intro (a versus match, round 1) and each of their win sequences.
// Usage: node showfilm.js fighter [dummy] [outdir]; EXTRA=show,show films more win sequences
const { chromium } = require('playwright');
const OUTDIR = d => { const p = require('path').join(__dirname, '..', 'out', d); require('fs').mkdirSync(p, { recursive: true }); return p; };
const who = process.argv[2] || 'myriad', dummy = process.argv[3] || 'testbed2', out = process.argv[4] || OUTDIR('show');
(async () => {
  require('fs').mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  await p.goto('http://127.0.0.1:8811/index.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 60000 });
  await p.evaluate(([w, d]) => { const g = window.__game; g.settings.rounds = 2; window.__hold = true; g.startMatch({ mode: 'watch', A: { pt: w, as: null }, B: { pt: d, as: null } }); }, [who, dummy]);
  await p.waitForFunction(() => { const B = window.__game.battle; return B && B.duel; }, null, { timeout: 20000 });
  // the intro: step the clock by hand and shoot
  const shots = [];
  for (const t of [0.2, 0.6, 1.0, 1.4, 1.7, 1.9, 2.2, 2.8]) {
    await p.evaluate(dt => window.__game.simulate(dt), t - (shots.length ? [0.2, 0.6, 1.0, 1.4, 1.7, 1.9, 2.2, 2.8][shots.length - 1] : 0));
    await p.waitForTimeout(120);
    const f = `${out}/intro-${t.toFixed(1)}.png`; await p.screenshot({ path: f }); shots.push(f);
  }
  // (then the round starts: how long after the intro's last shot, at most 8 s)
  const live = await p.evaluate(async () => { const g = window.__game; let t = 0; while (!g.battle.duel.live && t < 8) { g.simulate(0.1); t += 0.1; await new Promise(r => setTimeout(r, 0)); } return g.battle.duel.live ? +t.toFixed(1) : false; });
  console.log('round live', live === false ? 'not after 8 s' : `${live} s after the intro's last shot (2.8 s)`);
  // each win sequence, on a fresh round state: freeze the fight and play it
  // EXTRA=name,name: more shows to film (a win kept for an install or a finisher, e.g. EXTRA=halWings)
  const wins = (await p.evaluate(w => (window.__game.battle.u.A.d.wins || []), who)).concat((process.env.EXTRA || '').split(',').filter(Boolean));
  for (const n of wins) {
    await p.evaluate(() => { const g = window.__game, D = g.battle.duel; D.live = false; D.paused = true; const F = D.f.A; F.mv = null; g.battle.u.A.yawT = F.dir > 0 ? Math.PI / 2 - 0.28 : -Math.PI / 2 + 0.28; });
    await p.evaluate(n => { window.__showDone = false; window.__showP = window.__game.show(n, 'A'); Promise.resolve(window.__showP).then(() => { window.__showDone = true; }); }, n);
    let last = 0;
    for (const t of [0.3, 0.8, 1.2, 1.6, 2.0]) {
      await p.evaluate(dt => window.__game.simulate(dt), t - last); last = t;
      await p.waitForTimeout(100);
      const f = `${out}/${n}-${t.toFixed(1)}.png`; await p.screenshot({ path: f }); shots.push(f);
    }
    // (let it finish: a show's end clears its props, and would take the next show's with it)
    await p.evaluate(async () => { for (let i = 0; i < 60 && !window.__showDone; i++) { window.__game.simulate(0.1); await new Promise(r => setTimeout(r, 0)); } });
  }
  require('fs').writeFileSync(out + '/shots.json', JSON.stringify(shots));
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
