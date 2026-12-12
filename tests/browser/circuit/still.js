  // ---- Still Water and Mirror Lake (spec section 18), and the projectile rule for his shots
  await p.evaluate(() => {
    // the rival's slow shot from across the stage; he presses 214A (or another command) `delay` frames after it is
    // asked for. What came of it: the floats, the rival's damage, the charge, whose shots are out
    window.refl = (delay, cmd = '214A', o = {}, xa = -2.0, xb = 2.0) => {
      T.reset(xa, xb, { res: 0, ...o }); bShot(); T.step(delay); press(cmd); let own = 0, k = 0;
      for (; k < 90; k++) { T.step(1); own = Math.max(own, mine()); }
      const L = T.D().train.reflLast;
      return { fl: __fl.join('|'), hp: hpLost(), hpA: hpLostA(), res: T.A().res, own, log: T.log.join(), pf: fl('Perfect!'), rf: fl('Reflect!'), frame: L ? L.frame : null };
    };
    // press timings: one that gives a perfect reflect, and the nearest that gives a plain one (pressed earlier: the shot
    // arrives later in the stance)
    window.reflTimes = (xa = -2.0, xb = 2.0) => { const P = [], R = []; for (let d = 0; d < 70; d++) { const x = refl(d, '214A', {}, xa, xb); if (x.pf) P.push(d); else if (x.rf) R.push(d); } const p = P[0] ?? null, r = R.length ? R.reduce((a, b) => (Math.abs(b - p) < Math.abs(a - p) ? b : a)) : null; return { p, r, P: P.length, R: R.length }; };
  });
  add('Still Water sends a shot back: it is his now, and it hits the rival', () => {
    const t = reflTimes(); const x = refl(t.r);
    return { ok: t.r != null && x.rf && x.own >= 1 && x.hp > 0 && x.hpA === 0, info: JSON.stringify(t) + ' ' + JSON.stringify(x) };
  });
  add('Still Water: the first 4 active frames are perfect: a harder shot back (×1.5 against ×1.2)', () => {
    const t = reflTimes(); const a = refl(t.p), b = refl(t.r);
    // (a shot already in front when the stance comes up is sent back on its first frame: perfect)
    return { ok: t.p != null && t.r != null && a.pf && b.rf && !b.pf && a.hp > b.hp && a.frame <= 4 && b.frame === 5, info: JSON.stringify(t) + ` perfect hp-${a.hp} (frame ${a.frame}) plain hp-${b.hp} (frame ${b.frame})` };
  });
  add('A perfect reflect that lands gives the Dash Charge back; a plain one does not', () => {
    const t = reflTimes(); const a = refl(t.p), b = refl(t.r);
    return { ok: a.res === 1 && /Reset/.test(a.fl) && b.res === 0, info: `perfect res ${a.res} (${a.fl}) / plain res ${b.res} (${b.fl})` };
  });
  add('After a reflect: B is Ripple Palm', () => {
    const t = reflTimes(); T.reset(-2.0, 2.0); bShot(); T.step(t.r); press('214A'); until(() => fl('Reflect!'), 60); press('B'); T.step(30);
    return { ok: T.log.includes('A:ripple'), info: T.log.join() + ' ' + __fl.join('|') };
  });
  add('After a reflect: 4B is Phantom Exit (back, leaving an afterimage)', () => {
    const t = reflTimes(); T.reset(-2.0, 2.0); bShot(); T.step(t.r); press('214A'); until(() => fl('Reflect!'), 60); const x0 = T.A().x; press('4B'); T.step(30);
    return { ok: T.log.includes('A:phantomExit') && T.A().x < x0 - 1.5, info: T.log.join() + ' moved ' + (T.A().x - x0).toFixed(2) };
  });
  add('Without a reflect, B after Still Water is not Ripple Palm', () => {
    T.reset(-3.0, 3.0); press('214A'); T.step(8); press('B'); T.step(60); return { ok: !T.log.includes('A:ripple'), info: T.log.join() };
  });
  add('Still Water: 2.5 s cooldown ("Not ready"), then again', () => {
    T.reset(-3.4, 3.4); press('214A'); free(90); press('214A'); T.step(10); const a = T.log.join(), f = fl('Not ready'); T.step(160); press('214A'); T.step(10);
    return { ok: a === 'A:stillWater' && f && T.log.join() === 'A:stillWater,A:stillWater', info: a + ' -> ' + T.log.join() };
  });
  add('Mirror Lake works while Still Water cools down, for 25 Tension, and starts the cooldown again', () => {
    T.reset(-3.4, 3.4, { fill: false }); press('214A'); free(90); const c0 = T.A().cd.refl; press('214A+C'); T.step(4);
    return { ok: T.log.includes('A:mirrorLake') && Math.round(T.g.battle.tension.A) === 75 && T.A().cd.refl > c0, info: T.log.join() + ` cd ${c0.toFixed(2)} -> ${T.A().cd.refl.toFixed(2)}` };
  });
  add('Still Water turns aside a mid (5B) from the front: no damage, "Deflected"', () => {
    T.reset(-0.6, 0.6); press('214A'); T.step(2); T.g.aiDo(T.B(), '5B', 'neutral'); T.step(40);
    return { ok: hpLostA() === 0 && fl('Deflected') && T.D().train.parry && T.D().train.parry.kind === 'negate', info: T.log.join() + ' hpA-' + hpLostA() + ' ' + __fl.join('|') };
  });
  add('Still Water does not stop a low (2B)', () => {
    T.reset(-0.6, 0.6); press('214A'); T.step(2); T.g.aiDo(T.B(), '2B', 'neutral'); T.step(40);
    return { ok: hpLostA() > 0 && !fl('Deflected'), info: 'hpA-' + hpLostA() + ' ' + __fl.join('|') };
  });
  add('Still Water does not stop a throw', () => {
    T.reset(-0.5, 0.5); press('214A'); T.step(2); T.g.aiDo(T.B(), 'throw', 'neutral'); T.step(90);
    return { ok: hpLostA() > 0, info: T.log.join() + ' hpA-' + hpLostA() + ' ' + __fl.join('|') };
  });
  add('Mirror Lake answers a close strike, a low too, with a palm of light that launches', () => {
    T.reset(-0.6, 0.6); press('214A+C'); T.step(1); T.g.aiDo(T.B(), '2B', 'neutral'); T.step(30); const a = hpLost(), st = T.B().mode;
    return { ok: hpLostA() === 0 && a > 0 && fl('Mirror Lake!') && /tumble|launch|air/.test(st), info: `hp-${a} hpA-${hpLostA()} ${st} ` + __fl.join('|') };
  });
  add('Still Water held (214D held): it stays up longer, with more recovery', () => {
    const run = hold => { T.reset(-3.4, 3.4); T.motion('214', null, 2); T.down('D'); let ac = 0, tot = 0; for (let k = 0; k < 140; k++) { if (k === hold) T.up('D'); T.step(1); const m = T.A().mv; if (m && m.id === 'stillWater') { tot++; if (m.phase === 'ac') ac++; } } T.up('D'); return { ac, tot }; };
    const a = run(3), b = run(80);
    return { ok: b.ac > a.ac + 20 && b.ac <= 62 && b.tot - b.ac > a.tot - a.ac, info: `tap ${JSON.stringify(a)} held ${JSON.stringify(b)}` };
  });
  add('A shot he sent back is his: while it is out, his own dart is refused ("Still out")', () => {
    // the rival at the far wall, so his shot is still on its way back when he is free
    const t = reflTimes(-3.4, 7.0); T.reset(-3.4, 7.0); bShot(); T.step(t.r); press('214A'); until(() => fl('Reflect!'), 90); free(40); const out = mine(); press('5E'); T.step(6);
    return { ok: out === 1 && !T.log.includes('A:dart') && fl('Still out'), info: `his shots out ${out} ` + T.log.join() + ' ' + __fl.join('|') };
  });
  add('Supers are not sent back (the rival’s super wave goes through Still Water)', () => {
    T.reset(-2.4, 2.4); T.g.aiDo(T.B(), 'od2', 'neutral'); T.step(10); press('214A'); T.step(60);
    return { ok: hpLostA() > 0 && !fl('Reflect!'), info: 'hpA-' + hpLostA() + ' ' + __fl.join('|') };
  });
  // ---- the projectile rule (one of his own out at a time; a volley is one move)
  add('Feather Darts: three darts are one move; another while they are out: "Still out"', () => {
    T.reset(-3.4, 3.4); press('236A'); T.step(30); const n = mine(); press('236A'); T.step(10);
    return { ok: n === 3 && T.log.join() === 'A:darts' && fl('Still out'), info: `out ${n} ` + T.log.join() + ' ' + __fl.join('|') };
  });
  add('Feather Fan: three at once (the same frame), up, straight and down', () => {
    T.reset(-3.4, 3.4); press('236B'); until(() => mine() > 0, 30); const ys = T.D().projs.filter(q => q.F === T.A()).map(q => q.vy || 0);
    return { ok: ys.length === 3 && new Set(ys.map(v => Math.sign(Math.round(v)))).size === 3, info: JSON.stringify(ys.map(v => +v.toFixed(2))) };
  });
  add('Quill Lance held 30 frames past its start-up: the full charge (two hits, a knockdown)', () => {
    T.reset(-2.4, 1.4); T.motion('236', null, 2); T.down('C'); T.step(60); T.up('C'); T.step(70); const a = __hl.filter(x => x.startsWith('lance')).length, d = hpLost();
    T.reset(-2.4, 1.4); press('236C'); T.step(70); const b = __hl.filter(x => x.startsWith('lance')).length, e = hpLost();
    return { ok: a === 2 && b === 1 && d > e, info: `held ${a} hits ${d} / tap ${b} hits ${e} ` + __fl.join('|') };
  });
  add('Thousand Emerald Stars: twelve darts, one move; then "Still out"', () => {
    T.reset(-3.4, 3.4); press('236236A'); const seen = new Set(); for (let k = 0; k < 90; k++) { T.step(1); for (const q of T.D().projs) if (q.F === T.A()) seen.add(q); } const out = mine(); press('5E'); T.step(8);
    return { ok: seen.size === 12 && out > 0 && T.log.join() === 'A:stars' && fl('Still out'), info: `${seen.size} darts, ${out} still out ` + T.log.join() + ' ' + __fl.join('|') };
  });
  // spec: 26-32% raw (260-320 here), rapidly released (a short stop on each dart: 4 frames, untuned)
  add('Thousand Emerald Stars: all twelve land at mid range, 26-32% raw; most of them from across the stage', () => {
    T.reset(-1.2, 0.6); press('236236A'); T.step(300); const n = __hl.filter(x => x.startsWith('stars')).length, d = hpLost();
    T.reset(-3.4, 3.0); press('236236A'); T.step(300); const n2 = __hl.filter(x => x.startsWith('stars')).length;
    return { ok: n === 12 && d >= 260 && d <= 320 && n2 >= 9, info: `${n} hits ${d}; far ${n2} hits ${hpLost()}` };
  });
  add('Plume Storm (EX): five darts, one move', () => {
    T.reset(-3.4, 3.4); press('236A+C'); let n = 0; for (let k = 0; k < 40; k++) { T.step(1); n = Math.max(n, mine()); }
    return { ok: n === 5 && T.log.join() === 'A:storm', info: `most out ${n} ` + T.log.join() };
  });
