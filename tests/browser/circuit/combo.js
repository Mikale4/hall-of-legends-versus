  // ---- the specification's combo routes (sections 28-30), pressed as a player would: each part once the one before has
  // touched (cancels buffered in), 'thr' waits until a Streak has gone through them and turned round, 'j9' a jump
  // cancel, 'dj' a double jump, 'RC' a Roman Cancel, 'B:id' the rival does that move (a counter-hit set-up).
  // The spec asks for each to be verified in the engine; docs/characters/halcyon.md ("Combo routes") gives the results.
  await p.evaluate(() => {
    // Jade Wings already on: the install from neutral, then the route (positions kept)
    window.wroute = (parts, x = [-0.6, 0.6], o = {}) => { T.reset(x[0], x[1], o); press('214214C'); until(() => T.A().form && !T.A().mv, 120); T.A().x = x[0]; T.B().x = x[1]; T.step(4); const r0 = T.reset; T.reset = () => { T.log = []; window.__fl.length = 0; window.__hl.length = 0; T.maxN = 0; }; try { return route(parts, x, o); } finally { T.reset = r0; } };
  });
  const CR = (name, parts, need, x, o, extra, fn = 'route') => add('combo ' + name, new Function(`const info = ${fn}(${JSON.stringify(parts)}, ${JSON.stringify(x || [-0.6, 0.6])}, ${JSON.stringify(o || {})}); if (T.A().mv && T.A().mv.sc) sceneRun(900); return { ok: T.maxN >= ${need} ${extra || ''}, info: info + ' charge ' + T.A().res };`));
  const has = (...ids) => '&& ' + ids.map(i => `T.log.includes('A:${i}')`).join(' && ');
  const hit = (...ids) => '&& ' + ids.map(i => `__hl.some(h => h.startsWith('${i}#'))`).join(' && ');
  const DR = "&& __fl.some(t => t.includes('Reset'))";
  // section 28
  CR('basic light confirm: 5A > 5A > 5B > 214C', ['A', 'A', 'B', '214C'], 4, null, null, has('crescent'));
  CR('basic low confirm: 2A > 2B > 2E', ['2A', '2B', '2E'], 3, null, null, has('sweep'));
  CR('basic launcher (point blank): 5A > 5B > c.C > 2C', ['A', 'B', 'C', '2C'], 4, [-0.45, 0.45], null, has('cC', '2C'));
  CR('basic aerial: 2C > jc > j.A > j.B > j.C > air throw', ['2C', 'j9', 'A', 'B', 'C', 'B+C'], 5, [-0.5, 0.5], null, has('2C', 'jA', 'jB', 'jC', 'airThrow'));
  CR('extended aerial: 5B > c.C > 2C > jc > j.A > j.B > j.C > dj > j.B > j.C > j.2C', ['B', 'C', '2C', 'j9', 'A', 'B', 'C', 'fa', 'dj', 'B', 'C', '2C'], 9, [-0.5, 0.5], null, has('cC', '2C', 'j2C'));
  CR('projectile confirm: 236B > 623A > c.C > 214C', ['236B', '623A', 'thr', 'C', '214C'], 4, [-1.6, 0.6], null, has('fan', 'streakA', 'cC', 'crescent'));
  CR('ground-to-air Streak (point blank): 5A > 5B > c.C > 623B > j.A > j.B > j.C > air throw', ['A', 'B', 'C', '623B', 'ge', 'A', 'B', 'C', 'B+C'], 7, [-0.45, 0.45], null, has('streakB', 'jC', 'airThrow'));
  CR('dive kick confirm: j.2B > 2A > 5B > c.C > 214C', ['j9', 'w8', '2B', 'wl', '2A', 'B', 'C', '214C'], 5, [-1.6, 0.6], null, has('j2B', 'crescent'));
  CR('counter-hit conversion: CH 6C > 623A > 5B > 2C > aerial', ['B:5C', '6C', '623A', 'thr', 'B', '2C', 'j9', 'B', 'C'], 6, [-1.0, 0.6], null, has('6C', 'streakA', '2C', 'jC'));
  // the rival in the corner (the jump-in lands in front of them); j.6C in a combo with them near the wall bounces them
  // off it (section 13's "qualifying" hit, and this route): halcyon.md, "Combo routes"
  CR('corner: j.C > 5B > c.C > 214C > red RC > 2C > j.B > j.C > j.6C > wall bounce > 623A', ['j9', 'f1.2', 'C', 'wl', 'B', 'C', '214C', 'RC', '2C', 'j9', 'B', 'C', '6C', 'fa', '623A'], 10, [3.8, 6.6], null, hit('jC', '5B', 'crescent', '2C', 'j6C', 'jStreakA') + " && __fl.includes('Red Roman Cancel') && __fl.includes('Wall bounce!')");
  CR('EX (near the corner, point blank): 5A > 5B > c.C > 41236A+C > wall bounce > 2C > j.B > j.C > j.2C', ['A', 'B', 'C', '41236A+C', 'r', '2C', 'j9', 'B', 'C', '2C'], 8, [3.0, 3.9], null, has('wheel', 'j2C'));
  CR('metered: 5B > c.C > 623A > 236236B', ['B', 'C', '623A', 'thr', '236236B'], 4, null, null, has('streakA', 'execution'));
  CR('projectile super: 2A > 2B > 5B > 236B > 236236A', ['2A', '2B', 'B', '236B', '236236A'], 6, null, null, has('fan', 'stars'));
  // section 29: earned resets
  // (the reset Streak connects as its dash starts: three frames of it carry him in before the j.B, or the air throw
  // closes 1.2 m short)
  CR('reset 01: 5B > c.C > 623B > j.A > j.B > j.C > DR > j.623A > j.B > j.C > air throw', ['B', 'C', '623B', 'ge', 'A', 'B', 'C', '623A', 'w3', 'B', 'C', 'B+C'], 10, null, null, hit('streakB', 'jStreakA', 'jB', 'jC') + DR + " && __fl.includes('Throw')");
  CR('reset 02: CH 623A > DR > c.C > 2C > jc > j.A > j.B > j.C > j.623B > j.B > j.2C', ['B:shotC', '623A', 'thr', 'C', '2C', 'j9', 'A', 'B', 'C', '623B', 'ge', 'B', '2C'], 8, [-1.6, 0.6], null, has('streakA', 'cC', 'jStreakB') + DR);
  add('combo reset 03: perfect reflect > the shot connects > DR > 623A > c.C > 2C > aerial', () => {
    const t = reflTimes(-1.6, 1.6); T.reset(-1.6, 1.6, { res: 0 }); bShot(); T.step(t.p); press('214A'); until(() => fl('Perfect!'), 60); until(() => !T.A().mv, 60);
    const r0 = T.reset; T.reset = () => { T.log = []; __hl.length = 0; T.maxN = 0; }; let info; try { T.B().x = T.B().x; info = route(['run6', '623A', 'thr', 'C', '2C', 'j9', 'B', 'C'], [T.A().x, T.B().x]); } finally { T.reset = r0; }
    return { ok: __fl.some(x => x.includes('Reset')) && T.maxN >= 5, info: 'perfect at ' + t.p + ' ' + info };
  });
  CR('reset 04: 236B > 623A > 2C > j.A > j.B > j.C > DR > j.623C > ground bounce > 5B > 214C', ['236B', '623A', 'thr', '2C', 'j9', 'A', 'B', 'C', '623C', 'wl', 'B', '214C'], 8, [-1.6, 0.6], null, has('streakA', 'jStreakC', 'crescent') + DR);
  // the rival in the corner; 3C > 623B lifts them 1.2 m above him, so the double jump (left after the rising Streak) takes
  // him back up to them after the red RC; the wall-filling j.6C still bounces them; the EX Streak from the floor as they
  // come down, and the super once it has turned round. 125 Tension in all: with the training refill
  CR('reset 05 (corner), in full: j.C > 5B > c.C > 3C > 623B > j.A > j.B > j.C > DR > j.623A > red RC > j.B > j.6C > wall bounce > EX Streak > Phantom Execution',
    ['j9', 'f1.2', 'C', 'wl', 'B', 'C', '3C', '623B', 'ge', 'A', 'B', 'C', '623A', 'RC', 'w4', 'dj', 'B', '6C', 'fa', 'wl', '623A+C', 'thr', '236236B'], 14, [3.8, 6.6], null,
    hit('3C', 'streakB', 'jC', 'jStreakA', 'j6C', 'phantom', 'execution') + DR + " && __fl.includes('Red Roman Cancel') && __fl.includes('Wall bounce!')");
  // without the refill: 100 at the start, the hits before the RC land on a full bar, 50 after it, 36 after the EX Streak:
  // the super is refused (the spec: no route that needs more meter than he can have or build)
  CR('reset 05 without the refill: 125 Tension against 100 and what the combo builds, the super is refused',
    ['j9', 'f1.2', 'C', 'wl', 'B', 'C', '3C', '623B', 'ge', 'A', 'B', 'C', '623A', 'RC', 'w4', 'dj', 'B', '6C', 'fa', 'wl', '623A+C', 'thr', '236236B'], 12, [3.8, 6.6], { fill: false },
    hit('j6C', 'phantom') + " && !__hl.some(h => h.startsWith('execution')) && T.g.battle.tension.A < 50");
  // section 30: Jade Wings
  CR('Jade Wings basic: 5A > 5B > 5C > 623A > w5B > w2C', ['A', 'B', 'C', '623A', 'thr', 'bf1.4', 'B', '2C'], 6, null, null, has('w5C', 'streakA', 'w5B', 'w2C'), 'wroute');
  CR('Jade Wings aerial: 2B > 2C > jc > j.B > j.C > j.623B > j.B > j.C > Kingfisher Plunge', ['2B', '2C', 'j9', 'B', 'C', '623B', 'ge', 'B', 'C', '2C'], 8, null, null, has('w2B', 'w2C', 'jStreakB', 'wj2C'), 'wroute');
  CR('Jade Wings reset: 5B > 5C > 623B > j.A > j.B > j.C > DR > j.623C > ground bounce > 5B > 6C', ['B', 'C', '623B', 'ge', 'A', 'B', 'C', '623C', 'wl', 'B', '6C'], 8, null, null, has('w5C', 'streakB', 'jStreakC', 'w6C') + DR, 'wroute');
  CR('Jade Wings finisher: 5A > 5B > 5C > 623A > The Last Plunge', ['A', 'B', 'C', '623A', 'thr', '236236C'], 5, null, null, has('w5C', 'streakA', 'lastPlunge') + " && !T.A().form", 'wroute');
  // ---- the corner (fixes after he shipped): j.6C's wall bounce, the wall that fills on a hit, a dash cancel with no air dash
  await p.evaluate(() => { window.CORNER = ['j9', 'f1.2', 'C', 'wl', 'B', 'C', '2C', 'j9', 'B', 'C']; });
  add('j.6C in a combo, the rival near the wall: it bounces them off it', () => {
    route(CORNER, [3.8, 6.6], { open: true }); press('6C'); until(() => fl('Wall bounce'), 50);
    return { ok: T.log.includes('A:j6C') && fl('Wall bounce!'), info: T.log.join() + ' ' + __fl.join('|') };
  });
  add('j.6C as the first hit, in the corner: no bounce (not in a combo); mid-screen in a combo: it knocks them away', () => {
    T.reset(5.0, 6.6); press('j.6C'); until(() => T.A().mv && T.A().mv.hit, 40); T.step(50); const raw = fl('Wall bounce'), rawHl = __hl.join('>'), rawHit = /^j6C/.test(rawHl);
    route(['B', 'C', '2C', 'j9', 'B', 'C'], [-0.6, 0.6], { open: true }); press('6C'); T.step(40); const mid = fl('Wall bounce'), midHit = __hl.some(h => h.startsWith('j6C'));
    return { ok: rawHit && !raw && midHit && !mid, info: `raw: ${rawHl} bounce ${raw}; mid-screen: ${__hl.join('>')} bounce ${mid}` };
  });
  add('The wall: the hit that fills its gauge still bounces them off it; the next wall bounce breaks it', () => {
    route(CORNER, [3.8, 6.6], { open: true }); T.D().wallG[1] = 90; press('6C'); until(() => fl('Wall bounce'), 50); const g = T.D().wallG[1], bounced = fl('Wall bounce!') && !fl('Positive Bonus');
    route(CORNER, [3.8, 6.6], { open: true }); T.D().wallG[1] = 100; press('6C'); until(() => fl('Positive Bonus'), 50);
    return { ok: g >= 100 && bounced && fl('Positive Bonus'), info: `filled to ${g}: ${bounced ? 'bounced' : 'no bounce'}; full before: ` + __fl.join('|') };
  });
  add('A dash cancel he can’t make (no air dash left) leaves the move as it was', () => {
    route(['B', 'C', '2C', 'j9'], [-0.6, 0.6], { open: true }); T.A().adash = 0; press('B'); until(() => T.A().mv && T.A().mv.hit, 30);
    const m0 = T.A().mv; T.dir(6); T.step(1); T.dir(5); T.step(1); T.dir(6); T.step(2); T.dir(5); T.step(2); const m1 = T.A().mv, mode = T.A().mode; T.step(60);
    return { ok: m0 && m1 === m0 && mode === 'atk', info: `${m0 && m0.id} -> ${mode} ${m1 && m1.id}` };
  });
  add('Air acceleration above average: his air control eases in faster than the moderate default', () => {
    const run = k => { T.reset(-3, 3); T.A().mvk.airDrift = k; T.dir(8); T.step(6); T.dir(6); T.step(8); const v = T.A().vx; T.dir(5); return v; };
    const a = run(3), b = run(4); T.A().mvk.airDrift = T.A().u.d.move.airDrift;
    return { ok: T.A().mvk.airDrift === 4 && b > a + 0.2, info: `airDrift ${T.A().mvk.airDrift}; vx after 8 frames held: ${a.toFixed(2)} (3) vs ${b.toFixed(2)} (4)` };
  });
