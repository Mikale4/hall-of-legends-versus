  // ---- the specification's combo routes (section 26), pressed as a player would: 'P:' commands typed during the
  // hitstop of the hit before, 'r' a link after recovery, 'wl' after landing, 'fa' once free in the air. The spec says
  // they are to be verified in the engine. Before he shipped, the spec-supplied properties his data had missed were
  // put in so they connect (docs/characters/ordeal.md, "Spec route fits"); what still differs is checked as it is.
  const CR = (name, parts, need, x, o, extra) => add('combo ' + name, new Function(`const info = route(${JSON.stringify(parts)}, ${JSON.stringify(x || [-0.6, 0.6])}, ${JSON.stringify(o || {})}); return { ok: T.maxN >= ${need} ${extra || ''}, info };`));
  const has = (...ids) => '&& ' + ids.map(i => `T.log.includes('A:${i}')`).join(' && ');
  CR('light confirm: 5A>5A>2A>623A', ['A', 'A', '2A', 'P:623A'], 4, null, null, has('summitA'));
  CR('low confirm: 1A>2A>2B>214A>623B', ['1A', '2A', '2B', 'P:214A', 'P:623B'], 6, null, null, has('cycA', 'summitB'));
  CR('medium confirm: c.B>2B>236B', ['B', '2B', 'P:236B'], 3, null, null, has('cB', 'orbB'));
  CR('3B>236C (3-2-3-6 is the orb, not Summit Fist)', ['3B', 'P:236C'], 2, [-0.9, 0.9], null, has('orbC') + " && !T.log.includes('A:summitC')");
  CR('3B>214A', ['3B', 'P:214A'], 3, [-0.9, 0.9], null, has('cycA'));
  CR('heavy punish: 5C>214A>623C', ['C', 'P:214A', 'P:623C'], 5, null, null, has('cycA', 'summitC'));
  CR('launcher: 5A>c.B>2C>jc>j.A>j.B>j.C>air throw', ['A', 'B', '2C', 'j9', 'A', 'B', 'C', 'B+C'], 7, null, null, has('jC', 'airThrow') + " && __fl.includes('Throw')");
  CR('jump-in: j.C>5C>214A>623C', ['j9', 'f1.5', 'C', 'r', 'C', 'P:214A', 'P:623C'], 6, [-1.9, 0.6], null, has('jC', 'cycA', 'summitC'));
  CR('aerial: 2C>jc>j.A>j.B>j.C>dj>j.B>j.C>j.214C', ['2C', 'j9', 'A', 'B', 'C', 'fa', 'dj', 'B', 'C', 'P:214C'], 8, null, null, "&& T.log.join().includes('A:jC,A:jB,A:jC,A:jCycC')");
  CR('overhead: CH 6B>c.B>5C>214A>623B', ['B:6B', '6B', 'r', 'B', 'C', 'P:214A', 'P:623B'], 6, null, null, "&& __fl.includes('COUNTER!')" + has('cB', 'summitB'));
  CR('heavy punish: 6E>5C (Reverse Beat)>214A>623C', ['6E', 'C', 'P:214A', 'P:623C'], 7, null, null, "&& __fl.includes('Reverse Beat')" + has('summitC'));
  CR('corner: j.C>5C>41236C>6C>wall bounce>623C', ['j9', 'f1.5', 'C', 'r', 'C', 'P:41236C', '6C', 'w26', '623C'], 7, [3.0, 5.4], null, "&& __fl.includes('Wall bounce!')" + has('kilnC', 'firing', 'summitC'));
  CR('EX: c.B>5C>214A+C>land>623C', ['B', 'C', 'P:214A+C', 'wl', '623C'], 10, null, { ten: 100 }, has('cycEX', 'summitC'));
  CR('RC: 5C>214C>RRC>dash>5C>2C>air', ['C', 'P:214C', 'RC', 'w20', 'run8', 'C', '2C', 'j9', 'A', 'B', 'C'], 6, null, { ten: 100 }, "&& __fl.includes('Red Roman Cancel')" + has('cycC', '2C', 'jC'));
  CR('air orb: j.236A+C>land>dash>c.B>5C>214A>623C', ['j9', 'w14', '236A+C', 'wl', 'run6', 'B', 'C', 'P:214A', 'P:623C'], 6, [-2.4, 0.8], { ten: 100 }, has('jOrbEX', 'cycA', 'summitC'));
  CR('vault: 421B>B>land>5B>5C>214A>623C', ['421B!', 'w12', 'B', 'wl', 'B', 'C', 'P:214A', 'P:623C'], 6, [-2.0, 0.6], null, has('vaultB', 'vDive', 'cycA', 'summitC'));
  // the super cancel comes off the rising Summit Fist, so 236236A gives the air version of that command (Ashfall Rain)
  // (a super cancelled out of the uppercut early in its rise is the ground one, from the floor: Pyre Comet, as the route
  // names it; it used to give the air super, Ashfall Rain)
  CR('super: 5C>214A>623A>236236A (Pyre Comet out of the uppercut)', ['C', 'P:214A', 'P:623A', 'P:236236A'], 7, null, { ten: 100 }, has('summitA', 'pyre') + " && !T.log.includes('A:ashfall')");
  // through the Summit Breaker; its fourth hit breaks the wall (the universal wall break ends the combo with a
  // Positive Bonus), so the closing 623C has nothing to follow
  CR('advanced corner: 5C>41236A+C>6C>wall bounce>5C>214A>214214B (wall break)', ['C', 'P:41236A+C', '6C', 'r', 'w10', 'C', 'P:214A', 'P:214214B', 'wl', '623C'], 10, [4.4, 5.4], { ten: 100 }, "&& __fl.includes('Wall bounce!') && __fl.includes('Positive Bonus')" + has('kilnEX', 'firingEX', 'breaker'));
  CR('cinematic: j.C>5C>214A>236236C', ['j9', 'f1.5', 'C', 'r', 'C', 'P:214A', 'P:236236C'], 5, [-1.9, 0.6], { ten: 100 }, has('jC', 'cycA', 'penances') + " && __fl.includes('Thousand Penances')");
  // the 41236C typed during a 5C's hitstop is Kiln Palm, not the 5C > 6C target combo (spec section 34)
  add('Input: 5C, then 41236C in its hitstop, is Kiln Palm (half-circles outrank target combos)', () => { const r = route(['C', 'P:41236C'], [-0.6, 0.6]); return { ok: T.log.includes('A:kilnC') && !T.log.includes('A:wrath2'), info: r }; });
  add('Input: 5C > 6C is still the target combo', () => { const r = route(['C', '6C'], [-0.6, 0.6]); return { ok: T.log.includes('A:wrath2'), info: r }; });
