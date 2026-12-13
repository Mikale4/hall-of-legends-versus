// Contact audit: every melee move of a fighter, swept over distance, against a standing (or airborne) dummy.
// For each hit: the gap between the two bodies on the impact frame before the correction (raw) and after
// (shown). Usage: node contact.js [fighter] [dummy] [url]; ONLY=regex limits the moves, ROWS=1 prints every distance,
// ALT=1 the dual-form fighter's other body (Exodus's Colossus) and its moves
const { chromium } = require('playwright');
const who = process.argv[2] || 'bulwark', dummy = process.argv[3] || 'testbed2', url = process.argv[4] || 'http://127.0.0.1:8811/index.html';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n')));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(url);
  await p.waitForFunction(() => window.__ready, null, { timeout: 60000 });
  await p.evaluate(([w, d]) => { window.__noRender = true; window.__game.startMatch({ mode: 'training', A: { pt: w, as: null }, B: { pt: d, as: null } }); }, [who, dummy]);
  await p.waitForFunction(() => { const B = window.__game.battle; return B && B.duel && B.duel.live; }, null, { timeout: 20000 });
  const res = await p.evaluate(([ONLY, BAIR, AWAKE, ALT]) => {
    const g = window.__game, D = () => g.battle.duel, A = () => D().f.A, B = () => D().f.B;
    let ev = null; window.__onContact = e => { if (!ev && e.who !== 'beast') ev = e; };
    const step = n => { for (let i = 0; i < n; i++) g.simulate(1 / 60); };
    const reset = (xa, xb, air, bAir) => {
      g.settings.dummy = 'stand'; g.settings.dummyTech = false; g.settings.tensionFill = true;
      step(30);
      // the last run's knockdown or launch over first, so it can't carry into this one
      for (let k = 0; k < 300 && (A().mv || A().y > 0 || B().y > 0 || !['idle', 'walk', 'crouch', 'guard'].includes(B().mode)); k++) step(1);
      for (const [F, x, d] of [[A(), xa, 1], [B(), xb, -1]]) { F.x = x; F.y = 0; F.vx = F.vy = 0; F.mv = null; F.mode = 'idle'; F.dir = d; F.pend = []; F.u.vis = null; F.inv = 0; F.tprot = 0; }
      D().combo.A = D().combo.B = null; g.battle.tension.A = 100; g.battle.burst.A = 100;
      for (const q of D().projs || []) q.life = 0;
      step(2);
      if (air) { const F = A(); F.mode = 'air'; F.y = air; F.vy = 0; F.jumps = 0; }
      if (bAir) { const F = B(); F.mode = 'air'; F.y = bAir; F.vy = 2; }
      if (AWAKE) { A().awake = true; A().u.awake = true; }   // AWAKE=1: moves only an awakened fighter has (Ordeal's)
      if (A().u.d.altForm) { if (!!A().alt !== ALT) g.exo.altSet(A(), ALT, 'round'); A().cg = 100; A().cgOut = false; A().cgLock = 0; }   // ALT=1: the other body
      ev = null;
    };
    const out = [];
    for (const m of A().u.C.list) {
      const ty = m.type || 'hit'; if (!['hit', 'blink', 'reflect'].includes(ty) || (ty !== 'hit' && !m.dmg) || m.kind === 'throw' || m.only === 'follow' || m.kind === 'system' || !m.cmds.length) continue;   // (no command of its own: a part of another move)
      if (ONLY && !new RegExp(ONLY).test(m.id)) continue;
      if (A().u.d.altForm && !m.anyForm && !m.uni && !!m.altForm !== ALT) continue;   // (the dual-form fighter: this body's table)
      const air = m.air ? Math.max(1.1, (m.minY || 0) + 0.3) : 0, bAir = m.airOnly ? 1.6 : BAIR;
      const rows = []; let hitAny = false, miss = 0;
      for (let d = 0.9; d <= 4.2 && miss < 2; d += 0.15) {
        reset(-d / 2, d / 2, air, bAir);
        if (m.airAfter) A().airFrom = [].concat(m.airAfter)[0];     // (an air move allowed only after a cancel or a rocket jump)
        g.aiDo(A(), m.id, 'neutral');
        let k = 0; while (!ev && k < 90) { step(1); k++; }
        if (!ev) { if (hitAny) miss++; continue; }
        hitAny = true; miss = 0;
        step(1);
        const after = g.gap();
        rows.push({ d: +d.toFixed(2), raw: +ev.gap.toFixed(3), shown: +after.gap.toFixed(3), part: ev.partA + '>' + ev.partB });
      }
      out.push({ id: m.id, name: m.name, rows, area: !!m.area });
    }
    return out;
  }, [process.env.ONLY || '', +process.env.BAIR || 0, !!process.env.AWAKE, !!process.env.ALT]);
  let worst = 0, flagged = [];
  for (const r of res) {
    if (r.area) { console.log(r.id.padEnd(14), 'area hit: its drawn field covers the hitbox (no limb)'); continue; }
    if (!r.rows.length) { console.log(r.id.padEnd(14), 'no hit in sweep'); continue; }
    const far = r.rows[r.rows.length - 1], near = r.rows[0], mx = Math.max(...r.rows.map(x => x.raw)), sh = Math.max(...r.rows.map(x => x.shown));
    worst = Math.max(worst, sh);
    if (sh > 0.05) flagged.push(r.id);
    console.log(r.id.padEnd(14), `range ${near.d}-${far.d}m  raw gap max ${mx.toFixed(2)} (at far ${far.raw.toFixed(2)}, ${far.part})  shown max ${sh.toFixed(3)}`);
    if (process.env.ROWS) for (const x of r.rows) console.log('   ', x.d, 'raw', x.raw, 'shown', x.shown, x.part);   // ROWS=1: every distance
  }
  console.log('worst shown gap', worst.toFixed(3), 'flagged', flagged.join(' ') || 'none', 'errors', errs.length ? errs : 'none');
  await b.close();
})();
