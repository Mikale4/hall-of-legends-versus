  // ----------------------------------------------------------------------------------------------- systems --
  // Essence (spec 29): starts at 25; hits give 1 / 2 / 4 by strength, an elemental special 5; at most 30 from hits a combo
  add('essence: light, medium, heavy and special hits give 1, 2, 4 and 5', () => {
    const got = [];
    for (const [c, x] of [['5A', 0.55], ['5B', 0.5], ['5C', 0.8], ['236A', 0.9]]) {
      T.reset(-x, x, { ess: 25 }); press(c); landed(); T.step(30); got.push(ess() - 25);
    }
    return { ok: got.join() === '1,2,4,5', info: got.join(' ') };
  });
  add('essence: a combo earns at most 30 from its hits', () => {
    T.reset(-0.5, 0.5, { ess: 0 });
    const r = route(['5B', '5C', '236A', 'w30', '5B', '5C', '236A'], [-0.5, 0.5], { ess: 0 });
    const c = ess();
    // (the same combo run raw: every hit's share, uncapped, is over 30)
    return { ok: c <= 30 && c >= 10, info: 'essence ' + c + ' :: ' + r };
  });
  add('essence: a move it cannot pay for is refused (too little Essence)', () => {
    T.reset(-1.6, 1.6, { ess: 10 }); press('41236E'); T.step(4);
    const a = T.log.join(), f = __fl.join('/');
    T.step(60); T.reset(-1.6, 1.6, { ess: 20 }); press('41236E'); T.step(30); const b = T.log.join(), e = ess();
    return { ok: a === '' && /Essence/.test(f) && b === 'A:fam' && e === 5, info: `10: [${a}] ${f} / 20: [${b}] left ${e}` };
  });
  // Analysis (spec 21): three segments; an assimilation that takes the rival's attack in fills one
  add('analysis: Projectile Assimilation takes a shot in: a segment and Essence', () => {
    T.reset(-1.8, 1.8, { ess: 25 }); bShot(); T.step(14); press('214A'); until(() => tr('assim'), 90); T.step(10);
    const a = tr('assim');
    return { ok: !!a && a.ranged && ana() === 1 && ess() > 25 && hpLostA() === 0, info: JSON.stringify(a) + ' ana ' + ana() + ' ess ' + ess() };
  });
  add('analysis: Projectile Assimilation does not take a strike (the strike hits)', () => {
    T.reset(-0.7, 0.7); press('214A'); T.step(2); T.g.aiDo(T.B(), '5B', 'neutral'); T.step(40);
    return { ok: !tr('assim') && hpLostA() > 0 && ana() === 0, info: 'lost ' + hpLostA() + ' assim ' + JSON.stringify(tr('assim')) };
  });
  add('analysis: Physical Assimilation takes a strike in and answers it', () => {
    T.reset(-0.7, 0.7); press('214B'); T.step(2); T.g.aiDo(T.B(), '5B', 'neutral'); T.step(60);
    const a = tr('assim');
    return { ok: !!a && !a.ranged && ana() === 1 && hpLostA() === 0 && hpLost() > 0, info: JSON.stringify(a) + ' lostB ' + hpLost() };
  });
  add('analysis: Physical Assimilation does not take a shot (it hits them)', () => {
    T.reset(-1.8, 1.8); bShot(); T.step(20); press('214B'); T.step(60);
    return { ok: !tr('assim') && hpLostA() > 0, info: 'lost ' + hpLostA() };
  });
  add('analysis: a throw beats an assimilation stance', () => {
    T.reset(-0.4, 0.4); press('214B'); T.step(3); T.g.aiDo(T.B(), 'throw', 'neutral'); T.step(80);
    return { ok: !tr('assim') && hpLostA() > 0, info: 'lost ' + hpLostA() + ' B ' + T.log.join() };
  });
  add('analysis: the EX (Complete Assimilation) gives two segments', () => {
    T.reset(-1.8, 1.8, { ess: 50 }); bShot(); T.step(14); press('214A+C'); until(() => tr('assim'), 90); T.step(10);
    return { ok: ana() === 2, info: 'ana ' + ana() + ' ' + JSON.stringify(tr('assim')) };
  });
  add('analysis: Absolute Assimilation completes it at once and gives 30 Essence', () => {
    T.reset(-0.5, 0.5, { ess: 0 }); press('214214B'); sceneRun();
    return { ok: ana() === 3 && ess() === 30, info: 'ana ' + ana() + ' ess ' + ess() };
  });
  // replication (spec 22-23): full Analysis opens one technique of this rival's; 20 Essence a use
  add('replication: refused until the Analysis is full, then the rival\'s copy for 20 Essence', () => {
    T.reset(-1.6, 1.6, { ess: 50, ana: 2 }); press('236E'); T.step(4); const a = T.log.join(), f = __fl.join('/');
    T.step(40); T.reset(-1.6, 1.6, { ess: 50, ana: 3 }); press('236E'); T.step(4); const b = T.log.join(), e = ess();
    return { ok: a === '' && /Not read yet/.test(f) && b === 'A:rep_any' && e === 30, info: `ana 2: [${a}] ${f} / ana 3: [${b}] ess ${e}` };
  });
  add('replication: every fighter of the roster has a profile, and the mirror copies a static one', () => {
    const M = T.A().C.moves, keys = ['bulwark', 'myriad', 'ordeal', 'caprice', 'halcyon', 'crucible', 'exodus', 'ruckus', 'elegy', 'cinnabar', 'palimpsest'];
    const miss = keys.filter(k => !M['rep_' + k] || !M['repx_' + k]);
    const mir = M.rep_palimpsest;
    return { ok: !miss.length && mir && !/rep/.test(mir.repSrc || '') && !!M.rep_any, info: (miss.join(' ') || 'all ' + keys.length) + ' · mirror ' + (mir && mir.name) };
  });
  // the forms (spec 13): 22E free from neutral; resources shared
  add('forms: 22E changes form for free, and back; health, Tension, Essence and Analysis are shared', () => {
    // (training tops health up to what is recoverable: 300 of it keeps 700 there)
    T.reset(-1.6, 1.6, { ess: 40, ana: 2 }); T.A().u.hp = 700; T.A().u.rec = 300; T.A().u.recT = 0; const t0 = T.g.battle.tension.A;
    press('22E'); free(); const p1 = prim(), e1 = ess(), a1 = ana(), h1 = T.A().u.hp;
    press('22E'); free(); const p2 = prim();
    return { ok: p1 && !p2 && e1 === 40 && a1 === 2 && h1 === 700 && T.g.battle.tension.A === t0, info: `prim ${p1} -> ${p2} ess ${e1} ana ${a1} hp ${h1}` };
  });
  add('forms: a transform cancel out of a hit costs 15 Essence and keeps the combo', () => {
    const r = route(['5B', '22E', '5B'], [-0.5, 0.5], { ess: 40 }); const t = tr('tc');
    return { ok: !!t && t.paid === 15 && prim() && oneCombo() && T.maxN >= 2 && hitBy('p5B'), info: JSON.stringify(t) + ' ess ' + ess() + ' :: ' + r };
  });
  add('forms: twice a combo (a third cancel is refused)', () => {
    const r = route(['5B', '22E', '5B', '22E', '5B', '22E'], [-0.5, 0.5], { ess: 100 }); const t = tr('tc');
    // (two cancels: Primordial, then Humanoid; the third is refused, so they end in the Humanoid with 70 Essence)
    return { ok: t && t.n === 2 && !prim() && ess() >= 70 - 10 && ess() <= 70 + 10, info: JSON.stringify(t) + ' prim ' + prim() + ' ess ' + ess() + ' :: ' + r };
  });
  add('forms: a change of form in the air gives back no air action', () => {
    T.reset(-1.6, 1.6); T.dir(9); T.step(8); T.dir(5); T.step(4); T.dir(6); T.step(1); T.dir(5); T.step(1); T.dir(6); T.step(3); T.dir(5);
    const ad = T.A().adash; T.step(4); press('22E'); T.step(14); const ad2 = T.A().adash, j2 = T.A().jumps;
    return { ok: ad === 0 && ad2 === 0, info: 'air dash after dashing ' + ad + ', after the shift ' + ad2 + ' jumps ' + j2 + ' prim ' + prim() };
  });
  add('forms: the Primordial\'s low body still takes an ordinary mid (spec validation 25)', () => {
    T.reset(-0.7, 0.7, { prim: true }); T.g.aiDo(T.B(), '5B', 'neutral'); T.step(40);
    return { ok: hpLostA() > 0, info: 'lost ' + hpLostA() };
  });
