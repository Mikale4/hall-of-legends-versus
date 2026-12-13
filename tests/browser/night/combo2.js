  // ---- the rest of the specification's routes (after combo.js: it uses CR, has, hit and BL): Blight 07 and the corner
  // (section 33), the metered combos (section 35), then the moth and teleport setups (section 34: "some of these
  // sequences are pressure setups rather than true combos"). docs/characters/elegy.md ("Combo routes") gives the results.
  CR('Blight 07: 236A > burst > dash > f.C > 236A+C', ['236A', 'L', 'bb', 'run6', 'C', 'P:236A+C'], 4, [-2.6, 0.4], BL, hit('lnA', 'blBurst', 'fC', 'lnEX'));
  CR('Blight 08 (corner): c.C > burst > 4C > 236C > wall bounce > 5B > 2C > jc > j.C > j.E', ['C', 'bb', '4C', 'P:236C', 'L', 'wl', 'bf2.2', 'B', '2C', 'j9', 'C', 'E'], 7, [4.4, 5.4], BL,
    hit('cC', 'blBurst', '4C', 'lnC', '2C', 'jC', 'jE') + " && __fl.includes('Wall bounce!')");
  // section 35: metered
  CR('EX lantern: 5B > c.C > 4C > 236A+C > dash > 2C > jc > j.A > j.C', ['B', 'C', '4C', 'P:236A+C', 'L', 'po', 'wl', 'run8', '2C', 'j9', 'w3', 'A', 'C'], 9, [-0.5, 0.5], null, hit('4C', 'lnEX', '2C', 'jA', 'jC'));
  CR('EX Blight: f.C > burst > 41236A+C > wall bounce > 623B', ['C', 'bb', 'P:41236A+C', 'L', 'wl', '623B'], 5, [4.6, 6.1], BL, hit('fC', 'blBurst', 'funEX', 'thB') + " && __fl.includes('Wall bounce!')");
  // (the rival jumps in with j.B and 6A catches it as it starts, as in combo.js's anti-air; after the Roman Cancel a jump,
  // the air dash near its top, j.B as the dash ends)
  CR('EX anti-air: CH 6A > 623A+C > RRC > jump > air dash > j.B > j.C > air throw', ['6A!', 'B:jB', 'L', 'P:623A+C', 'L', 'w4', 'RC', 'j9', 'w16', 'ad', 'w12', 'B', 'C', 'B+C'], 6, [-0.7, 0.9], { pre: 'aaJump' },
    hit('6A', 'thEX', 'jB', 'jC') + has('airThrow') + " && __fl.some(t => /Counter/.test(t))");
  // ("Familiar Follow-Up": the Waltz's last hit leaves them Blighted; a lantern after it sets the Blight off)
  CR('Moth Waltz: c.C > 3B > 4C > 236236A > the moths carry them > 236A > burst', ['C', '3B', '4C', 'P:236236A', 'pe', '236A', 'L', 'bb'], 12, [-0.5, 0.5], null, hit('cC', '4C', 'waltz~hit', 'lnA', 'blBurst'));
  CR('Briar Cathedral: j.2C > c.C > 2C > 632146C', ['j9', 'f1.8', '2C', 'wl', 'C', '2C', 'P:632146C'], 6, [-2.0, 0.2], null, hit('j2C', 'cC', '2C', 'cath'));
  CR('ultimate: CH 4C > burst > 6C > wall bounce > 214214C', ['4C!', 'w8', 'B:f5C', 'L', 'bb', '6C', 'P:214214C'], 5, [3.4, 5.2], BL, hit('4C', 'blBurst', '6C', 'ult'));
