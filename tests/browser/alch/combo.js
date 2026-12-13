  // ---- the specification's combo routes (sections 47-51), pressed as a player would: each part once the one before has
  // touched (cancels buffered in). Parts as in head.js; 'CH' parts start with the move ('5B!'), then the dummy starts a
  // normal ('B:c5C') so the hit is a counter hit. 'tb' waits until a homunculus of hers has hit.
  // docs/characters/cinnabar.md ("Combo routes") gives the results.
  const CR = (name, parts, need, x, o, extra) => add('combo ' + name, new Function(`const info = route(${JSON.stringify(parts)}, ${JSON.stringify(x || [-0.6, 0.6])}, ${JSON.stringify(o || {})}); if (T.A().mv && T.A().mv.sc) sceneRun(900); return { ok: T.maxN >= ${need} && oneCombo() ${extra || ''}, info };`));
  const has = (...ids) => '&& ' + ids.map(i => `T.log.includes('A:${i}')`).join(' && ');
  const hit = (...ids) => '&& ' + ids.map(i => `hitBy('${i}')`).join(' && ');
  const CHk = " && (fl('Counter') || fl('COUNTER'))";
  const AIR = ['j9', 'B', 'C', 'dj', 'B', 'C', 'B+C'];
  // section 47: basic structures (Terror News: Lie is Solve, 236; Busy Bug is Calcination, 236E; Etherlite Thrust is the Lance, 41236)
  CR('light confirm: 2A > 2A > 5B > 5C > 236A', ['2A', '2A', 'B', 'C', 'P:236A'], 5, null, null, hit('slA'));
  CR('low confirm: 2A > 2B > 2C', ['2A', '2B', '2C'], 3, null, null, hit('2C'));
  CR('hard knockdown: 2A > 2B > 5C > 236E', ['2A', '2B', 'C', 'P:236E'], 4, null, null, hit('caE'));
  CR('launcher: 2A > 5B > 5C > 2C > 3C', ['2A', 'B', 'C', '2C', '3C'], 5, null, null, hit('3C'));
  CR('aerial: 3C > jc > j.B > j.C > dj > j.B > j.C > air throw', ['3C', ...AIR], 5, [-0.5, 0.5], null, hit('3C', 'jC') + has('airThrow'));
  // (section 20: 4 or 6 with B+C in the air picks the way the air throw goes)
  CR('aerial, thrown back: 3C > jc > j.B > j.C > j.4B+C (they land behind her)', ['3C', 'j9', 'B', 'C', '4B+C', 'wl'], 4, [-0.5, 0.5], null, hit('3C', 'jC') + has('airBackThrow') + " && T.B().x < T.A().x");
  CR('grounded to air: 2A > 2B > 5C > 2C > 3C > jc > j.B > j.C > dj > j.B > j.C > air throw', ['2A', '2B', 'C', '2C', '3C', ...AIR], 9, null, null, hit('3C', 'jC') + has('airThrow'));
  CR('jump-in: j.B > 5B > 5C > 2C > 3C > aerial', ['j9', 'f1.4', 'B', 'wl', 'B', 'C', '2C', '3C', ...AIR], 9, [-2.4, 0.1], null, hit('jB', '3C') + " && __hl[0].startsWith('jB')");
  CR('overhead confirm: 6C > 5A > 5B > 5C > 2C > 3C > aerial', ['6C', 'A', 'B', 'C', '2C', '3C', ...AIR], 8, null, null, hit('6C', '3C'));
  CR('counter-hit knee: CH 5B > 5B (a link) > 5C > 2C > 3C > aerial', ['B!', 'B:c5C', 'L', 'rb', 'B', 'C', '2C', '3C', ...AIR], 9, null, null, hit('5B', '3C') + CHk);
  CR('anti-air: CH 4B > jc > j.B > j.C > dj > j.B > j.C > air throw', ['4B!', 'B:jB', 'L', ...AIR], 5, [-0.7, 0.9], { pre: 'aaJump' }, hit('4B', 'jC') + CHk);
  CR('pressure confirm: 2A > 5B > 2B > 5C > 41236A', ['2A', 'B', '2B', 'C', 'P:41236A'], 5, null, null, hit('lnA'));
  // section 48: with a homunculus (Midnight is Nigredo, Crimson Rubedo, Pale Albedo, Horus Pavo)
  // (01: the air dash out of the second j.C is taken, but its own 13 frames (every fighter's) leave them below her: the j.C after it misses)
  CR('homunculus 01: Nigredo hits > dash > 4B > jc > j.B > j.C > dj > j.B > j.C > air dash', ['214C', 'tb', 'run14', '4B', 'j9', 'B', 'C', 'dj', 'B', 'C', 'ad', 'w8', 'C', 'B+C'], 6, [-1.5, 0.6], null, hit('nigredo~hit', '4B', 'jC'));
  CR('homunculus 02: Nigredo out > 6C > Nigredo hits > dash > 5A > 5B > jc > j.B > j.C > dj > j.B > j.C > air throw', ['214C', 'r', 'run8', '6C', 'tb', 'run14', 'A', 'B', ...AIR], 8, [-0.6, 2.0], null, hit('6C', 'nigredo~hit', 'jC') + " && __hl[0].startsWith('6C')");
  // (03: the throw, then Nigredo hits them in the air, then j.B > j.C; by the double jump they're too low for its j.C)
  CR('homunculus 03: Nigredo out > dash > delayed throw > Nigredo hits > jump > j.B > j.C', ['214C', 'r', 'run6', 'B+C', 'tb', 'wl', 'j9', 'B', 'C', 'dj', 'C', 'B+C'], 4, [-0.6, 1.6], null, has('throw') + hit('nigredo~hit', 'jB', 'jC'));
  CR('homunculus 04: Rubedo out > 2A > 2B > 5C > Rubedo launches > 3C > aerial', ['214B', 'r', 'run2', '2A', '2B', 'C', 'tb', '3C', ...AIR], 10, [-0.6, 1.0], null, hit('2A', 'rubedo~hit', '3C') + " && __hl.findIndex(s => s.startsWith('5C')) < __hl.findIndex(s => s.startsWith('rubedo'))");
  CR('homunculus 05: Rubedo from afar > dash > 2C > 5C > Rubedo hits > 6[C] > 2[C] > j.2B > 2C > a call', ['421B', 'r', 'run2', '2C', 'C', 'tb', '6[C]', 'wl', '2[C]', 'j8', 'u1.1', '2B', 'wl', '2C', 'P:214C'], 8, [-0.6, 1.4], null, hit('2C', 'rubedo~hit', '6C', 'j2B') + has('hcC') + " && fl('Relaunch')");
  CR('homunculus 06: Albedo > dash > 5B > Albedo’s flurry > 5C > 2C > 3C > aerial', ['214A', 'r', 'run2', 'B', 'tb', 'C', '2C', '3C', ...AIR], 9, [-1.6, 0.6], null, hit('albedo~hit', '3C'));
  // (07: they block the shards and the 2B (crouching guard); Rubedo, behind them, crosses them up)
  CR('homunculus 07: Pavo > in behind the shards > Rubedo from afar > dash > 2B (blocked) > Rubedo from behind > launcher > aerial', ['63214C', 'r', 'run6', 'po', '421B', 'r', 'run2', '2B', 'tb', '3C', ...AIR], 6, [-2.6, 0.8], { dummy: 'crouch' }, has('pavo', 'hfB') + hit('rubedo~hit', '3C') + " && __hl.includes('2B:blocked')");
  // section 49: OTG (Chain Letter is Precipitate, 22)
  CR('OTG 01: 5B > 5C > 2C > jc > j.2B OTG > 2C > 214C', ['B', 'C', '2C', 'j8', 'u1.1', '2B', 'wl', '2C', 'P:214C'], 5, null, null, hit('j2B') + has('hcC') + " && fl('OTG')");
  CR('OTG 02: Nigredo hits > 2[C] > j.2B > 2C > 214B', ['214C', 'tb', 'run22', '2[C]', 'j8', 'u1.1', '2B', 'wl', '2C', 'P:214B'], 4, [-1.5, 0.6], null, hit('nigredo~hit', 'j2B') + has('hcB') + " && fl('Relaunch')");
  CR('OTG 03: 2A > 2B > 5C > 2C > Precipitate relaunch > 3C > aerial', ['2A', '2B', 'C', '2C', 'P:22A', 'L', 'wl', '3C', ...AIR], 7, null, null, hit('pcA', '3C') + " && fl('Relaunch')");
  CR('OTG 04: CH 4C > ground bounce > 2[C] > 5B > 5C > 236E', ['4C!', 'w4', 'B:f5C', 'L', 'wl', '2[C]', 'B', 'C', 'P:236E'], 5, [-1.0, 1.0], null, hit('4C', 'caE') + " && fl('Ground bounce') && fl('Relaunch')" + CHk);
  // (the corner OTG: the spec's whiffed 2A > 2[C] would be a fourth hit off the floor, past the limit of three (its own
  // allowance for a substitute): the route ends in the call instead)
  CR('corner OTG: Nigredo hits > 2[C] > j.2B > 2C > a call', ['214C', 'tb', 'run10', 'bd', '2[C]', 'j8', 'u1.1', '2B', 'wl', '2C', 'P:214B'], 4, [4.6, 6.4], null, hit('nigredo~hit', 'j2B') + has('hcB') + " && fl('Relaunch')");
  // section 50: the Lance (Etherlite Thrust is 41236; Aerial Busy Bug is Sublimation, j.236; Slide Air is Distillation, j.214)
  CR('Lance 01: 5B > 5C > 41236A > 623B > jc > aerial', ['B', 'C', 'P:41236A', 'P:623B', 'LL', ...AIR], 9, null, null, hit('lnA', 'coB', 'jC') + has('airThrow'));
  CR('Lance 02: 5B > 2B > 41236B > jc > j.B > j.C > dj > j.B > j.C > air throw', ['B', '2B', 'P:41236B', 'L', ...AIR], 7, null, null, hit('lnB', 'jC'));
  CR('Lance 03: 5C > 41236[B] > jc > j.B > j.C > j.236A', ['C', '41236[B]', 'L', 'j9', 'B', 'C', '236A'], 4, null, null, hit('lnB', 'sbA'));
  CR('Lance 04: 2A > 5B > 5C > 41236A+C (corner carry, a knockdown)', ['2A', 'B', 'C', 'P:41236A+C'], 6, [-0.6, 0.6], null, hit('lnEX'));
  CR('Lance 05: 623B > jc > j.B > j.C > j.214A+C > a landing she picks', ['623B', 'L', 'j9', 'B', 'C', '214A+C'], 4, null, null, hit('coB', 'dsEX'));
  CR('air counter hit: air CH j.C > land > 5B > 5C > 2C > 3C > aerial', ['j9', 'w6', 'C!', 'B:jB', 'L', 'wl', 'B', 'C', 'bd', '2C', '3C', ...AIR], 9, [-1.0, 0.3], { pre: 'aaJump' }, hit('jC', '5B', '2C', '3C') + " && fl('Ground bounce')" + CHk);
  // section 51: metered (Nightmare Theater is Magnum Opus, Etherlite Catastrophe Chain Reaction)
  CR('EX claw: 5A > 5B > 5C > 236A+C > 2C > 3C > aerial', ['A', 'B', 'C', 'P:236A+C', 'LL', 'wl', 'run2', 'bd', '2C', '3C', ...AIR], 11, null, null, hit('slEX', '2C', '3C', 'jC'));
  // (a setup, not a combo: Nigredo is out as they get up, and its blow meets them)
  add('combo EX reversal: 623A+C > hard knockdown > 214C > wake-up pressure', () => { const info = route(['623A+C', 'S', 'wl', 'S', '214C', 'w70'], [-0.6, 0.6], { pre: 'aaJump' }); return { ok: hitBy('coEX') && T.log.includes('A:hcC') && /"B":"down"/.test(info.split(' ; ')[1] || '') && hitBy('nigredo~hit'), info }; });
  CR('Roman Cancel: 5B > 5C > 236C > RRC > dash > 2B > 2C > 3C > aerial', ['B', 'C', 'P:236C', 'L', 'RC', 'w4', 'run6', '2B', '2C', '3C', ...AIR], 7, null, null, hit('slC', '3C') + " && fl('Red Roman Cancel')");
  CR('metered corner carry: 2A > 5B > 5C > 41236A+C > RRC > 5B > 2C > 236E', ['2A', 'B', 'C', 'P:41236A+C', 'L', 'RC', 'w4', 'run4', 'B', '2C', 'P:236E'], 7, [-0.6, 0.6], null, hit('lnEX', 'caE'));
  CR('Magnum Opus: 5B > 5C > 236A > 236236A (all four homunculi in the combo)', ['B', 'C', 'P:236A', 'P:236236A', 'pe'], 10, null, null, hit('slA', 'opAlbedo~hit', 'opRubedo~hit', 'opNigredo~hit'));
  CR('Chain Reaction: j.B > 5B > 5C > 2C > 214214C', ['j9', 'f1.4', 'B', 'wl', 'B', 'C', '2C', 'P:214214C'], 6, [-2.4, 0.1], null, hit('jB', 'chain') + " && __hl[0].startsWith('jB')");
  CR('ultimate: CH 4C > ground bounce > 5C > 236236E', ['4C!', 'w4', 'B:f5C', 'L', 'wl', 'C', 'P:236236E'], 4, [-1.0, 1.0], null, hit('4C', 'theorem') + " && fl('Ground bounce')" + CHk);
