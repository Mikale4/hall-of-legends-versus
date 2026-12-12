  // ---- spec section 35 (the input conflicts), section 24 (Reverse Beat beside the cues), section 25 (Roman Cancel,
  // Shield, Burst), both facings, the projectile rule, the air actions
  await p.evaluate(() => {
    // the frame each cue went out on (counted from now), over n frames
    window.fireTimes = (n, during) => { const out = []; let f0 = E.fired(); for (let k = 0; k < n; k++) { if (during) during(k); T.step(1); if (E.fired() > f0) { out.push(k); f0 = E.fired(); } } return out; };
    window.rc = () => { T.g.inBtn(1, 'Trc', 'rc', true); T.step(3); T.g.inBtn(1, 'Trc', 'rc', false); };
  });
  // ---- each command reads as itself
  for (const [seq, id, o] of [
    ['236C', 'placesPlease'], ['214C', 'limelight'], ['22A', 'wind', { res: 2 }], ['214A', 'between'], ['236A', 'typecast'], ['236B', 'pratfall'],
    ['214B', 'understudy'], ['421B', 'falseExit'], ['22B', 'marker'], ['236A+C', 'typecastEX'], ['214A+C', 'betweenEX'], ['22A+C', 'windEX', { res: 1 }],
    ['623A+C', 'perfectTiming'], ['236236C', 'applause'], ['214214A', 'method'], ['214214C', 'stage'],
  ]) add(`Input: ${seq} is ${id}`, new Function(`T.reset(-2.6, 2.6, ${JSON.stringify(o || {})}); press('${seq}'); T.step(20); const ok = firstIs('${id}'); if (T.A().mv && T.A().mv.sc) sceneRun(); return { ok, info: T.log.join() + ' ' + __fl.join('|') };`));
  add('Input: 236236E is the ultimate when there is full Tension, and no cue comes out of that E', () => {
    T.reset(-3.2, 2.6); press('236236E'); const r = sceneRun(700);
    return { ok: T.log[0] === 'A:punchline' && E.fired() === 0 && r.sc, info: T.log.join() + ' fired ' + E.fired() };
  });
  add('Input: 236236E while targeting is up is still the ultimate (no cue first)', () => {
    T.reset(-3.2, 2.6); press('236C'); T.step(20); E.settle(); press('236236E'); const r = sceneRun(700);
    return { ok: T.log.includes('A:punchline') && E.fired() === 0 && r.sc, info: T.log.join() + ' fired ' + E.fired() + ' ' + E.A().log.map(e => e.what).join('>') };
  });
  add('Input: 236B+E and 214B+E while targeting is up are the EX moves (no cue)', () => {
    T.reset(-3.0, 2.6); press('236C'); T.step(20); press('236B+E'); T.step(40); const a = T.log.join(), fa = E.fired();
    T.reset(-3.0, 2.6); press('236C'); T.step(20); press('214B+E'); T.step(40); const b = T.log.join(), fb = E.fired();
    return { ok: a.includes('A:pratfallEX') && b.includes('A:understudyEX') && fa === 0 && fb === 0, info: `${a} fired ${fa} / ${b} fired ${fb}` };
  });
  add('Input: a release of E inside a physical attack fires the cue and the attack carries on', () => {
    T.reset(-0.8, 0.6); E.hold(); T.step(8); E.settle(0.12, 60); press('5B'); T.step(1); E.let(); const ids = []; let fired = 0;
    for (let k = 0; k < 30; k++) { T.step(1); if (E.fired() && !fired) { fired = 1; ids.push(T.A().mv && T.A().mv.id); } }
    return { ok: E.fired() === 1 && ids[0] === '5B' && hpLost() >= 60, info: `fired ${E.fired()} during ${ids[0]} hp-${hpLost()} ` + T.log.join() };
  });
  // holding E must not get in the way of the universal chords (spec section 35)
  add('Input: holding E, A+B is still the dash', () => {
    T.reset(-3.0, 2.6); E.hold(); T.step(10); T.down('A'); T.down('B'); T.step(4); T.up('A'); T.up('B'); const m = T.A().mode; T.step(10); E.let(); T.step(30);
    return { ok: ['dash', 'run'].includes(m), info: m + ' ' + T.log.join() };
  });
  add('Input: holding E, B+C is still the throw', () => {
    T.reset(-0.5, 0.5); E.hold(); T.step(10); T.down('B'); T.down('C'); T.step(3); T.up('B'); T.up('C'); T.step(60); const ok = T.log.includes('A:throw') && hpLost() > 0; E.let(); T.step(20);
    return { ok, info: T.log.join() + ' hp-' + hpLost() };
  });
  add('Input: holding E, A+B+C is still the Roman Cancel (out of a blocked 5B)', () => {
    T.reset(-0.8, 0.6, { dummy: 'guard' }); E.hold(); T.step(6); press('5B'); let k = 0; while (!(T.A().mv && T.A().mv.blk) && k < 20) { T.step(1); k++; } rc(); T.step(30); E.let(); T.step(30);
    return { ok: __fl.some(x => /Roman Cancel/.test(x)), info: __fl.join('|') };
  });
  add('Input: holding E, A+D is still the Burst (while hit)', () => {
    T.reset(-0.6, 0.6); E.hold(); T.step(4); T.g.aiDo(T.B(), 'dpC', 'neutral'); T.step(20); const m = T.A().mode; T.down('A'); T.down('D'); T.step(3); T.up('A'); T.up('D'); T.step(40); E.let(); T.step(20);
    return { ok: __fl.includes('Psych Burst!'), info: m + ' ' + __fl.join('|') };
  });
  // ---- Shield out of targeting (spec section 12)
  add('Shield from targeting: targeting ends, a short delay, no cue from the E still held', () => {
    T.reset(-0.8, 0.6); E.hold(); T.step(12); const st = E.st(); T.tap('D'); T.step(2); const st2 = E.st(), m = T.A().mv; T.step(20); E.let(); T.step(30);
    return { ok: st === 'std' && st2 === 'off' && m && m.kind === 'shield' && E.fired() === 0 && E.A().log.some(e => e.what === 'off' && e.x === 'shield'), info: `${st}>${st2} ${m && m.id} fired ${E.fired()} ` + E.A().log.map(e => e.what + (e.x ? '(' + e.x + ')' : '')).join('>') };
  });
  add('Shield and Shield Counter work out of targeting too', () => {
    T.reset(-0.6, 0.6); E.hold(); T.step(10); T.tap('D'); T.step(2); T.g.aiDo(T.B(), '5B', 'neutral'); T.step(10); T.tap('D'); T.step(40); E.let(); T.step(20);
    return { ok: __fl.includes('Shield!') && T.log.includes('A:shieldCounter') && hpLostA() === 0, info: __fl.join('|') + ' ' + T.log.join() };
  });
  // ---- Reverse Beat beside the cues (spec section 24)
  // (a chain: all of it combos, or each part came out as a cancel, the engine calling it a Reverse Beat)
  for (const r of [['5A', '5B', '5C'], ['2A', '2B', '3C'], ['5C', '5B', '2A'], ['2C', '5A'], ['5B', '2A'], ['2B', '5A']]) add(`Reverse Beat: ${r.join(' > ')}`, new Function(`const s = route(${JSON.stringify(r)}, [-0.55, 0.55]); const all = T.log.filter(x => x.startsWith('A:')).length === ${r.length}; return { ok: all && (T.maxN >= ${r.length} || (T.maxN >= 2 && __fl.includes('Reverse Beat'))), info: s };`));
  add('Reverse Beat: a cue does not refresh the string (5B > cue > 5B is not a chain)', () => {
    T.reset(-0.8, 0.6); E.hold(); T.step(8); E.settle(0.12, 60); press('5B'); let k = 0; while (!(T.A().mv && T.A().mv.hit) && k < 20) { T.step(1); k++; }
    const m1 = T.A().mv; E.let(); T.step(4); press('5B'); let cancel = false; for (let n = 0; n < 40; n++) { T.step(1); if (T.A().mv && T.A().mv !== m1 && T.A().mv.id === '5B' && m1.t < m1.st + m1.ac + m1.rc - 2 / 60) cancel = true; }
    return { ok: !cancel && E.fired() === 1, info: T.log.join() + ' cancel ' + cancel + ' fired ' + E.fired() };
  });
  // ---- Roman Cancel must not restore or duplicate anything (spec section 25)
  add('Roman Cancel: no cues or Composure back, no second understudy, no second impact', () => {
    T.reset(-0.8, 0.6, { res: 3 }); E.hold(); T.step(8); E.settle(0.12, 60); press('5B'); T.step(2); E.let(); let k = 0; while (!(T.A().mv && T.A().mv.hit) && k < 20) { T.step(1); k++; }
    const r0 = T.A().res, c0 = E.A().comp; rc(); T.step(2); const r1 = T.A().res, c1 = E.A().comp, imps = T.g.aim.imps().length; T.step(30);
    T.reset(-2.0, 2.0); press('214B'); T.step(12); rc(); T.step(30); const dec = T.g.aim.decoys().length;
    return { ok: __fl.some(x => /Roman Cancel/.test(x)) && r1 === r0 && c1 <= c0 + 0.5 && imps <= 1 && dec === 1 && E.fired() === 0, info: `cues ${r0}>${r1} comp ${c0.toFixed(1)}>${c1.toFixed(1)} impacts ${imps} decoys ${dec} ` + __fl.join('|') };
  });
  add('Roman Cancel does not cut a cue\'s recovery (the next cue still waits 16 frames)', () => {
    T.reset(-0.8, 0.6); E.hold(); T.step(8); E.settle(0.12, 60); press('5B'); T.step(1); E.let();
    // (the Roman Cancel's slow time stretches it in frames; the cue's own recovery runs on the same clock)
    const t = fireTimes(160, k => { if (k === 6) rc(); if (k === 12) { T.down('E'); } if (k === 15) T.up('E'); });
    return { ok: t.length === 2 && t[1] - t[0] >= 15, info: 'fired at ' + t.join(',') + ' ' + __fl.join('|') };
  });
  // ---- facing left: A on the right; T.dir() mirrors by facing
  for (const [name, seq, check, xa, xb, n] of [
    ['236A Typecast', '236A', "firstIs('typecast') && T.B().curse > 0", 1.5, -1.5, 80],
    ['236B Pratfall (through them)', '236B', "firstIs('pratfall') && T.A().x < T.B().x", 0.6, -0.6, 50],
    ['421B False Exit (steps away)', '421B', "firstIs('falseExit') && T.A().x > 1.6", 0.6, -0.6, 40],
    ['22B Marked for Trouble (in front of him)', '22B', "firstIs('marker') && Math.abs(T.A().aim.mark.x - 0.4) < 0.05", 2.6, -2.6, 20],
    ['214B Understudy (in front of him)', '214B', "firstIs('understudy') && T.g.aim.decoys()[0].x < T.A().x", 1.0, -1.5, 30],
    ['6C The Main Event', '6C', "firstIs('6C') && hpLost() > 0", 0.9, -0.6, 60],
    ['623A+C Perfect Timing', '623A+C', "firstIs('perfectTiming') && hpLost() > 0", 2.6, -3.0, 70],
    ['236236C Thunderous Applause', '236236C', "firstIs('applause') && hpLost() >= 280", 2.6, -3.2, 500],
  ]) add('Facing left: ' + name, new Function(`T.reset(${xa}, ${xb}); const d0 = T.A().dir; press('${seq}'); T.step(${n}); if (T.A().mv && T.A().mv.sc) sceneRun(); return { ok: d0 === -1 && ${check}, info: T.log.join() + ' dmg ' + hpLost() + ' xA ' + T.A().x.toFixed(2) + ' dir ' + d0 };`));
  add('Facing left: E fires a cue that lands', () => {
    T.reset(2.6, -3.0); E.hold(); T.step(10); E.settle(0.12); E.let(); E.land();
    return { ok: E.fired() === 1 && hpLost() > 0, info: 'fired ' + E.fired() + ' hp-' + hpLost() };
  });
  add('Facing left: 2E dismisses (down-back mirrored), 4E too', () => {
    T.reset(2.6, -3.0); press('236C'); T.step(20); E.tap(2, 2); T.step(20); const a = E.st(); T.reset(2.6, -3.0); press('214C'); T.step(20); E.tap(2, 4); T.step(20); const b = E.st();
    return { ok: a === 'off' && b === 'off' && E.fired() === 0, info: a + ' ' + b };
  });
  // ---- the air actions: a double jump and an air dash (spec section 8)
  add('Air actions: one double jump, one air dash a jump', () => {
    T.reset(-3, 3); const A = T.A(), jumps = [];
    T.dir(8); T.step(2); T.dir(5); T.step(14); jumps.push(A.jumps);
    T.dir(8); T.step(2); T.dir(5); T.step(3); const vy2 = A.vy; jumps.push(A.jumps); T.step(6);
    T.dir(6); T.step(1); T.dir(5); T.step(1); T.dir(6); T.step(2); T.dir(5); const m1 = A.mode; T.step(16);
    T.dir(6); T.step(1); T.dir(5); T.step(1); T.dir(6); T.step(2); T.dir(5); const m2 = A.mode;
    let k = 0; while (A.y > 0.01 && k < 200) { T.step(1); k++; } T.step(4);
    return { ok: jumps[0] === 1 && jumps[1] === 0 && vy2 > 4 && m1 === 'adash' && m2 !== 'adash', info: `jumps ${jumps} vy2 ${vy2.toFixed(1)} dash1 ${m1} dash2 ${m2}` };
  });
  // ---- the projectile rule (owner): one of his projectiles unresolved at a time; impacts are projectiles
  add('Projectile rule: no cue while Typecast is out ("Still out"), and the press is used up', () => {
    T.reset(-3.4, 3.4); press('236A'); T.step(16); E.tap(3); T.step(20); const f1 = E.fired(), still = __fl.includes('Still out');
    let k = 0; while (T.D().projs.some(q => q.F === T.A()) && k < 200) { T.step(1); k++; } T.step(30);
    return { ok: f1 === 0 && still && E.fired() === 0, info: `fired ${f1}/${E.fired()} ` + __fl.join('|') };
  });
  add('Projectile rule: no Typecast while a cue\'s impact is out', () => {
    T.reset(-3.0, 2.6); E.hold(); T.step(10); E.settle(0.12); E.let(); let k = 0; while (!T.g.aim.imps().length && k < 20) { T.step(1); k++; } T.motion('236', 'A', 1); T.step(10);
    return { ok: !T.log.includes('A:typecast') && __fl.includes('Still out'), info: T.log.join() + ' ' + __fl.join('|') };
  });
  add('Projectile rule: Perfect Timing and Thunderous Applause refused while Typecast is out (no Tension, no cues spent)', () => {
    T.reset(-3.4, 3.4, { fill: false, ten: 100 }); press('236A'); T.step(16); const r0 = T.A().res; T.motion('623', 'A+C', 2); T.step(10); press('236236C'); T.step(10);
    return { ok: T.log.join() === 'A:typecast' && T.A().res === r0 && ten() >= 99 && __fl.includes('Still out'), info: T.log.join() + ' cues ' + T.A().res + ' ten ' + ten() + ' ' + __fl.join('|') };
  });
  add('Projectile rule: once Typecast has resolved, a cue goes', () => {
    T.reset(-1.5, 1.5); press('236A'); let k = 0; while (T.D().projs.some(q => q.F === T.A()) && k < 120) { T.step(1); k++; } E.hold(); T.step(8); E.settle(0.12, 60); E.let(); E.land();
    return { ok: T.B().curse > 0 && E.fired() === 1 && hpLost() > 0, info: 'curse ' + T.B().curse.toFixed(2) + ' fired ' + E.fired() + ' hp-' + hpLost() };
  });
