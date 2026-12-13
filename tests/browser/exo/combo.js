  // ---- the specification's combo routes (sections 36-39), pressed as a player would: each part once the one before
  // has touched (cancels buffered in). Parts as in head.js; '252E!' is the transformation (22E) pressed without
  // waiting for a hit, 'CH' parts start with the move ('6A!'), then the dummy starts its far kick ('B:f5C') so the
  // hit is a counter hit. docs/characters/exodus.md ("Combo routes") gives the results.
  const CR = (name, parts, need, x, o, extra) => add('combo ' + name, new Function(`const info = route(${JSON.stringify(parts)}, ${JSON.stringify(x || [-0.6, 0.6])}, ${JSON.stringify(o || {})}); if (T.A().mv && T.A().mv.sc) sceneRun(900); return { ok: T.maxN >= ${need} ${extra || ''}, info };`));
  const has = (...ids) => '&& ' + ids.map(i => `T.log.includes('A:${i}')`).join(' && ');
  const hit = (...ids) => '&& ' + ids.map(i => `__hl.some(h => h.startsWith('${i}#'))`).join(' && ');
  const COL = { alt: true, cg: 100 };
  // section 36: the Cantor
  CR('Cantor light: 5A > 5A > 5B > 236A', ['A', 'A', 'B', 'P:236A'], 4, null, null, hit('volA'));
  CR('Cantor low: 2A > 2B > 2E', ['2A', '2B', '2E'], 3, null, null, hit('sweep'));
  CR('Cantor projectile: 5B > f.C > 236B', ['B', 'C', '236B'], 3, [-1.1, 1.1], null, hit('fC', 'volB'));
  CR('Cantor launcher: 5A > 5B > c.C > 2C', ['A', 'B', 'C', '2C'], 4, [-0.45, 0.45], null, hit('cC', '2C'));
  CR('Cantor aerial: 2C > jc > j.A > j.B > j.C > air throw', ['2C', 'j9', 'A', 'B', 'C', 'B+C'], 4, [-0.5, 0.5], null, hit('2C', 'jC') + has('airThrow') + " && __fl.includes('Throw')");
  CR('Cantor extended aerial: 5B > c.C > 3C > jc > j.A > j.B > j.C > dj > j.B > j.C > j.2C', ['B', 'C', '3C', 'j9', 'A', 'B', 'C', 'dj', 'B', 'C', '2C'], 9, null, null, hit('3C', 'j2C'));
  CR('Cantor vortex setup: 2A > 2B > 2E > 22B > 214B', ['2A', '2B', '2E', '252B', 'wl', '214B'], 3, null, null, hit('sweep') + has('mandB', 'barB'));
  CR('Cantor anti-air: CH 6A > 623B > jc > j.B > j.C > air throw', ['6A!', 'w2', 'B:c5C', 'L', '623B', 'j9', 'B', 'C', 'B+C'], 4, [-0.6, 0.6], null, hit('6A', 'ascB', 'jC') + has('airThrow') + " && __fl.includes('Throw') && __fl.some(t => /COUNTER/i.test(t))");
  // After the EX volley the rival is past close range, so the C after the dash comes out as far C (spec: c.C).
  CR('Cantor projectile extension: 5B > f.C > 236A+C > dash > C > 2C > aerial', ['B', 'C', '236A+C', 'rb', 'run8', 'C', '2C', 'j9', 'A', 'B', 'C'], 12, [-0.65, 0.65], null, hit('fC', 'volEX', '2C', 'jC'));
  CR('Cantor super: 5A > 5B > c.C > 236B > 236236A', ['A', 'B', 'C', '236B', '236236A'], 5, [-0.45, 0.45], null, hit('cC', 'volB', 'horizon'));
  // section 37: the Colossus
  CR('Colossus light: 5A > 5B > E > E', ['A', 'B', 'E', 'E'], 4, [-0.7, 0.7], COL, hit('smite2'));
  CR('Colossus low: 2A > 2B > 2E', ['2A', '2B', 'P:2E'], 3, [-0.7, 0.7], COL, hit('c2E'));
  CR('Colossus Smite: 5B > c.C > E > E > E > E', ['B', 'C', 'E', 'E', 'E', 'E'], 6, [-0.7, 0.7], COL, hit('smite4'));
  CR('Colossus heavy punch: c.C > 236B > 236C', ['C', '236B', '236C'], 3, [-0.7, 0.7], COL, hit('smiteB', 'smiteC'));
  CR('Colossus launcher: 5A > 5B > 2C > jc > j.A > j.B > j.C > air throw', ['A', 'B', '2C', 'j9', 'A', 'B', 'C', 'B+C'], 6, [-0.7, 0.7], COL, hit('c2C', 'cjC') + has('cAirThrow') + " && __fl.includes('Throw')");
  CR('Colossus ground bounce: CH 4C > 3C > 623B > j.C', ['4C!', 'w12', 'B:f5C', 'L', 'r', '3C', '623B', 'j9', 'C'], 4, [-0.9, 0.9], COL, hit('c4C', 'c3C', 'upB', 'cjC') + " && __fl.some(t => /COUNTER/i.test(t))");
  CR('Colossus corner: c.C > E > E > 236C > wall bounce > 5B > 623C', ['C', 'E', 'E', '236C', 'r', 'B', '623C'], 6, [4.4, 5.2], COL, hit('smiteC', 'upC') + " && __fl.includes('Wall bounce!')");
  CR('Colossus EX: 5B > c.C > 236A+C > wall bounce > 2C > j.B > j.C', ['B', 'C', '236A+C', 'wl', 'w12', '2C', 'j9', 'B', 'C'], 11, [2, 2.86], COL, hit('smiteEX', 'c2C', 'cjC') + " && __fl.includes('Wall bounce!')");
  CR('Colossus super: 5A > 5B > c.C > E > E > 236236C', ['A', 'B', 'C', 'E', 'E', '236236C'], 6, [-0.7, 0.7], COL, hit('unbound'));
  // section 38: transformation combos
  CR('transformation 01: Cantor 5A > 5B > c.C > 22E > Colossus 5B > E > E > E', ['A', 'B', 'C', '252E!', 'w4', 'B', 'E', 'E', 'E'], 7, [-0.42, 0.42], { cg: 60 }, hit('cC', 'c5B', 'smite3') + has('xform'));
  CR('transformation 02: Cantor 2B > 2C > tc > Colossus 623B > aerial', ['2B', '2C', '252E!', 'w4', '623B', 'j9', 'A', 'C'], 5, [-0.5, 0.5], { cg: 60 }, hit('2C', 'upB', 'cjC') + has('xform'));
  CR('transformation 03: Cantor f.C > 236A+C > tc > 236B > 236C', ['C', '236A+C', '252E!', 'w4', '236B', '236C'], 4, [-1.15, 1.15], { cg: 60 }, hit('fC', 'volEX', 'smiteB', 'smiteC') + has('xform'));
  CR('transformation 04: Mandala > caught > 6C > tc > Colossus c.C > 3C > Smite', ['252B', 'w40', '6C', '252E!', 'w4', 'C', '3C', 'E'], 4, [-0.6, 1.6], { cg: 60 }, hit('6C', 'ccC', 'c3C', 'smite1') + has('xform'));
  // (the beads have to land before Event Horizon: the projectile rule)
  CR('reverse transformation: Colossus c.C > E > E > 22E > Cantor 236A > 236236A', ['C', 'E', 'E', '252E!', 'w4', '236A', 'w10', '236236A'], 5, [-0.7, 0.7], COL, hit('smite2', 'volA', 'horizon') + has('xform'));
  CR('metered transformation: Cantor c.C > Dominion > Colossus 5B > Smite > Unbound', ['C', '214214B!', 'r', 'B', 'E', '236236C'], 4, [-0.5, 0.5], { cg: 60 }, hit('cC', 'c5B', 'smite1', 'unbound') + has('dom'));
  // section 39: Requiem
  CR('Requiem setup: Cantor 2E > Mandala > Requiem', ['2E', '252B', 'wl', '214214C'], 1, null, null, hit('sweep') + has('mandB', 'requiem') + ' && T.A().form && T.A().form.kind === "req"');
  // (a frame trap, not a combo: the delayed 236C lands as the rival leaves hitstun)
  CR('Requiem pressure: Requiem > dash > 5B > Smite > delayed 236C', ['214214C!', 'r', 'run6', 'B', 'E', 'w6', '236C'], 2, [-1.4, 1.4], null, hit('c5B', 'smite1') + ' && __hl.some(h => h.startsWith("smiteC"))');
  CR('Requiem corner: Requiem > c.C > E > E > 236C > wall bounce > 623C', ['214214C', 'wl', 'C', 'E', 'E', '236C', 'rb', '623C'], 5, [4.4, 5.2], null, hit('ccC', 'smiteC', 'upC') + " && __fl.includes('Wall bounce!')");
  CR('Requiem grab: Requiem > 5A > delay > Suffering Grasp (after the throw protection)', ['214214C!', 'r', 'A', 'wl', 'h6', 'w14', 'h5', '632146B'], 1, [-0.7, 0.7], null, hit('c5A') + has('grasp') + " && __fl.includes('Grabbed!')");
  CR('Requiem finisher: Requiem > 5B > c.C > Smite > 236236E > End of All Suffering', ['214214C', 'wl', 'B', 'C', 'E', '236236E'], 4, [-0.7, 0.7], null, hit('c5B', 'ccC', 'smite1') + has('endAll'));
