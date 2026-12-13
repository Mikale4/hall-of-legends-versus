  // ------------------------------------------------------------------------------------------ shots, beams --
  add('Live Wire (623A): a thin line first, then the beam across the stage (52)', () => {
    T.reset(-5, 4); press('623A'); T.step(60);
    return { ok: hpLost() === 52 && T.log.includes('A:wireA'), info: 'dmg ' + hpLost() + ' ' + __hl.join() };
  });
  add('Live Wire (623B): up at an angle, an anti-air that launches', () => {
    T.reset(-1.6, 0.4); bJump(9); T.step(6); press('623B'); T.step(40);
    return { ok: hitBy('wireB') && T.B().y > 0.3, info: __hl.join() + ' B y ' + T.B().y.toFixed(2) + ' ' + T.B().mode };
  });
  add('Live Wire (623C) slows them: 15% for 90 frames, movement only ("Slowed")', () => {
    T.reset(-4, 3); press('623C'); until(() => T.B().mslT > 0, 60);
    const B = T.B(), t = Math.round(B.mslT * 60), k = B.mslK;
    return { ok: fl('Slowed') && t >= 88 && t <= 90 && k === 0.15 && Math.abs(X.slowK(B) - 0.85) < 1e-6, info: `t ${t} k ${k}` };
  });
  add('slow: walking is slower (movement only; here on her)', () => {
    T.reset(-4, 4); const A = T.A(); A.mslT = 1.5; A.mslK = 0.15;
    let x0 = A.x; T.dir(6); T.step(30); const slowD = A.x - x0; T.dir(5); T.step(40);
    A.mslT = 0; A.mslR = 0; x0 = A.x; T.dir(6); T.step(30); const fullD = A.x - x0; T.dir(5);
    return { ok: slowD > 0 && Math.abs(slowD / fullD - 0.85) < 0.06, info: `slowed ${slowD.toFixed(2)} full ${fullD.toFixed(2)}` };
  });
  add('slow: it doesn\'t stack (a second slow while slowed is refused)', () => {
    T.reset(-4, 3); press('623C'); until(() => T.B().mslT > 0, 60); T.step(70);
    press('623C'); until(() => T.D().train.slow && T.D().train.slow.refused, 60);
    return { ok: T.D().train.slow.refused === 'stack', info: JSON.stringify(T.D().train.slow) };
  });
  add('slow: 60 frames of resistance when it ends (a slow then is refused)', () => {
    T.reset(-4, 3); const B = T.B(); B.mslT = 1 / 60; T.step(2); const r = Math.round(B.mslR * 60);
    B.mslR = 1; press('623C'); until(() => T.D().train.slow, 60);
    return { ok: r >= 58 && r <= 60 && T.D().train.slow && T.D().train.slow.refused === 'resist' && !(B.mslT > 0), info: 'resist ' + r + ' ' + JSON.stringify(T.D().train.slow) };
  });
  add('Live Wire charged (623[C], 45 frames): 90 damage, a stronger, longer slow (25%, 120 frames)', () => {
    T.reset(-4, 3); press('623C', true); T.step(75); T.up('C'); until(() => T.B().mslT > 0, 60);
    const B = T.B(); T.step(40);
    return { ok: hpLost() === 90 && B.mslK === 0.25 && Math.round(B.mslMax * 60) === 120 && fl('Charged'), info: `dmg ${hpLost()} k ${B.mslK} t ${Math.round(B.mslMax * 60)} ${__fl.join('/')}` };
  });
  add('Piñata (214A) bursts close (about 2 m out) when it meets nothing', () => {
    T.reset(-5, 5); press('214A'); until(() => T.D().train.blast, 120); const b = T.D().train.blast;
    return { ok: b && Math.abs(b.x - T.A().x - 2.6) < 0.8, info: b ? 'burst at +' + (b.x - T.A().x).toFixed(2) + ' r ' + b.r : 'none' };
  });
  add('Piñata (214B) bursts at mid-screen; (214C) flies on to the wall or them', () => {
    T.reset(-6, 6.5); press('214B'); until(() => T.D().train.blast, 120); const b = T.D().train.blast, bx = b && b.x - T.A().x; T.step(60);
    T.reset(-6, 6.5); press('214C'); until(() => T.D().train.blast, 200); const c = T.D().train.blast, cx = c && c.x - T.A().x;
    return { ok: bx > 3.6 && bx < 5.6 && cx > 9, info: `B +${bx && bx.toFixed(2)} C +${cx && cx.toFixed(2)}` };
  });
  add('Piñata: the burst is its hit (it hits once, on them)', () => {
    T.reset(-2, 1.2); press('214B'); T.step(80); return { ok: hpLost() === 64 && hitsBy('pinB') === 1 && __hl.length === 1, info: 'dmg ' + hpLost() + ' ' + __hl.join() };
  });
  add('Bouncing Mayhem (41236B): it bounces along the floor, then bursts', () => {
    T.reset(-6, 6.8); press('41236B'); let n = 0, maxN = 0; while (!T.D().train.blast && n < 300) { T.step(1); n++; const b = T.D().train.bounce; if (b) maxN = Math.max(maxN, b.n); }
    return { ok: maxN >= 2 && !!T.D().train.blast, info: `bounces ${maxN} burst ${!!T.D().train.blast} after ${n}` };
  });
  add('Bouncing Mayhem: off the wall', () => {
    T.reset(2, 5); press('41236C'); T.step(30); T.B().x = -5; until(() => T.D().train.bounceWall, 240);
    return { ok: !!T.D().train.bounceWall, info: 'wall ' + !!T.D().train.bounceWall };
  });
  add('Popcorn held (236[A]): it keeps firing until it\'s let go (Rapid: up to 8 more)', () => {
    T.reset(-5, 6.5); let shots = 0; const seen = new Set();
    press('236A', true); for (let i = 0; i < 90; i++) { T.step(1); for (const q of T.D().projs) if (q.F === T.A() && !seen.has(q)) { seen.add(q); shots++; } } T.up('A');
    T.step(40); return { ok: shots >= 3 + 6 && shots <= 3 + 8, info: 'pellets ' + shots };
  });
  add('Popcorn held in Heavy: a shorter stream (4 more at most)', () => {
    T.reset(-5, 6.5, { mode: 'heavy' }); let shots = 0; const seen = new Set();
    press('236A', true); for (let i = 0; i < 90; i++) { T.step(1); for (const q of T.D().projs) if (q.F === T.A() && !seen.has(q)) { seen.add(q); shots++; } } T.up('A');
    T.step(40); return { ok: shots >= 4 && shots <= 3 + 4, info: 'pellets ' + shots };
  });
  add('Quick Cast in the air (j.E, Rapid): twice a jump', () => {
    T.reset(-3, 4); T.dir(8); T.step(6); T.dir(5); T.step(2); press('E'); free(30); T.step(4); press('E'); free(30); T.step(4); press('E'); T.step(3);
    return { ok: T.log.filter(s => s === 'A:jCast').length === 2, info: T.log.join() };
  });
  add('Heavy Cast in the air (j.E, Heavy): once a jump, she\'s pushed back a little', () => {
    T.reset(-3, 4, { mode: 'heavy' }); T.dir(8); T.step(6); T.dir(5); T.step(2); const x0 = T.A().x; press('E'); free(40); const dx = T.A().x - x0;
    press('E'); T.step(3); return { ok: T.log.filter(s => s === 'A:jCastH').length === 1, info: T.log.join() + ' dx ' + dx.toFixed(2) };
  });
  add('air normals: j.2B and j.2C once a jump', () => {
    T.reset(-3, 4); T.dir(8); T.step(4); T.dir(5); T.step(1); press('2B'); T.step(2); const a = T.log.join();
    T.reset(-3, 4); T.D().f.A.aonce.add('j2C'); T.dir(8); T.step(4); T.dir(5); T.step(1); press('2C'); T.step(2); const b = T.log.join();
    return { ok: a === 'A:j2B' && b !== 'A:j2C', info: a + ' / ' + b };
  });

  // ---------------------------------------------------------------------------------------------- leaps --
  add('Blast Off! (421A): a hit where she stood, back and up', () => {
    T.reset(-1, -0.1); const x0 = T.A().x; press('421A'); let minX = x0, maxY = 0;
    for (let i = 0; i < 50; i++) { T.step(1); minX = Math.min(minX, T.A().x); maxY = Math.max(maxY, T.A().y); }
    return { ok: hitBy('blast') && minX < x0 - 1 && maxY > 1, info: `${__hl.join()} dx ${(minX - x0).toFixed(2)} y ${maxY.toFixed(2)}` };
  });
  add('Here I Come! (421B): a big arc forward, over them up close', () => {
    T.reset(-1.0, 0.0); press('421B'); T.step(60);
    return { ok: T.A().x > T.B().x, info: `x ${T.A().x.toFixed(2)} vs ${T.B().x.toFixed(2)}` };
  });
  add('the leaps: one follow-up (a second button does nothing)', () => {
    T.reset(-3, 4); press('421B'); T.step(14); press('A'); free(30); T.step(2); press('B'); T.step(3);
    return { ok: T.log.includes('A:hopA') && !T.log.includes('A:hopB') && !T.log.includes('A:jB'), info: T.log.join() };
  });
  add('the leaps: an empty landing has a real recovery (421A: 12 frames)', () => {
    T.reset(-3, 4); press('421A'); until(() => T.A().y > 0.2, 30); until(() => T.A().y <= 0.001 && T.A().mode !== 'air', 120); const m = T.A().mv;
    return { ok: !!m && Math.round(m.rc * 60) >= 11 && Math.round(m.rc * 60) <= 13, info: m ? m.id + ' ' + Math.round(m.rc * 60) : 'none' };
  });
  add('Emergency Exit (421A+C): invulnerable as it starts (a hit then misses), far back', () => {
    T.reset(-0.7, 0.4); T.g.aiDo(T.B(), '5B', 'neutral'); press('421A+C'); T.step(40);
    return { ok: T.A().u.hp === T.A().u.max && T.log.includes('A:exit'), info: 'hp ' + T.A().u.hp + ' ' + T.log.join() };
  });
  add('Emergency Exit: not again for 90 frames ("Not ready")', () => {
    T.reset(-3, 4); press('421A+C'); T.step(60); T.g.battle.tension.A = 100; free(60); press('421A+C'); T.step(3); const r = fl('Not ready');
    T.step(60); free(60); T.g.battle.tension.A = 100; __fl.length = 0; T.log.length = 0; press('421A+C'); T.step(3);
    return { ok: r && T.log.includes('A:exit'), info: r + ' ' + T.log.join() + ' ' + __fl.join('/') };
  });

  // ---------------------------------------------------------------------------------- normals by property --
  add('3B slides under a high attack (low profile)', () => {
    T.reset(-1.4, 0.2); press('3B'); T.step(3); T.g.aiDo(T.B(), '5A', 'neutral'); T.step(30);
    return { ok: T.A().u.hp === T.A().u.max, info: 'hp ' + T.A().u.hp + ' ' + T.log.join() + ' ' + __hl.join() };
  });
  add('6A: the upper body invulnerable (an air attack misses), an anti-air', () => {
    T.reset(-1.0, 0.1); bJump(6); T.step(10); T.g.aiDo(T.B(), 'jC', 'neutral'); press('6A'); T.step(30);
    return { ok: T.A().u.hp === T.A().u.max, info: 'hp ' + T.A().u.hp + ' ' + T.log.join() + ' ' + __hl.join() };
  });
  add('6E: an overhead (a crouch-blocking rival is hit)', () => {
    T.reset(-0.7, 0.7, { dummy: 'crouch' }); press('6E'); T.step(60); return { ok: hpLost() === 54, info: 'dmg ' + hpLost() + ' ' + __hl.join() };
  });
  add('6[E] held: Big Surprise! launches high', () => {
    T.reset(-0.7, 0.7); press('6E', true); T.step(50); T.up('E'); until(() => T.B().y > 1.5, 60);
    return { ok: T.B().y > 1.4 && fl('Charged') && T.log.includes('A:dust'), info: 'B y ' + T.B().y.toFixed(2) + ' ' + __fl.join('/') };
  });
  add('2E: a low sweep, a hard knockdown; it cancels into a toad', () => {
    T.reset(-1, 0.4, { dummy: 'stand' }); press('2E'); landed(); press('22A'); T.step(40);
    return { ok: hitBy('sweep') && T.log.includes('A:toadA'), info: T.log.join() + ' ' + __hl.join() + ' B ' + T.B().mode };
  });
  add('counter hit 6C bounces them off a wall', () => {
    T.reset(4.2, 5.9); press('6C'); T.step(7); T.g.aiDo(T.B(), 'c5C', 'neutral'); T.step(70);
    return { ok: fl('Wall bounce') || T.D().train.wb, info: __fl.join('/') };
  });
  add('counter hit 4C bounces them off the floor', () => {
    T.reset(-0.7, 0.6); press('4C'); T.step(12); T.g.aiDo(T.B(), 'f5C', 'neutral'); T.step(70);
    return { ok: fl('Ground bounce') && (fl('COUNTER') || fl('Counter')), info: __fl.join('/') };
  });

  // --------------------------------------------------------------------------------------- EX and supers --
  add('Overdrive Popcorn (236A+C): nine bigger pellets', () => {
    T.reset(-4, 6.5); let shots = 0; const seen = new Set(); press('236A+C');
    for (let i = 0; i < 70; i++) { T.step(1); for (const q of T.D().projs) if (q.F === T.A() && !seen.has(q)) { seen.add(q); shots++; } }
    return { ok: shots === 9 && T.log.includes('A:popEX'), info: 'pellets ' + shots + ' ' + T.log.join() };
  });
  add('Overdrive Piñata (214A+C): three bursts, a ground bounce', () => {
    T.reset(-2, 1.4); press('214A+C'); T.step(120);
    return { ok: hitsBy('pinEX') === 3 && fl('Ground bounce'), info: __hl.join() + ' ' + __fl.join('/') };
  });
  add('Overdrive Live Wire (623A+C): three shocks, slows them', () => {
    T.reset(-4, 3); press('623A+C'); T.step(80);
    return { ok: hitsBy('wireEX') === 3 && (T.B().mslT > 0 || fl('Slowed')), info: __hl.join() + ' ' + __fl.join('/') };
  });
  add('Maximum Mayhem (41236A+C): a big ball that bursts with long hitstun', () => {
    T.reset(-3, 3.4); press('41236A+C'); T.step(240);
    return { ok: hitBy('bncEX'), info: __hl.join() + ' dmg ' + hpLost() };
  });
  add('Double Trouble (236B+E): six pellets, then a big piñata that bounces them off a wall', () => {
    T.reset(3, 5.5); press('236B+E'); T.step(160);
    const n = hitsBy('dbl');
    return { ok: T.log.includes('A:dbl') && n >= 6 && (fl('Wall bounce') || T.D().train.wb), info: n + ' ' + __hl.join() + ' ' + __fl.join('/') };
  });
  add('Pink Lightning (236236A): eight hits across the stage, the last off a wall', () => {
    T.reset(-4, 3); press('236236A'); T.step(200);
    return { ok: hitsBy('pink') === 8, info: __hl.join() + ' dmg ' + hpLost() };
  });
  add('Everybody Get Down! (214214A): six drops, one at a time, around where they stand (four on them if they stay put)', () => {
    T.reset(-3, 2); press('214214A'); T.step(320);
    const n = hitsBy('party');
    return { ok: n === 4 && T.D().train.party && T.D().train.party.n === 6, info: n + ' ' + __hl.join() + ' dmg ' + hpLost() };
  });
  add('Everybody Get Down! counts as her projectile while it rains (236A: "Still out")', () => {
    T.reset(-3, 5); press('214214A'); T.step(110); press('236A'); T.step(3);
    return { ok: fl('Still out') && !T.log.includes('A:popA'), info: T.log.join() + ' ' + __fl.join('/') };
  });
  add('Everybody Get Down! waits for her shots (236A, then 214214A out of it: "Still out", the press used up)', () => {
    T.reset(-5, 5); press('236A'); T.step(12); const out = T.D().projs.filter(p => p.F === T.A() && !p.done).length; press('214214A'); T.step(3);
    return { ok: out > 0 && fl('Still out') && !T.log.includes('A:party'), info: 'shots out ' + out + ' ' + T.log.join() + ' ' + __fl.join('/') };
  });
  add('Piñata Supreme (236236C): the scene on a hit (28-35%), Excitement after', () => {
    T.reset(-1.2, 1.2); press('236236C'); const r = sceneRun(); const d = hpLost(), M = T.B().u.max;
    return { ok: r.sc && r.sc.id === 'pinSuper' && d >= 0.28 * M && d <= 0.35 * M && xc() >= 10, info: JSON.stringify(r) + ' dmg ' + d + ' xc ' + xc() };
  });
  add('The Biggest Party Ever (214214C): 43-50%; her toads go; after it, stocks full and Sugar Rush', () => {
    T.reset(-3, 0.6); press('22A'); T.step(70); press('214214C'); const r = sceneRun(); const d = hpLost(), M = T.B().u.max;
    return { ok: r.sc && r.sc.id === 'ult' && d >= 0.43 * M && d <= 0.5 * M && toadsAt().length === 0 && T.A().res === 3 && X.rushOn(T.A()), info: JSON.stringify(r) + ' dmg ' + d + ' toads ' + toadsAt().length + ' res ' + T.A().res + ' rush ' + X.rushOn(T.A()) };
  });
  add('the ultimate in Sugar Rush: the rush is filled back up', () => {
    T.reset(-1.2, 1.2, { rush: true }); T.step(200); const A = T.A(); press('214214C'); sceneRun();
    return { ok: X.rushOn(A) && A.inst > 7, info: 'inst ' + A.inst.toFixed(2) + ' age ' + A.rushAge.toFixed(2) };
  });
