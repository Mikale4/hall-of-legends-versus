  // ---- the specification's combo routes (section 26), pressed as a player would. TA (a cue) is 'E+' held early,
  // 'wE' the Spotlight settled, 'E-' let go where the route says (+ TA); PA (a showstopper) the same in the Limelight.
  // The spec asks for each to be checked against the real costs, stability, hitstun and recovery; where one doesn't
  // connect as written, docs/characters/caprice.md ("Spec routes") says what does instead and the check follows that.
  const CR = (name, parts, need, x, o, extra) => add('combo ' + name, new Function(`const info = route(${JSON.stringify(parts)}, ${JSON.stringify(x || [-0.6, 0.6])}, ${JSON.stringify(o || {})}); if (T.A().mv && T.A().mv.sc) sceneRun(900); return { ok: T.maxN >= ${need} ${extra || ''}, info: info + ' cues ' + T.A().res + ' fired ' + E.fired() };`));
  const has = (...ids) => '&& ' + ids.map(i => `T.log.includes('A:${i}')`).join(' && ');
  const cues = n => `&& E.fired() >= ${n}`;
  CR('basic light confirm: 5A > 5A > 5B > TA', ['E+', 'wE', 'A', 'A', 'B', 'E-'], 4, null, null, cues(1));
  CR('basic low confirm: 2A > 2B > 3C', ['2A', '2B', '3C'], 3, null, null, has('sweep'));
  CR('low confirm into targeting: 2B > 3C (+ TA) > 22A', ['E+', 'wE', '2B', '3C', 'E-', 'wl', '252A'], 2, null, { res: 4 }, has('sweep', 'wind') + cues(1));
  CR('basic medium confirm: 5B (+ TA) > dash > c.C > 2C', ['E+', 'wE', 'B', 'w8', 'E-!', 'r', 'run1', 'C', '2C'], 4, [-0.8, 0.6], null, has('cC', '2C') + cues(1));
  CR('basic launcher: c.C > 2C > jump cancel > j.A > j.B > j.C > air throw', ['C', '2C', 'j9', 'A', 'B', 'C', 'B+C'], 6, [-0.5, 0.5], null, has('cC', '2C', 'jA', 'jB', 'jC', 'airThrow'));
  CR('aerial targeting: 5B (+ TA) > c.C > 2C > jump cancel > j.B (+ TA) > j.C > air throw', ['E+', 'wE', 'B', 'E-!', 'C', '2C', 'E+', 'j9', 'B', 'E-!', 'C', 'B+C'], 7, [-0.45, 0.5], null, has('cC', '2C', 'jB', 'jC', 'airThrow') + cues(2));
  CR('ground: c.C > 5B (+ TA) > 6B (+ TA) > 6C > (214C) PA', ['E+', 'wE', 'C', 'B!', 'E-!', 'w8', 'E+', '6B', 'E-!', '6C', 'P:214C', 'E+', 'E-'], 7, [-0.5, 0.5], null, has('cC', '5B', '6B', '6C', 'limelight') + cues(3));
  CR('corner: c.C > 2C (+ TA) > 6C (+ TA) > 214C > PA (no wall splat: see caprice.md)', ['E+', 'wE', 'C', '2C', 'E-!', 'E+', '6C', 'E-!', 'P:214C', 'E+', 'E-'], 6, [6.2, 6.9], null, has('cC', '2C', '6C', 'limelight') + cues(3));
  CR('metered: 5B (+ TA) > dash > c.C > 2C > TA > 236236C', ['E+', 'wE', 'B', 'w8', 'E-!', 'r', 'run1', 'C', '2C', 'E+', 'E-', '236236C'], 6, [-0.8, 0.6], null, has('cC', '2C', 'applause') + cues(2));
  CR('full-screen conversion: Typecast > Limelight > PA > PA > Thunderous Applause', ['236A', 'w50', '214C', 'w8', 'E+', 'wE', 'E-', 'E+', 'E-', '236236C'], 3, [-3.4, 3.4], null, has('typecast', 'limelight', 'applause') + cues(2));
  CR('Roman Cancel: 6C (+ TA) > red RC > dash > c.C > 2C > aerial', ['E+', 'wE', '6C', 'E-', 'RC', 'run4', 'C', '2C', 'j9', 'B', 'C', 'B+C'], 6, [-0.9, 0.6], null, has('6C', 'cC', '2C', 'jB') + cues(1));
  CR('resource-positive ending: c.C > 5B (+ TA) > 3C > 22A', ['E+', 'wE', 'C', 'B', 'E-!', '3C', 'wl', '252A'], 4, [-0.5, 0.5], { res: 3 }, has('cC', '5B', 'sweep', 'wind') + ' && T.A().res >= 3' + cues(1));
  CR('ultimate conversion: heavy counter hit > PA > Perfect Timing > The Perfect Punchline', ['B:5B', '6C', 'P:214C', 'E+', 'E-', '623A+C', 'wI', '236236E'], 5, [-0.9, 0.6], null, has('6C', 'limelight', 'perfectTiming', 'punchline'));
