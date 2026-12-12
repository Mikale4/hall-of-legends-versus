  // ---- the specification's combo routes (sections 29-32), pressed as a player would: each part once the one before
  // has touched (cancels buffered in). Parts as in head.js, plus 'H236C:60' (a Forge Drive held 60 frames), 'ad' (an
  // air dash) and 'sj' (a super jump). docs/characters/crucible.md ("Combo routes") gives the results.
  await p.evaluate(() => {
    const r0 = window.route;
    window.route = (parts, x, o) => {
      const out = [];
      for (const k of parts) {
        const h = /^H(\d+)([A-C]):(\d+)$/.exec(k);
        if (h) { out.push({ fn: () => { T.motion(h[1], null, 2); T.down(h[2]); T.step(+h[3]); T.up(h[2]); T.dir(5); let n = 0; while (!(T.A().mv && (T.A().mv.hit || T.A().mv.blk)) && n < 40) { T.step(1); n++; } landed(); } }); continue; }
        if (k === 'ad') { out.push({ fn: () => { T.dir(6); T.step(1); T.dir(5); T.step(1); T.dir(6); T.step(3); T.dir(5); } }); continue; }
        if (k === 'sj') { out.push({ fn: () => { T.dir(2); T.step(2); T.dir(9); let n = 0; while (T.A().y < 0.05 && n < 20) { T.step(1); n++; } T.dir(5); T.step(4); } }); continue; }
        out.push(k);
      }
      // run the custom parts in place: split the route at each and drive the plain parts through the original
      let chunk = [], first = true; const res = [];
      const flush = (last) => { if (!chunk.length && !last) return; const keep = T.reset; if (!first) T.reset = () => {}; try { res.push(r0(chunk, x, o)); } finally { T.reset = keep; } first = false; chunk = []; };
      const anyFn = out.some(q => q.fn);
      if (!anyFn) return r0(parts, x, o);
      T.reset(x ? x[0] : -0.6, x ? x[1] : 0.6, o || {}); first = false;
      const rr = T.reset; T.reset = () => {};
      try {
        for (const q of out) { if (q.fn) { if (chunk.length) { routeNoTail(chunk); chunk = []; } q.fn(); } else chunk.push(q); }
        return routeNoTail(chunk, true);
      } finally { T.reset = rr; }
    };
    // the original driver without its reset (and, until the last part, without its wait at the end)
    window.routeNoTail = (parts, last) => {
      const st = T.step; let skip = !last;
      if (skip) T.step = (n = 1) => st(n === 150 ? 0 : n);
      try { return r0(parts, [T.A().x, T.B().x]); } finally { T.step = st; }
    };
  });
  const CR = (name, parts, need, x, o, extra) => add('combo ' + name, new Function(`const info = route(${JSON.stringify(parts)}, ${JSON.stringify(x || [-0.6, 0.6])}, ${JSON.stringify(o || {})}); if (T.A().mv && T.A().mv.sc) sceneRun(900); return { ok: T.maxN >= ${need} ${extra || ''}, info: info + ' oh ' + Math.round(T.A().u.shield) };`));
  const has = (...ids) => '&& ' + ids.map(i => `T.log.includes('A:${i}')`).join(' && ');
  const hit = (...ids) => '&& ' + ids.map(i => `__hl.some(h => h.startsWith('${i}#'))`).join(' && ');
  // section 29
  CR('basic light: 5A > 5A > 5B > 5E', ['A', 'A', 'B', '5E'], 4, null, null, hit('burst'));
  CR('basic low: 2A > 2B > 2E', ['2A', '2B', '2E'], 3, null, null, hit('sweep'));
  CR('basic heavy (point blank): 5B > c.C > 236A', ['B', 'C', '236A'], 3, [-0.5, 0.5], null, hit('cC', 'rpA'));
  CR('basic launcher: 5A > 5B > 2C', ['A', 'B', '2C'], 3, [-0.5, 0.5], null, hit('2C'));
  CR('basic aerial: 2C > jc > j.A > j.B > j.C > air throw', ['2C', 'j9', 'A', 'B', 'C', 'B+C'], 5, [-0.5, 0.5], null, hit('jC') + has('airThrow'));
  CR('jump-in: j.C > c.C > 623B > j.E > j.C', ['j9', 'f1.4', 'C', 'wl', 'C', '623B', 'fa', 'E', 'C'], 5, [-2.4, 0.4], null, hit('jC', 'cC', 'upB'));
  CR('rising uppercut: 5B > c.C > 623B > j.A > j.B > j.C > j.214A', ['B', 'C', '623B', 'fa', 'A', 'B', 'C', '214A'], 7, [-0.5, 0.5], null, hit('upB', 'jSlamA'));
  CR('Anvil Fall confirm: 214B > 5A > 5B > c.C > 236B', ['214B', 'r', 'A', 'B', 'C', '236B'], 5, [-1.3, 1.3], null, hit('slamB', 'rpB'));
  CR('burst confirm: 2B > 5B > 5E > 236A', ['2B', 'B', '5E', '236A'], 4, [-0.5, 0.5], null, hit('burst', 'rpA'));
  CR('counter-hit: CH 6C > 623C > j.B > j.C > j.214A', ['6C!', 'w5', 'B:f5C', 'L', '623C', 'fa', 'B', 'C', '214A'], 5, [-1.6, 0.8], null, hit('6C', 'upC') + " && __fl.some(t => /COUNTER/i.test(t))");
  // section 30 (the corner)
  CR('wall 01 (the Forge Drive charged: a tap doesn’t wall-bounce, spec 17): 5B > c.C > [236B] > wall bounce > 5A > 2C > aerial', ['B', 'C', 'H236B:30', 'r', 'A', '2C', 'j9', 'A', 'B', 'C'], 6, [4.6, 5.5], null, hit('rpB', '2C'));
  // connects to the 623B; from there the j.E (aimed down) passes under them against the wall (crucible.md, "Combo routes")
  CR('wall 02: CH 6C > 236C > wall bounce > 623B > j.E > j.C > j.214A', ['6C!', 'w5', 'B:f5C', 'L', '236C', 'r', '623B', 'fa', 'w8', 'E', 'C', '214A'], 7, [3.4, 5.8], null, hit('6C', 'rpC', 'upB', 'jBurst', 'jC', 'jSlamA') + " && __fl.includes('COUNTER!') && __fl.includes('Wall bounce!')");
  CR('wall 03: full charge 236C > wall > dash > c.C > 623B > j.6C', ['H236C:60', 'r', 'run6', 'C', '623B', 'fa', '6C'], 4, [3.4, 5.4], null, hit('rpC', 'cC', 'upB'));
  CR('Tempered wall: 236B > stagger > dash > c.C > 3C > 623B > j.B > j.C > j.214A', ['236B', 'r', 'run4', 'C', '3C', '623B', 'fa', 'B', 'C', '214A'], 6, [4.0, 5.6], { emp: true }, hit('rpBE', 'cC', '3C', 'upB') + " && __fl.includes('Wall stagger!')");
  // (the Fist of Dominion is a ground super: after the Red RC he lands, then it catches them off the slam's ground bounce)
  CR('Tempered metered: 236B > stagger > c.C > 623A+C > j.C > j.214A > red RC > 236236C', ['236B', 'r', 'run4', 'C', '623A+C', 'fa', 'C', '214A', 'RC', 'wl', '236236C'], 5, [4.0, 5.6], { emp: true }, hit('rpBE', 'upEX', 'jSlamA') + " && __fl.includes('Red Roman Cancel') && __fl.includes('Fist of Dominion')");
  // (from a full bar with no refill: the hits before the EX gain nothing over the cap, and the RC leaves 48, so the super
  // is refused, as the spec asks: "validate total meter availability before permitting a route containing multiple
  // meter-dependent actions")
  CR('Tempered metered, no refill: the 236236C is refused, 2 Tension short', ['236B', 'r', 'run4', 'C', '623A+C', 'fa', 'C', '214A', 'RC', 'wl', '236236C'], 5, [4.0, 5.6], { emp: true, fill: false }, hit('rpBE', 'upEX', 'jSlamA') + " && __fl.includes('Red Roman Cancel') && !T.log.includes('A:fist') && T.g.battle.tension.A < 50");
  CR('corner: j.C > c.C > 3C > ground bounce > 623B > j.B > j.6C > wall bounce > j.214A+C', ['j9', 'f1.4', 'C', 'wl', 'C', '3C', '623B', 'fa', 'B', '6C', '214A+C'], 6, [4.2, 6.2], null, hit('jC', 'cC', '3C', 'upB'));
  CR('wall break: Tempered 236C > stagger > 5B > c.C > 236236C > wall break', ['236C', 'r', 'run4', 'B', 'C', '236236C'], 4, [4.0, 5.6], { emp: true, wall: 90 }, hit('rpCE', '5B', 'cC') + " && __fl.includes('Wall stagger!') && __fl.includes('Positive Bonus')");
  // section 31
  // the jump keeps 75% of the punch's speed (spec 26), faster than they fly: j.B and j.C connect on the way and he
  // lands past them (crucible.md, "Combo routes")
  // (the Rocket Punch is the approach: jump-cancelled in its travel from about 6 m, forward held to rein in the carry,
  // j.B as the jump-in)
  CR('movement 01: 236A > rocket jump > j.B > j.C > land > c.C > 623B', ['236A!', 'w14', 'j9', 'h6', 'w12', 'h5', 'f2.0', 'B', 'C', 'wl', 'C', '623B'], 4, [-3.0, 3.0], null, hit('jB', 'jC', 'cC', 'upB') + " && __fl.includes('Rocket jump')");
  CR('movement 02: 214B > slam cancel > air dash > j.C > 5B > c.C > 236A', ['214B!', 'w12', 'D', 'ad', 'w6', 'C', 'wl', 'B', 'C', '236A'], 4, [-2.4, 1.6], null, hit('jC', 'cC'));
  CR('movement 03: super jump > air dash > j.E > j.214A > 2B > c.C > 623B', ['sj', 'ad', 'w10', 'E', 'w6', '214A', 'wl', '2B', 'C', '623B'], 4, [-2.6, 0.8], null, hit('jBurst'));
  CR('movement 04: 623B > j.A > j.B > double jump > j.C > j.214A', ['623B', 'fa', 'A', 'B', 'dj', 'C', '214A'], 5, [-0.5, 0.5], null, hit('upB', 'jC'));
  CR('movement 06: 236A > rocket jump > j.214A > ground bounce > 623B > air throw', ['236A', 'j9', '214A', 'r', '623B', 'fa', 'B+C'], 4, [-1.2, 1.2], null, hit('rpA', 'jSlamA', 'upB') + has('airThrow') + " && __fl.includes('Ground bounce!') && __fl.includes('Throw')");
  // section 32
  add('combo Quench counter: Quench Guard > absorb > Retaliation > Forge Drive', () => {
    const r = [];
    for (const fd of ['236A', '236B', '236C']) { quench('5B', 6); T.up('D'); press('C'); until(() => T.A().mv && T.A().mv.id === 'retal' && T.A().mv.hit, 40); press(fd); T.step(80); r.push(fd + ':' + __hl.join('>')); if (__hl.some(h => h.startsWith('rp'))) break; }
    return { ok: __hl.some(h => h.startsWith('retal')) && __hl.some(h => h.startsWith('rp')), info: r.join(' / ') + ' ' + __fl.join('|') };
  });
  add('combo Perfect Quench > Tempered > Tempered Forge Drive > wall stagger > c.C (the heavy follow-up)', () => {
    T.reset(4.2, 5.0, { gauge: 70 }); press('214D', true); until(() => T.A().mv && /^pb/.test(T.A().mv.id), 20); const st = T.A().mv.st * 60; until(() => T.A().mv.t * 60 >= st + 1 - 8, 60); bDo('5B'); T.step(20); T.up('D');
    const emp = T.A().emp; free(60); const keep = T.reset; T.reset = () => { T.log = []; __hl.length = 0; T.maxN = 0; }; let info; try { info = routeNoTail(['236B', 'r', 'run4', 'C'], true); } finally { T.reset = keep; }
    return { ok: emp && fl('Perfect absorb') && __fl.includes('Wall stagger!') && __hl.some(h => /^cC#[34]/.test(h)), info: `Tempered ${emp} ` + info };
  });
  CR('defensive reversal: 623A+C > red RC > j.B > j.C > j.214A', ['623A+C', 'RC', 'B', 'C', '214A'], 4, [-0.5, 0.5], null, hit('upEX', 'jC') + " && __fl.some(t => t.includes('Red Roman'))");
  CR('install: Unbreakable Will > Tempered 236B > stagger > c.C > 623B > j.E > j.214A', ['214214D', 'r', '236B', 'r', 'run4', 'C', '623B', 'fa', 'E', '214A'], 5, [3.6, 5.6], null, hit('rpBE', 'cC', 'upB') + " && __fl.includes('Wall stagger!')");
