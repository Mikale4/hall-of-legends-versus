  // spec section 37: every standing, crouching, command and air normal, the target combos, the throws
  await p.evaluate(() => {
    // one press at a set distance: what came out, and whether it touched them
    window.one = (input, xa = -0.6, xb = 0.6, o = {}, n = 45) => { T.reset(xa, xb, o); press(input); T.step(n); return { log: T.log.join(), hp: hpLost() }; };
    // both off the floor, side by side (an air throw, an air normal at their height)
    window.bothAir = (y = 1.2, xa = -0.5, xb = 0.5) => { T.reset(xa, xb); for (const F of [T.A(), T.B()]) { F.mode = 'air'; F.y = y; F.vy = 2; F.vx = 0; } };
  });
  const NORMALS = [
    ['5A', '5A'], ['cB', '5B', -0.5, 0.5], ['fB', '5B', -1.0, 0.75], ['5C', '5C'], ['6E', '6E', -0.9, 0.6],
    ['2A', '2A'], ['2B', '2B'], ['2C', '2C'],
    ['4A', '4A'], ['6A', '6A'], ['6B', '6B'], ['6C', '6C', -0.9, 0.6], ['4B', '4B'], ['4C', '4C'], ['3C', '3C'], ['1A', '1A'], ['3B', '3B', -0.8, 0.6],
  ];
  for (const [id, input, xa, xb] of NORMALS) add(`Normal ${id} (${input})`, new Function(`const r = one('${input}', ${xa ?? -0.6}, ${xb ?? 0.6}); return { ok: r.log.split(',')[0] === 'A:${id}' && r.hp > 0, info: JSON.stringify(r) };`));
  add('Proximity: 5B close is the palm, far is the roundhouse', () => { const a = one('5B', -0.5, 0.5), b = one('5B', -1.0, 0.75); return { ok: a.log.startsWith('A:cB') && b.log.startsWith('A:fB'), info: a.log + ' / ' + b.log }; });
  add('Overheads hit a crouching guard: 6B', () => { const r = one('6B', -0.6, 0.6, { dummy: 'crouch' }, 50); return { ok: r.log.startsWith('A:6B') && r.hp > 0 && !__fl.includes('Block'), info: JSON.stringify(r) + ' ' + __fl.join('|') }; });
  add('Lows are blocked low, not standing: 1A and 3B against a crouching guard', () => { const a = one('1A', -0.6, 0.6, { dummy: 'crouch' }), b = one('3B', -0.8, 0.6, { dummy: 'crouch' }); return { ok: a.hp === 0 && b.hp === 0 && a.log.startsWith('A:1A') && b.log.startsWith('A:3B'), info: JSON.stringify([a, b]) }; });
  // air normals: a jump at them, the button on the way down
  const AIRN = [['jA', 'A', 5], ['j4A', 'A', 4], ['jB', 'B', 5], ['j6B', 'B', 6], ['jC', 'C', 5]];
  // in the air beside them, falling from about their head height
  for (const [id, b, d] of AIRN) add(`Air normal ${id}`, new Function(`T.reset(-0.65, 0.55); const A = T.A(); A.mode = 'air'; A.y = 1.0; A.vy = 2.5; A.vx = 0; T.dir(${d}); T.down('${b}'); T.step(3); T.up('${b}'); T.dir(5); T.step(40); return { ok: T.log.join().includes('A:${id}') && hpLost() > 0, info: T.log.join() + ' hp-' + hpLost() };`));
  add('Air normal j.2C: the dive kick, once a jump, needs height', () => {
    const at = y => { T.reset(-1.2, 0.6); const A = T.A(); A.mode = 'air'; A.y = y; A.vy = 0; A.vx = 0; T.dir(2); T.step(1); T.down('C'); T.step(3); T.up('C'); T.dir(5); T.step(45); return T.log.join() + ' hp-' + hpLost(); };
    const hi = at(1.9), lo = at(0.6);
    return { ok: hi.startsWith('A:j2C') && !/hp-0$/.test(hi) && !lo.includes('j2C'), info: 'high ' + hi + ' / low ' + lo };
  });
  // the target combos (spec section 8): each continuation on contact
  const TGT = [['cB > B: Twin Fangs', ['5B', 'B'], 'fang2', [-0.5, 0.5]], ['5C > 6C: Unbroken Wrath', ['5C', '6C'], 'wrath2'], ['4B > 6E: Heaven and Earth', ['4B', '6E'], 'heaven2'], ['6C > 4C: Broken Spirit', ['6C', '4C'], 'broken2', [-0.9, 0.6]]];
  for (const [n, parts, id, x] of TGT) add(`Target combo ${n}`, new Function(`const r = route(${JSON.stringify(parts)}, ${JSON.stringify(x || [-0.6, 0.6])}); return { ok: T.log.includes('A:${id}') && T.maxN >= 2, info: r };`));
  add('Target combo continuations need contact: no Wrath off a whiffed 5C', () => { T.reset(-3, 0.6); press('5C'); T.step(6); press('6C'); T.step(40); return { ok: !T.log.includes('A:wrath2'), info: T.log.join() }; });
  // throws
  add('Throw: B+C (Shoulder Breaker)', () => { const r = one('B+C', -0.55, 0.55, {}, 70); return { ok: r.log.startsWith('A:throw') && r.hp > 0, info: JSON.stringify(r) + ' ' + __fl.join('|') }; });
  add('Back throw: 4B+C sends them the other way', () => { T.reset(-0.55, 0.55); T.dir(4); T.down('B'); T.down('C'); T.step(3); T.up('B'); T.up('C'); T.dir(5); T.step(90); return { ok: T.log[0] === 'A:backThrow' && hpLost() > 0 && T.B().x < T.A().x, info: T.log.join() + ' ' + JSON.stringify(T.st()) }; });
  add('Air throw: j.B+C', () => { bothAir(1.2); T.down('B'); T.down('C'); T.step(3); T.up('B'); T.up('C'); T.step(80); return { ok: T.log[0] === 'A:airThrow' && hpLost() > 0, info: T.log.join() + ' hp-' + hpLost() + ' ' + __fl.join('|') }; });
