  // ---- movement, both facings, frame data, invulnerability (checklist items 6, 20, 29, 32)
  add('walk speeds (data 2.64 / 2.08)', () => { T.reset(-3, 3); T.dir(6); T.step(60); const f = T.A().x + 3; T.reset(-1, 3); T.dir(4); T.step(60); const b = -1 - T.A().x; T.dir(5); return { ok: Math.abs(f - 2.64) < 0.15 && Math.abs(b - 2.08) < 0.15, info: 'fwd ' + f.toFixed(2) + ' m/s, back ' + b.toFixed(2) + ' m/s' }; });
  add('run (66)', () => { T.reset(-4, 4); T.dir(6); T.step(2); T.dir(5); T.step(2); T.dir(6); T.step(30); const m = T.A().mode, x = T.A().x + 4; T.dir(5); T.step(20); return { ok: m === 'dash' && x > 2.4, info: m + ' moved ' + x.toFixed(2) + ' m in ~30f' }; });
  add('run (A+B)', () => { T.reset(-4, 4); T.dir(6); T.down('A'); T.down('B'); T.step(3); T.up('A'); T.up('B'); T.step(10); const m = T.A().mode; T.dir(5); T.step(20); return { ok: m === 'dash', info: m }; });
  add('hop backdash: invulnerable', () => { T.reset(-1, 1); T.dir(4); T.step(2); T.dir(5); T.step(2); T.dir(4); T.step(2); const m = T.A().mode, inv = T.A().inv; T.dir(5); T.step(60); return { ok: m === 'bdash' && inv > 0, info: m + ' inv ' + (inv * 60).toFixed(0) + 'f' }; });
  add('double jump', () => { T.reset(-2, 2); T.dir(8); T.step(9); T.dir(5); T.step(20); const y1 = T.A().vy; T.dir(8); T.step(3); const y2 = T.A().vy; T.dir(5); T.step(60); return { ok: y1 < 2 && y2 > 5, info: 'vy ' + y1.toFixed(2) + ' -> ' + y2.toFixed(2) }; });
  add('super jump', () => { T.reset(-2, 2); T.dir(2); T.step(3); T.dir(8); T.step(30); T.dir(5); T.step(40); return { ok: __fl.includes('Super jump'), info: __fl.join('|') }; });
  add('one air dash, forward or back', () => {
    const ad = d => { T.dir(d); T.step(2); T.dir(5); T.step(2); T.dir(d); T.step(3); const m = T.A().mode; T.dir(5); return m; };
    T.reset(-3, 3); T.dir(9); T.step(12); T.dir(5); T.step(2); const m1 = ad(6); T.step(8); const m2 = ad(6); T.step(60);
    T.reset(-1, 3); T.dir(8); T.step(12); T.dir(5); T.step(2); const m3 = ad(4); T.step(60);
    return { ok: m1 === 'adash' && m2 !== 'adash' && m3 === 'adash', info: 'first ' + m1 + ', second ' + m2 + ', back ' + m3 };
  });
  add('frame data = data (Myriad)', () => {
    const out = [], bad = [];
    for (const [id, keys, dist] of [['5A', 'A', 1.0], ['5B', 'B', 1.5], ['2A', '2A', 1.0], ['2B', '2B', 1.6], ['fC', 'C', 2.3], ['6B', '6B', 1.9], ['6C', '6C', 1.2], ['dust', 'E', 1.2]]) {
      for (const dm of ['guard', 'stand']) {
        T.reset(-dist / 2, dist / 2, { dummy: dm === 'guard' ? (id[0] === '2' ? 'crouch' : 'guard') : 'stand' });
        if (keys.length > 1) { T.dir(+keys[0]); T.step(2); T.tap(keys[1]); T.dir(5); } else T.tap(keys);
        T.step(80);
        const L = T.D().train.last, m = T.A().C.moves[id], f = T.g.frameData(m), want = dm === 'guard' ? f.onBlock : f.onHit;
        out.push(id + ' ' + dm + ' ' + (L ? L.kind + ' ' + L.f : '-') + ' (data ' + want + ')');
        if (!L || T.log[0] !== 'A:' + id || (want != null && L.f !== want)) bad.push(id + dm + ':' + T.log[0] + ':' + (L && L.f));
      }
    }
    return { ok: !bad.length, info: out.join(', ') + (bad.length ? ' BAD ' + bad.join(',') : '') };
  });
  // both facings: A on the right, facing left; T.dir() mirrors by facing, so the keys pressed are the mirrored ones
  for (const [name, seq, check, xa, xb, n] of [
    ['236A Black Crow', '236A', "firstIs('crow') && hpLost() > 0", 2.5, -2.5, 260],
    ['214A Crawling Serpent', '214A', "firstIs('serpent') && hpLost() > 0", 2.5, -2.5, 260],
    ['22B Distant Viper', '22B', "firstIs('viperFar') && hpLost() > 0", 1.5, -1.5, 260],
    ['623B Abyssal Crocodile', '623B', "firstIs('croc') && hpLost() > 0", 0.5, -0.5, 120],
    ['421A Dark Migration (moves away)', '421A', "firstIs('migBack') && T.A().x > 2.4", 0.5, -0.5, 60],
    ['632146A Consumption', '632146A', "firstIs('consume') && hpLost() >= 150", 0.3, -0.3, 200],
    ['6A Raven’s Wing', '6A', "firstIs('6A') && hpLost() > 0", 0.6, -0.6, 80],
    ['4C Horned Execution', '4C', "firstIs('4C') && hpLost() > 0", 0.8, -0.8, 80],
    ['236236C Throne of the Beasts', '236236C', "firstIs('throne') && hpLost() > 0", 3, -3, 320],
  ]) add('facing left ' + name, new Function(`T.reset(${xa}, ${xb}); const d0 = T.A().dir; press('${seq}'); T.step(${n}); return { ok: d0 === -1 && ${check}, info: T.log.join() + ' ' + __fl.join('|') + ' dmg ' + hpLost() + ' xA ' + T.A().x.toFixed(2) + ' dir ' + d0 };`));
  // invulnerability: the opponent's attack lands inside the window and misses. Health refills after a hit in this
  // harness, so each check tracks Myriad's lowest health over the run, with a control run that shows the attack lands
  await p.evaluate(() => { window.stepMinA = n => { let mn = 1e9; for (let i = 0; i < n; i++) { T.step(1); mn = Math.min(mn, T.A().u.hp); } return T.A().u.max - mn; }; });
  add('Dark Migration (cornered) passes through a shot', () => {
    const P = () => T.D().projs.find(p => p.F === T.B());
    T.reset(-7.0, -3.6); T.g.aiDo(T.B(), 'shotA', 'neutral'); const ctl = stepMinA(90);
    T.reset(-7.0, -3.6); T.g.aiDo(T.B(), 'shotA', 'neutral'); let n = 0; while (!(P() && Math.abs(P().x - T.A().x) < 1.9) && n < 90) { T.step(1); n++; }
    press('421A'); let close = 9, mn = 1e9; for (let i = 0; i < 40; i++) { T.step(1); mn = Math.min(mn, T.A().u.hp); const q = P(); if (q) close = Math.min(close, Math.abs(q.x - T.A().x)); }
    const lost = T.A().u.max - mn;
    return { ok: ctl > 0 && T.log.includes('A:migBack') && lost === 0 && close < 0.3, info: 'control: the shot alone deals ' + ctl + '; ' + T.log.join() + ' A lost ' + lost + ', the shot came within ' + close.toFixed(2) + ' m ' + __fl.join('|') };
  });
  add('Black Migration (EX) passes through a strike', () => {
    T.reset(-0.6, 0.6); T.g.aiDo(T.B(), '5B', 'neutral'); const ctl = stepMinA(60);
    T.reset(-0.6, 0.6); T.g.aiDo(T.B(), '5B', 'neutral'); T.step(5); T.g.aiDo(T.A(), 'migEX', 'neutral'); const lost = stepMinA(60);
    return { ok: ctl > 0 && T.log.includes('A:migEX') && T.log.includes('B:5B') && lost === 0 && !__fl.includes('Block'), info: 'control: 5B alone deals ' + ctl + '; ' + T.log.join() + ' A lost ' + lost + ' ' + __fl.join('|') };
  });
  add('Leviathan (EX) beats a throw on its first frames', () => {
    T.reset(-0.35, 0.35); T.g.aiDo(T.B(), 'throw', 'neutral'); const ctl = stepMinA(60);
    T.reset(-0.35, 0.35); press('623A+C'); T.g.aiDo(T.B(), 'throw', 'neutral'); const lost = stepMinA(90);
    return { ok: ctl > 0 && firstIs('leviathan') && T.log.includes('B:throw') && lost === 0 && hpLost() > 0, info: 'control: the throw alone deals ' + ctl + '; ' + T.log.join() + ' A lost ' + lost + ' ' + __fl.join('|') + ' dmg ' + hpLost() };
  });
  add('Great Shark goes under a jump-in (upper-body invulnerable)', () => {
    // the dummy's j.C on a Myriad who does nothing, then the same j.C into Great Shark
    const jin = () => { const B = T.B(); B.mode = 'air'; B.y = 1.6; B.vy = -1; B.vx = -B.dir * 0; T.step(1); T.g.aiDo(B, 'jC', 'neutral'); };
    T.reset(-0.5, 0.5); jin(); const ctl = stepMinA(60);
    T.reset(-0.5, 0.5); jin(); T.step(2); T.g.aiDo(T.A(), 'shark', 'neutral'); const lost = stepMinA(80);
    return { ok: ctl > 0 && T.log.includes('A:shark') && lost === 0, info: 'control: j.C alone deals ' + ctl + '; ' + T.log.join() + ' A lost ' + lost + ' ' + __fl.join('|') + ' dmg ' + hpLost() };
  });
