  // ---- the specification's combo routes (sections 32-34), pressed as a player would: each part once the one before
  // has touched (cancels buffered in). Parts as in head.js; 'CH' parts start with the move ('6C!'), then the dummy starts
  // a normal ('B:c5C') so the hit is a counter hit. A toad route places the toad first ('22A', then waits for its bite).
  // docs/characters/ruckus.md ("Combo routes") gives the results.
  const CR = (name, parts, need, x, o, extra) => add('combo ' + name, new Function(`const info = route(${JSON.stringify(parts)}, ${JSON.stringify(x || [-0.6, 0.6])}, ${JSON.stringify(o || {})}); if (T.A().mv && T.A().mv.sc) sceneRun(900); return { ok: T.maxN >= ${need} && oneCombo() ${extra || ''}, info };`));
  const has = (...ids) => '&& ' + ids.map(i => `T.log.includes('A:${i}')`).join(' && ');
  const hit = (...ids) => '&& ' + ids.map(i => `hitBy('${i}')`).join(' && ');
  const RUSH = { rush: true }, HEAVY = { mode: 'heavy' };
  // section 32: basic structures
  CR('light confirm: 5A > 5A > 5B > 236A', ['A', 'A', 'B', 'P:236A'], 4, null, null, hit('popA'));
  CR('low confirm: 2A > 2B > 2E', ['2A', '2B', '2E'], 3, null, null, hit('sweep'));
  CR('medium confirm: 5B > c.C > 214A', ['B', 'C', 'P:214A'], 3, [-0.55, 0.55], null, hit('cC', 'pinA'));
  CR('projectile confirm: 5A > 5B > 236B', ['A', 'B', 'P:236B'], 3, null, null, hit('popB'));
  CR('launcher: 5A > 5B > c.C > 2C', ['A', 'B', 'C', '2C'], 4, [-0.45, 0.45], null, hit('cC', '2C'));
  CR('aerial: 2C > jc > j.A > j.B > j.C > air throw', ['2C', 'j9', 'A', 'B', 'C', 'B+C'], 4, [-0.5, 0.5], null, hit('2C', 'jC') + has('airThrow'));
  CR('extended aerial: 5B > c.C > 3C > jc > j.A > j.B > j.C > dj > j.B > j.C > j.214A', ['B', 'C', '3C', 'j9', 'A', 'B', 'C', 'dj', 'B', 'C', '214A'], 8, [-0.5, 0.5], null, hit('3C', 'jC'));
  CR('jump-in: j.C > 5B > c.C > 2C > jc > j.A > j.B > j.C', ['j9', 'f1.5', 'C', 'wl', 'B', 'C', '2C', 'j9', 'A', 'B', 'C'], 6, [-2.4, 0.3], null, hit('jC', '2C'));
  CR('low slide: 3B > 5A > 5B > 214A', ['3B', 'A', 'B', 'P:214A'], 4, [-1.2, 0.3], null, hit('3B', 'pinA'));
  CR('counter hit: CH 6C > wall bounce > dash > c.C > 2C > jc > j.A > j.B > j.C', ['6C!', 'w7', 'B:c5C', 'L', 'wl', 'run6', 'C', '2C', 'j9', 'A', 'B', 'C'], 5, [3.4, 5.1], null, hit('6C', '2C') + " && __fl.includes('Wall bounce!')");
  CR('anti-air: CH 6A > 623B > dash > 3C > jc > j.B > j.C', ['6A!', 'w2', 'B:c5C', 'L', '623B', 'rb', 'run3', 'bf2.3', '3C', 'j9', 'B', 'C'], 4, [-0.6, 0.6], null, hit('6A', 'wireB', '3C', 'jC'));
  // section 33: projectiles and toads
  CR('toad 01: bite > dash > 5B > c.C > 2C > jc > j.A > j.B > j.C', ['252A!', 'w46', 'run4', 'B', 'C', '2C', 'j9', 'A', 'B', 'C'], 6, [-2.2, -0.95], null, hit('toad~hit', 'cC', '2C'));
  CR('toad 02: bite > 623C > dash > 5B > 214B', ['252A!', 'w46', '623C', 'wl', 'run6', 'B', 'P:214B'], 4, [-2.2, -0.95], null, hit('toad~hit', 'wireC', 'pinB'));
  CR('projectile conversion: Heavy Piñata > RRC > dash > c.C > 2C > air', ['214A', 'L', 'RC', 'w12', 'run12', 'C', '2C', 'j9', 'B', 'C'], 4, [-1.6, 0.9], HEAVY, hit('pinA', 'cC', '2C') + " && __fl.includes('Red Roman Cancel')");
  CR('bouncing: Bouncing Mayhem > 5B > c.C > burst > 3C > air', ['41236A!', 'L', 'wl', 'B', 'C', 'bf1.6', '3C', 'j9', 'B', 'C'], 6, [-0.35, 0.6], null, hit('bncA', '5B', 'cC', '3C', 'jC') + ' && __hl.filter(h => h.startsWith(\'bncA\')).length === 2');
  CR('Overdrive toads: 5B > c.C > 22A+C > 2C > jc > j.C > land, the bite > 214C', ['B', 'C', 'P:252A+C', 'rb', '2C', 'j9', 'C', 'tb', 'wl', '214C'], 6, [-0.55, 0.55], null, hit('cC', '2C', 'jC', 'toadEx~hit', 'pinC') + has('toadEX'));
  CR('corner: j.C > 5B > c.C > 214A > wall bounce > 5A > 236B > 214C', ['j9', 'f1.5', 'C', 'wl', 'B', 'C', 'P:214A', 'rb', 'A', 'P:236B', 'po', '214C'], 12, [2.6, 5.6], null,
    hit('jC', 'pinA', '5A', 'pinC') + " && hitsBy('popB') === 5 && __fl.includes('Wall bounce!')");
  CR('metered: 5A > 5B > c.C > 236A > 236236C', ['A', 'B', 'C', 'P:236A', '236236C'], 5, [-0.45, 0.45], null, hit('cC', 'popA', 'pinSuper'));
  CR('ultimate: CH 4C > ground bounce > 623C > 214214C', ['4C!', 'w12', 'B:f5C', 'L', '623C', '214214C'], 3, [-0.7, 0.6], null, hit('4C', 'wireC', 'ult') + " && __fl.includes('Ground bounce!')");
  // section 34: Sugar Rush
  CR('rush ground: 5A > 5B > c.C > dash > 5B > 2C > jc > j.A > j.B > j.C', ['A', 'B', 'C', 'run1', 'bf1.3', 'B', '2C', 'j9', 'A', 'B', 'C'], 7, [-0.45, 0.45], RUSH, hit('cC', '2C', 'jC') + " && __fl.includes('Dash cancel')");
  CR('rush projectile: 236A > Remix > dash > 5B > c.C > 214B', ['P:236A', 'L', '4E!', 'run4', 'B', 'C', 'P:214B'], 4, [-1.2, 0.6], RUSH, hit('popA', 'cC', 'pinB') + has('remix'));
  CR('rush aerial: 2C > jc > j.A > j.B > j.C > air dash > j.A > j.B > j.214A', ['2C', 'j9', 'A', 'B', 'C', 'ad', 'w9', 'A', 'B', '214A'], 7, [-0.5, 0.5], RUSH, hit('2C', 'jC', 'jPinA') + " && __hl.filter(h => h.startsWith('jB')).length === 2");
  CR('rush toad: bite > dash > 5B > c.C > 236A > Remix > Heavy Cast > 236236C', ['252A!', 'tb', 'run3', 'B', 'C', 'P:236A', '4E!', 'E', '236236C'], 8, [-2.2, -0.95], RUSH, hit('toad~hit', 'cC', 'popA', 'castH', 'pinSuper') + has('remix'));
  CR('rush corner: j.C > 5B > c.C > 214A+C > ground bounce > dash > 3C > jc > j.B > j.C', ['j9', 'f1.5', 'C', 'wl', 'B', 'C', '214A+C', 'w30', 'run3', '3C', 'j9', 'B', 'C'], 6, [3.4, 5.6], RUSH, hit('jC', 'pinEX', '3C'));
