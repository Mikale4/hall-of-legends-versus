  // ---- Heaven's Anvil (spec 25)
  await p.evaluate(() => {
    // up into the aim; returns once it is aiming
    window.metUp = (x = [-3, 3], o = {}) => { T.reset(x[0], x[1], { fill: false, ...o }); press('214214C'); until(() => T.A().met && T.A().met.st === 'aim', 90); return T.A().met; };
    window.metEnd = (n = 300) => { until(() => !T.A().met && !T.A().mv, n); T.step(10); return T.D().train.met; };
  });
  add('Heaven’s Anvil: he goes up out of reach; left and right move the ring; C locks; he lands on it', () => {
    const M = metUp(); const inv = T.A().inv > 1, x0 = M.x; T.dir(6); T.step(20); T.dir(5); const x1 = M.x; T.dir(4); T.step(10); T.dir(5); const x2 = M.x;
    T.tap('C'); T.step(2); const lock = M.st === 'lock'; const r = metEnd();
    return { ok: inv && x1 > x0 + 1.5 && x2 < x1 - 0.8 && lock && r && r.st === 'impact' && Math.abs(r.x - x2) < 0.05 && Math.abs(T.A().x - x2) < 0.2, info: `x ${x0.toFixed(2)} -> ${x1.toFixed(2)} -> ${x2.toFixed(2)}, lock ${lock}, ` + JSON.stringify(r) };
  });
  add('Heaven’s Anvil: the aim can’t stall (it drops by itself after 2 s); E brings the ring back', () => {
    let M = metUp(); T.dir(6); T.step(30); T.dir(5); const moved = M.x; T.tap('E'); T.step(2); const back = M.x; let n = 0; while (M.st === 'aim' && n < 200) { T.step(1); n++; } const auto = T.D().train.met;
    metEnd();
    return { ok: Math.abs(back - M.x0) < 0.01 && moved > M.x0 + 1 && auto.how === 'auto' && n + 35 <= 125, info: `moved to ${moved.toFixed(2)}, back to ${back.toFixed(2)} (from ${M.x0.toFixed(2)}); locked by itself after ${n} more frames ` + JSON.stringify(auto) };
  });
  add('Heaven’s Anvil: during the aim, A/B/C/E steer it and never come out as attacks', () => {
    metUp(); T.tap('B'); T.step(2); const k = T.A().met && T.A().met.how; metEnd();
    return { ok: k === 'B' && T.log.join() === 'A:anvil', info: T.log.join() + ' key ' + k };
  });
  add('Heaven’s Anvil: the lock: A drops soonest, then C, then B', () => {
    const t = {};
    for (const b of ['A', 'B', 'C']) { const M = metUp(); T.tap(b); let n = 0; while (T.A().met && T.A().met.st !== 'fall' && n < 80) { T.step(1); n++; } t[b] = n; metEnd(); }
    return { ok: t.A < t.C && t.C < t.B, info: JSON.stringify(t) };
  });
  add('Heaven’s Anvil zones: the strongest one they stand in, one hit only (inner 450, middle 285, outer 130 base)', () => {
    const d = [];
    for (const off of [0.3, 1.5, 2.6, 3.6]) { const M = metUp([-3, 3]); M.x = T.B().x - off; T.tap('C'); const r = metEnd(); d.push({ off, zone: r.zone, dmg: hpLost(), hits: __hl.filter(h => h.startsWith('anvil')).length }); }
    return { ok: d[0].zone === 0 && d[1].zone === 1 && d[2].zone === 2 && d[3].zone === -1 && d[0].dmg > d[1].dmg && d[1].dmg > d[2].dmg && d[3].dmg === 0 && d.slice(0, 3).every(q => q.hits === 1), info: JSON.stringify(d) };
  });
  add('Heaven’s Anvil: it can be blocked, and doesn’t hit them high in the air', () => {
    let M = metUp([-3, 3], { dummy: 'guard' }); M.x = T.B().x; T.tap('A'); const r = metEnd();
    M = metUp([-3, 3]); M.x = T.B().x; T.tap('A'); let n = 0; while (T.A().met && T.A().met.st !== 'fall' && n < 60) { T.step(1); n++; } bJump(3); T.B().y = 2.3; const r2 = metEnd();
    return { ok: r.r === 'blocked' && r2.zone === -1, info: JSON.stringify(r) + ' / in the air ' + JSON.stringify(r2) };
  });
  add('Heaven’s Anvil landing: every cooldown back, all four stocks, Tempered; a hit adds Overhealth', () => {
    const M = metUp([-3, 3], { res: 0 }); Object.assign(T.A().cd, { rp: 2, slam: 3, pb: 3, up: 2.5 }); T.A().res = 0; M.x = T.B().x; T.tap('A'); metEnd();
    const c = ['rp', 'slam', 'pb', 'up'].map(cd);
    return { ok: c.every(v => v === 0) && T.A().res === 4 && T.A().emp && oh() > 0, info: `cooldowns ${c.join('/')}, stocks ${T.A().res}, Tempered ${T.A().emp}, Overhealth ${oh()}` };
  });
  // ---- universal systems (spec 28, 45)
  add('Roman Cancel gives no cooldown or stock back', () => {
    T.reset(-1, 1); drive('A'); landed(); const c0 = cd('rp'); part('RC'); T.step(20); const c1 = cd('rp');
    T.reset(-3.4, 3.4); press('5E'); T.step(12); part('RC'); T.step(4); const r = T.A().res;
    return { ok: c0 > 60 && c1 > 0 && c1 <= c0 && r === 3, info: `cooldown ${c0} -> ${c1} after the RC; stocks ${r} ` + __fl.join('|') };
  });
  add('Facing left: Forge Drive goes left, Anvil Fall leaps left, the ultimate’s ring moves with the stick both ways', () => {
    T.reset(1.0, -1.0); drive('A'); T.step(60); const a = __hl.some(h => h.startsWith('rpA')) && T.A().x < 1.0;
    T.reset(1.0, -1.0); press('214B'); T.step(80); const b = __hl.some(h => h.startsWith('slamB'));
    const M = metUp([3, -3]); const x0 = M.x; T.dir(6); T.step(15); T.dir(5); const x1 = M.x; T.tap('C'); metEnd();
    return { ok: a && b && x1 < x0 - 1, info: `drive ${a}, slam ${b}, ring ${x0.toFixed(2)} -> ${x1.toFixed(2)} (forward is left)` };
  });
  add('A Forge Drive can be blocked; a blocked one is punishable', () => {
    T.reset(-1, 1, { dummy: 'guard' }); drive('C'); T.step(60); const blk = fl('Block'), dmg = hpLost(), fd = T.g.frameData ? 1 : 0;
    return { ok: blk && T.A().C.moves.rpC.rc >= 28 / 60 - 1e-6, info: `blocked ${blk}, chip ${dmg}, recovery ${Math.round(T.A().C.moves.rpC.rc * 60)} f ` + __fl.join('|') };
  });
