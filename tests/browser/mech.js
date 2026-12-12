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
  await p.evaluate(() => { window.__noRender = true; window.__game.startMatch({ mode: 'training', A: { pt: 'testbed', as: 'testbed2' }, B: { pt: 'testbed2', as: null } }); });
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
        T.dir(5); for (const b of 'ABCDE') g.inBtn(1, 'T' + b, b, false); g.inBtn(1, 'Trc', 'rc', false);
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
  add('chain 5A>5B>c5C', () => { T.reset(); T.tap('A'); T.step(8); T.tap('B'); T.step(10); T.tap('C'); T.step(40); return { ok: /^A:5A,A:5B,A:[cf]5C$/.test(T.log.join()) && T.maxN >= 3, info: T.log.join() + ' n=' + T.maxN }; });
  add('reverse beat 5B>5A', () => { T.reset(); T.tap('B'); T.step(9); T.tap('A'); T.step(30); return { ok: T.log.join() === 'A:5B,A:5A' && __fl.includes('Reverse Beat'), info: T.log.join() + ' ' + __fl.join('|') }; });
  add('no chain on whiff (buffered after)', () => { T.reset(-2.5, 2.5); T.tap('A'); T.step(3); T.tap('B'); T.step(4); const mid = T.A().mv && T.A().mv.id; T.step(40); return { ok: mid === '5A' && T.D().combo.A == null, info: 'during 5A recovery: ' + mid + ' then ' + T.log.join() }; });
  add('236A shot', () => { T.reset(-2, 2); T.motion('236', 'A'); T.dir(5); T.step(60); return { ok: T.log[0] === 'A:shotA' && T.B().u.hp < T.B().u.max, info: T.log.join() + ' hp ' + T.B().u.hp }; });
  // the projectile rule (owner, every fighter): a projectile move waits until the fighter's last projectile has resolved
  add('Projectile rule: a second shot waits; the press is used up (Still out)', () => { const own = () => T.D().projs.filter(p => p.F === T.A() && !p.m.asst).length; T.reset(-4.5, 4.5); T.motion('236', 'A'); T.dir(5); T.step(32); const n1 = own(); T.motion('236', 'A'); T.dir(5); T.step(4); const n2 = own(), log = T.log.join(); return { ok: n1 === 1 && n2 === 1 && log === 'A:shotA' && __fl.includes('Still out'), info: 'out ' + n1 + '>' + n2 + ' ' + log + ' ' + __fl.join('|') }; });
  add('Projectile rule: once it has hit, the next shot comes out', () => { const own = () => T.D().projs.filter(p => p.F === T.A() && !p.m.asst).length; T.reset(-3, 3); T.motion('236', 'A'); T.dir(5); let k = 0, mn = 1e9; T.step(20); while (own() && k < 200) { T.step(1); mn = Math.min(mn, T.B().u.hp); k++; } const hit = mn < T.B().u.max; T.step(20); T.motion('236', 'A'); T.dir(5); T.step(16); return { ok: hit && T.log.filter(x => x === 'A:shotA').length === 2 && own() === 1, info: T.log.join() + ' hit ' + hit }; });
  add('Projectile rule: a blocked shot has resolved', () => { const own = () => T.D().projs.filter(p => p.F === T.A() && !p.m.asst).length; T.reset(-3, 3, { dummy: 'guard' }); T.motion('236', 'A'); T.dir(5); let k = 0; T.step(20); while (own() && k < 200) { T.step(1); k++; } T.step(20); T.motion('236', 'A'); T.dir(5); T.step(6); return { ok: T.log.filter(x => x === 'A:shotA').length === 2, info: T.log.join() }; });
  add('Projectile rule: a super shot waits too (Tension unspent)', () => { const own = () => T.D().projs.filter(p => p.F === T.A() && !p.m.asst).length; T.reset(-4.5, 4.5, { fill: false }); T.motion('236', 'A'); T.dir(5); T.step(32); T.motion('236236', 'C'); T.dir(5); T.step(10); const t = T.g.battle.tension.A; return { ok: T.log.join() === 'A:shotA' && t === 100 && own() === 1 && __fl.includes('Still out'), info: T.log.join() + ' tension ' + t + ' ' + __fl.join('|') }; });
  add('Projectile rule: the EX volley is one move', () => { T.reset(-4.5, 4.5); T.motion('236', 'A+C'); T.dir(5); T.step(40); const n = T.D().projs.filter(p => p.F === T.A()).length; return { ok: T.log[0] === 'A:shotEX' && n === 3, info: T.log.join() + ' out ' + n }; });
  add('Projectile rule: an assist shot does not hold back the point fighter', () => { const own = () => T.D().projs.filter(p => p.F === T.A() && !p.m.asst).length; T.reset(-4.5, 4.5); T.tap('S'); T.step(30); const as = T.D().projs.filter(p => p.m.asst).length; T.motion('236', 'A'); T.dir(5); T.step(20); return { ok: as >= 1 && T.log.includes('A:shotA') && own() === 1, info: 'assist shots ' + as + ' ' + T.log.join() + ' ' + __fl.join('|') }; });
  add('Projectile rule: a shot that ran out has resolved', () => { const own = () => T.D().projs.filter(p => p.F === T.A() && !p.m.asst).length; T.reset(-6.5, 6.5); T.motion('236', 'B'); T.dir(5); let k = 0; T.step(16); const n0 = own(); while (own() && k < 200) { T.step(1); k++; } T.step(20); T.motion('236', 'B'); T.dir(5); T.step(20); return { ok: n0 === 1 && T.log.filter(x => x === 'A:shotB').length === 2, info: T.log.join() + ' waited ' + k + ' hp ' + T.B().u.hp + '/' + T.B().u.max }; });
  add('623C dp', () => { T.reset(); T.motion('623', 'C'); T.dir(5); T.step(60); return { ok: T.log[0] === 'A:dpC', info: T.log.join() + ' ' + __fl.join('|') }; });
  add('632146C beats 236C/214C', () => { T.reset(); T.motion('632146', 'C'); T.dir(5); T.step(90); return { ok: T.log[0] === 'A:od1' && __fl.includes('Overload Barrage'), info: T.log.join() + ' ' + __fl.slice(0, 4).join('|') }; });
  add('236236C', () => { T.reset(-2, 2); T.motion('236236', 'C'); T.dir(5); T.step(80); return { ok: T.log[0] === 'A:od2', info: T.log.join() }; });
  add('[4]6C charge', () => { T.reset(); T.dir(4); T.step(36); T.dir(6); T.step(2); T.tap('C'); T.dir(5); T.step(60); return { ok: T.log[0] === 'A:ram', info: T.log.join() }; });
  add('[4]6C not charged -> 6C?', () => { T.reset(); T.dir(4); T.step(10); T.dir(6); T.step(2); T.tap('C'); T.dir(5); T.step(40); return { ok: T.log[0] !== 'A:ram', info: T.log.join() }; });
  add('360C grab', () => { T.reset(-0.4, 0.5); T.motion('632147', 'C', 2); T.dir(5); T.step(80); return { ok: T.log[0] === 'A:suplex' && T.B().u.hp < T.B().u.max, info: T.log.join() + ' hp ' + T.B().u.hp + ' ' + __fl.join('|') }; });
  add('22B stance > A', () => { T.reset(); T.motion('252', 'B'); T.dir(5); T.step(18); T.tap('A'); T.step(40); return { ok: T.log.join() === 'A:iron,A:ironPalm', info: T.log.join() + ' ' + __fl.join('|') }; });
  add('rekka 214B>B>B', () => { T.reset(); T.motion('214', 'B'); T.dir(5); T.step(20); T.tap('B'); T.step(18); T.tap('B'); T.step(60); return { ok: T.log.join() === 'A:rekka1,A:rekka2,A:rekka3', info: T.log.join() }; });
  add('4[C] hold charged', () => { T.reset(); T.dir(4); T.step(2); T.down('C'); T.step(50); T.up('C'); T.dir(5); T.step(50); return { ok: T.log[0] === 'A:pound' && __fl.includes('Charged'), info: T.log.join() + ' ' + __fl.join('|') }; });
  add('4C tap uncharged', () => { T.reset(); T.dir(4); T.step(2); T.tap('C'); T.dir(5); T.step(50); return { ok: T.log[0] === 'A:pound' && !__fl.includes('Charged'), info: T.log.join() + ' ' + __fl.join('|') }; });
  add('Dust > homing jump > air', () => { T.reset(); T.tap('E'); T.step(40); T.dir(8); T.step(4); T.dir(5); T.step(10); T.tap('A'); T.step(40); return { ok: T.log[0] === 'A:dust' && __fl.includes('Homing jump') && T.log.includes('A:jA'), info: T.log.join() + ' ' + __fl.join('|') + ' ' + JSON.stringify(T.st()) }; });
  add('2E sweep low', () => { T.reset(); T.dir(2); T.step(2); T.tap('E'); T.dir(5); T.step(50); return { ok: T.log[0] === 'A:sweep' && T.B().mode === 'down' || __fl.includes('Knockdown!'), info: T.log.join() + ' ' + T.B().mode }; });
  add('throw', () => { T.reset(-0.35, 0.45); T.down('B'); T.down('C'); T.step(3); T.up('B'); T.up('C'); T.step(60); return { ok: T.log[0] === 'A:throw' && T.B().u.hp < T.B().u.max, info: T.log.join() + ' ' + __fl.join('|') + ' hp ' + T.B().u.hp }; });
  add('back throw', () => { T.reset(-0.35, 0.45); T.dir(4); T.step(2); T.down('B'); T.down('C'); T.step(3); T.up('B'); T.up('C'); T.dir(5); T.step(60); return { ok: T.log[0] === 'A:backThrow' && T.B().x < T.A().x, info: T.log.join() + ' ' + JSON.stringify(T.st()) }; });
  add('throw tech (dummy)', () => { T.reset(-0.35, 0.45, { tech: true }); T.down('B'); T.down('C'); T.step(3); T.up('B'); T.up('C'); T.step(60); return { ok: __fl.includes('Throw tech!'), info: T.log.join() + ' ' + __fl.join('|') }; });
  add('Red RC', () => { T.reset(); T.tap('C'); T.step(13); T.g.inBtn(1, 'Trc', 'rc', true); T.step(3); T.g.inBtn(1, 'Trc', 'rc', false); T.step(10); return { ok: __fl.includes('Red Roman Cancel') && T.g.battle.tension.A < 60, info: __fl.join('|') + ' ' + JSON.stringify(T.st()) }; });
  add('Purple RC', () => { T.reset(-3, 3); T.tap('C'); T.step(13); T.g.inBtn(1, 'Trc', 'rc', true); T.step(3); T.g.inBtn(1, 'Trc', 'rc', false); T.step(10); return { ok: __fl.includes('Purple Roman Cancel'), info: __fl.join('|') }; });
  add('Blue RC', () => { T.reset(-1.5, 1.5); T.g.inBtn(1, 'Trc', 'rc', true); T.step(3); T.g.inBtn(1, 'Trc', 'rc', false); T.step(10); return { ok: __fl.includes('Blue Roman Cancel') && T.B().slowT > 0, info: __fl.join('|') + ' slow ' + T.B().slowT }; });
  add('Red RC combo', () => { T.reset(); T.tap('C'); T.step(13); T.g.inBtn(1, 'Trc', 'rc', true); T.step(3); T.g.inBtn(1, 'Trc', 'rc', false); T.step(14); T.tap('B'); T.step(30); return { ok: T.maxN >= 2, info: 'n=' + T.maxN + ' ' + T.log.join() + ' ' + __fl.join('|') }; });
  add('Yellow RC in blockstun', () => { T.reset(); T.g.aiDo(T.B(), '5B', 'neutral'); T.dir(4); T.step(12); const bs = T.A().bs; T.g.inBtn(1, 'Trc', 'rc', true); T.step(3); T.g.inBtn(1, 'Trc', 'rc', false); T.dir(5); T.step(10); return { ok: __fl.includes('Yellow Roman Cancel'), info: 'bs ' + bs + ' ' + __fl.join('|') + ' ' + T.log.join() }; });
  add('guard high/low', () => { T.reset(); T.g.aiDo(T.B(), '2B', 'neutral'); T.dir(4); T.step(30); const a = __fl.slice(); a.push(T.log.join(), T.B().mode, T.B().pend.length, T.g.hitstop); T.reset(); T.g.aiDo(T.B(), '2B', 'neutral'); T.dir(1); T.step(30); return { ok: a.includes('Low!') && __fl.includes('Block'), info: a.join('|') + ' / ' + __fl.join('|') }; });
  add('Faultless Defense', () => { T.reset(); T.g.aiDo(T.B(), '5B', 'neutral'); T.dir(4); T.down('D'); T.step(30); T.up('D'); T.dir(5); return { ok: __fl.includes('Faultless') && !T.log.includes('A:shield'), info: __fl.join('|') + ' ' + T.log.join() }; });
  add('Shield + counter', () => { T.reset(); T.g.aiDo(T.B(), '5B', 'neutral'); T.step(6); T.tap('D'); T.step(6); T.tap('D'); T.step(40); return { ok: __fl.includes('Shield!') && T.log.includes('A:shieldCounter'), info: __fl.join('|') + ' ' + T.log.join() }; });
  add('counter hit', () => { T.reset(); T.g.aiDo(T.B(), '6B', 'neutral'); T.step(6); T.tap('A'); T.step(20); return { ok: __fl.some(x => /counter/i.test(x)), info: __fl.join('|') + ' ' + T.log.join() }; });
  add('Psych Burst', () => { T.reset(); T.g.aiDo(T.B(), 'dpC', 'neutral'); T.step(20); const m = T.A().mode; T.down('A'); T.down('D'); T.step(3); T.up('A'); T.up('D'); T.step(40); return { ok: __fl.includes('Psych Burst!'), info: m + ' ' + __fl.join('|') }; });
  add('Gold Burst', () => { T.reset(); T.down('A'); T.down('D'); T.step(3); T.up('A'); T.up('D'); T.step(40); return { ok: __fl.includes('Gold Burst!'), info: __fl.join('|') + ' ten ' + T.g.battle.tension.A }; });
  add('jump cancel air combo', () => { T.reset(); T.dir(2); T.step(2); T.tap('C'); T.step(14); T.dir(8); T.step(3); T.dir(5); T.step(8); T.tap('A'); T.step(8); T.tap('B'); T.step(10); T.tap('C'); T.step(40); return { ok: T.log.join().startsWith('A:2C,A:jA,A:jB') && T.maxN >= 3, info: T.log.join() + ' n=' + T.maxN + ' ' + __fl.join('|') }; });
  add('super jump', () => { T.reset(-2, 2); T.dir(2); T.step(3); T.dir(8); T.step(30); T.dir(5); T.step(40); return { ok: __fl.includes('Super jump'), info: __fl.join('|') }; });
  add('double jump', () => { T.reset(-2, 2); T.dir(8); T.step(4); T.dir(5); T.step(30); const y1 = T.A().vy; T.dir(8); T.step(3); const y2 = T.A().vy; T.dir(5); T.step(60); return { ok: y1 < 0 && y2 > 5, info: 'vy ' + y1.toFixed(2) + ' -> ' + y2.toFixed(2) }; });
  add('66 dash / A+B dash', () => { T.reset(-3, 3); T.dir(6); T.step(2); T.dir(5); T.step(2); T.dir(6); T.step(4); const m1 = T.A().mode; T.dir(5); T.step(30); T.reset(-3, 3); T.dir(6); T.down('A'); T.down('B'); T.step(3); T.up('A'); T.up('B'); T.step(3); const m2 = T.A().mode; T.dir(5); T.step(20); return { ok: m1 === 'dash' && m2 === 'dash', info: m1 + ' ' + m2 }; });
  add('44 backdash', () => { T.reset(-1, 1); T.dir(4); T.step(2); T.dir(5); T.step(2); T.dir(4); T.step(3); const m = T.A().mode; T.dir(5); T.step(30); return { ok: m === 'bdash', info: m }; });
  add('air dash', () => { T.reset(-3, 3); T.dir(9); T.step(12); T.dir(5); T.step(2); T.dir(6); T.step(2); T.dir(5); T.step(2); T.dir(6); T.step(3); const m = T.A().mode; T.dir(5); T.step(60); return { ok: m === 'adash', info: m }; });
  add('overhead beats crouch guard', () => { T.reset(-0.6, 0.6, { dummy: 'crouch' }); T.dir(6); T.step(2); T.tap('B'); T.dir(5); T.step(40); return { ok: T.log[0] === 'A:6B' && __fl.includes('Overhead!'), info: T.log.join() + ' ' + __fl.join('|') }; });
  add('guard-all dummy blocks lows', () => { T.reset(-0.6, 0.6, { dummy: 'guard' }); T.dir(2); T.step(2); T.tap('B'); T.dir(5); T.step(30); return { ok: __fl.includes('Block'), info: __fl.join('|') }; });
  add('plink 236A then C = EX', () => { T.reset(-2, 2); T.motion('236', 'A'); T.step(0); T.tap('C'); T.dir(5); T.step(40); return { ok: T.log.includes('A:shotEX'), info: T.log.join() }; });
  add('chord 236A+C = EX, costs 25', () => { T.reset(-2, 2, { fill: false, ten: 60 }); T.motion('236', 'A+C'); T.dir(5); T.step(10); const t = T.g.battle.tension.A; T.step(30); return { ok: T.log[0] === 'A:shotEX' && t >= 33 && t <= 42, info: T.log.join() + ' ten ' + t }; });
  add('EX without Tension -> normal', () => { T.reset(-2, 2, { fill: false, ten: 0 }); T.motion('236', 'A+C'); T.dir(5); T.step(40); return { ok: T.log[0] === 'A:shotA' || T.log[0] === 'A:shotC', info: T.log.join() }; });
  add('wall break', () => { T.reset(5.3, 6.4, { wall: 100 }); T.motion('632146', 'C'); T.dir(5); T.step(150); return { ok: __fl.includes('Positive Bonus'), info: T.log.join() + ' ' + __fl.join('|') + ' ' + JSON.stringify(T.st()) }; });
  add('wall splat/bounce (rekka3 wb)', () => { T.reset(4.6, 5.8); T.motion('214', 'B'); T.dir(5); T.step(20); T.tap('B'); T.step(18); T.tap('B'); T.step(60); return { ok: __fl.some(x => /Wall (bounce|splat)/.test(x)), info: T.log.join() + ' ' + __fl.join('|') }; });
  add('cross-up block', () => { T.reset(-0.6, 0.6); T.B().x = -1.6; T.B().y = 1.4; T.B().vy = -2; T.B().mode = 'air'; T.g.aiDo(T.B(), 'jC', 'neutral'); T.dir(6); T.step(30); return { ok: true, info: 'informational: ' + __fl.join('|') }; });
  add('air throw', () => { T.reset(-0.5, 0.4); T.B().y = 1.2; T.B().vy = 3; T.B().mode = 'air'; T.dir(8); T.step(8); T.dir(5); T.down('B'); T.down('C'); T.step(3); T.up('B'); T.up('C'); T.step(60); return { ok: T.log.includes('A:airThrow'), info: T.log.join() + ' ' + __fl.join('|') }; });
  add('OTG j2C ground bounce', () => { T.reset(); T.dir(2); T.step(2); T.tap('C'); T.step(14); T.dir(8); T.step(3); T.dir(5); T.step(14); T.dir(2); T.step(2); T.tap('C'); T.dir(5); T.step(50); return { ok: __fl.includes('Ground bounce!'), info: T.log.join() + ' ' + __fl.join('|') }; });
  add('frame adv = frame data (block+hit)', () => {
    const out = [], bad = [];
    for (const [id, keys, dist] of [['5A', 'A', 1.0], ['5B', 'B', 1.0], ['2B', '2B', 1.0], ['f5C', 'C', 1.4], ['2A', '2A', 0.9], ['6B', '6B', 1.0]]) {
      for (const dm of ['guard', 'stand']) {
        T.reset(-dist / 2, dist / 2, { dummy: dm === 'guard' ? (id[0] === '2' ? 'crouch' : 'guard') : 'stand' });
        if (keys.length > 1) { T.dir(+keys[0]); T.step(2); T.tap(keys[1]); T.dir(5); } else T.tap(keys);
        T.step(70);
        const L = T.D().train.last, m = T.A().C.moves[id], f = T.g.frameData(m), want = dm === 'guard' ? f.onBlock : f.onHit;
        out.push(id + ' ' + (L ? L.kind + ' ' + L.f : '-') + ' (data ' + want + ') hitF ' + Math.round((T.A().__lastCon || 0) * 60));
        if (!L || (want != null && L.f !== want)) bad.push(id + dm);
      }
    }
    return { ok: !bad.length, info: out.join(', ') };
  });
  add('training frame adv', () => { T.reset(-0.6, 0.6, { dummy: 'guard' }); T.tap('A'); T.step(40); const L = T.D().train.last; return { ok: !!L && L.kind === 'block', info: JSON.stringify(L) }; });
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
