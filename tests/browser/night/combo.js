  // ---- the specification's combo routes (sections 32-34), pressed as a player would: each part once the one before
  // has touched (cancels buffered in). Parts as in head.js; 'CH' parts start with the move ('6C!'), then the dummy starts
  // a normal ('B:c5C') so the hit is a counter hit. 'bb' waits for the Blight Burst.
  // docs/characters/elegy.md ("Combo routes") gives the results.
  const CR = (name, parts, need, x, o, extra) => add('combo ' + name, new Function(`const info = route(${JSON.stringify(parts)}, ${JSON.stringify(x || [-0.6, 0.6])}, ${JSON.stringify(o || {})}); if (T.A().mv && T.A().mv.sc) sceneRun(900); return { ok: T.maxN >= ${need} && oneCombo() ${extra || ''}, info };`));
  const has = (...ids) => '&& ' + ids.map(i => `T.log.includes('A:${i}')`).join(' && ');
  const hit = (...ids) => '&& ' + ids.map(i => `hitBy('${i}')`).join(' && ');
  const BL = { blight: true };
  // section 32: basic structures (Grave Reaper is Elegy's Night Lantern, 236A/B/C)
  CR('light confirm: 5A > 5A > 5B > 236A', ['A', 'A', 'B', 'P:236A'], 4, null, null, hit('lnA'));
  CR('low confirm: 2A > 2B > 2E', ['2A', '2B', '2E'], 3, null, null, hit('sweep'));
  CR('knockdown setup: 2B > 2E > 236A', ['2B', '2E', 'P:236A'], 2, null, null, hit('sweep'));
  CR('medium confirm: 5B > 3B > 4C > 236A', ['B', '3B', '4C', 'P:236A'], 4, null, null, hit('3B', '4C', 'lnA'));
  CR('close confirm: c.C > 3B > 4C > 236A', ['C', '3B', '4C', 'P:236A'], 4, [-0.5, 0.5], null, hit('cC', '4C', 'lnA'));
  CR('launcher: 5A > 5B > c.C > 2C', ['A', 'B', 'C', '2C'], 4, [-0.5, 0.5], null, hit('cC', '2C'));
  CR('aerial: 2C > jc > j.A > j.B > j.C > air throw', ['2C', 'j9', 'A', 'B', 'C', 'B+C'], 4, [-0.5, 0.5], null, hit('2C', 'jC') + has('airThrow'));
  CR('extended aerial: c.C > 2C > jc > j.A > j.B > j.C > dj > j.B > j.C > j.E', ['C', '2C', 'j9', 'A', 'B', 'C', 'dj', 'B', 'C', 'E'], 7, [-0.5, 0.5], null, hit('2C', 'jC'));
  CR('jump-in: j.2C > c.C > 3B > 4C > 236A', ['j9', 'f1.8', '2C', 'wl', 'C', '3B', '4C', 'P:236A'], 4, [-2.0, 0.2], null, hit('j2C', '4C'));
  // (an anti-air: the rival jumps in with j.B and 6A catches it as it starts; the ascending lantern launches a rival in
  // the air (onAir [P]), and Elegy jumps after them: the spec's "Airborne Follow-Up")
  CR('anti-air: CH 6A > 236C > jump > j.B > j.C', ['6A!', 'B:jB', 'L', 'P:236C', 'L', 'wl', 'j9', 'w6', 'B', 'C'], 4, [-0.7, 0.9], { pre: 'aaJump' }, hit('6A', 'lnC', 'jB', 'jC') + " && fl('Counter')");
  CR('heavy counter hit: CH 6C > wall bounce > dash > c.C > 2C > jc > j.B > j.C', ['6C!', 'w9', 'B:c5C', 'L', 'wl', 'run6', 'C', '2C', 'j9', 'B', 'C'], 5, [3.8, 5.6], null, hit('6C', '2C') + " && __fl.includes('Wall bounce!')");
  // section 33: with the Blight already on them (Stain Pop is the Blight Burst)
  CR('Blight 01: f.C > burst > dash > c.C > 2C > jc > j.B > j.C', ['C', 'bb', 'run10', 'C', '2C', 'j9', 'B', 'C'], 5, [-1.1, 1.1], BL, hit('fC', 'blBurst', '2C'));
  CR('Blight 02: 3B > burst > 5B > c.C > 4C > 236A', ['3B', 'bb', 'B', 'C', '4C', 'P:236A'], 5, [-0.5, 0.5], BL, hit('3B', 'blBurst', '4C'));
  CR('Blight 03: 5A > burst > c.C > 2C > jc > j.B > j.C > air throw', ['A', 'bb', 'C', '2C', 'j9', 'B', 'C', 'B+C'], 5, [-0.55, 0.55], BL, hit('5A', 'blBurst', '2C', 'jC'));
  CR('Blight 04: CH 4C > burst > 6C > wall bounce > 623A', ['4C!', 'w8', 'B:f5C', 'L', 'bb', '6C', 'wl', '623A'], 4, [3.4, 5.2], BL, hit('4C', 'blBurst', '6C'));
  CR('Blight 05: Crown Sigil > burst > dash > 5B > c.C > 2C', ['214E', 'L', 'bb', 'run10', 'B', 'C', '2C'], 4, [-1.6, 0.6], BL, hit('sigE', 'blBurst'));
  CR('Blight 06: Root Sigil > burst > 236C', ['214C', 'L', 'bb', 'wl', 'P:236C'], 3, [-1.0, 0.7], BL, hit('sigC', 'blBurst'));
  CR('Blight 08: c.C > burst > 4C > 236C', ['C', 'bb', '4C', 'P:236C'], 4, [-0.5, 0.5], BL, hit('cC', 'blBurst', '4C'));
  CR('Blight 09: f.C > burst > 6C > RRC > dash > c.C > 2C', ['C', 'bb', '6C', 'L', 'RC', 'w6', 'run8', 'C', '2C'], 5, [-1.1, 1.1], BL, hit('fC', 'blBurst', '6C', '2C'));
  CR('Blight 10: c.C > burst > 4C > Briar Cathedral', ['C', 'bb', '4C', 'P:632146C'], 5, [-0.5, 0.5], BL, hit('cC', 'blBurst', '4C', 'cath'));
