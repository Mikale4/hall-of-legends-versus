// Palimpsest's scenarios: scripted inputs, frame by frame, through the real input path (keys -> history -> parser ->
// moves), against the second testbed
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
  await p.evaluate((w) => { window.__which = w[0]; window.__R = w[1]; window.__noRender = true; window.__game.startMatch({ mode: 'training', A: { pt: 'palimpsest', as: 'testbed2' }, B: { pt: 'testbed2', as: null } }); }, [+(process.env.W || 0), JSON.parse(process.env.R || '[]')]);
  await p.waitForFunction(() => { const B = window.__game.battle; return B && B.duel && B.duel.live; }, null, { timeout: 20000 });
  await p.evaluate(() => {
    const g = window.__game;
    window.__fl = [];
    window.__onFloat = t => { if (!/^\d+$/.test(t)) window.__fl.push(t); };
    // what of theirs landed, in order (blocked ones marked)
    window.__hl = []; window.__onResolve = (side, m, r) => { if (side === 'A') { const c = g.battle.duel.combo.A; window.__hl.push(m.id + (r === 'hit' ? '' : ':' + r) + (c ? '#' + (c.n + 1) : '')); } };
    const NX = [0, -1, 0, 1, -1, 0, 1, -1, 0, 1], NY = n => (n <= 3 ? -1 : n >= 7 ? 1 : 0);
    window.T = {
      g, D: () => g.battle.duel, A: () => g.battle.duel.f.A, B: () => g.battle.duel.f.B,
      reset(xa = -0.6, xb = 0.6, o = {}) {
        const D = T.D();
        g.settings.dummy = o.dummy || 'stand'; g.settings.dummyTech = !!o.tech; g.settings.tensionFill = o.fill !== false;
        T.dir(5); for (const b of 'ABCDE') g.inBtn(1, 'T' + b, b, false); g.inBtn(1, 'Trc', 'rc', false);
        T.step(24);
        // trainingPlace through the pause menu would also do; set it up directly
        for (const [F, x, d] of [[D.f.A, xa, 1], [D.f.B, xb, -1]]) { F.x = x; F.y = 0; F.vx = F.vy = 0; F.mv = null; F.mode = 'idle'; F.kd = false; F.st = null; F.reel = false; F.wsp = false; F.gbP = false; F.stance = null; F.dir = Math.sign((F === D.f.A ? xb : xa) - x) || d; F.pend.length = 0; F.bs = 0; F.inv = 0; F.slowT = 0; F.frz = 0; F.fd = false; F.shOk = 0; F.homing = 0; F.tprot = 0; F.gg = 100; F.jumps = F.mvk.jumps - 1; F.adash = F.mvk.airdash; F.str.clear(); F.astr.clear(); F.u.hp = F.u.max; F.res = o.res ?? 0; F.stunned = false; F.ctr = 0; F.thrower = null; }
        // (the input history's facing too: a flip noted a moment ago would read the next motion the old way round, as
        // a cross-up does)
        for (const F of [D.f.A, D.f.B]) { F.ih.face = F.dir; F.ih.prevF = F.dir; F.ih.flipT = -1e9; }
        D.combo.A = D.combo.B = null; D.wallG = { '-1': o.wall || 0, 1: o.wall || 0 };
        g.battle.tension.A = o.ten ?? 100; g.battle.tension.B = o.tenB ?? 100; g.battle.burst.A = g.battle.burst.B = 100; g.battle.pos.A = g.battle.pos.B = 0;
        T.log = []; T.hits = 0; window.__fl.length = 0; window.__hl.length = 0; T.maxN = 0; T.tens = [];
        // Palimpsest's own state: a clean slate (Humanoid, Essence o.ess (25), Analysis o.ana (0), nothing out, no Tide, no
        // Ward, nothing recoverable); o.prim: the Primordial Form; o.tide: Spring Tide on
        const A = D.f.A; g.ps.reset(A, o);
        A.resT = 0; A.airN = {}; A.aonce.clear(); A.airFrom = null; A.hopLand = 0;
        if (o.prim) g.ps.shift(A, true);
        if (o.tide) { g.ps.tide(A); T.step(1); }
        if (o.ess != null) A.res = o.ess;
        window.__fl.length = 0;
        if (D.train) { D.train.reset = null; D.train.gate = null; D.train.stream = null; }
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
    // (a hitstop left over from the last check runs out first: it would freeze the next one's opening frames; so do the
    // drops of Everybody Get Down, which count as the caster's projectiles)
    // a check that ends inside a cinematic (the ultimate's scene) lets it play out first, so the scene's own end
    // shows the body again and lifts the cinematic flag; teleporting out of it would leave both behind
    T.reset = (...a) => { for (let k = 0; k < 60 && T.g.hitstop > 0; k++) st0(1); for (let k = 0; k < 400 && T.D().drops.length; k++) st0(1); for (let k = 0; k < 240 && T.D().projs.some(q => q.F === T.A() && q.life > 0); k++) st0(1); for (let k = 0; k < 120 && T.D().blEv.length; k++) st0(1); for (let k = 0; k < 900 && ['A', 'B'].some(s => { const F = T.D().f[s]; return F.mv && F.mv.sc; }); k++) st0(1); for (const q of T.D().projs || []) q.life = 0; r0(...a); for (const q of T.D().projs) if (q.obj.parent) q.obj.parent.remove(q.obj); T.D().projs.length = 0; T.minB = T.B().u.max; T.minA = T.A().u.max; };
    window.hpLost = () => T.B().u.max - T.minB;
    window.hpLostA = () => T.A().u.max - T.minA;
    window.firstIs = id => T.log[0] === 'A:' + id;
    window.bJump = (vy = 7) => { const B = T.B(); B.mode = 'air'; B.y = 0.05; B.vy = vy; B.vx = 0; };
    // (route's o.pre for the anti-airs: the rival jumps in toward Palimpsest)
    window.aaJump = () => { bJump(7); T.B().vx = -2; T.step(8); };
    // hold back-down until the charge is in, then forward + the button
    // one part of a route: '5A'/'A', '2C', '623C', '632146B', 'j9' (jump), 'dj' (double jump), 'RC'; after it the stick goes back to hold
    window.part = (k, hold = 5) => {
      if (/^j[789]$/.test(k)) { T.dir(+k[1]); let n = 0; while (T.A().y < 0.05 && n < 20) { T.step(1); n++; } T.dir(hold); while (T.A().y < 0.4 && n < 30) { T.step(1); n++; } return; }
      if (k === 'dj') { T.dir(5); T.step(1); T.dir(9); T.step(3); T.dir(hold); T.step(2); return; }
      if (k === 'RC') { T.g.inBtn(1, 'Trc', 'rc', true); T.step(3); T.g.inBtn(1, 'Trc', 'rc', false); return; }
      // '2[C]', '41236[B]': the held version (the button kept down past the move's tapHold frame)
      const h = /^(\d*)\[([A-E])\]$/.exec(k);
      if (h) { if (h[1]) T.motion(h[1], null, 2); T.down(h[2]); T.step(16); T.up(h[2]); T.dir(hold); return; }
      const r = /^(\d*)([A-E](?:\+[A-E])?)$/.exec(k), d = r[1] === '22' ? '252' : r[1], b = r[2];   // (22: down, neutral, down)
      if (d.length > 1) T.motion(d, b, 1); else { if (d) { T.dir(+d); T.step(1); } for (const x of b.split('+')) T.down(x); T.step(3); for (const x of b.split('+')) T.up(x); }
      T.dir(hold);
    };
    window.landed = (max = 70) => { let k = 0; while (k < max) { const m = T.A().mv; if (m && (m.hit || m.blk) && T.g.hitstop <= 0) return true; T.step(1); k++; } return false; };
    // free to act again in a few frames (a press now is buffered into the first free frame)
    window.ready = (max = 90) => { let k = 0; while (k < max) { const A = T.A(), m = A.mv; if (!m && A.y < 0.01 && A.mode !== 'air') return; if (m && m.kind === 'land' && m.t >= m.rc - 4 / 60) return; T.step(1); k++; } };
    // parts: moves, 'wN' wait, 'hN' hold direction N between parts, 'r' wait until free, 'B:id' the dummy does a move,
    // 'runN' dash and run, 'wl' wait until free on the floor, 'fa' until free in the air, 'P:SEQ' typed in the hitstop
    window.route = (parts, x = [-0.6, 0.6], o = {}) => {
      T.reset(x[0], x[1], o); let hold = 5;
      if (o.pre) window[o.pre]();                                            // (o.pre: a setup by name, after the reset)
      for (let i = 0; i < parts.length; i++) {
        const k = parts[i];
        if (/^w\d+$/.test(k)) { T.step(+k.slice(1)); continue; }
        // 'thr': wait until a move of theirs is through them and has turned round; 'W': Jade Wings first (full Tension)
        if (k === 'thr') { through(); continue; }
        // 'ge': wait until a glide has finished its travel (cancelling at once would end the rise where it began)
        if (k === 'ge') { let n = 0; while (T.A().mv && T.A().mv.glide && (T.A().mv.gliding || T.A().mv.phase !== 'rc') && n < 40) { T.step(1); n++; } continue; }
        // 'bfN': wait until the rival is coming down and below N metres
        if (/^bf[\d.]+$/.test(k)) { const y = +k.slice(2); until(() => T.B().vy < 0 && T.B().y < y, 60); continue; }
        if (/^h\d$/.test(k)) { hold = +k[1]; T.dir(hold); continue; }
        // 'S': note the state here (the result lists the notes: for working out a route)
        if (k === 'S') { (window.__st = window.__st || []).push(JSON.stringify(T.st())); continue; }
        if (k === 'r') { ready(); continue; }
        // 'tb': wait until a creature of theirs (the familiar, a copy) has hit (at most 150 frames) and its hitstop is over (a
        // player reacts to the hit they see); 'bb': until (Elegy's) the Blight Burst has gone off
        if (k === 'tb') { let n = 0; while (!T.D().ents.some(e => e.F === T.A() && e.hitN > 0) && n < 150) { T.step(1); n++; } while (T.g.hitstop > 0 && n < 180) { T.step(1); n++; } continue; }
        if (k === 'bb') { let n = 0; while (!(T.D().train.blLog || []).some(e => e.ev === 'resolved') && n < 60) { T.step(1); n++; } while (T.g.hitstop > 0 && n < 90) { T.step(1); n++; } continue; }
        // 'po': wait until their projectiles have resolved (at most 90 frames)
        if (k === 'po') { let n = 0; while (T.D().projs.some(p => p.F === T.A() && !p.done && p.life > 0) && n < 90) { T.step(1); n++; } continue; }
        // 'pe': wait until every creature of theirs that strikes has landed
        // all its hits or gone (at most 300 frames), and the hitstop is over
        if (k === 'pe') { let n = 0; const str = e => e.F === T.A() && !e.gone && e.st !== 'gone' && !e.def.free && !e.def.field && e.def.m; while (!T.D().ents.some(str) && n < 60) { T.step(1); n++; } while (T.D().ents.some(e => e.F === T.A() && !e.gone && e.st !== 'gone' && !e.def.free && !e.def.field && e.def.m && e.hitN < (e.def.m.hits || 1)) && n < 300) { T.step(1); n++; } while (T.g.hitstop > 0 && n < 320) { T.step(1); n++; } continue; }
        // 'ad': a forward air dash (66 in the air)
        if (k === 'ad') { T.dir(5); T.step(1); T.dir(6); T.step(1); T.dir(5); T.step(1); T.dir(6); T.step(2); T.dir(hold); continue; }
        // 'rb': late in their recovery, so the next part is typed as a player buffers it (into the first free frame)
        if (k === 'rb') { let n = 0; while (T.A().mv && !(T.A().mv.phase === 'rc' && T.A().mv.t >= T.A().mv.st + T.A().mv.ac + T.A().mv.rc - 7 / 60) && n < 240) { T.step(1); n++; } continue; }
        // 'L': wait until her move has touched them; 'LL': until all its hits have (and the hitstop is over)
        if (k === 'L') { landed(); continue; }
        if (k === 'LL') { let n = 0; const all = m => m && m.hit && (m.tick || 0) >= (m.hits || 1) - 1 && m.got === m.tick; while (!all(T.A().mv) && n < 90) { T.step(1); n++; } while (T.g.hitstop > 0 && n < 110) { T.step(1); n++; } continue; }
        // 'uN': wait until they are N metres up (at most 30 frames)
        if (/^u[\d.]+$/.test(k)) { let n = 0; while (T.A().y < +k.slice(1) && n < 30) { T.step(1); n++; } continue; }
        // 'bd': wait until they are down on the floor (at most 90 frames)
        if (k === 'bd') { let n = 0; while (T.B().mode !== 'down' && n < 90) { T.step(1); n++; } continue; }
        if (/^f[\d.]+$/.test(k)) { let n = 0; while (!(T.A().vy < 0 && T.A().y < +k.slice(1)) && n < 60) { T.step(1); n++; } continue; }
        if (k.startsWith('B:')) { T.g.aiDo(T.B(), k.slice(2), 'neutral'); continue; }
        // 'runN': dash forward and keep running N frames; 'wl': wait until they are free on the floor
        // 'rn': once free, dash and run until close (c.5B range), as a player dashes in after a Roman Cancel or a bounce
        if (k === 'rn') { ready(); T.dir(6); T.step(1); T.dir(5); T.step(1); T.dir(6); let n = 0; while (Math.abs(T.B().x - T.A().x) > 1.05 && n < 45) { T.step(1); n++; } T.dir(hold); continue; }
        if (/^run\d+$/.test(k)) { T.dir(6); T.step(1); T.dir(5); T.step(1); T.dir(6); T.step(+k.slice(3)); T.dir(hold); continue; }
        if (k === 'wl') { let n = 0; while ((T.A().mv || T.A().y > 0.01) && n < 240) { T.step(1); n++; } continue; }
        // 'fa': wait until they are free again in the air; 'P:SEQ': a command typed during the hitstop of the part before
        if (k === 'fa') { let n = 0; while (T.A().mv && n < 40) { T.step(1); n++; } continue; }
        if (k.startsWith('P:')) { const prev = T.A().mv; press(k.slice(2)); let n = 0; while (T.A().mv === prev && n < 30) { T.step(1); n++; } if (T.A().mv && T.A().mv.dmg && parts[i + 1] && parts[i + 1].startsWith('P:')) { while (!(T.A().mv && (T.A().mv.hit || T.A().mv.blk)) && n < 90) { T.step(1); n++; } continue; } if (T.A().mv && T.A().mv.dmg && parts.slice(i + 1).some(q => !/^(w\d+|h\d|r|wl|fa|thr|ge|tb|bb|po|pe|bd|S|u[\d.]+|bf[\d.]+|B:.*|LL?)$/.test(q))) landed(); continue; }
        const nw = k.endsWith('!'), kk = nw ? k.slice(0, -1) : k;
        const prev = T.A().mv; part(kk, hold);
        if (/^j[789]$/.test(k) || k === 'dj') continue;
        if (k === 'RC') { T.step(4); continue; }
        let n = 0; while (T.A().mv === prev && n < 30) { T.step(1); n++; }
        if (nw) continue;
        if (parts[i + 1] && parts[i + 1].startsWith('P:')) { let n = 0; while (!(T.A().mv && (T.A().mv.hit || T.A().mv.blk)) && n < 60) { T.step(1); n++; } continue; }
        // (a call that strikes nothing itself, the familiar or its command, a change of form, a teleport, the Ward, the Tide:
        // nothing to wait for)
        if (T.A().mv && ['summon', 'xform', 'blink', 'ward', 'form', 'command'].includes(T.A().mv.type)) continue;
        if (parts.slice(i + 1).some(q => !/^(w\d+|h\d|r|wl|fa|thr|ge|tb|bb|po|pe|bd|S|u[\d.]+|bf[\d.]+|B:.*|LL?)$/.test(q))) landed();
      }
      if (o.open) return T.log.join();                                       // (o.open: stop here, for a trace)
      T.dir(5); T.step(150);
      const sn = (window.__st || []).splice(0).join(' ; ');
      return (sn ? sn + ' :: ' : '') + T.log.join() + ' n=' + T.maxN + ' dmg ' + hpLost() + ' [' + __hl.join('>') + '] ' + __fl.join('|');
    };
    window.ram = (b = 'C', hold = 30) => { T.dir(1); T.step(hold); T.dir(6); T.step(1); T.tap(b); };
  });
