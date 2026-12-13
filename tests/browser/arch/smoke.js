  // ------------------------------------------------------------------------------------------------- smoke --
  // every command starts its move in its form, with no page error (Essence and Analysis full, so nothing is refused for
  // the cost; the moves that need something out or a state are checked with it)
  add('smoke: every Humanoid ground command starts its move', () => SMK([['5A', '5A'], ['5B', 'f5B'], ['5C', '5C'], ['5E', 'dust'], ['2A', '2A'], ['2B', '2B'], ['2C', '2C'],
    ['2E', 'sweep'], ['6A', '6A'], ['6B', '6B'], ['6C', '6C'], ['4B', '4B'], ['4C', '4C'], ['3B', '3B'], ['3C', '3C'], ['6E', '6E'], ['4E', 'dissolve'],
    ['236A', 'tidal'], ['236B', 'inferno'], ['236C', 'lightning'], ['623A', 'tempA'], ['623B', 'tempB'], ['623C', 'tempC'], ['214A', 'assimA'], ['214B', 'assimB'],
    ['214C', 'assimC'], ['22A', 'tpBack'], ['22B', 'tpFwd'], ['22C', 'tpBehind'], ['214E', 'ward'], ['41236A', 'domA'], ['41236B', 'domB'], ['41236C', 'domC'],
    ['41236E', 'fam'], ['22E', 'xform']], { ess: 100, ana: 0 }));
  add('smoke: every Humanoid EX, super and ultimate starts its move', () => SMK([['236A+C', 'tidalEX'], ['236B+E', 'infernoEX'], ['236C+E', 'lightningEX'],
    ['623A+C', 'tempEX'], ['214A+C', 'assimEX'], ['22A+C', 'tpEX'], ['214A+E', 'wardEX'], ['41236A+C', 'domEX'], ['236236A', 'conv'], ['214214A', 'reconSuper'],
    ['236236B', 'archive'], ['236236C', 'abyss'], ['4A+E', 'tide']], { ess: 100 }, 400));
  add('smoke: every Primordial command starts its move', () => SMK([['5A', 'p5A'], ['5B', 'p5B'], ['5C', 'p5C'], ['5E', 'pDust'], ['2A', 'p2A'], ['2B', 'p2B'], ['2C', 'p2C'],
    ['2E', 'pSweep'], ['6A', 'p6A'], ['6B', 'p6B'], ['6C', 'p6C'], ['4B', 'p4B'], ['4C', 'p4C'], ['3B', 'p3B'], ['3C', 'p3C'], ['6E', 'p6E'], ['4E', 'pCompress'],
    ['236A', 'pierce'], ['236B', 'tidalBody'], ['236C', 'eruption'], ['236A+C', 'surge'], ['623A', 'sprA'], ['623B', 'sprB'], ['623C', 'sprC'], ['623A+C', 'sprEX'],
    ['41236A', 'divA'], ['41236B', 'divB'], ['41236C', 'divC'], ['22E', 'xform']], { ess: 100, prim: true }));
  add('smoke: the Primordial command grabs start (Envelopment)', () => SMK([['63214A', 'envA'], ['63214B', 'envB'], ['63214C', 'envC'],
    ['63214A+C', 'envEX']], { ess: 100, prim: true }, 400, 0.5));
  // (the supers are the Humanoid's: the spec's Primordial keeps assimilation, the teleports, Form Shift, the copy and the
  // barrier, and its "Shift > H.5B > 236236B" routes go back to the Humanoid for them; 236236 holds a 623, so it reads
  // as Fountain)
  add('smoke: in the Primordial the super commands give its own moves (no supers)', () => SMK([['214214B', 'assimB'], ['236236A', 'sprA']], { ess: 100, prim: true }, 300));
  add('smoke: Humanoid air moves', () => SMK([['j.A', 'jA'], ['j.B', 'jB'], ['j.C', 'jC'], ['j.E', 'airDust'], ['j.2A', 'j2A'], ['j.2B', 'j2B'], ['j.2C', 'j2C'],
    ['j.6C', 'j6C'], ['j.236A', 'jTidal'], ['j.236B', 'jInferno'], ['j.236C', 'jLightning'], ['j.214A', 'jAssimA'], ['j.214B', 'jAssimB'], ['j.214C', 'jAssimC'],
    ['j.22A', 'jtpBack'], ['j.22B', 'jtpFwd'], ['j.22C', 'jtpDown']], { ess: 100 }, 160));
  add('smoke: Primordial air moves', () => SMK([['j.A', 'pjA'], ['j.B', 'pjB'], ['j.C', 'pjC'], ['j.E', 'pAirDust'], ['j.2A', 'pj2A'], ['j.2B', 'pj2B'], ['j.2C', 'pj2C'],
    ['j.6C', 'pj6C']], { ess: 100, prim: true }, 160));
  add('smoke: throws in both forms (B+C forward, 4B+C back)', () => {
    const out = [];
    for (const prim of [false, true]) {
      T.reset(-0.45, 0.45, { prim }); press('B+C'); T.step(2); out.push(T.log.join()); T.step(200);
      T.reset(-0.45, 0.45, { prim }); press('4B+C'); T.step(2); out.push(T.log.join()); T.step(200);
    }
    return { ok: out.every((s, i) => s === (i % 2 ? 'A:backThrow' : 'A:throw')), info: out.join(' / ') };
  });
  // the moves that need something: the familiar's command needs the familiar out; a replicated technique needs Analysis
  // complete (against the testbed: the generic fallback); the Tide's two specials need the Tide
  add('smoke: the moves that need a state (familiar command, replication, Tide specials)', () => {
    const out = [];
    T.reset(-1.6, 1.6, { ess: 100 }); press('41236E'); T.step(40); free(); T.step(10); T.log.length = 0; press('41236E'); T.step(2); out.push('famAtk ' + T.log.join()); T.step(200);
    T.reset(-1.6, 1.6, { ess: 100, ana: 3 }); press('236E'); T.step(2); out.push('rep ' + T.log.join()); T.step(250);
    T.reset(-1.6, 1.6, { ess: 100, ana: 3 }); press('236A+E'); T.step(2); out.push('repx ' + T.log.join()); T.step(250);
    T.reset(-1.6, 1.6, { tide: true }); press('623E'); T.step(2); out.push('well ' + T.log.join()); T.step(250);
    T.reset(-1.6, 1.6, { tide: true }); press('6246E'); T.step(2); out.push('revision ' + T.log.join()); T.step(250);
    T.reset(-1.6, 1.6, { ess: 100 }); T.A().u.hp = T.A().u.max - 80; T.A().u.rec = 60; press('63214E'); T.step(2); out.push('recon ' + T.log.join()); T.step(250);
    const want = ['famAtk A:famAtk', 'rep A:rep_any', 'repx A:repx_any', 'well A:well', 'revision A:revision', 'recon A:recon'];
    return { ok: out.every((s, i) => s === want[i]), info: out.join(' / ') };
  });
  // every scene plays through to its end and lands its damage
  add('smoke: the grab and counter scenes play (Envelopment, Infinite Reconstruction, Absolute Assimilation)', () => {
    const out = [], ids = [];
    for (const [c, id, o, x, pre] of [['63214A', 'envA', { prim: true }, 0.5], ['63214A+C', 'envEX', { prim: true, ess: 100 }, 0.5], ['214214A', 'reconSuper', { ess: 100 }, 0.6, '5B'],
      ['214214B', 'assimSuper', { ess: 100 }, 0.5]]) {
      T.reset(-x, x, o); press(c); if (pre) { T.step(2); T.g.aiDo(T.B(), pre, 'neutral'); }
      const a = sceneRun(); out.push(id + ' ' + JSON.stringify(a) + ' ' + hpLost()); ids.push(a.sc && a.sc.id === id && hpLost() > 0 && !a.cine);
    }
    return { ok: ids.every(Boolean), info: out.join(' / ') };
  });
  add('smoke: the strike scenes play (Archive, The Endless Abyss)', () => {
    const out = [], ids = [];
    for (const [c, id] of [['236236B', 'archive'], ['236236C', 'abyss']]) {
      T.reset(-0.8, 0.8, { ess: 100 }); press(c); const a = sceneRun(); out.push(id + ' ' + JSON.stringify(a) + ' ' + hpLost()); ids.push(a.sc && a.sc.id === id && hpLost() > 0 && !a.cine);
    }
    return { ok: ids.every(Boolean), info: out.join(' / ') };
  });
