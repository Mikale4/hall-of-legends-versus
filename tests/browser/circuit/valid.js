  // ---- the rest of the specification's validation list (section 43): both facings, the Roman Cancel and the Shield
  // against his resources, blocked Streaks, every EX's meter
  add('Facing left: a Streak goes through and ends facing them; darts fly left; Updraft goes left', () => {
    T.reset(1.2, -0.6); const d0 = T.A().dir; press('623A'); free(80);
    const st = T.A().x < T.B().x && T.A().dir === 1 && hpLost() > 0;
    T.reset(3.4, -3.4); press('236A'); T.step(14); const x1 = T.D().projs.filter(q => q.life > 0 && q.F === T.A()).map(q => q.x); T.step(6);
    const x2 = T.D().projs.filter(q => q.life > 0 && q.F === T.A()).map(q => q.x), darts = x1.length && x2.length && x2[0] < x1[0];
    T.reset(2.0, -2.0); press('214B'); T.step(24); const up = T.A().x < 1.7;
    return { ok: d0 === -1 && st && darts && up, info: `streak ${st}, darts ${x1[0]?.toFixed(2)} -> ${x2[0]?.toFixed(2)}, updraft x ${T.A().x.toFixed(2)}` };
  });
  add('Roman Cancel gives no Dash Charge back (after a Streak, red or blue)', () => {
    T.reset(-1.2, 0.6); press('623A'); landed(); part('RC'); T.step(20); const red = T.A().res, rr = fl('Red Roman Cancel');
    T.reset(-3.4, 3.4); press('623A'); T.step(40); part('RC'); T.step(20); const blue = T.A().res;
    return { ok: rr && red === 0 && blue === 0, info: `red RC ${rr}: charge ${red}; later RC: charge ${blue} ` + __fl.join('|') };
  });
  add('Shield is not Still Water: it works during Still Water’s cooldown and doesn’t start it', () => {
    T.reset(-0.6, 0.6); press('214A'); free(120); const cd = T.A().cd.refl || 0; press('D'); T.step(4); const sh1 = T.A().mv && T.A().mv.kind === 'shield';
    T.reset(-0.6, 0.6); press('D'); T.step(4); const sh2 = T.A().mv && T.A().mv.kind === 'shield'; free(60);
    return { ok: cd > 0 && sh1 && sh2 && !(T.A().cd.refl > 0), info: `Still Water cooldown ${cd.toFixed ? cd.toFixed(2) : cd}; shield then ${sh1}; shield alone ${sh2}, Still Water cooldown after it ${T.A().cd.refl || 0}` };
  });
  add('A blocked Streak earns no reset, and its charge stays spent', () => {
    T.reset(-1.2, 0.6, { dummy: 'guard' }); press('623A'); T.step(60);
    return { ok: T.log[0] === 'A:streakA' && __fl.includes('Block') && T.A().res === 0 && !fl('Reset'), info: T.log.join() + ' charge ' + T.A().res + ' ' + __fl.join('|') };
  });
  add('Every EX spends 25 Tension', () => {
    const EX = [['236A+C', 'storm'], ['623A+C', 'phantom'], ['214A+C', 'mirrorLake'], ['421A+C', 'updraftEX'], ['41236A+C', 'wheel'], ['22A+C', 'overclock'], ['j.236A+C', 'jStorm'], ['j.623A+C', 'jPhantom']];
    const bad = [];
    for (const [cmd, id] of EX) { T.reset(-3, 3, { fill: false, res: id === 'overclock' ? 0 : 1 }); press(cmd); T.step(12); const t = Math.round(T.g.battle.tension.A); if (!T.log.includes('A:' + id) || t !== 75) bad.push(`${cmd}: ${T.log.join()} ${t}`); }
    return { ok: !bad.length, info: bad.join('; ') || 'all eight' };
  });
  add('Without the Tension, each EX does its plain version', () => {
    const EX = [['236A+C', 'darts'], ['623A+C', 'streakA'], ['214A+C', 'stillWater'], ['421A+C', 'updraft'], ['41236A+C', 'crescent'], ['j.236A+C', 'jDarts'], ['j.623A+C', 'jStreakA']];
    const bad = [];
    for (const [cmd, id] of EX) { T.reset(-3, 3, { fill: false, ten: 10 }); press(cmd); T.step(12); if (!T.log.includes('A:' + id)) bad.push(`${cmd}: ${T.log.join()}`); }
    return { ok: !bad.length, info: bad.join('; ') || 'all seven' };
  });
