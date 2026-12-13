  // ---- the Colossus gauge (spec 10: the Nemesis gauge)
  add('Gauge: his hits fill it by class: light 2, medium 4, heavy 6, a special 5, once a use', () => {
    const r = {};
    for (const [c, id] of [['5A', '5A'], ['5B', '5B'], ['5C', 'cC'], ['623A', 'ascA']]) {
      T.reset(-0.42, 0.42, { cg: 0 }); tr().cg = null; press(c); T.step(50); const g = tr().cg; r[id] = g && g.why === id ? +g.add.toFixed(2) : JSON.stringify(g);
    }
    T.reset(-1.2, 1.2, { cg: 0 }); tr().cg = null; press('236A'); T.step(70); const v = tr().cg; r.volA = v ? v.why + ':' + v.add : 'none';
    return { ok: r['5A'] === 2 && r['5B'] === 4 && r.cC === 6 && r.ascA === 5 && /^volA:5$/.test(r.volA), info: JSON.stringify(r) };
  });
  add('Gauge: 3 a second on its own in Cantor; nothing fills it in the Colossus', () => {
    T.reset(-3.4, 3.4, { cg: 10 }); T.step(60); const a = cg();
    T.reset(-0.45, 0.45, { alt: true, cg: 50 }); tr().cg = null; press('5B'); T.step(40); const g = tr().cg;
    return { ok: Math.abs(a - 13) < 0.1 && !g, info: `Cantor 10 → ${a} in 1 s; Colossus hit: ${JSON.stringify(g)}` };
  });
  add('Gauge: a Shield gives 8', () => {
    T.reset(-0.6, 0.6, { cg: 10 }); tr().cg = null; T.down('D'); T.step(2); bDo('5B'); T.step(20); T.up('D'); T.step(30); const g = tr().cg;
    return { ok: g && g.why === 'shield' && g.add === 8, info: JSON.stringify(g) + ' ' + __fl.join('|') };
  });
  add('Gauge: 22E needs 40 (refused at 39, with the reason), costs 5', () => {
    T.reset(-3.4, 3.4, { cg: 39 }); T.A().cg = 39; press('22E'); T.step(30); const no = !T.A().alt && fl('Gauge 40');
    T.reset(-3.4, 3.4, { cg: 40 }); press('22E'); until(() => T.A().alt, 40); const c = cg(); until(() => !T.A().mv, 60);
    return { ok: no && T.A().alt && c > 34.9 && c < 36, info: `at 39 refused ${no}; at 40 → ${T.A().alt}, gauge ${c} ` + __fl.join('|') };
  });
  add('Gauge: it drains 10 a second in the Colossus', () => {
    T.reset(-3.4, 3.4, { alt: true, cg: 80 }); T.step(60); const a = cg(); T.step(60); const b = cg();
    return { ok: Math.abs(a - 70) < 0.2 && Math.abs(b - 60) < 0.2, info: `80 → ${a} → ${b}` };
  });
  add('Manual return (22E in the Colossus): back to Cantor, the gauge kept, 1 s before another change (Not ready)', () => {
    T.reset(-3.4, 3.4, { alt: true, cg: 70 }); press('22E'); until(() => !T.A().alt, 40); const c = cg(); free(30);
    press('22E'); T.step(6); const no = !T.A().alt && fl('Not ready'); T.step(60); press('22E'); until(() => T.A().alt, 40);
    return { ok: Math.abs(c - 70) < 3 && no && T.A().alt && tr().form.why === 'manual', info: `kept ${c}; locked ${no}; then ${T.A().alt} ` + __fl.join('|') };
  });
  add('Forced return: at zero the Colossus ends once he is free (Form spent), with a short recovery', () => {
    T.reset(-3.4, 3.4, { alt: true, cg: 3 }); T.step(15); const a = T.A().alt; T.step(10); const b = T.A().alt, m = T.A().mv && T.A().mv.kind;
    return { ok: a && !b && fl('Form spent') && m === 'land' && tr().form.why === 'empty', info: `${a} → ${b}, then ${m} ` + __fl.join('|') };
  });
  add('Forced return waits for the move under way: the gauge runs out in 4C, the hit still lands, then he changes back', () => {
    T.reset(-0.6, 0.6, { alt: true, cg: 1.2 }); press('4C'); let mid = null; for (let k = 0; k < 120; k++) { T.step(1); if (T.A().cg <= 0 && T.A().mv && T.A().mv.id === 'c4C' && mid == null) mid = T.A().alt; }
    return { ok: mid === true && __hl.some(h => h.startsWith('c4C')) && !T.A().alt && fl('Form spent'), info: `in the move at zero: Colossus ${mid}; [${__hl.join('>')}] now ${T.A().alt ? 'Colossus' : 'Cantor'} ` + __fl.join('|') };
  });
  add('Spent: no new Colossus special while the gauge is empty (a 5B on hit won’t cancel into Smite)', () => {
    T.reset(-0.5, 0.5, { alt: true, cg: 1 }); press('5B'); T.step(4); const out = T.A().cgOut; landed(); press('236A'); T.step(30);
    return { ok: out && T.log.includes('A:c5B') && !T.log.includes('A:smite1') && !T.A().alt, info: T.log.join() + ' ' + __fl.join('|') };
  });

  // ---- the armour (spec 11)
  add('Armour: 12% of his health (132) on entering the Colossus, spent before his health, gone on the way back', () => {
    T.reset(-0.6, 0.6, { cg: 60 }); press('22E'); until(() => T.A().alt && !T.A().mv, 60); const sh = T.A().u.shield; bDo('5B'); T.step(40); const sh2 = T.A().u.shield, hp = T.A().u.hp;
    press('22E'); until(() => !T.A().alt, 40);
    return { ok: sh === 132 && sh2 < 132 && hp === T.A().u.max && T.A().u.shield === 0, info: `armour ${sh} → ${sh2} (health ${hp}/${T.A().u.max}), back: ${T.A().u.shield}` };
  });
  add('Armour: not hit armour: a hit still puts him in hitstun', () => {
    T.reset(-0.6, 0.6, { alt: true, cg: 100 }); T.A().u.shield = 132; bDo('5B'); let stun = false; for (let k = 0; k < 30; k++) { T.step(1); if (T.A().mode === 'stun') stun = true; }
    return { ok: stun && T.A().u.shield < 132, info: `stunned ${stun}, armour ${T.A().u.shield}` };
  });
  add('Armour can’t be farmed: straight back in gets only what was left; full again after 5 s in Cantor or 30 new gauge', () => {
    T.reset(-0.6, 0.6, { cg: 90 }); press('22E'); until(() => T.A().alt && !T.A().mv, 60); bDo('5B'); T.step(40); const left = T.A().u.shield;
    press('22E'); until(() => !T.A().alt, 40); T.step(62); press('22E'); until(() => T.A().alt && !T.A().mv, 60); const again = T.A().u.shield;
    press('22E'); until(() => !T.A().alt, 40); T.A().cg = 60; T.step(301); const ok5 = T.A().armorOk; press('22E'); until(() => T.A().alt && !T.A().mv, 60); const full = T.A().u.shield;
    T.reset(-3.4, 3.4, { cg: 50, armorOk: false }); X.cgGain(T.A(), 29); const a29 = T.A().armorOk; X.cgGain(T.A(), 1.5); const a30 = T.A().armorOk;
    return { ok: left < 132 && again === left && ok5 && full === 132 && !a29 && a30, info: `left ${left}, straight back ${again}; after 5 s ${ok5} → ${full}; 29 gauge ${a29}, 30 ${a30}` };
  });
  add('Armour after a forced return: none banked (the next change waits for the cycle)', () => {
    T.reset(-3.4, 3.4, { alt: true, cg: 2 }); T.A().u.shield = 100; T.A().armorOk = false; T.step(30); const b = T.A().armBank;
    T.A().cg = 60; T.step(62); press('22E'); until(() => T.A().alt && !T.A().mv, 60);
    return { ok: !b && T.A().u.shield === 0, info: `banked ${b}, armour now ${T.A().u.shield}` };
  });

  // ---- movement (spec 12-13)
  add('Movement: Cantor walks 3.1 m/s, double jumps and air dashes; the Colossus walks 3.5 m/s, no double jump, no air dash', () => {
    const r = {};
    for (const [k, o] of [['cantor', {}], ['colossus', { alt: true, cg: 100 }]]) {
      T.reset(-3.0, 3.4, o); const A = T.A(), x0 = A.x; T.dir(6); T.step(30); T.dir(5); const w = (A.x - x0) / 0.5; T.step(20);
      T.dir(8); let n = 0; while (A.y < 0.3 && n < 20) { T.step(1); n++; } T.dir(5); T.step(4); const j0 = A.jumps; T.dir(8); T.step(4); T.dir(5); const dj = j0 > 0 && A.jumps === j0 - 1;
      T.step(60); T.dir(8); n = 0; while (A.y < 0.6 && n < 25) { T.step(1); n++; } T.dir(5); T.step(2); const a0 = A.adash; T.dir(6); T.step(1); T.dir(5); T.step(1); T.dir(6); T.step(4); T.dir(5); const ad = a0 > 0 && A.adash === a0 - 1;
      T.step(80); r[k] = { walk: +w.toFixed(2), dj, ad, jumps: A.mvk.jumps, airdash: A.mvk.airdash };
    }
    return { ok: Math.abs(r.cantor.walk - 3.13) < 0.15 && Math.abs(r.colossus.walk - 3.46) < 0.15 && r.cantor.dj && r.cantor.ad && !r.colossus.dj && !r.colossus.ad, info: JSON.stringify(r) };
  });
  add('Movement: the Colossus is bigger (a wider body, a taller one) and his gait is a stomp', () => {
    T.reset(-3.4, 3.4); const a = { hw: T.A().hw, hh: T.A().hh, gait: T.A().mvk.gait }; X.altSet(T.A(), true, 'round'); const b = { hw: T.A().hw, hh: T.A().hh, gait: T.A().mvk.gait, heavy: T.A().mvk.heavy };
    return { ok: b.hw > a.hw * 1.3 && b.hh > a.hh * 1.2 && a.gait === 'walk' && b.gait === 'stomp', info: JSON.stringify([a, b]) };
  });
  add('Movement: changing form in the air keeps the right number of air actions (no double jump left in the Colossus)', () => {
    T.reset(-3.0, 3.4, { cg: 60 }); const A = T.A(); T.dir(8); let n = 0; while (A.y < 0.3 && n < 20) { T.step(1); n++; } T.dir(5); X.altSet(A, true, 'manual'); const j = A.jumps, ad = A.adash; T.step(80);
    return { ok: j === 0 && ad === 0, info: `jumps ${j}, air dash ${ad}` };
  });
  add('Collision: changing form against a rival in the corner doesn’t push them through the wall or overlap them', () => {
    T.reset(-6.2, -7.0, { cg: 60 }); T.step(10); const A = T.A(), B = T.B(); const before = { A: +A.x.toFixed(2), B: +B.x.toFixed(2) };
    press('22E'); until(() => A.alt && !A.mv, 60); T.step(10); const after = { A: +A.x.toFixed(2), B: +B.x.toFixed(2) }; const gap = A.x - B.x;
    return { ok: A.alt && B.x >= -T.g.circ.STAGE_X - 1e-6 && gap > 0 && gap >= (A.hw + B.hw) * 0.9, info: JSON.stringify({ before, after, gap: +gap.toFixed(2), need: +(A.hw + B.hw).toFixed(2) }) };
  });

  // ---- transform cancels (spec 27)
  add('Transform cancel: Cantor c.C on hit > 22E: the Colossus, the rival held in hitstun, once a combo', () => {
    T.reset(-0.42, 0.42, { cg: 60 }); press('5C'); landed(); press('22E'); let held = true; for (let k = 0; k < 30; k++) { T.step(1); if (T.A().mv && T.A().mv.id === 'xform' && !['stun', 'air', 'tumble', 'launch'].includes(T.B().mode) && T.B().mode !== 'lift') held = held && T.B().mode !== 'idle'; }
    const tc = tr().tc;
    return { ok: T.A().alt && tc && tc.from === 'cC' && tc.toAlt && held && fl('Transform cancel'), info: `${T.log.join()} tc ${JSON.stringify(tc)} held ${held} B ${T.B().mode} ` + __fl.join('|') };
  });
  add('Transform cancel: Colossus 5B on hit > 22E back to Cantor', () => {
    T.reset(-0.55, 0.55, { alt: true, cg: 70 }); press('5B'); landed(); press('22E'); until(() => !T.A().alt, 40); const tc = tr().tc;
    return { ok: !T.A().alt && tc && tc.from === 'c5B' && !tc.toAlt, info: T.log.join() + ' ' + JSON.stringify(tc) };
  });
  add('Transform cancel: one a combo (a second is refused: Combo limit)', () => {
    T.reset(-0.42, 0.42, { cg: 90 }); press('5C'); landed(); press('22E'); until(() => T.A().alt && !T.A().mv, 40); T.step(6); press('5B'); landed(); press('22E'); T.step(10);
    return { ok: T.A().alt && T.log.filter(s => s === 'A:xform').length === 1 && fl('Combo limit'), info: T.log.join() + ' ' + __fl.join('|') };
  });
  add('Transform cancel: a move marked “on hit” won’t cancel on block (2C blocked, 22E waits until he is free)', () => {
    T.reset(-0.45, 0.45, { cg: 60, dummy: 'guard' }); press('2C'); T.step(13); press('22E'); T.step(4); const during = T.A().mv && T.A().mv.id;
    return { ok: during === '2C' && !tr().tc, info: `${T.log.join()} during ${during} tc ${JSON.stringify(tr().tc)} ` + __fl.join('|') };
  });
  add('Transform cancel: not out of a move that doesn’t allow it (5A: the 22E waits and comes out once he is free)', () => {
    T.reset(-0.4, 0.4, { cg: 60 }); press('5A'); landed(); press('22E'); T.step(3); const during = T.A().mv && T.A().mv.id; T.step(30); const tc = tr().tc;
    return { ok: !tc && T.A().alt, info: T.log.join() + ' ' + JSON.stringify(tc) };
  });
  add('Transform cancel: still needs 40 gauge', () => {
    T.reset(-0.42, 0.42, { cg: 30 }); T.A().cg = 30; press('5C'); landed(); press('22E'); T.step(8);
    return { ok: !T.A().alt && !tr().tc && fl('Gauge 40'), info: T.log.join() + ' ' + __fl.join('|') };
  });
  add('Transform cancel route: c.C > 22E > Colossus 5B > Smite > Smite connects as one combo', () => {
    const info = route(['C', '252E!', 'w4', 'B', 'E', 'E'], [-0.42, 0.42], { cg: 60 });
    return { ok: T.maxN >= 4 && __hl.some(h => h.startsWith('smite2')), info };
  });

  // ---- Perpetual Dominion (spec 30)
  add('Perpetual Dominion from Cantor: the gauge full and he becomes the Colossus (with the armour he is owed)', () => {
    T.reset(-3.4, 3.4, { cg: 20 }); press('214214B'); until(() => !T.A().mv, 60);
    return { ok: T.A().alt && cg() >= 97 && T.A().u.shield === 132 && tr().form.why === 'super', info: `alt ${T.A().alt} gauge ${cg()} armour ${T.A().u.shield}` };
  });
  add('Perpetual Dominion in the Colossus: 45 more, half the drain for 5 s, Smite 20% stronger, not again while it lasts', () => {
    T.reset(-3.4, 3.4, { alt: true, cg: 30 }); press('214214B', true); let pre = cg(); for (let k = 0; k < 40 && !tr().dom; k++) { pre = cg(); T.step(1); } const got = tr().dom.cg - pre; T.up('B'); until(() => !T.A().mv, 60); const c0 = cg(), d = Math.round(T.A().domT * 60); T.step(60); const c1 = cg();
    press('214214B'); T.step(6); const again = T.log.filter(s => s === 'A:dom').length;
    const dm = []; for (const dom of [0, 1]) { T.reset(-0.7, 0.7, { alt: true, cg: 100 }); if (dom) T.A().domT = 5; press('5E'); T.step(40); dm.push(hpLost()); }
    return { ok: Math.abs(got - 45) < 0.5 && d > 270 && Math.abs((c0 - c1) - 5) < 0.3 && again === 1 && Math.abs(dm[1] / dm[0] - 1.2) < 0.06, info: `+${got.toFixed(1)} gauge (${c0}), Dominion ${d}f, drain in 1 s ${(c0 - c1).toFixed(1)}; again ${again}; Smite ${dm.join(' → ')}` };
  });
