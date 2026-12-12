  // ---- the Dash Charge (spec section 9) and the Streaks' combo limits and resets (sections 16-17)
  add('Dash Charge: a Streak spends it; it is back 180 frames later (a cooldown, not a stock)', () => {
    T.reset(-3.4, 3.4); press('623A'); const after = T.A().res; let k = 0; while (T.A().res < 1 && k < 260) { T.step(1); k++; }
    return { ok: T.log[0] === 'A:streakA' && after === 0 && k >= 160 && k <= 190, info: `res ${after}, back after ${k}f (+ the press)` };
  });
  add('Dash Charge: with none, a Streak is refused ("No dash charge"), and the press is used up', () => {
    T.reset(-3.4, 3.4, { res: 0 }); press('623A'); T.step(20);
    return { ok: !T.log.length && fl('No dash charge'), info: T.log.join() + ' ' + __fl.join('|') };
  });
  add('Dash Charge: it keeps refilling while he is in hitstun (a cooldown, not a stock)', () => {
    T.reset(-0.6, 0.6, { res: 0 }); T.g.aiDo(T.B(), '5B', 'neutral'); until(() => T.A().mode === 'stun' && T.g.hitstop <= 0, 40); T.step(1); const r0 = T.A().resT; T.step(6); const m = T.A().mode, r1 = T.A().resT;
    return { ok: m === 'stun' && r1 > r0 + 0.05, info: `${m}: ${r0.toFixed(3)} -> ${r1.toFixed(3)}` };
  });
  add('Phantom Streak (EX) needs no Dash Charge: 25 Tension, the charge untouched', () => {
    T.reset(-3.4, 3.4, { res: 0, fill: false }); press('623A+C'); T.step(30);
    return { ok: T.log[0] === 'A:phantom' && T.A().res === 0 && Math.round(T.g.battle.tension.A) === 75, info: T.log.join() + ' res ' + T.A().res + ' ten ' + T.g.battle.tension.A };
  });
  add('A Streak turns round as soon as it is through them (its line goes on), so a cancel goes back at them', () => {
    T.reset(-1.2, 0.6); const d0 = T.A().dir; press('623A'); landed(); const k = through(); const x1 = T.A().x; T.step(2); const x2 = T.A().x;
    return { ok: d0 === 1 && T.A().dir === -1 && k < 12 && x2 > x1 && T.A().mv && T.A().mv.id === 'streakA', info: `turned after ${k}f, still sliding ${x1.toFixed(2)} -> ${x2.toFixed(2)}` };
  });
  add('A Streak goes through the rival and ends facing them', () => {
    T.reset(-1.2, 0.6); press('623A'); free(80);
    return { ok: T.A().x > T.B().x && T.A().dir === -1 && hpLost() > 0, info: `x ${T.A().x.toFixed(2)} vs ${T.B().x.toFixed(2)} dir ${T.A().dir} hp-${hpLost()}` };
  });
  add('A blocked Streak can’t be cancelled (cancels on hit only)', () => {
    T.reset(-1.2, 0.6, { dummy: 'guard' }); press('623A'); landed(); press('5A'); T.step(40);
    return { ok: T.log.join() === 'A:streakA' && __fl.includes('Block'), info: T.log.join() + ' ' + __fl.join('|') };
  });
  add('Light normals cancel into a Streak only on hit (5A blocked > 623A: no)', () => {
    T.reset(-0.6, 0.6, { dummy: 'guard' }); press('5A'); landed(); press('623A'); T.step(40); const a = T.log.join();
    T.reset(-0.6, 0.6); press('5A'); landed(); press('623A'); T.step(40); const b = T.log.join();
    // (refused as a cancel, the press falls through to what it can be: 3A reads as 2A, which chains)
    return { ok: !a.includes('streakA') && b === 'A:5A,A:streakA', info: a + ' / ' + b };
  });
  add('Three Streaks a combo: a fourth is refused ("Combo limit")', () => {
    T.reset(-1.2, 0.6); press('623A'); landed(); through(); press('623A+C'); landed(); through(); press('623A+C'); landed(); through(); const n3 = (combo() || {}).ss; press('623A+C'); T.step(40);
    return { ok: n3 === 3 && T.log.filter(x => /streak|phantom/.test(x)).length === 3 && fl('Combo limit'), info: T.log.join() + ' ss ' + n3 + ' ' + __fl.join('|') };
  });
  add('Each Streak after the first scales the rest of the combo (×0.88) and makes them fall faster', () => {
    T.reset(-1.2, 0.6); press('623A'); landed(); const s1 = combo().scale ?? 1, g1 = combo().ssG || 0; through(); press('623A+C'); landed(); const s2 = combo().scale, g2 = combo().ssG;
    return { ok: Math.abs(s2 / s1 - 0.88) < 0.01 && g2 > g1, info: `scale ${s1} -> ${s2}, fall ${g1} -> ${g2}` };
  });
  add('Reset: a counter-hit Streak gives the charge back (once a combo), the diamond flashes', () => {
    T.reset(-1.6, 0.6); T.g.aiDo(T.B(), 'shotC', 'neutral'); T.step(1); press('623A'); landed(); T.step(2);
    return { ok: T.A().res === 1 && fl('Reset') && T.D().train.reset && T.D().train.reset.why === 'Counter hit' && T.A().resFlash > 0, info: T.log.join() + ' res ' + T.A().res + ' ' + __fl.join('|') + ' ' + JSON.stringify(T.D().train.reset) };
  });
  add('Reset: three air normals after a Streak (623B > j.A > j.B > j.C)', () => {
    const r = route(['623B', 'A', 'B', 'C'], [-1.0, 0.6], { res: 1 });
    return { ok: /jA.*jB.*jC/.test(T.log.join()) && fl('Reset') && T.A().res === 1, info: r };
  });
  add('Reset: none when the charge is already full', () => {
    T.reset(-1.6, 0.6); T.A().res = 1; const r = C.dashReset(T.A(), 'test'); return { ok: r === false && T.D().train.reset.full, info: JSON.stringify(T.D().train.reset) };
  });
  add('Reset: two a combo, the third is refused ("Reset limit")', () => {
    T.reset(-0.6, 0.6); press('5A'); landed(); const c = combo(); T.A().res = 0; const a = C.dashReset(T.A(), 'one'); T.A().res = 0; const b = C.dashReset(T.A(), 'two'); T.A().res = 0; const d = C.dashReset(T.A(), 'three');
    return { ok: !!c && a && b && !d && fl('Reset limit') && c.dr === 2, info: `${a} ${b} ${d} dr ${c && c.dr} ` + __fl.join('|') };
  });
  add('Reset limit is three, and Streaks four, in Jade Wings', () => {
    T.reset(-0.6, 0.6); press('214214C'); T.step(40); const F = T.A(); return { ok: C.streakLim(F, 'dr') === 3 && C.streakLim(F, 'ss') === 4, info: C.streakLim(F, 'dr') + ' / ' + C.streakLim(F, 'ss') };
  });
  // ---- cooldowns and Overclock (spec sections 15, 19, 20)
  add('Feather Dart: 20 frames before the next ("Not ready")', () => {
    T.reset(-1.0, 0.6); press('5E'); free(60); until(() => !mine(), 30); press('5E'); T.step(10); const a = T.log.join(), f1 = fl('Not ready'); T.step(30); press('5E'); T.step(10);
    return { ok: a === 'A:dart' && f1 && T.log.join() === 'A:dart,A:dart', info: a + ' -> ' + T.log.join() + ' ' + __fl.join('|') };
  });
  add('Phantom Step: not twice in a row ("Not ready"), then again after its cooldown', () => {
    T.reset(-1.0, 3.0); press('22A'); free(60); press('22A'); T.step(10); const a = T.log.join(), f1 = fl('Not ready'); T.step(30); press('22A'); T.step(10);
    return { ok: a === 'A:phantomStep' && f1 && T.log.join() === 'A:phantomStep,A:phantomStep', info: a + ' -> ' + T.log.join() };
  });
  // the rival's 5B and 2B (7 frames to start) are timed to land in his first frames, before he has stepped out of reach
  add('Phantom Step: high attacks miss him, lows do not', () => {
    const go = b => { T.reset(0, 0.6); T.dir(2); T.step(2); T.dir(5); T.step(2); T.dir(2); T.step(1); T.g.aiDo(T.B(), b, 'neutral'); T.down('A'); T.step(3); T.up('A'); T.dir(5); T.step(40); return hpLostA(); };
    const a = go('5B'), b = go('2B');
    return { ok: a === 0 && b > 0 && T.log.includes('A:phantomStep'), info: `5B ${a} / 2B ${b} ` + T.log.join() };
  });
  add('Overclock: the charge back at once and Still Water’s cooldown halved, for 25 Tension', () => {
    T.reset(-3.4, 3.4, { res: 0, fill: false }); press('214A'); free(80); const cd0 = T.A().cd.refl; press('22A+C'); T.step(4); const cd1 = T.A().cd.refl;
    return { ok: T.log.includes('A:overclock') && T.A().res === 1 && cd1 < cd0 * 0.56 && Math.round(T.g.battle.tension.A) === 75, info: `res ${T.A().res} cd ${cd0 && cd0.toFixed(2)} -> ${cd1 && cd1.toFixed(2)} ten ${T.g.battle.tension.A}` };
  });
  add('Overclock is refused with nothing to give back ("Already full"), no Tension spent', () => {
    T.reset(-3.4, 3.4, { res: 1, fill: false }); press('22A+C'); T.step(20);
    return { ok: !T.log.includes('A:overclock') && fl('Already full') && Math.round(T.g.battle.tension.A) === 100, info: T.log.join() + ' ' + __fl.join('|') };
  });
  add('Spiritual Meditation: the charge and Still Water come back three times faster while he sits', () => {
    T.reset(-3.4, 3.4, { res: 0 }); press('214A'); free(80); const c0 = T.A().cd.refl, r0 = T.A().resT; T.step(6); const n0 = c0 - T.A().cd.refl;
    press('22C', true); T.step(6); const c1 = T.A().cd.refl; T.step(6); const n1 = c1 - T.A().cd.refl; T.up('C'); T.step(40);
    return { ok: T.log.includes('A:meditate') && n1 > n0 * 2.5, info: `cooldown per 6f: ${n0.toFixed(3)} normally, ${n1.toFixed(3)} sitting` };
  });
