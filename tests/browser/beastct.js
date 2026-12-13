// Creature contact audit: each summon is sent at a standing dummy; on every frame a hit lands (the dummy's
// health drops) the gap between the creature models and the dummy's body is measured on screen, the way the
// fighters' contact rule measures a strike. Usage: node beastct.js [fighter] [dummy] [url]
const { chromium } = require('playwright');
const who = process.argv[2] || 'myriad', dummy = process.argv[3] || 'testbed2', url = process.argv[4] || 'http://127.0.0.1:8811/index.html';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n')));
  await p.goto(url);
  await p.waitForFunction(() => window.__ready, null, { timeout: 60000 });
  await p.evaluate(([w, d]) => { window.__noRender = true; window.__game.startMatch({ mode: 'training', A: { pt: w, as: null }, B: { pt: d, as: null } }); }, [who, dummy]);
  await p.waitForFunction(() => { const B = window.__game.battle; return B && B.duel && B.duel.live; }, null, { timeout: 20000 });
  const res = await p.evaluate(() => {
    const g = window.__game, D = () => g.battle.duel, A = () => D().f.A, B = () => D().f.B;
    const step = n => { for (let i = 0; i < n; i++) g.simulate(1 / 60); };
    const reset = (xa, xb, air) => {
      g.settings.dummy = 'stand'; g.settings.dummyTech = false; g.settings.tensionFill = true;
      g.clearBeasts && g.clearBeasts();
      step(30);
      for (const [F, x, d] of [[A(), xa, 1], [B(), xb, -1]]) { F.x = x; F.y = 0; F.vx = F.vy = 0; F.mv = null; F.mode = 'idle'; F.dir = d; F.pend = []; F.u.vis = null; F.inv = 0; F.tprot = 0; }
      D().combo.A = D().combo.B = null; g.battle.tension.A = 100; A().res = A().u.d.analysis ? 100 : 6; A().resT = 0; A().resP = 99; A().inst = 0;   // (Palimpsest: Essence for the familiar and the copies)
      B().u.hp = B().u.max;
      step(2);
      if (air) { const F = A(); F.mode = 'air'; F.y = air; F.vy = 0; F.jumps = 0; }
    };
    // a creature as a 'unit' for bodyGap: every joint of every model in it
    const asUnit = e => { const parts = {}; e.vis.cs.forEach((c, i) => { for (const n in c.parts) parts['c' + i + n] = c.parts[n]; }); return { rig: { parts }, g: e.vis.obj }; };
    const dist = { viper: 1.6, viperFar: 2.8, pit: 2.4, nestEX: 2.2 };
    const out = [];
    for (const m of A().u.C.list) {
      if (m.type !== 'summon') continue;
      const air = /^j|^fangs/.test(m.id) ? 1.6 : 0;
      for (const d of [dist[m.id] || 3.0, (dist[m.id] || 3.0) - 0.8]) {
        reset(-d / 2, d / 2, air);
        // (a dual-form fighter's summon from its own body: Palimpsest's copies come from the Primordial Form)
        if (A().u.d.altForm && !m.anyForm && !!A().alt !== !!m.altForm) { g.exo.altSet(A(), !!m.altForm, 'round'); step(2); }
        g.aiDo(A(), m.id, 'neutral');
        // (a familiar that waits for its command: Palimpsest's attacks when told to, once it is ready)
        const cmd = A().u.C.list.find(x => x.needFam); let told = false;
        let k = 0; const rows = [], seen = new Map(); let raw = null; window.__onContact = ev => { if (ev.who === 'beast') raw = ev; };
        while (k < 360 && rows.length < 12) {
          step(1); k++;
          if (cmd && !told && !A().mv && (D().ents || []).some(e => e.F === A() && e.path === 'familiar' && e.st === 'wait')) { told = true; g.aiDo(A(), cmd.id, 'neutral'); }
          for (const e of D().ents || []) {
            const n0 = seen.get(e) || 0, n = e.hitN || 0;
            if (n > n0) {
              seen.set(e, n);
              if (!e.vis) { rows.push({ gap: null }); continue; }
              const c = g.bodyGap(asUnit(e), B().u);
              rows.push({ gap: c.gap, raw: raw ? raw.gap : null, part: c.partA + '>' + c.partB, st: e.st, k: e.k }); raw = null;
            }
          }
        }
        out.push({ id: m.id, d, rows });
      }
    }
    return out;
  });
  let worst = 0; const flagged = new Set();
  for (const r of res) {
    const gs = r.rows.filter(x => x.gap != null).map(x => x.gap);
    if (!gs.length) { console.log(r.id.padEnd(12), `d ${r.d}`, 'no creature hit'); continue; }
    const mx = Math.max(...gs); worst = Math.max(worst, mx); if (mx > 0.05) flagged.add(r.id);
    const rw = r.rows.filter(x => x.raw != null).map(x => x.raw);
    console.log(r.id.padEnd(12), `d ${r.d.toFixed(1)}  hits ${gs.length}  raw max ${rw.length ? Math.max(...rw).toFixed(2) : '-'}  shown max ${mx.toFixed(2)} min ${Math.min(...gs).toFixed(2)}  (${r.rows.find(x => x.gap === mx).part})`);
  }
  console.log('worst', worst.toFixed(3), 'flagged', [...flagged].join(' ') || 'none', 'errors', errs.length ? errs : 'none');
  await b.close();
})();
