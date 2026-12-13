  // ---- the specification's combo routes (section 41), pressed as a player would: each part once the one before has
  // touched (cancels buffered in). Parts as in head.js ('22E' is Form Shift: a transform cancel out of a hit; 'P:SEQ' typed
  // in the hitstop of the part before; 'B:id' the dummy starts a move, so the next hit is a counter hit).
  // docs/characters/palimpsest.md ("Combo routes") gives the results.
  const CR = (name, parts, need, x, o, extra) => add('combo ' + name, new Function(`const info = route(${JSON.stringify(parts)}, ${JSON.stringify(x || [-0.6, 0.6])}, ${JSON.stringify(o || {})}); if (T.A().mv && T.A().mv.sc) sceneRun(900); return { ok: T.maxN >= ${need} && oneCombo() ${extra || ''}, info: info + ' ess ' + ess() };`));
  const hit = (...ids) => '&& ' + ids.map(i => `hitBy('${i}')`).join(' && ');
  const CHk = " && (fl('Counter') || fl('COUNTER'))";
  CR('beginner Humanoid: 5A > 5A > 5A > jc > j.A > j.B > j.C', ['5A', 'A', 'A', 'j9', 'A', 'B', 'C'], 6, [-0.5, 0.5], null, hit('tap3', 'jC'));
  CR('beginner elemental: 2A > 2B > 5B > 236A', ['2A', '2B', '5B', 'P:236A'], 4, null, null, hit('tidal'));
  CR('beginner Primordial: P.5A > P.5B > P.5C > 236B', ['5A', '5B', '5C', 'P:236B'], 4, null, { prim: true }, hit('p5C', 'tidalBody'));
  CR('standard grounded: 2B > c.5B > 5B > 5C > 236A', ['2B', '5B', '5B', '5C', 'P:236A'], 5, [-0.5, 0.5], null, hit('tidal'));
  CR('standard aerial: c.5B > 2C > jc > j.A > j.B > dj > j.B > j.C > j.236A', ['5B', '2C', 'j9', 'A', 'B', 'dj', 'B', 'C', '236A'], 7, [-0.5, 0.5], null, hit('2C', 'jC', 'jTidal'));
  CR('anti-air: 6A > 623B', ['6A', 'P:623B'], 2, [-0.7, 0.9], { pre: 'aaJump' }, hit('6A', 'tempB'));
  CR('advanced anti-air: 2C > jc > j.B > j.A > dj > j.B > j.C > j.236B', ['2C', 'j9', 'B', 'A', 'dj', 'B', 'C', '236B'], 6, [-0.5, 0.5], null, hit('2C', 'jC', 'jInferno'));
  CR('basic transformation: c.5B > 5C > Shift > P.5B > P.236B (15 Essence)', ['5B', '5C', '22E', '5B', 'P:236B'], 4, [-0.5, 0.5], { ess: 40 }, hit('p5B', 'tidalBody'));
  CR('reverse transformation: P.2B > P.5B > Shift > c.5B > 2C > jc > j.B > j.C', ['2B', '5B', '22E', '5B', '2C', 'j9', 'B', 'C'], 6, [-0.5, 0.5], { prim: true, ess: 40 }, hit('c5B', 'jC'));
  CR('double transformation: 2B > c.5B > 5C > Shift > P.5B > P.236A > Shift > 5B > 236A (30 Essence)', ['2B', '5B', '5C', '22E', '5B', '236A', '22E', '5B', 'P:236A'], 7, [-0.5, 0.5], { ess: 60 }, hit('pierce', 'tidal'));
  CR('physical assimilation: 214B takes a strike > c.5B > 2C > jc > j.B > j.C > j.236A', ['214B!', 'B:5B', 'L', 'rn', '5B', '2C', 'j9', 'B', 'C', '236A'], 5, [-0.6, 0.6], null, hit('c5B', 'jC'));
  CR('enhanced water: 2B > 5B > 236A+C > dash > c.5B > 2C > jc > j.B > j.C', ['2B', '5B', 'P:236A+C', 'po', 'rn', '5B', '2C', 'j9', 'B', 'C'], 7, [-0.5, 0.5], { ess: 50 }, hit('tidalEX', 'jC'));
  CR('gravity: 5B > 5C > 41236A+C > dash > c.5B > 3C > jc > j.B > j.C', ['5B', '5C', 'P:41236A+C', 'w20', 'rn', '5B', '3C', 'j9', 'B', 'C'], 7, [-0.5, 0.5], { ess: 50 }, hit('domEX', 'jC'));
  CR('familiar: 41236E > approach > 2B > 5B > familiar attack > 5C > 236A', ['41236E', 'rn', '2B', '5B', '41236E', 'tb', '5C', 'P:236A'], 5, [-0.6, 1.4], { ess: 40 }, hit('2B', 'tidal'));
  CR('lightning: 236C counter hit > dash > c.5B > 2C > jc > j.B > j.C > j.236A', ['236C!', 'w26', 'B:f5C', 'L', 'rn', '5B', '2C', 'j9', 'B', 'C', '236A'], 6, [-1.6, 1.0], { ess: 40 }, hit('lightning', 'jC') + CHk);
  // (near the wall: the rival steps into a close uppercut as the P.5C comes, so it counter-hits; after the bounce she waits
  // for them to come down in reach rather than dashing under them)
  CR('Primordial wall: P.5C counter hit > wall bounce > dash > P.5B > P.2C > jc > j.B > j.C', ['5C!', 'w7', 'B:c5C', 'L', 'r', '5B', '2C', 'j9', 'B', 'C'], 5, [5.4, 6.4], { prim: true }, hit('p5C', 'pjC') + CHk);
  CR('replication: c.5B > 5C > 236E (the copy, here the generic one)', ['5B', '5C', 'P:236E'], 3, [-0.5, 0.5], { ana: 3, ess: 40 }, hit('rep_any'));
  CR('Roman Cancel: 2B > 5B > 5C > 236B > RC > dash > c.5B > 2C > jc > j.B > j.C', ['2B', '5B', '5C', 'P:236B', 'RC', 'rn', '5B', '2C', 'j9', 'B', 'C'], 8, [-0.5, 0.5], null, hit('inferno', 'jC'));
  CR('standard super: 2B > c.5B > 5C > 236A > 236236A', ['2B', '5B', '5C', 'P:236A', 'P:236236A'], 5, [-0.5, 0.5], null, hit('tidal', 'conv'));
  CR('Archive super: P.5B > P.5C > Shift > 5B > 236236B', ['5B', '5C', '22E', '5B', 'P:236236B'], 4, [-0.5, 0.5], { prim: true, ess: 40 }, hit('archive'));
  CR('ultimate: c.5B > 5C > Shift > P.5B > P.2C > Shift > 5B > 236236C', ['5B', '5C', '22E', '5B', '2C', '22E', '5B', 'P:236236C'], 6, [-0.5, 0.5], { ess: 60 }, hit('abyss'));
  CR('Spring Tide: c.5B > 5C > Shift > P.5B > P.236A > Shift > 5B > 3C > jc > j.B > j.C > Shift > P.j.C', ['5B', '5C', '22E', '5B', '236A', '22E', '5B', '3C', 'j9', 'B', 'C', '22E', 'fa', 'C'], 9, [-0.5, 0.5], { tide: true }, hit('pierce', '3C', 'pjC'));
  CR('power state: c.5B > 5C > 623E > dash > 5B > Shift > P.5C > Shift > 2C > jc > j.B > j.C > j.236236A', ['5B', '5C', 'P:623E', 'rn', 'bf2.0', '5B', '22E', '5C', '22E', '2C', 'j9', 'B', 'C', '236236A'], 8, [-0.5, 0.5], { tide: true }, hit('well', 'jConv'));
  // the Essence a combo's hits give is capped at 30
  add('combo: the hits of one combo give at most 30 Essence', () => {
    const info = route(['2B', '5B', '5C', 'P:236A', 'RC', 'rn', '5B', '2C', 'j9', 'B', 'C', '236A'], [-0.5, 0.5], { ess: 0 });
    return { ok: T.maxN >= 6 && ess() <= 30 && ess() >= 15, info: 'ess ' + ess() + ' :: ' + info };
  });
