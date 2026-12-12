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
  // as written the spec's j.6C wall-bounces, but its own j.6C entry (section 13) gives the wall bounce on a counter hit only:
  // without it the 623A still catches them, one hit short of the route (halcyon.md, "Combo routes")
  CR('corner (j.6C wall-bounces on a counter hit only): j.C > 5B > c.C > 214C > red RC > 2C > j.B > j.C > j.6C > 623A', ['j9', 'f2.0', 'C', 'B', 'C', '214C', 'RC', '2C', 'j9', 'B', 'C', '6C', 'fa', '623A'], 8, [5.0, 6.4], null, hit('crescent', 'j6C', 'jStreakA'));
  CR('EX (near the corner, point blank): 5A > 5B > c.C > 41236A+C > wall bounce > 2C > j.B > j.C > j.2C', ['A', 'B', 'C', '41236A+C', 'r', '2C', 'j9', 'B', 'C', '2C'], 8, [3.0, 3.9], null, has('wheel', 'j2C'));
  CR('metered: 5B > c.C > 623A > 236236B', ['B', 'C', '623A', 'thr', '236236B'], 4, null, null, has('streakA', 'execution'));
  CR('projectile super: 2A > 2B > 5B > 236B > 236236A', ['2A', '2B', 'B', '236B', '236236A'], 6, null, null, has('fan', 'stars'));
  // section 29: earned resets
  CR('reset 01: 5B > c.C > 623B > j.A > j.B > j.C > DR > j.623A > j.B > j.C > air throw', ['B', 'C', '623B', 'ge', 'A', 'B', 'C', '623A', 'B', 'C', 'B+C'], 9, null, null, has('streakB', 'jStreakA', 'airThrow') + DR);
  CR('reset 02: CH 623A > DR > c.C > 2C > jc > j.A > j.B > j.C > j.623B > j.B > j.2C', ['B:shotC', '623A', 'thr', 'C', '2C', 'j9', 'A', 'B', 'C', '623B', 'ge', 'B', '2C'], 8, [-1.6, 0.6], null, has('streakA', 'cC', 'jStreakB') + DR);
  add('combo reset 03: perfect reflect > the shot connects > DR > 623A > c.C > 2C > aerial', () => {
    const t = reflTimes(-1.6, 1.6); T.reset(-1.6, 1.6, { res: 0 }); bShot(); T.step(t.p); press('214A'); until(() => fl('Perfect!'), 60); until(() => !T.A().mv, 60);
    const r0 = T.reset; T.reset = () => { T.log = []; __hl.length = 0; T.maxN = 0; }; let info; try { T.B().x = T.B().x; info = route(['run6', '623A', 'thr', 'C', '2C', 'j9', 'B', 'C'], [T.A().x, T.B().x]); } finally { T.reset = r0; }
    return { ok: __fl.some(x => x.includes('Reset')) && T.maxN >= 5, info: 'perfect at ' + t.p + ' ' + info };
  });
  CR('reset 04: 236B > 623A > 2C > j.A > j.B > j.C > DR > j.623C > ground bounce > 5B > 214C', ['236B', '623A', 'thr', '2C', 'j9', 'A', 'B', 'C', '623C', 'wl', 'B', '214C'], 8, [-1.6, 0.6], null, has('streakA', 'jStreakC', 'crescent') + DR);
  // connects to the red RC after the reset Streak; then 3C > 623B has lifted them 1.4 m above him, out of j.B's reach,
  // and the j.6C wall bounce needs a counter hit (section 13): the rest is recorded in halcyon.md, not checked here
  CR('reset 05 (corner), to the red RC: j.C > 5B > c.C > 3C > 623B > j.A > j.B > j.C > DR > j.623A > red RC',
    ['j9', 'f2.0', 'C', 'B', 'C', '3C', '623B', 'ge', 'A', 'B', 'C', '623A', 'RC'], 8, [4.6, 6.0], null, hit('3C', 'streakB', 'jC', 'jStreakA') + DR + " && __fl.some(t => t.includes('Red Roman'))");
  // section 30: Jade Wings
  CR('Jade Wings basic: 5A > 5B > 5C > 623A > w5B > w2C', ['A', 'B', 'C', '623A', 'thr', 'bf1.4', 'B', '2C'], 6, null, null, has('w5C', 'streakA', 'w5B', 'w2C'), 'wroute');
  CR('Jade Wings aerial: 2B > 2C > jc > j.B > j.C > j.623B > j.B > j.C > Kingfisher Plunge', ['2B', '2C', 'j9', 'B', 'C', '623B', 'ge', 'B', 'C', '2C'], 8, null, null, has('w2B', 'w2C', 'jStreakB', 'wj2C'), 'wroute');
  CR('Jade Wings reset: 5B > 5C > 623B > j.A > j.B > j.C > DR > j.623C > ground bounce > 5B > 6C', ['B', 'C', '623B', 'ge', 'A', 'B', 'C', '623C', 'wl', 'B', '6C'], 8, null, null, has('w5C', 'streakB', 'jStreakC', 'w6C') + DR, 'wroute');
  CR('Jade Wings finisher: 5A > 5B > 5C > 623A > The Last Plunge', ['A', 'B', 'C', '623A', 'thr', '236236C'], 5, null, null, has('w5C', 'streakA', 'lastPlunge') + " && !T.A().form", 'wroute');
