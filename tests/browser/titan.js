// scripted inputs, frame by frame, through the real input path (keys -> history -> parser -> moves)
const { chromium } = require('playwright');
const url = process.argv[2] || 'http://127.0.0.1:8811/index.html';
const only = process.argv[3];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 6).join('\n')));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.type() + ' ' + m.text()); });
  await p.goto(url);
  await p.waitForFunction(() => window.__ready, null, { timeout: 60000 });
  await p.evaluate((w) => { window.__which = w[0]; window.__R = w[1]; window.__noRender = true; window.__game.startMatch({ mode: 'training', A: { pt: 'bulwark', as: 'testbed2' }, B: { pt: 'testbed2', as: null } }); }, [+(process.env.W || 0), JSON.parse(process.env.R || '[]')]);
  await p.waitForFunction(() => { const B = window.__game.battle; return B && B.duel && B.duel.live; }, null, { timeout: 20000 });
  await p.evaluate(() => {
    const g = window.__game;
    window.__fl = [];
    window.__onFloat = t => { if (!/^\d+$/.test(t)) window.__fl.push(t); };
    const NX = [0, -1, 0, 1, -1, 0, 1, -1, 0, 1], NY = n => (n <= 3 ? -1 : n >= 7 ? 1 : 0);
    window.T = {
      g, D: () => g.battle.duel, A: () => g.battle.duel.f.A, B: () => g.battle.duel.f.B,
      reset(xa = -0.6, xb = 0.6, o = {}) {
        const D = T.D();
        g.settings.dummy = o.dummy || 'stand'; g.settings.dummyTech = !!o.tech; g.settings.tensionFill = o.fill !== false;
        T.dir(5); for (const b of 'ABCDE') g.inBtn(1, 'T' + b, b, false); g.inBtn(1, 'Trc', 'rc', false); g.inBtn(1, 'Tkara', 'kara', false);
        T.step(24);
        // no shot left over from the last check (the projectile rule would see it)
        for (const q of D.projs) if (q.obj.parent) q.obj.parent.remove(q.obj); D.projs.length = 0;
        // trainingPlace through the pause menu would also do; set it up directly
        for (const [F, x, d] of [[D.f.A, xa, 1], [D.f.B, xb, -1]]) { F.x = x; F.y = 0; F.vx = F.vy = 0; F.mv = null; F.mode = 'idle'; F.kd = false; F.st = null; F.reel = false; F.wsp = false; F.gbP = false; F.stance = null; F.dir = Math.sign((F === D.f.A ? xb : xa) - x) || d; F.pend.length = 0; F.bs = 0; F.inv = 0; F.slowT = 0; F.frz = 0; F.fd = false; F.shOk = 0; F.homing = 0; F.tprot = 0; F.gg = 100; F.jumps = F.mvk.jumps - 1; F.adash = F.mvk.airdash; F.str.clear(); F.astr.clear(); F.u.hp = F.u.max; F.res = o.res ?? 0; F.stunned = false; F.ctr = 0; F.thrower = null; }
        D.combo.A = D.combo.B = null; D.wallG = { '-1': o.wall || 0, 1: o.wall || 0 };
        g.battle.tension.A = o.ten ?? 100; g.battle.tension.B = o.tenB ?? 100; g.battle.burst.A = g.battle.burst.B = 100; g.battle.pos.A = g.battle.pos.B = 0;
        T.log = []; T.hits = 0; window.__fl.length = 0; T.maxN = 0; T.tens = [];
      },
      dir(n) { const I = g.IN[1], f = T.A().dir; const x = NX[n] * f, y = NY(n); I.k.L = x < 0; I.k.R = x > 0; I.k.U = y > 0; I.k.D = y < 0; },
      down(b) { g.inBtn(1, 'T' + b, b, true); }, up(b) { g.inBtn(1, 'T' + b, b, false); },
      tap(b) { T.down(b); T.step(3); T.up(b); },
      step(n = 1) {
        for (let i = 0; i < n; i++) {
          g.simulate(1 / 60);
          for (const s of ['A', 'B']) { const F = T.D().f[s]; if (F.mv && F.mv.uid && !F.mv.__seen) { F.mv.__seen = 1; T.log.push(s + ':' + F.mv.id); } if (F.mv && F.mv.conT != null) F.__lastCon = F.mv.conT; }
          const c = T.D().combo.A; if (c) T.maxN = Math.max(T.maxN, c.n);
        }
      },
      motion(seq, b, gap = 2) { for (const n of String(seq)) { T.dir(+n); T.step(gap); } if (b) { for (const x of b.split('+')) T.down(x); T.step(3); for (const x of b.split('+')) T.up(x); } },
      st() { const A = T.A(), B = T.B(); return { A: A.mode + (A.mv ? ':' + A.mv.id + ':' + A.mv.phase : ''), B: B.mode + (B.mv ? ':' + B.mv.id : ''), hpB: B.u.hp, hpA: A.u.hp, ten: Math.round(g.battle.tension.A), xA: +A.x.toFixed(2), xB: +B.x.toFixed(2), yA: +A.y.toFixed(2), yB: +B.y.toFixed(2) }; },
    };
  });
  const S = {};
  // each scenario: [description, code run in the page returning { ok, info }]
  const add = (name, fn) => { S[name] = fn; };
  await p.evaluate(() => {
    const st0 = T.step, r0 = T.reset;
    T.step = (n = 1) => { for (let i = 0; i < n; i++) { st0(1); T.minB = Math.min(T.minB ?? 1e9, T.B().u.hp); T.minA = Math.min(T.minA ?? 1e9, T.A().u.hp); } };
    T.reset = (...a) => { for (const q of T.D().projs || []) q.life = 0; r0(...a); T.minB = T.B().u.max; T.minA = T.A().u.max; };
    window.hpLost = () => T.B().u.max - T.minB;
    window.hpLostA = () => T.A().u.max - T.minA;
    window.firstIs = id => T.log[0] === 'A:' + id;
    window.bJump = (vy = 7) => { const B = T.B(); B.mode = 'air'; B.y = 0.05; B.vy = vy; B.vx = 0; };
    // hold back-down until the charge is in, then forward + the button
    // one part of a route: '5A'/'A', '2C', '623C', '632146B', 'j9' (jump), 'dj' (double jump), 'RC'; after it the stick goes back to hold
    window.part = (k, hold = 5) => {
      if (k === 'j9') { T.dir(9); let n = 0; while (T.A().y < 0.05 && n < 20) { T.step(1); n++; } T.dir(hold); while (T.A().y < 0.4 && n < 30) { T.step(1); n++; } return; }
      if (k === 'dj') { T.dir(5); T.step(1); T.dir(9); T.step(3); T.dir(hold); T.step(2); return; }
      if (k === 'RC') { T.g.inBtn(1, 'Trc', 'rc', true); T.step(3); T.g.inBtn(1, 'Trc', 'rc', false); return; }
      const r = /^(\d*)([A-E](?:\+[A-E])?)$/.exec(k), d = r[1], b = r[2];
      if (d.length > 1) T.motion(d, b, 1); else { if (d) { T.dir(+d); T.step(1); } for (const x of b.split('+')) T.down(x); T.step(3); for (const x of b.split('+')) T.up(x); }
      T.dir(hold);
    };
    window.landed = (max = 70) => { let k = 0; while (k < max) { const m = T.A().mv; if (m && (m.hit || m.blk) && T.g.hitstop <= 0) return true; T.step(1); k++; } return false; };
    // free to act again in a few frames (a press now is buffered into the first free frame)
    window.ready = (max = 90) => { let k = 0; while (k < max) { const A = T.A(), m = A.mv; if (!m && A.y < 0.01 && A.mode !== 'air') return; if (m && m.kind === 'land' && m.t >= m.rc - 4 / 60) return; T.step(1); k++; } };
    // parts: moves, 'wN' wait, 'hN' hold direction N between parts, 'r' wait until free, 'B:id' the dummy does a move
    window.route = (parts, x = [-0.6, 0.6], o = {}) => {
      T.reset(x[0], x[1], o); let hold = 5;
      for (let i = 0; i < parts.length; i++) {
        const k = parts[i];
        if (/^w\d+$/.test(k)) { T.step(+k.slice(1)); continue; }
        if (/^h\d$/.test(k)) { hold = +k[1]; T.dir(hold); continue; }
        if (k === 'r') { ready(); continue; }
        if (/^f[\d.]+$/.test(k)) { let n = 0; while (!(T.A().vy < 0 && T.A().y < +k.slice(1)) && n < 60) { T.step(1); n++; } continue; }
        if (k.startsWith('B:')) { T.g.aiDo(T.B(), k.slice(2), 'neutral'); continue; }
        const nw = k.endsWith('!'), kk = nw ? k.slice(0, -1) : k;
        const prev = T.A().mv; part(kk, hold);
        if (k === 'j9' || k === 'dj') continue;
        if (k === 'RC') { T.step(4); continue; }
        let n = 0; while (T.A().mv === prev && n < 30) { T.step(1); n++; }
        if (nw) continue;
        if (parts.slice(i + 1).some(q => !/^(w\d+|h\d|r|B:.*)$/.test(q))) landed();
      }
      T.dir(5); T.step(150);
      return T.log.join() + ' n=' + T.maxN + ' dmg ' + hpLost() + ' ' + __fl.join('|');
    };
    window.ram = (b = 'C', hold = 30) => { T.dir(1); T.step(hold); T.dir(6); T.step(1); T.tap(b); };
  });
  // every normal comes out
  for (const [id, seq] of [['5A', 'A'], ['5B', 'B'], ['cC', 'C'], ['4C', '4C'], ['dust', 'E'], ['2A', '2A'], ['2B', '2B'], ['2C', '2C'], ['3C', '3C'], ['sweep', '2E'], ['6A', '6A'], ['6B', '6B'], ['6C', '6C'], ['6E', '6E']])
    add('normal ' + id, new Function(`T.reset(-0.6, 0.6); const s = ${JSON.stringify(seq)}; if (s.length > 1) { T.dir(+s[0]); T.step(2); T.tap(s[1]); } else T.tap(s); T.dir(5); T.step(70); return { ok: T.log[0] === 'A:${id}', info: T.log.join() + ' ' + __fl.join('|') + ' hp-' + hpLost() };`));
  add('far 5C', () => { T.reset(-1.0, 1.0); T.tap('C'); T.step(60); return { ok: T.log[0] === 'A:fC', info: T.log.join() + ' hp-' + hpLost() }; });
  for (const [id, b, d] of [['jA', 'A', 5], ['jB', 'B', 5], ['jC', 'C', 5], ['j2C', 'C', 2], ['airDust', 'E', 5]])
    add('air ' + id, new Function(`T.reset(-0.9, 0.9); T.dir(8); T.step(9); T.dir(${d}); T.step(2); T.tap('${b}'); T.dir(5); T.step(60); return { ok: T.log.includes('A:${id}'), info: T.log.join() + ' ' + __fl.join('|') };`));
  // movement
  add('no forward dash (66, A+B)', () => { T.reset(-3, 3); T.dir(6); T.step(2); T.dir(5); T.step(2); T.dir(6); T.step(6); const m1 = T.A().mode; T.dir(5); T.step(20); T.reset(-3, 3); T.dir(6); T.down('A'); T.down('B'); T.step(3); T.up('A'); T.up('B'); T.step(4); const m2 = T.A().mode; T.dir(5); T.step(20); return { ok: m1 !== 'dash' && m2 !== 'dash', info: m1 + ' ' + m2 }; });
  add('heavy backdash: invulnerable, long', () => { T.reset(-1, 1); T.dir(4); T.step(2); T.dir(5); T.step(2); T.dir(4); T.step(2); const m = T.A().mode, inv = T.A().inv; let n = 0; T.dir(5); while (T.A().mode === 'bdash' && n < 80) { T.step(1); n++; } return { ok: m === 'bdash' && inv > 0 && n >= 24, info: m + ' inv ' + (inv * 60).toFixed(0) + 'f, lasted ~' + (n + 2) + 'f' }; });
  add('4+A+B backdash', () => { T.reset(-1, 1); T.dir(4); T.step(2); T.down('A'); T.down('B'); T.step(3); T.up('A'); T.up('B'); const m = T.A().mode; T.dir(5); T.step(40); return { ok: m === 'bdash', info: m }; });
  add('no air dash', () => { T.reset(-3, 3); T.dir(9); T.step(12); T.dir(5); T.step(2); T.dir(6); T.step(2); T.dir(5); T.step(2); T.dir(6); T.step(3); const m = T.A().mode; T.dir(5); T.step(60); return { ok: m !== 'adash', info: m }; });
  add('double jump', () => { T.reset(-2, 2); T.dir(8); T.step(9); T.dir(5); T.step(20); const y1 = T.A().vy; T.dir(8); T.step(3); const y2 = T.A().vy; T.dir(5); T.step(60); return { ok: y1 < 2 && y2 > 5, info: 'vy ' + y1.toFixed(2) + ' -> ' + y2.toFixed(2) }; });
  add('super jump', () => { T.reset(-2, 2); T.dir(2); T.step(3); T.dir(8); T.step(30); T.dir(5); T.step(40); return { ok: __fl.includes('Super jump'), info: __fl.join('|') }; });
  add('walk speeds', () => { T.reset(-3, 3); T.dir(6); T.step(60); const f = T.A().x + 3; T.reset(-1, 3); T.dir(4); T.step(60); const b = -1 - T.A().x; T.dir(5); return { ok: f > b && f < 2.4, info: 'fwd ' + f.toFixed(2) + ' m/s, back ' + b.toFixed(2) + ' m/s' }; });
  // command grabs
  add('Titan Buster 632146A', () => { T.reset(-0.7, 0.7); T.motion('632146', 'A'); T.dir(5); T.step(150); return { ok: firstIs('buster') && hpLost() >= 300 && hpLost() <= 350, info: T.log.join() + ' ' + __fl.join('|') + ' dmg ' + hpLost() }; });
  add('Buster beats a guard, no tech', () => { T.reset(-0.7, 0.7, { dummy: 'guard', tech: true }); T.motion('632146', 'A'); T.dir(5); T.step(150); return { ok: firstIs('buster') && hpLost() >= 300 && !__fl.includes('Throw tech!'), info: T.log.join() + ' ' + __fl.join('|') + ' dmg ' + hpLost() }; });
  add('Buster range > throw range', () => { const out = []; let far = 0, thr = 0; for (const d of [1.0, 1.2, 1.4, 1.6, 1.8, 2.0, 2.2]) { T.reset(-d / 2, d / 2); T.motion('632146', 'A'); T.dir(5); T.step(150); if (hpLost() > 0) far = d; T.reset(-d / 2, d / 2); T.down('B'); T.down('C'); T.step(3); T.up('B'); T.up('C'); T.step(80); if (T.log[0] === 'A:throw' && hpLost() > 0) thr = d; } return { ok: far > thr && far >= 1.6, info: 'buster grabs out to ' + far + ' m apart, throw to ' + thr + ' m (centre to centre)' }; });
  add('Buster whiff recovery', () => { T.reset(-2, 2); T.motion('632146', 'A'); T.dir(5); let n = 0; while (T.A().mv && n < 120) { T.step(1); n++; } return { ok: firstIs('buster') && __fl.includes('Whiff') && n >= 45, info: T.log.join() + ' ' + __fl.join('|') + ' busy ' + n + 'f after input' }; });
  add('Buster vs jump start-up whiffs', () => { T.reset(-0.7, 0.7); T.motion('632146', '', 2); const B = T.B(); B.mode = 'pre'; B.mt = 0; B.dur = 6 / 60; B.sup = false; T.down('A'); T.step(3); T.up('A'); T.dir(5); T.step(100); return { ok: firstIs('buster') && hpLost() === 0, info: T.log.join() + ' ' + __fl.join('|') }; });
  add('Buster vs backdash whiffs', () => { T.reset(-0.7, 0.7); T.motion('63214', '', 2); const B = T.B(); B.vx = -B.dir * 5.6; B.vy = 3.2; B.y = 0.001; B.inv = 0.12; B.mode = 'bdash'; B.mt = 0; B.dur = 0.26; T.dir(6); T.step(2); T.down('A'); T.step(3); T.up('A'); T.dir(5); T.step(100); return { ok: firstIs('buster') && hpLost() === 0, info: T.log.join() + ' ' + __fl.join('|') }; });
  add('Buster respects throw protection', () => { const out = []; let got = 0, miss = 0; for (let late = 0; late <= 10; late += 1) { T.reset(-0.7, 0.7, { dummy: 'guard' }); T.tap('A'); let n = 0; while (!T.B().stunned && n < 30) { T.step(1); n++; } while (T.B().bs * 60 > 12 - late && n < 60) { T.step(1); n++; } T.dir(6); T.step(1); T.dir(3); T.step(1); T.dir(2); T.step(1); T.dir(1); T.step(1); T.dir(4); T.step(1); T.dir(6); T.step(1); T.down('A'); let f = 0, end = null, act = null; for (; f < 60; f++) { T.step(1); if (f === 2) T.up('A'); if (end == null && !T.B().stunned) end = f; const m = T.A().mv; if (act == null && m && m.id === 'buster' && m.phase === 'ac') act = f; } T.dir(5); T.step(60); const g = hpLost() >= 300; out.push((act - end) + 'f:' + (g ? 'grab' : 'whiff')); if (g) got++; else miss++; } return { ok: miss > 0 && got > 0, info: 'grab active N frames after blockstun ends: ' + out.join(' ') }; });
  add('Buster from the right side', () => { T.reset(0.7, -0.7); T.motion('632146', 'A'); T.dir(5); T.step(150); return { ok: firstIs('buster') && hpLost() >= 300, info: T.log.join() + ' dmg ' + hpLost() + ' dirA ' + T.A().dir }; });
  add('EX Buster 632146A+C', () => { T.reset(-0.7, 0.7, { fill: false }); T.motion('632146', 'A+C'); T.dir(5); T.step(10); const t = T.g.battle.tension.A; T.step(150); return { ok: firstIs('busterEX') && t <= 80 && hpLost() > 340, info: T.log.join() + ' ten ' + t.toFixed(1) + ' dmg ' + hpLost() }; });
  add('EX Buster, no Tension -> Buster', () => { T.reset(-0.7, 0.7, { fill: false, ten: 0 }); T.motion('632146', 'A+C'); T.dir(5); T.step(150); return { ok: firstIs('buster'), info: T.log.join() }; });
  // kara
  add('Kara Buster 632146B~A: never Skyfall, no Tension', () => { T.reset(-0.9, 0.9, { fill: false }); T.motion('632146', 'B'); T.step(0); T.down('A'); T.step(1); const t = T.g.battle.tension.A; T.step(2); T.up('A'); T.dir(5); T.step(150); return { ok: T.log.includes('A:buster') && !T.log.includes('A:skyfall') && __fl.includes('Kara') && t >= 99, info: T.log.join() + ' ' + __fl.join('|') + ' ten ' + t.toFixed(1) + ' dmg ' + hpLost() }; });
  add('Kara Buster reaches further', () => { let plain = 0, kara = 0; for (const d of [1.4, 1.5, 1.6, 1.7, 1.8, 1.9, 2.0, 2.1, 2.2, 2.3]) { T.reset(-d / 2, d / 2); T.motion('632146', 'A'); T.dir(5); T.step(150); if (hpLost() > 0) plain = d; T.reset(-d / 2, d / 2); T.motion('632146', 'B'); T.down('A'); T.step(3); T.up('A'); T.dir(5); T.step(150); if (hpLost() > 0 && T.log.includes('A:buster')) kara = d; } return { ok: kara > plain, info: 'plain to ' + plain + ' m, kara to ' + kara + ' m' }; });
  add('632146B alone = Skyfall (after the kara window)', () => { T.reset(-1, 1, { fill: false }); T.motion('632146', 'B'); T.dir(5); T.step(20); const t = T.g.battle.tension.A; T.step(100); return { ok: firstIs('skyfall') && t <= 55, info: T.log.join() + ' ten ' + t.toFixed(1) }; });
  for (const [name, seq, b1, b2, id] of [['236B~A', '236', 'B', 'A', 'fistF'], ['2146B~A', '2146', 'B', 'A', 'fistB'], ['2146B~C', '2146', 'B', 'C', 'breach'], ['6236B~C', '6236', 'B', 'C', 'knuckle'], ['2366B~B', '2366', 'B', 'B', 'slide']])
    add('kara ' + name, new Function(`T.reset(-1.2, 1.2); T.motion('${seq}', '${b1}'); ${b2 === b1 ? "T.step(0);" : ''} T.down('${b2}'); T.step(3); T.up('${b2}'); T.dir(5); T.step(90); return { ok: T.log.includes('A:${id}') && __fl.includes('Kara'), info: T.log.join() + ' ' + __fl.join('|') };`));
  // the kara shortcut (an assignable key; the spec's "optional dedicated kara shortcut"): held, A B or C plays as 6B~ that button
  add('Kara shortcut: 632146 + (kara held) A = Kara Buster, never Skyfall, no Tension', () => { T.reset(-0.9, 0.9, { fill: false }); T.g.inBtn(1, 'Tkara', 'kara', true); T.motion('632146', 'A'); T.g.inBtn(1, 'Tkara', 'kara', false); const t = T.g.battle.tension.A; T.dir(5); T.step(150); return { ok: T.log.includes('A:buster') && !T.log.includes('A:skyfall') && __fl.includes('Kara') && t >= 99, info: T.log.join() + ' ' + __fl.join('|') + ' ten ' + t.toFixed(1) }; });
  add('Kara shortcut pressed in the same frame as the button (after it) still counts', () => { T.reset(-1.2, 1.2); for (const n of '236') { T.dir(+n); T.step(2); } T.down('A'); T.g.inBtn(1, 'Tkara', 'kara', true); T.step(3); T.up('A'); T.g.inBtn(1, 'Tkara', 'kara', false); T.dir(5); T.step(90); return { ok: T.log.includes('A:fistF') && __fl.includes('Kara'), info: T.log.join() + ' ' + __fl.join('|') }; });
  add('Kara shortcut with B: 2366 + (kara) B = Kara Slide', () => { T.reset(-1.2, 1.2); T.g.inBtn(1, 'Tkara', 'kara', true); T.motion('2366', 'B'); T.g.inBtn(1, 'Tkara', 'kara', false); T.dir(5); T.step(90); return { ok: T.log.includes('A:slide') && __fl.includes('Kara'), info: T.log.join() + ' ' + __fl.join('|') }; });
  add('Kara shortcut let go: 632146B is Skyfall again', () => { T.reset(-1, 1, { fill: false }); T.g.inBtn(1, 'Tkara', 'kara', true); T.g.inBtn(1, 'Tkara', 'kara', false); T.motion('632146', 'B'); T.dir(5); T.step(120); return { ok: firstIs('skyfall'), info: T.log.join() }; });
  // EX safety
  add('214B+C without Tension: Breach, never a throw', () => { T.reset(-0.6, 0.6, { fill: false, ten: 0 }); T.motion('214', 'B+C'); T.dir(5); T.step(80); return { ok: firstIs('breach') && !T.log.some(x => /hrow/.test(x)), info: T.log.join() + ' ' + __fl.join('|') }; });
  add('214B+C with Tension: Breach EX', () => { T.reset(-0.6, 0.6, { fill: false }); T.motion('214', 'B+C'); T.dir(5); T.step(80); return { ok: firstIs('breachEX'), info: T.log.join() + ' ten ' + T.g.battle.tension.A.toFixed(0) }; });
  add('4B+C alone still back-throws', () => { T.reset(-0.6, 0.6); T.dir(4); T.step(2); T.down('B'); T.down('C'); T.step(3); T.up('B'); T.up('C'); T.dir(5); T.step(80); return { ok: firstIs('backThrow'), info: T.log.join() }; });
  // specials
  add('Furnace Grip whiffs on the ground', () => { T.reset(-0.7, 0.7); T.motion('623', 'C'); T.dir(5); T.step(80); return { ok: firstIs('knuckle') && hpLost() === 0, info: T.log.join() + ' ' + __fl.join('|') }; });
  add('Furnace Grip catches a jumper', () => { T.reset(-0.8, 0.8); bJump(8); T.step(10); T.motion('623', 'C'); T.dir(5); T.step(80); return { ok: firstIs('knuckle') && __fl.includes('Caught!') && hpLost() > 100, info: T.log.join() + ' ' + __fl.join('|') + ' dmg ' + hpLost() }; });
  add('Rocket Shoulder 623B', () => { T.reset(-0.8, 0.8); bJump(8); T.step(8); T.motion('623', 'B'); T.dir(5); let ymax = 0; for (let i = 0; i < 60; i++) { T.step(1); ymax = Math.max(ymax, T.A().y); } return { ok: firstIs('tackle') && ymax > 1.3 && hpLost() > 0, info: T.log.join() + ' rose ' + ymax.toFixed(2) + ' dmg ' + hpLost() }; });
  add('Twin Hammer 236A: forward overhead', () => { T.reset(-1.6, 1.6, { dummy: 'crouch' }); const x0 = T.A().x; T.motion('236', 'A'); T.dir(5); T.step(70); return { ok: firstIs('fistF') && T.A().x - x0 > 1 && __fl.includes('Overhead!'), info: T.log.join() + ' moved ' + (T.A().x - x0).toFixed(2) + ' ' + __fl.join('|') }; });
  add('Twin Hammer 214A: leaps back', () => { T.reset(-0.5, 2.5); const x0 = T.A().x; T.motion('214', 'A'); T.dir(5); T.step(70); return { ok: firstIs('fistB') && T.A().x < x0 - 0.5, info: T.log.join() + ' moved ' + (T.A().x - x0).toFixed(2) }; });
  add('Earthshaker: full-screen quake', () => { T.reset(-5, 5, { dummy: 'guard' }); T.motion('236', 'B'); T.dir(5); T.step(100); return { ok: firstIs('slide') && hpLost() === 0 && /down|getup|roll/.test(T.B().mode + (T.B().kd ? 'down' : '')), info: T.log.join() + ' ' + __fl.join('|') + ' B ' + T.B().mode + ' dmg ' + hpLost() }; });
  add('Earthshaker: up close it hurts', () => { T.reset(-0.7, 0.7, { dummy: 'guard' }); T.motion('236', 'B'); T.dir(5); T.step(100); return { ok: firstIs('slide') && hpLost() >= 60, info: T.log.join() + ' ' + __fl.join('|') + ' dmg ' + hpLost() }; });
  add('Earthshaker: jump it', () => { T.reset(-4, 4); T.motion('236', 'B'); T.dir(5); T.step(18); bJump(9); T.step(80); return { ok: firstIs('slide') && hpLost() === 0 && !__fl.includes('Knockdown!'), info: T.log.join() + ' ' + __fl.join('|') }; });
  // the projectile rule (owner, every fighter): Earthshaker sends a shockwave, so it waits for his barrier to resolve
  add('Projectile rule: Earthshaker waits while Rampart Wave is out', () => { const own = () => T.D().projs.filter(p => p.F === T.A()).length; T.reset(-3.5, 3.5, { dummy: 'guard' }); T.motion('632146', 'C'); T.dir(5); let k = 0; while ((T.A().mv || T.A().mode !== 'idle') && k < 120) { T.step(1); k++; } const n1 = own(); T.motion('236', 'B'); T.dir(5); T.step(10); const refused = !T.log.includes('A:slide'); k = 0; while (own() && k < 300) { T.step(1); k++; } T.step(60); T.motion('236', 'B'); T.dir(5); T.step(30); return { ok: n1 === 1 && refused && T.log.includes('A:slide'), info: T.log.join() + ' out ' + n1 + ' refused ' + refused }; });
  add('Steam Ram [4]6C (25f)', () => { T.reset(-1.8, 1.8); T.dir(1); T.step(27); T.dir(6); T.step(1); T.tap('C'); T.dir(5); T.step(70); return { ok: firstIs('ram') && hpLost() > 100, info: T.log.join() + ' ' + __fl.join('|') + ' dmg ' + hpLost() }; });
  add('Steam Ram needs 25f', () => { T.reset(-1.8, 1.8); T.dir(1); T.step(16); T.dir(6); T.step(1); T.tap('C'); T.dir(5); T.step(60); return { ok: !T.log.includes('A:ram'), info: T.log.join() }; });
  add('Ram Brake', () => { T.reset(-4, 4); T.dir(4); T.step(30); T.dir(6); T.step(1); T.tap('C'); T.dir(5); T.step(8); T.tap('A'); T.step(50); const xb = T.A().x; T.reset(-4, 4); T.dir(4); T.step(30); T.dir(6); T.step(1); T.tap('C'); T.dir(5); T.step(60); const xr = T.A().x; return { ok: __fl.length >= 0 && xb < xr - 0.3, info: 'brake stops at ' + xb.toFixed(2) + ', full ram at ' + xr.toFixed(2) }; });
  add('Ram armour eats a mid', () => { T.reset(-0.6, 0.6); T.dir(1); T.step(30); T.dir(6); T.step(1); T.down('C'); T.step(1); T.g.aiDo(T.B(), '5B', 'neutral'); T.step(2); T.up('C'); T.dir(5); T.step(60); return { ok: __fl.includes('Armour') && T.log.includes('A:ram') && hpLostA() > 0 && hpLost() >= 100, info: T.log.join() + ' ' + __fl.join('|') + ' A hp-' + hpLostA() }; });
  add('Ram armour: a low breaks it', () => { T.reset(-0.6, 0.6); T.dir(1); T.step(30); T.dir(6); T.step(1); T.down('C'); T.step(1); T.g.aiDo(T.B(), '2B', 'neutral'); T.step(2); T.up('C'); T.dir(5); T.step(60); return { ok: !__fl.includes('Armour') && hpLostA() > 0, info: T.log.join() + ' ' + __fl.join('|') }; });
  add('Ram armour: a throw beats it', () => { T.reset(-0.5, 0.5); T.dir(4); T.step(30); T.dir(6); T.step(1); T.tap('C'); T.step(1); T.g.aiDo(T.B(), 'throw', 'neutral'); T.dir(5); T.step(80); return { ok: T.log.includes('B:throw') && hpLostA() > 0, info: T.log.join() + ' ' + __fl.join('|') }; });
  add('Ram armour: the 2nd hit of a multi-hit breaks it', () => { T.reset(-0.6, 0.6); T.dir(1); T.step(30); T.dir(6); T.step(1); T.down('C'); T.step(1); T.g.aiDo(T.B(), 'dpEX', 'neutral'); T.step(2); T.up('C'); T.dir(5); T.step(150); return { ok: __fl.includes('Armour') && hpLostA() > 0 && (__fl.includes('Armour break') || !T.A().mv || T.A().mv.id !== 'ram'), info: T.log.join() + ' ' + __fl.join('|') + ' A hp-' + hpLostA() }; });
  add('charge kept through 2A, then [1]6C', () => { T.reset(-2.5, 2.5); T.dir(1); T.step(4); T.tap('A'); T.step(24); T.dir(6); T.step(1); T.tap('C'); T.dir(5); T.step(60); return { ok: T.log.join() === 'A:2A,A:ram', info: T.log.join() }; });
  add('buffered Ram comes out on recovery (whiffed 4C)', () => { T.reset(-3, 3); T.dir(4); T.step(2); T.tap('C'); T.step(36); T.dir(6); T.step(1); T.tap('C'); let n = 0; while (T.A().mv && T.A().mv.id === '4C' && n < 40) { T.step(1); n++; } const first = T.A().mv && T.A().mv.id; T.dir(5); T.step(60); return { ok: T.log.join() === 'A:4C,A:ram' && first === 'ram', info: T.log.join() + ' next frame: ' + first }; });
  add('buffered Ram out of blockstun', () => { T.reset(-0.6, 0.6); T.dir(1); T.step(20); T.g.aiDo(T.B(), '5B', 'neutral'); let n = 0; while (!T.A().stunned && n < 30) { T.step(1); n++; } T.step(2); T.dir(6); T.step(1); T.tap('C'); n = 0; while (T.A().stunned && n < 40) { T.step(1); n++; } T.step(1); const m = T.A().mv && T.A().mv.id; T.dir(5); T.step(60); return { ok: m === 'ram', info: T.log.join() + ' ' + __fl.join('|') + ' on the first free frame: ' + m }; });
  add('Iron Flick reflects a shot', () => { let got = []; for (let w = 0; w < 40; w += 3) { T.reset(-3, 3); T.g.aiDo(T.B(), 'shotA', 'neutral'); T.step(w); T.motion('214', 'B'); T.dir(5); T.step(80); if (__fl.includes('Reflect!')) got.push(w + (hpLost() > 0 ? '(hit)' : '')); } return { ok: got.length > 0 && got.some(x => /hit/.test(x)), info: 'reflected when started after ' + got.join(',') + 'f; A hp-' + hpLostA() }; });
  add('Breach Charge +12..+16 on block', () => { T.reset(-0.7, 0.7, { dummy: 'guard' }); T.motion('214', 'C'); T.dir(5); T.step(90); const L = T.D().train.last; return { ok: firstIs('breach') && L && L.f >= 12 && L.f <= 16, info: T.log.join() + ' ' + JSON.stringify(L) }; });
  add('Breach Charge start-up 26-30f', () => { T.reset(-0.7, 0.7); T.motion('214', 'C'); T.dir(5); let n = 0; while (hpLost() === 0 && n < 60) { T.step(1); n++; } return { ok: n >= 24 && n <= 32, info: T.log.join() + ' hit ' + n + 'f after the press (press = 3f hold)' }; });
  // supers
  add('Skyfall Buster catches a jumper', () => { T.reset(-1, 1, { fill: false }); bJump(8); T.step(6); T.motion('632146', 'B'); T.dir(5); T.step(10); const t = T.g.battle.tension.A; T.step(200); return { ok: firstIs('skyfall') && hpLost() >= 380 && t <= 55, info: T.log.join() + ' ' + __fl.join('|') + ' dmg ' + hpLost() + ' ten ' + t.toFixed(0) }; });
  add('Skyfall misses grounded', () => { T.reset(-1, 1); T.motion('632146', 'B'); T.dir(5); T.step(150); return { ok: firstIs('skyfall') && hpLost() === 0, info: T.log.join() + ' ' + __fl.join('|') }; });
  add('Skyfall cannot be RCd', () => { T.reset(-1, 1); bJump(8); T.step(6); T.motion('632146', 'B'); T.dir(5); T.step(20); T.g.inBtn(1, 'Trc', 'rc', true); T.step(3); T.g.inBtn(1, 'Trc', 'rc', false); T.step(150); return { ok: !__fl.some(x => /Roman Cancel/.test(x)) && hpLost() >= 380, info: __fl.join('|') + ' dmg ' + hpLost() }; });
  add('Rampart Wave: multi-hit barrier', () => { T.reset(-1.5, 1.5); T.motion('632146', 'C'); T.dir(5); T.step(160); return { ok: firstIs('rampart') && hpLost() >= 80, info: T.log.join() + ' ' + __fl.join('|') + ' dmg ' + hpLost() + ' maxN ' + T.maxN }; });
  add('Rampart Wave eats a shot', () => { T.reset(-3.5, 3.5); T.g.aiDo(T.B(), 'shotA', 'neutral'); T.step(4); T.motion('632146', 'C'); T.dir(5); T.step(120); return { ok: T.log.includes('A:rampart') && hpLostA() === 0, info: T.log.join() + ' A hp-' + hpLostA() + ' dmg ' + hpLost() }; });
  add('Ultimate 6321463214E (100)', () => { T.reset(-0.7, 0.7, { fill: false }); T.motion('6321463214', 'E', 2); T.dir(5); T.step(10); const t = T.g.battle.tension.A; T.step(260); return { ok: firstIs('apocalypse') && t < 5 && hpLost() >= 500 && hpLost() <= 550, info: T.log.join() + ' ' + __fl.join('|') + ' ten ' + t.toFixed(0) + ' dmg ' + hpLost() }; });
  add('Ultimate needs 100', () => { T.reset(-0.7, 0.7, { fill: false, ten: 60 }); T.motion('6321463214', 'E', 2); T.dir(5); T.step(150); return { ok: !T.log.includes('A:apocalypse'), info: T.log.join() + ' ten ' + T.g.battle.tension.A.toFixed(0) }; });
  // combos (section 20), pressed as each hit lands
  const R = (name, parts, need, x, o, extra) => add('combo ' + name, new Function(`const info = route(${JSON.stringify(parts)}, ${JSON.stringify(x || [-0.6, 0.6])}, ${JSON.stringify(o || {})}); const want = ${JSON.stringify(parts.filter(k => !/^(w|j9|dj|RC)/.test(k)))}; return { ok: T.maxN >= ${need} ${extra || ''}, info };`));
  R('2A>2B>2E', ['2A', '2B', '2E'], 3);
  R('5A>5B>c.C>2C>3C>Knuckle', ['A', 'B', 'C', '2C', '3C', '623C'], 6, null, null, "&& T.log.includes('A:cC')");
  R('c.C>3C>Knuckle', ['C', '3C', '623C'], 3);
  R('c.C>2C>3C>EX Knuckle', ['C', '2C', '3C', '623A+C'], 4);
  R('c.C>3C>jc>j.B>j.C>dj>j.B>j.C>j.E', ['C', '3C', 'j9', 'B', 'C', 'dj', 'B', 'C', 'E'], 7, null, null, "&& T.log.includes('A:airDust')");
  R('c.C>3C>jc>j.B>j.C>dj>j.B>j.C (no j.E)', ['C', '3C', 'j9', 'B', 'C', 'dj', 'B', 'C'], 6);
  R('j.2C>c.C>2C>3C>Knuckle', ['j9', 'f1.5', '2C', 'r', 'C', '2C', '3C', '623C'], 5, [-1.8, 0.6], null, "&& T.log[0] === 'A:j2C'");
  R('2B>2E>Ram>Brake', ['h1', 'w20', '1B', '1E', 'r', '6C!', 'h5', 'w6', 'A'], 2, [-0.6, 0.6], null, "&& T.log.join() === 'A:2B,A:sweep,A:ram,A:ramBrake'");
  R('CH 3C > Skyfall', ['B:6B', 'w6', '3C', '632146B'], 2, [-0.6, 0.6], null, "&& __fl.includes('COUNTER!') && T.log.includes('A:skyfall') && hpLost() > 400");
  R('CH 4C > Ram > RC > c.C > 3C > Knuckle (corner)', ['B:6B', 'h4', '4C', '6C', 'h5', 'RC', 'C', '3C', '623C'], 5, [3.9, 5.1], null, "&& __fl.includes('COUNTER!') && __fl.includes('Red Roman Cancel')");
  R('CH 4C > Ram > RC > c.C > 3C > Knuckle (midscreen)', ['B:6B', 'h4', '4C', '6C', 'h5', 'RC', 'C', '3C', '623C'], 5, [-0.6, 0.6], null, "&& __fl.includes('COUNTER!')");
  R('EX Twin Hammer > c.C > 3C > Knuckle', ['236A+C', 'r', 'C', '3C', '623C'], 4, [-1.8, 1.0]);
  R('corner: c.C>2C>3C>Knuckle', ['C', '2C', '3C', '623C'], 4, [5.0, 6.2]);
  R('corner: j.2C>c.C>2C>3C>Tackle>RC>c.C>Knuckle', ['j9', 'f1.5', '2C', 'r', 'C', '2C', '3C', '623B', 'RC', 'r', 'C', '623C'], 7, [3.6, 6.0], null, "&& __fl.includes('Red Roman Cancel')");
  add('frame data = data (Bulwark)', () => {
    const out = [], bad = [];
    for (const [id, keys, dist] of [['5A', 'A', 1.0], ['5B', 'B', 1.1], ['2A', '2A', 1.0], ['2B', '2B', 1.1], ['cC', 'C', 1.0], ['fC', 'C', 1.6], ['6B', '6B', 1.2], ['2C', '2C', 1.0]]) {
      for (const dm of ['guard', 'stand']) {
        T.reset(-dist / 2, dist / 2, { dummy: dm === 'guard' ? (id[0] === '2' ? 'crouch' : 'guard') : 'stand' });
        if (keys.length > 1) { T.dir(+keys[0]); T.step(2); T.tap(keys[1]); T.dir(5); } else T.tap(keys);
        T.step(70);
        const L = T.D().train.last, m = T.A().C.moves[id], f = T.g.frameData(m), want = dm === 'guard' ? f.onBlock : f.onHit;
        out.push(id + ' ' + (L ? L.kind + ' ' + L.f : '-') + ' (data ' + want + ')');
        if (!L || T.log[0] !== 'A:' + id || (want != null && L.f !== want)) bad.push(id + dm + ':' + T.log[0]);
      }
    }
    return { ok: !bad.length, info: out.join(', ') + (bad.length ? ' BAD ' + bad.join(',') : '') };
  });
  // section 29: the rest of the checklist
  add('throw B+C', () => { T.reset(-0.6, 0.6); T.down('B'); T.down('C'); T.step(3); T.up('B'); T.up('C'); T.step(80); return { ok: firstIs('throw') && hpLost() === 100, info: T.log.join() + ' dmg ' + hpLost() }; });
  add('back throw 4B+C', () => { T.reset(-0.6, 0.6); T.dir(4); T.step(2); T.down('B'); T.down('C'); T.step(3); T.up('B'); T.up('C'); T.dir(5); T.step(80); return { ok: firstIs('backThrow') && T.B().x < T.A().x, info: T.log.join() + ' dmg ' + hpLost() + ' ' + JSON.stringify(T.st()) }; });
  add('air throw j.B+C', () => { T.reset(-0.6, 0.5); bJump(8); T.dir(8); T.step(8); T.dir(5); T.down('B'); T.down('C'); T.step(3); T.up('B'); T.up('C'); T.step(80); return { ok: T.log.includes('A:airThrow') && hpLost() === 90, info: T.log.join() + ' ' + __fl.join('|') + ' dmg ' + hpLost() }; });
  add('air back throw j.4B+C', () => { T.reset(-0.6, 0.5); bJump(8); T.dir(8); T.step(8); T.dir(4); T.down('B'); T.down('C'); T.step(3); T.up('B'); T.up('C'); T.dir(5); T.step(80); return { ok: T.log.includes('A:airBackThrow') && hpLost() === 90, info: T.log.join() + ' ' + __fl.join('|') + ' dmg ' + hpLost() }; });
  add('cross-up protection: current facing wins, 214A+C right after a side switch', () => { T.reset(-0.5, 2.5, { fill: false }); const A = T.A(); A.dir = -1; T.step(2); A.dir = 1; T.motion('214', 'A+C', 2); T.dir(5); T.step(60); return { ok: T.log[0] === 'A:fistBEX', info: T.log.join() }; });
  add('EX Twin Hammer (back) 214A+C', () => { T.reset(-0.5, 2.5, { fill: false }); T.motion('214', 'A+C'); T.dir(5); T.step(80); return { ok: firstIs('fistBEX') && T.g.battle.tension.A <= 76, info: T.log.join() + ' ten ' + T.g.battle.tension.A.toFixed(0) }; });
  add('EX Steam Ram [4]6A+C: 2 armour hits', () => { T.reset(-0.6, 0.6, { fill: false }); T.dir(1); T.step(30); T.dir(6); T.step(1); T.down('A'); T.down('C'); T.step(1); T.g.aiDo(T.B(), 'dpEX', 'neutral'); T.step(2); T.up('A'); T.up('C'); T.dir(5); T.step(80); const n = __fl.filter(x => x === 'Armour').length; return { ok: firstIs('ramEX') && n >= 2 && !__fl.includes('Armour break') && hpLost() >= 100, info: T.log.join() + ' ' + __fl.join('|') + ' dmg ' + hpLost() }; });
  for (const [name, fn, check] of [
    ['236A', "T.motion('236', 'A')", "firstIs('fistF') && T.A().x < 1.6 && hpLost() > 0"],
    ['214A', "T.motion('214', 'A')", "firstIs('fistB') && T.A().x > 1.6"],
    ['214C', "T.motion('214', 'C')", "firstIs('breach') && hpLost() > 0"],
    ['623B', "bJump(8); T.step(8); T.motion('623', 'B')", "firstIs('tackle') && hpLost() > 0"],
    ['623C', "bJump(8); T.step(10); T.motion('623', 'C')", "firstIs('knuckle') && __fl.includes('Caught!')"],
    ['[4]6C', "T.dir(1); T.step(30); T.dir(6); T.step(1); T.tap('C')", "firstIs('ram') && hpLost() > 0"],
    ['236B', "T.motion('236', 'B')", "firstIs('slide') && hpLost() > 0"],
    ['632146C', "T.motion('632146', 'C')", "firstIs('rampart') && hpLost() > 0"],
    ['6A', "T.dir(6); T.step(2); T.tap('A')", "firstIs('6A') && hpLost() > 0"],
    ['4C', "T.dir(4); T.step(2); T.tap('C')", "firstIs('4C') && hpLost() > 0"],
  ]) add('facing left ' + name, new Function(`T.reset(1.6, 0.4); ${fn}; T.dir(5); T.step(120); return { ok: ${check}, info: T.log.join() + ' ' + __fl.join('|') + ' dmg ' + hpLost() + ' xA ' + T.A().x.toFixed(2) + ' dir ' + T.A().dir };`));
  add('Buster misses an airborne rival', () => { T.reset(-0.7, 0.7); bJump(6); T.step(2); T.motion('632146', 'A', 1); T.dir(5); T.step(100); return { ok: firstIs('buster') && hpLost() === 0, info: T.log.join() + ' ' + __fl.join('|') }; });
  add('Ultimate misses an airborne rival', () => { T.reset(-0.7, 0.7); T.motion('6321463214', '', 1); bJump(6); T.down('E'); T.step(3); T.up('E'); T.dir(5); T.step(140); return { ok: firstIs('apocalypse') && hpLost() === 0, info: T.log.join() + ' ' + __fl.join('|') }; });
  add('Shield + Bulwark counter', () => { T.reset(-0.6, 0.6); T.g.aiDo(T.B(), '5B', 'neutral'); T.step(5); T.tap('D'); T.step(8); T.tap('D'); T.step(50); return { ok: __fl.includes('Shield!') && T.log.includes('A:shieldCounter') && hpLost() > 0, info: T.log.join() + ' ' + __fl.join('|') + ' dmg ' + hpLost() }; });
  add('Furnace Grip cannot catch through an air Shield', () => { T.reset(-0.8, 0.8); bJump(8); T.step(10); T.motion('623', 'C'); T.g.aiDo(T.B(), 'shield', 'neutral'); T.dir(5); T.step(80); return { ok: firstIs('knuckle') && !__fl.includes('Caught!') && hpLost() === 0, info: T.log.join() + ' ' + __fl.join('|') }; });
  for (const [name, parts, rb] of [
    ['5A>5B>c.C', ['A', 'B', 'C'], false], ['2A>2B>2E', ['2A', '2B', '2E'], false], ['5A>c.C>2C>3C', ['A', 'C', '2C', '3C'], false],
    ['c.C>5B>2B (RB)', ['C', '5B', '2B'], true], ['2C>2A (RB)', ['2C', '2A'], true], ['5B>2A (RB)', ['B', '2A'], true], ['c.C>2A (RB)', ['C', '2A'], true]])
    add('chain ' + name, new Function(`const info = route(${JSON.stringify(parts)}, [-0.55, 0.55]); return { ok: T.maxN >= ${parts.length} && ${rb} === __fl.includes('Reverse Beat'), info };`));
  for (const [name, parts] of [['6C > 5A', ['6C', 'A']], ['3C > 2A', ['3C', '2A']], ['6E > 5A', ['6E', 'A']], ['4C > 5B', ['4C', 'B']], ['Ram > 5A', ['h1', 'w30', '6C', 'h5', 'A']]])
    add('no chain ' + name, new Function(`const info = route(${JSON.stringify(parts)}, [-0.6, 0.6]); return { ok: T.maxN <= 1, info };`));
  add('RC: Buster whiff can be cancelled', () => { T.reset(-2.5, 2.5); T.motion('632146', 'A'); T.dir(5); T.step(14); part('RC'); T.step(20); return { ok: __fl.some(x => /Roman Cancel/.test(x)), info: T.log.join() + ' ' + __fl.join('|') }; });
  add('RC: a caught Buster cannot', () => { T.reset(-0.7, 0.7); T.motion('632146', 'A'); T.dir(5); T.step(14); const t = T.g.battle.tension.A; part('RC'); T.step(100); return { ok: !__fl.some(x => /Roman Cancel/.test(x)) && hpLost() >= 300, info: T.log.join() + ' ' + __fl.join('|') + ' ten ' + t.toFixed(0) + '>' + T.g.battle.tension.A.toFixed(0) }; });
  add('RC: the ultimate cannot', () => { T.reset(-0.7, 0.7); T.motion('6321463214', 'E', 1); T.dir(5); T.step(40); T.g.battle.tension.A = 100; part('RC'); T.step(200); return { ok: !__fl.some(x => /Roman Cancel/.test(x)) && hpLost() >= 500, info: __fl.join('|') + ' dmg ' + hpLost() }; });
  add('combo scaling', () => { const info = route(['A', 'B', 'C', '2C', '3C', '623C']); const raw = 28 + 42 + 62 + 55 + 70 + 130; return { ok: hpLost() < raw && hpLost() > raw * 0.6, info: info + ' raw ' + raw }; });
  add('no infinite: mashing every normal', () => { const info = route(['A', 'A', 'A', 'B', 'B', 'C', 'C', '2A', '2A', '2A', '2B', '2B', '2C', '2C', '6A', '6A', '5A', '5A']); return { ok: T.maxN <= 12, info }; });
  add('no infinite: Ram > RC loop', () => { T.reset(4.2, 5.4, { fill: false }); const out = []; for (let i = 0; i < 4; i++) { T.dir(1); T.step(30); T.dir(6); T.step(1); T.tap('C'); T.dir(5); landed(); T.step(2); part('RC'); T.step(6); out.push(T.g.battle.tension.A.toFixed(0)); } T.step(120); return { ok: T.maxN <= 6, info: 'n ' + T.maxN + ' tension ' + out.join('>') + ' ' + __fl.join('|') }; });
  add('wall damage: heavy hits fill the wall', () => { const out = []; for (const [id, fn] of [['4C', "T.dir(4); T.step(2); T.tap('C')"], ['6C', "T.dir(6); T.step(2); T.tap('C')"], ['tackle', "bJump(8); T.step(8); T.motion('623', 'B')"], ['breach', "T.motion('214', 'C')"]]) { T.reset(4.6, 5.8); new Function(fn)(); T.dir(5); T.step(100); out.push(id + ' ' + Math.round(T.D().wallG[1])); } return { ok: out.every(x => +x.split(' ')[1] >= 15), info: out.join(', ') }; });
  add('Rampart Wave expires', () => { T.reset(-3, 3); T.motion('632146', 'C'); T.dir(5); let n = 0, seen = 0; while (n < 400) { T.step(1); n++; if (T.D().projs.some(q => q.kind === 'barrier')) seen = n; else if (seen) break; } return { ok: seen > 0 && !T.D().projs.length && seen / 60 < 4.6, info: 'barrier gone ~' + (seen / 60).toFixed(2) + ' s after the press (flash + start-up + 2.4 s life + the hitstop of its hits)' }; });
  const names = Object.keys(S).filter(n => !only || new RegExp(only).test(n));
  let pass = 0;
  for (const n of names) {
    const r = await p.evaluate(`(${S[n].toString()})()`).catch(e => ({ ok: false, info: 'THROW ' + e.message.split('\n')[0] }));
    await p.evaluate(() => new Promise(r => setTimeout(r, 0)));
    // floaters arrive via the observer after the task; re-run the check with them
    const r2 = await p.evaluate(() => window.__fl.join('|'));
    if (r.ok) pass++;
    console.log((r.ok ? 'PASS ' : 'FAIL ') + n + ' :: ' + r.info + (r.ok ? '' : ' || fl: ' + r2));
  }
  console.log(`${pass}/${names.length} passed`);
  console.log(errs.slice(0, 10).join('\n') || 'no errors');
  await b.close();
})();
