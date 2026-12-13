  // Meniscus Ward (spec 27, renamed): takes ordinary shots; the EX three; strikes pass it
  add('ward: takes a shot (no damage) and breaks after its one', () => {
    T.reset(-1.8, 1.8, { ess: 50 }); press('214E'); free(); const on = !!T.A().ward; bShot(); until(() => !T.A().ward, 120); T.step(10);
    return { ok: on && fl('Ward broken') && hpLostA() === 0 && !T.A().ward, info: 'up ' + on + ' lost ' + hpLostA() + ' ' + __fl.join('/') };
  });
  add('ward: the EX takes three shots', () => {
    T.reset(-1.8, 1.8, { ess: 50 }); press('214A+E'); free(); const n0 = T.A().ward && T.A().ward.n;
    bShot(); until(() => T.A().ward && T.A().ward.n < n0, 120); T.step(30); const n1 = T.A().ward && T.A().ward.n;
    return { ok: n0 === 3 && n1 === 2 && hpLostA() === 0, info: 'n ' + n0 + ' -> ' + n1 };
  });
  add('ward: a strike goes through it', () => {
    T.reset(-0.7, 0.7, { ess: 50 }); press('214E'); free(); T.g.aiDo(T.B(), '5B', 'neutral'); T.step(40);
    return { ok: hpLostA() > 0 && !!T.A().ward, info: 'lost ' + hpLostA() + ' ward ' + JSON.stringify(T.A().ward && { n: T.A().ward.n }) };
  });
  // recoverable health and Reconstruction (spec 30-31)
  add('recoverable: half of a hit stays recoverable (the band)', () => {
    T.reset(-0.7, 0.7); T.g.aiDo(T.B(), 'f5C', 'neutral'); T.step(30); const lost = hpLostA(), r = rec();
    return { ok: lost > 0 && Math.abs(r - lost / 2) <= 1, info: 'lost ' + lost + ' recoverable ' + r };
  });
  add('recoverable: it fades 3 s after the last hit', () => {
    T.reset(-0.7, 0.7); T.g.aiDo(T.B(), 'f5C', 'neutral'); T.step(30); const r0 = rec(); T.step(150); const r1 = rec(); T.step(120); const r2 = rec();
    return { ok: r0 > 0 && r1 === r0 && r2 < r0, info: `${r0} -> ${r1} (at 3 s) -> ${r2}` };
  });
  add('reconstruction: gives back the recoverable health, at most 60 a use, for 40 Essence', () => {
    T.reset(-1.6, 1.6, { ess: 100 }); T.A().u.hp = 970; T.A().u.rec = 30; const h0 = T.A().u.hp;
    press('63214E'); free(200); const h1 = T.A().u.hp, r1 = rec(), e1 = ess();
    T.reset(-1.6, 1.6, { ess: 100 }); T.A().u.hp = 900; T.A().u.rec = 100; T.A().u.recT = 0; press('63214E'); until(() => T.A().mv && T.A().mv.phase === 'rc', 200); const h2 = T.A().u.hp, r2 = rec();
    return { ok: h1 - h0 === 30 && r1 === 0 && e1 === 60 && h2 === 960 && r2 === 40, info: `hp ${h0} -> ${h1}, recoverable ${r1}, ess ${e1} · 900 with 100: -> ${h2}, ${r2} left` };
  });
  add('reconstruction: twice a round', () => {
    T.reset(-1.6, 1.6, { ess: 100 }); const out = [];
    for (let i = 0; i < 3; i++) { T.A().u.hp = 900; T.A().u.rec = 30; T.A().res = 100; T.log.length = 0; __fl.length = 0; press('63214E'); T.step(4); out.push(T.log.join() || __fl.join('/')); free(200); T.step(10); }
    return { ok: out[0] === 'A:recon' && out[1] === 'A:recon' && /Twice/.test(out[2]), info: out.join(' / ') };
  });
  add('reconstruction: nothing recoverable, nothing to mend', () => {
    T.reset(-1.6, 1.6, { ess: 100 }); press('63214E'); T.step(4);
    return { ok: T.log.join() === '' && fl('Nothing to mend'), info: T.log.join() + ' ' + __fl.join('/') };
  });
  // the Liquid Familiar (spec 25) and the Liquid Division (spec 26): one liquid object at a time
  add('familiar: out for 5 s, then gone', () => {
    T.reset(-1.6, 1.6, { ess: 50 }); press('41236E'); T.step(30); const a = !!X.fam(T.A()); T.step(260); const b = !!X.fam(T.A()); T.step(60); const c = !!X.fam(T.A());
    return { ok: a && b && !c, info: `out ${a}, at 4.8 s ${b}, at 5.8 s ${c}` };
  });
  add('familiar: 41236E again sends it at them; it strikes', () => {
    T.reset(-1.0, 1.0, { ess: 50 }); press('41236E'); T.step(30); free(); press('41236E'); T.step(90);
    return { ok: hpLost() > 0 && (tr('fam') || {}).do === 'atk', info: 'dmg ' + hpLost() + ' ' + JSON.stringify(tr('fam')) };
  });
  add('familiar: 41236[E] held: it bursts (the eruption)', () => {
    // (it swells in front of them and bursts: a rival close in front)
    T.reset(-0.7, 0.7, { ess: 50 }); press('41236E'); T.step(30); free();
    T.motion('41236', null, 2); T.down('E'); T.step(14); T.up('E'); T.dir(5); T.step(90);
    return { ok: hpLost() > 0 && (tr('fam') || {}).do === 'erupt', info: 'dmg ' + hpLost() + ' ' + JSON.stringify(tr('fam')) };
  });
  add('division: refused while the familiar is out (one liquid object)', () => {
    T.reset(-1.6, 1.6, { ess: 100, prim: true }); T.g.ps.shift(T.A(), false); press('41236E'); T.step(30); free();
    press('22E'); free(); T.log.length = 0; __fl.length = 0; press('41236A'); T.step(4);
    return { ok: T.log.join() === '' && __fl.length > 0, info: '[' + T.log.join() + '] ' + __fl.join('/') + ' prim ' + prim() };
  });
  // the teleports (spec 24): back, forward, behind; out of a move they cost Essence
  add('teleports: 22A back, 22B forward, 22C behind them', () => {
    const out = [];
    T.reset(-1.0, 1.0); press('22A'); free(); out.push(+(T.A().x + 1.0).toFixed(2));
    T.reset(-1.6, 1.6); press('22B'); free(); out.push(+(T.A().x + 1.6).toFixed(2));
    T.reset(-1.0, 1.0); press('22C'); free(); out.push(+(T.A().x - T.B().x).toFixed(2));
    return { ok: out[0] < -0.5 && out[1] > 0.5 && out[2] > 0, info: `back ${out[0]} forward ${out[1]} behind (A - B) ${out[2]}` };
  });
  add('teleports: both sides of the screen (behind, from the right)', () => {
    T.reset(1.0, -1.0); press('22C'); free(); const d = T.A().x - T.B().x;
    return { ok: d < 0, info: 'A - B ' + d.toFixed(2) };
  });
  add('teleports: out of a move it costs 15 Essence', () => {
    T.reset(-0.5, 0.5, { ess: 40 }); press('5B'); landed(); press('22B'); T.step(4); const sc = tr('spaceCost');
    return { ok: !!sc && sc.paid === 15 && ess() <= 27, info: JSON.stringify(sc) + ' ess ' + ess() };
  });
  // Celestial Lightning (spec 20): where it strikes by the stick: 4 close, 5 middle, 6 far
  add('lightning: 4 / 5 / 6 held choose close, middle and far', () => {
    const out = [];
    for (const h of [4, 5, 6]) {
      T.reset(-1.6, 1.6, { ess: 50 }); T.motion('236', null, 2); T.dir(h); T.down('C'); T.step(3); T.up('C'); T.step(30); out.push((tr('zone') || {}).z); T.dir(5); T.step(100);
    }
    return { ok: out.join() === 'close,mid,far', info: out.join(' ') };
  });
  // the projectile rule: one of theirs out at a time; a volley is one move
  add('projectile rule: a second Tidal Formula waits until the first has resolved', () => {
    // (the rival can't be touched, so the shot flies on)
    T.reset(-2.4, 2.4, { ess: 50 }); T.B().inv = 3; press('236A'); until(() => mine() > 0, 40); free(); const out = mine(); T.log.length = 0; __fl.length = 0; press('236A'); T.step(4);
    return { ok: out > 0 && T.log.join() === '' && fl('Still out'), info: 'out ' + out + ' [' + T.log.join() + '] ' + __fl.join('/') };
  });
  add('projectile rule: the EX Violet Inferno\'s two shots are one volley', () => {
    T.reset(-2.4, 2.4, { ess: 50 }); press('236B+E'); T.step(30); const n = mine();
    return { ok: n === 2 && T.log.join() === 'A:infernoEX', info: 'shots ' + n + ' ' + T.log.join() };
  });
  // Spring Tide (spec 32): 100 Essence, 15 s; its specials spend its time
  add('tide: needs 100 Essence; takes all of it; lasts 15 s', () => {
    T.reset(-1.6, 1.6, { ess: 90 }); press('4A+E'); T.step(4); const a = T.log.join();
    T.reset(-1.6, 1.6, { ess: 100 }); press('4A+E'); until(() => T.A().inst > 0, 120); const t0 = T.D().simT, e = ess(); until(() => !(T.A().inst > 0), 1000);
    const s = T.D().simT - t0;
    return { ok: a === '' && e === 0 && Math.abs(s - 15) < 0.2, info: `at 90: [${a}] · ess ${e} · lasted ${s.toFixed(2)} s` };
  });
  add('tide: the Abyssal Well and Reality Revision spend 3 and 4 s of it', () => {
    // (less the time that ran out while the command was typed)
    T.reset(-1.6, 1.6, { tide: true }); let i0 = T.A().inst, s0 = T.D().simT; press('623E'); T.step(3); const d1 = Math.round((i0 - T.A().inst - (T.D().simT - s0)) * 60);
    free(200); T.step(60); T.reset(-1.6, 1.6, { tide: true }); i0 = T.A().inst; s0 = T.D().simT; press('6246E'); T.step(3); const d2 = Math.round((i0 - T.A().inst - (T.D().simT - s0)) * 60);
    return { ok: Math.abs(d1 - 180) <= 2 && Math.abs(d2 - 240) <= 2, info: `well ${d1} f, revision ${d2} f` };
  });
  add('tide: the first replication is free', () => {
    T.reset(-1.6, 1.6, { tide: true, ana: 3, ess: 10 }); press('236E'); T.step(4); const a = T.log.join(), e = ess();
    return { ok: a === 'A:rep_any' && e === 10, info: `[${a}] ess ${e}` };
  });
  add('genesis: the low-health ultimate in the Tide; The Endless Abyss otherwise', () => {
    T.g.settings.trainHp = 'low';
    T.reset(-0.8, 0.8, { tide: true }); T.A().u.hp = 200; press('236236C'); T.step(4); const a = T.log.join(); sceneRun(); const d = hpLost();
    T.reset(-0.8, 0.8, {}); T.A().u.hp = 200; press('236236C'); T.step(4); const b = T.log.join(); sceneRun();
    T.g.settings.trainHp = 'full';
    return { ok: a === 'A:genesis' && b === 'A:abyss' && d > 300, info: `${a} (${d}) / ${b}` };
  });
  // the aerial specifics: Gravity Drop's landing wave; Astral Rush spends the air dash
  add('j.2C: the landing shockwave hits a grounded rival the drop itself missed (behind them too)', () => {
    T.reset(-1.4, 1.4); T.dir(8); T.step(4); T.dir(5); until(() => T.A().y > 1.4, 40); T.B().x = T.A().x - 0.9; press('2C'); T.step(80);
    return { ok: hitBy('j2Cw') && !hitBy('j2C'), info: '[' + __hl.join('>') + '] dmg ' + hpLost() };
  });
  add('j.6C: Astral Rush uses up the air dash', () => {
    T.reset(-1.6, 1.6); T.dir(8); T.step(4); T.dir(5); T.step(8); const a0 = T.A().adash; press('6C'); T.step(4); const a1 = T.A().adash, id = T.A().mv && T.A().mv.id;
    return { ok: a0 === 1 && a1 === 0 && id === 'j6C', info: `air dash ${a0} -> ${a1} (${id})` };
  });
