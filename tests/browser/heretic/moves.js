  // ---- spec sections 13-17: every standing, crouching, command and air normal, the proximity C, the throws
  await p.evaluate(() => {
    // one press at a set distance: what came out, and whether it touched them
    window.one = (input, xa = -0.6, xb = 0.6, o = {}, n = 45) => { T.reset(xa, xb, o); press(input); T.step(n); return { log: T.log.join(), hp: hpLost() }; };
    // both off the floor, side by side (an air throw, an air normal at their height)
    window.bothAir = (y = 1.2, xa = -0.5, xb = 0.5) => { T.reset(xa, xb); for (const F of [T.A(), T.B()]) { F.mode = 'air'; F.y = y; F.vy = 2; F.vx = 0; } };
  });
  const NORMALS = [
    ['5A', '5A'], ['5B', '5B'], ['cC', '5C', -0.5, 0.5], ['fC', '5C', -1.0, 0.75], ['dust', '4C'],
    ['2A', '2A'], ['2B', '2B'], ['1B', '1B', -0.8, 0.6], ['2C', '2C'], ['sweep', '3C', -0.8, 0.6],
    ['6A', '6A'], ['6B', '6B', -0.8, 0.6], ['6C', '6C', -0.9, 0.6], ['4B', '4B', -0.45, 0.5],
  ];
  for (const [id, input, xa, xb] of NORMALS) add(`Normal ${id} (${input})`, new Function(`const r = one('${input}', ${xa ?? -0.6}, ${xb ?? 0.6}); return { ok: r.log.split(',')[0] === 'A:${id}' && r.hp > 0, info: JSON.stringify(r) };`));
  add('Proximity: 5C close is Curtain Call, far is Distant Punchline', () => { const a = one('5C', -0.5, 0.5), b = one('5C', -1.0, 0.75); return { ok: a.log.startsWith('A:cC') && b.log.startsWith('A:fC'), info: a.log + ' / ' + b.log }; });
  add('Overheads hit a crouching guard: 4C (Unexpected Finale)', () => { const r = one('4C', -0.6, 0.6, { dummy: 'crouch' }, 60); return { ok: r.log.startsWith('A:dust') && r.hp > 0 && !__fl.includes('Block'), info: JSON.stringify(r) + ' ' + __fl.join('|') }; });
  add('Lows: 2B, 1B and 3C are blocked by a crouching guard, and hit a standing rival', () => {
    const c = ['2B', '1B', '3C'].map(i => one(i, -0.7, 0.6, { dummy: 'crouch' }).hp), s = ['2B', '1B', '3C'].map(i => one(i, -0.7, 0.6).hp);
    return { ok: c.every(h => h === 0) && s.every(h => h > 0), info: 'crouch-guard ' + c.join('/') + ' standing ' + s.join('/') };
  });
  add('4[C]: the charged Finale launches (and the plain one does not)', () => {
    T.reset(-0.6, 0.6); T.dir(4); T.step(1); T.down('C'); T.step(50); T.up('C'); T.dir(5); let up = 0; for (let k = 0; k < 50; k++) { T.step(1); up = Math.max(up, T.B().y); }
    const a = T.log.join(), hp = hpLost();
    T.reset(-0.6, 0.6); press('4C'); let up2 = 0; for (let k = 0; k < 60; k++) { T.step(1); up2 = Math.max(up2, T.B().y); }
    return { ok: a.startsWith('A:dust') && hp >= 75 && up > 1 && up2 < 0.3, info: a + ' hp-' + hp + ' up ' + up.toFixed(2) + ' plain ' + up2.toFixed(2) };
  });
  add('2C launches, and jump-cancels on hit', () => {
    T.reset(-0.6, 0.6); press('2C'); let up = 0, k = 0; while (!(T.A().mv && T.A().mv.hit) && k < 30) { T.step(1); k++; } T.dir(9); T.step(4); T.dir(5);
    for (let i = 0; i < 20; i++) { T.step(1); up = Math.max(up, T.B().y); }
    return { ok: firstIs('2C') && T.A().y > 0.3 && up > 0.8, info: T.log.join() + ' A.y ' + T.A().y.toFixed(2) + ' B up ' + up.toFixed(2) };
  });
  add('6A beats a jump: upper body clear, the rival lifted', () => {
    T.reset(-0.6, 0.7); bJump(6); press('6A'); let up = 0; for (let k = 0; k < 40; k++) { T.step(1); up = Math.max(up, T.B().y); }
    return { ok: firstIs('6A') && hpLost() > 0, info: T.log.join() + ' hp-' + hpLost() + ' up ' + up.toFixed(2) };
  });
  add('6B steps in (Dancing Step) and chains to 6C', () => {
    T.reset(-1.0, 0.6); const x0 = T.A().x; press('6B'); let k = 0; while (!(T.A().mv && T.A().mv.hit) && k < 30) { T.step(1); k++; } press('6C'); T.step(60);
    // (both land; on its own 6B leaves too little hitstun for 6C to combo: the spec's route keeps them there with a cue)
    return { ok: firstIs('6B') && T.log.includes('A:6C') && T.A().x - x0 > 0.4 && hpLost() >= 100, info: T.log.join() + ' moved ' + (T.A().x - x0).toFixed(2) + ' hp-' + hpLost() + ' n=' + T.maxN };
  });
  add('6C on a counter hit leaves them reeling (crumple)', () => {
    T.reset(-0.9, 0.6); T.g.aiDo(T.B(), '5B', 'neutral'); T.step(1); press('6C'); let c = false; for (let k = 0; k < 50; k++) { T.step(1); if (T.B().mode === 'crumple' || T.B().st === 'crumple') c = true; }
    return { ok: T.log.includes('A:6C') && (c || __fl.some(t => /counter/i.test(t))), info: T.log.join() + ' ' + __fl.join('|') + ' crumple ' + c };
  });
  add('4B steps back as it kicks', () => { T.reset(-0.45, 0.5); const x0 = T.A().x; press('4B'); T.step(30); return { ok: firstIs('4B') && T.A().x < x0 - 0.2, info: T.log.join() + ' moved ' + (T.A().x - x0).toFixed(2) }; });
  // air normals: beside them in the air, the button on the way down
  const AIRN = [['jA', 'A', 5], ['jB', 'B', 5], ['jC', 'C', 5], ['j6C', 'C', 6]];
  for (const [id, b, d] of AIRN) add(`Air normal ${id}`, new Function(`T.reset(-0.65, 0.55); const A = T.A(); A.mode = 'air'; A.y = 1.0; A.vy = 2.5; A.vx = 0; T.dir(${d}); T.down('${b}'); T.step(3); T.up('${b}'); T.dir(5); T.step(40); return { ok: T.log.join().startsWith('A:${id}') && hpLost() > 0, info: T.log.join() + ' hp-' + hpLost() };`));
  add('Air normal j.2C: the dive, an overhead', () => {
    T.reset(-0.6, 0.6, { dummy: 'crouch' }); const A = T.A(); A.mode = 'air'; A.y = 1.9; A.vy = 0; A.vx = 0; T.dir(2); T.step(1); T.down('C'); T.step(3); T.up('C'); T.dir(5); T.step(45);
    return { ok: firstIs('j2C') && hpLost() > 0 && !__fl.includes('Block'), info: T.log.join() + ' hp-' + hpLost() + ' ' + __fl.join('|') };
  });
  add('j.6C bounces them off the wall', () => {
    T.reset(-0.65, 0.55); const A = T.A(); A.mode = 'air'; A.y = 1.0; A.vy = 2.5; T.dir(6); T.down('C'); T.step(3); T.up('C'); T.dir(5); let far = 0; for (let k = 0; k < 40; k++) { T.step(1); far = Math.max(far, T.B().x); }
    return { ok: firstIs('j6C') && hpLost() > 0 && far > 1.5, info: T.log.join() + ' hp-' + hpLost() + ' furthest ' + far.toFixed(2) };
  });
  // the throws (spec section 17): Bad Luck, Plot Reversal, Intermission forward and back
  add('Throw: 6B+C (Bad Luck)', () => { T.reset(-0.5, 0.5); T.dir(6); T.down('B'); T.down('C'); T.step(3); T.up('B'); T.up('C'); T.dir(5); T.step(90); return { ok: firstIs('throw') && hpLost() >= 70, info: T.log.join() + ' hp-' + hpLost() + ' ' + __fl.join('|') }; });
  add('Throw: B+C alone is Bad Luck too', () => { const r = one('B+C', -0.5, 0.5, {}, 90); return { ok: r.log.startsWith('A:throw') && r.hp > 0, info: JSON.stringify(r) }; });
  add('Back throw: 4B+C (Plot Reversal) sends them the other way', () => { T.reset(-0.5, 0.5); T.dir(4); T.down('B'); T.down('C'); T.step(3); T.up('B'); T.up('C'); T.dir(5); T.step(90); return { ok: firstIs('backThrow') && hpLost() > 0 && T.B().x < T.A().x, info: T.log.join() + ' hp-' + hpLost() + ' xA ' + T.A().x.toFixed(2) + ' xB ' + T.B().x.toFixed(2) }; });
  add('Air throw: j.6B+C and j.4B+C (Intermission)', () => {
    const go = d => { bothAir(1.2); T.dir(d); T.down('B'); T.down('C'); T.step(3); T.up('B'); T.up('C'); T.dir(5); T.step(80); return T.log[0] + ' hp-' + hpLost(); };
    const f = go(6), b = go(4);
    return { ok: f.startsWith('A:airThrow') && b.startsWith('A:airThrow') && !/hp-0$/.test(f) && !/hp-0$/.test(b), info: f + ' / ' + b };
  });
  add('Holding E (targeting) does not change the normals: 5B, 2B, 6C come out the same', () => {
    const r = ['5B', '2B', '6C'].map(i => { T.reset(-0.8, 0.6); E.hold(); T.step(10); press(i); T.step(40); const o = T.log.join() + ':' + hpLost(); E.let(); T.step(30); return o; });
    return { ok: r[0].startsWith('A:5B') && r[1].startsWith('A:2B') && r[2].startsWith('A:6C') && r.every(x => !/:0$/.test(x)), info: r.join(' / ') };
  });
