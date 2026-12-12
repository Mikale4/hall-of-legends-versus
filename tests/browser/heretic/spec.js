  // ---- spec sections 18-21: the specials, the EX specials, the supers and the two shows
  await p.evaluate(() => {
    // until the move is over (or n frames)
    window.done = (n = 120) => { let k = 0; while ((T.A().mv || T.A().y > 0.01) && k < n) { T.step(1); k++; } return k; };
    window.ten = () => Math.round(T.g.battle.tension.A);
    // keep his health where a check puts it (training refills it once he is calm)
    window.noRefill = () => { T.A().calm = -100; };
  });
  // Typecast (236A): no damage; a cursed rival is settled on faster and followed better (section 18, Curse)
  add('Typecast (236A): a slow lob, no damage, the rival cursed about 5 seconds', () => {
    T.reset(-1.5, 1.5); press('236A'); let k = 0; while (!T.B().curse && k < 90) { T.step(1); k++; }
    return { ok: firstIs('typecast') && T.B().curse > 4.5 && T.B().curse <= 5 && hpLost() === 0 && __fl.includes('Typecast'), info: T.log.join() + ' curse ' + T.B().curse.toFixed(2) + ' hp-' + hpLost() + ' after ' + k + 'f ' + __fl.join('|') };
  });
  add('Typecast blocked: no curse; Typecast EX (236A+C) curses on block too, for 8 seconds', () => {
    T.reset(-1.5, 1.5, { dummy: 'guard' }); press('236A'); T.step(90); const a = T.B().curse, f1 = __fl.includes('Block');
    T.reset(-1.5, 1.5, { dummy: 'guard', fill: false }); T.motion('236', 'A+C', 2); let k = 0, b = 0, t = 100; while (k < 90) { T.step(1); k++; b = Math.max(b, T.B().curse); t = Math.min(t, ten()); }
    return { ok: a === 0 && f1 && T.log[0] === 'A:typecastEX' && b > 7.5 && t === 75, info: 'plain ' + a + ' / ' + T.log.join() + ' curse ' + b.toFixed(2) + ' ten ' + t };
  });
  add('Typecast is an arc: it comes down on a standing rival anywhere, and passes over a crouching one up close', () => {
    const at = (xb, o) => { T.reset(-3.0, xb, o); press('236A'); T.step(100); return T.B().curse > 0 || __fl.includes('Block'); };
    const r = [at(-1.5), at(0), at(2.6), at(0, { dummy: 'crouch' }), at(2.6, { dummy: 'crouch' })];
    return { ok: r[0] && r[1] && r[2] && !r[3] && r[4], info: 'standing 1.5/3/5.6 m: ' + r.slice(0, 3).join('/') + ', crouching 3/5.6 m: ' + r.slice(3).join('/') };
  });
  add('Typecast: the Spotlight settles on a cursed rival in about half the time', () => {
    const t = c => { T.reset(-3.0, 2.6); if (c) T.B().curse = 5; E.hold(); T.step(2); let k = 0; while ((E.st() !== 'std' || E.A().i > 0.15) && k < 90) { T.step(1); k++; } E.let(); T.step(30); return k; };
    const a = t(false), b = t(true);
    return { ok: b < a * 0.75, info: `plain ${a}f, cursed ${b}f` };
  });
  // Pratfall (236B): low, through them up close, throw-proof; cues still go (aim.js)
  add('Pratfall (236B): a roll through them at close range (they end up on the other side)', () => {
    T.reset(-0.6, 0.6); const s0 = Math.sign(T.B().x - T.A().x); press('236B'); done(); const s1 = Math.sign(T.B().x - T.A().x);
    return { ok: firstIs('pratfall') && s0 > 0 && s1 < 0, info: T.log.join() + ' xA ' + T.A().x.toFixed(2) + ' xB ' + T.B().x.toFixed(2) };
  });
  add('Pratfall is low: a shot at chest height passes over him', () => {
    T.reset(-2.6, 1.6); T.g.aiDo(T.B(), 'shotA', 'neutral'); T.step(14); press('236B'); T.step(50);
    return { ok: T.log.includes('A:pratfall') && T.log.includes('B:shotA') && hpLostA() === 0, info: T.log.join() + ' hp-' + hpLostA() + ' ' + __fl.join('|') };
  });
  add('Pratfall cannot be thrown in its protected frames', () => {
    T.reset(-1.2, 0.6); press('236B'); T.step(5); T.g.aiDo(T.B(), 'throw', 'neutral'); T.step(40);
    return { ok: firstIs('pratfall') && hpLostA() === 0, info: T.log.join() + ' hp-' + hpLostA() + ' ' + __fl.join('|') };
  });
  add('Pratfall EX (236B+E): further, a shot passes through him, 25% Tension, and no cue from that E', () => {
    T.reset(-1.6, 2.0, { fill: false }); T.g.aiDo(T.B(), 'shotA', 'neutral'); T.step(10); const x0 = T.A().x; T.motion('236', 'B+E', 2); let k = 0; while (T.A().mv && k < 60) { T.step(1); k++; }
    const dx = T.A().x - x0, t = ten(); T.step(40);
    return { ok: T.log.includes('A:pratfallEX') && dx > 3.0 && hpLostA() === 0 && E.fired() === 0 && t <= 77, info: T.log.join() + ' moved ' + dx.toFixed(2) + ' hp-' + hpLostA() + ' fired ' + E.fired() + ' ten ' + t };
  });
  // Understudy (214B): the Scapegoat, renamed
  add('Understudy (214B): a copy in front of him, 8% of his health (76), one at a time', () => {
    T.reset(-1.0, 1.5); press('214B'); T.step(30); const n1 = T.g.aim.decoys().length, paid = T.D().train && T.D().train.decoy && T.D().train.decoy.paid;
    press('214B'); T.step(30); const n2 = T.g.aim.decoys().length;
    return { ok: firstIs('understudy') && n1 === 1 && paid === 76 && n2 === 1, info: T.log.join() + ` decoys ${n1}/${n2} paid ${paid}` };
  });
  add('Understudy takes the strike meant for him (and is gone)', () => {
    T.reset(-1.0, 0.7); press('214B'); T.step(28); const n1 = T.g.aim.decoys().length; T.g.aiDo(T.B(), '5B', 'neutral'); T.step(40);
    // (his health only shows the understudy's own price)
    return { ok: n1 === 1 && hpLostA() === 76 && !T.g.aim.decoys().length && __fl.includes('Understudy down'), info: `decoy ${n1} hp-${hpLostA()} left ${T.g.aim.decoys().length} ` + __fl.join('|') };
  });
  add('Understudy takes a shot meant for him', () => {
    T.reset(-2.5, 2.0); press('214B'); T.step(28); T.g.aiDo(T.B(), 'shotA', 'neutral'); T.step(80);
    return { ok: hpLostA() === 76 && !T.g.aim.decoys().length, info: `hp-${hpLostA()} left ${T.g.aim.decoys().length} ` + __fl.join('|') };
  });
  add('Understudy fades after 3 seconds', () => { T.reset(-1.0, 1.5); press('214B'); T.step(30); const a = T.g.aim.decoys().length; T.step(170); return { ok: a === 1 && !T.g.aim.decoys().length, info: `${a} then ${T.g.aim.decoys().length}` }; });
  add('Understudy never costs his last point of health: refused below it, down to 1 at it', () => {
    T.reset(-1.0, 1.5); noRefill(); T.A().u.hp = 60; press('214B'); T.step(20); noRefill(); const a = T.g.aim.decoys().length, h1 = T.A().u.hp, f1 = __fl.includes('Not enough health');
    T.reset(-1.0, 1.5); noRefill(); T.A().u.hp = 77; press('214B'); T.step(20); const b = T.g.aim.decoys().length, h2 = T.A().u.hp; T.A().calm = 0;
    return { ok: a === 0 && h1 === 60 && f1 && b === 1 && h2 === 1, info: `at 60: ${a} hp ${h1} ${f1}; at 77: ${b} hp ${h2} ` + __fl.join('|') };
  });
  add('Understudy EX (214B+E): two hits, 5 seconds, 4% (38), no cue from that E', () => {
    T.reset(-1.0, 0.7, { fill: false }); T.motion('214', 'B+E', 2); T.step(26); const d = T.g.aim.decoys()[0], paid = T.D().train.decoy.paid;
    T.g.aiDo(T.B(), '5B', 'neutral'); T.step(40); const left = T.g.aim.decoys().length;
    return { ok: T.log[0] === 'A:understudyEX' && d && d.hpMax === 2 && Math.round(d.lifeMax * 60) === 300 && paid === 38 && left === 1 && E.fired() === 0 && hpLostA() === 38, info: T.log.join() + ` paid ${paid} left ${left} fired ${E.fired()}` };
  });
  // False Exit (421B), Marked for Trouble (22B), Falling Star (j.236B): the hybrid specials (section 19)
  add('False Exit (421B): steps back, leaves an afterimage, 10 Composure; a high strike misses him', () => {
    T.reset(-0.6, 0.6); const x0 = T.A().x; press('421B'); T.step(2); T.g.aiDo(T.B(), '5A', 'neutral'); T.step(4); const c = E.A().comp; done();
    return { ok: firstIs('falseExit') && T.A().x < x0 - 1.0 && c <= 92 && hpLostA() === 0, info: T.log.join() + ' moved ' + (T.A().x - x0).toFixed(2) + ' comp ' + c.toFixed(1) + ' hp-' + hpLostA() };
  });
  add('Marked for Trouble (22B): a sign 2.2 m ahead; when they cross it, the Spotlight settles at once', () => {
    T.reset(-3.0, 1.0); press('22B'); T.step(20); const mk = E.A().mark, c = E.A().comp; E.hold(); T.step(10); const i0 = E.A().i;
    for (let k = 0; k < 30 && E.A().mark; k++) { T.B().x -= 0.1; T.step(1); }
    const i1 = E.A().i, boost = E.A().boost; E.let(); T.step(30);
    return { ok: firstIs('marker') && mk && Math.abs(mk.x - (-0.8)) < 0.05 && c <= 90 && !E.A().mark && i0 > 0.3 && i1 < 0.05 && boost > 0 && __fl.includes('Marked!'), info: T.log.join() + ` mark ${mk && mk.x.toFixed(2)} comp ${c.toFixed(1)} i ${i0.toFixed(2)}>${i1.toFixed(2)} boost ${boost.toFixed(2)} ` + __fl.join('|') };
  });
  add('Marked for Trouble fades after 10 seconds', () => { T.reset(-3.0, 2.6); press('22B'); T.step(20); const a = !!E.A().mark; T.step(600); return { ok: a && !E.A().mark, info: a + ' ' + !!E.A().mark }; });
  add('Falling Star (j.236B): a burst under him, 1 cue and 8 Composure, once a jump', () => {
    T.reset(-0.5, 0.5, { res: 3 }); const A = T.A(); A.mode = 'air'; A.y = 1.6; A.vy = 0; A.vx = 0; T.motion('236', 'B', 1); T.step(16); const a = T.A().res, c = E.A().comp;
    T.motion('236', 'B', 1); T.step(30);
    return { ok: T.log.filter(x => x === 'A:fallingStar').length === 1 && a === 2 && c <= 93 && hpLost() > 0, info: T.log.join() + ' cues ' + a + ' comp ' + c.toFixed(1) + ' hp-' + hpLost() };
  });
  add('Falling Star needs a cue', () => { T.reset(-0.5, 0.5, { res: 0 }); const A = T.A(); A.mode = 'air'; A.y = 1.6; A.vy = 0; T.motion('236', 'B', 1); T.step(20); return { ok: !T.log.includes('A:fallingStar') && __fl.includes('No cues'), info: T.log.join() + ' ' + __fl.join('|') }; });
  // Perfect Timing (623A+C): the Perfect Impact, renamed
  add('Perfect Timing (623A+C): the Spotlight snaps on, three impacts, 2 cues, 20 Composure, 25% Tension', () => {
    T.reset(-3.0, 2.6, { fill: false }); const c0 = E.A().comp; T.motion('623', 'A+C', 2); let t = 100; for (let k = 0; k < 70; k++) { T.step(1); t = Math.min(t, ten()); }
    return { ok: T.log[0] === 'A:perfectTiming' && T.A().res === 4 && c0 - E.A().comp >= 14 && t === 75 && hpLost() >= 60 && T.maxN >= 3, info: T.log.join() + ' cues ' + T.A().res + ' comp ' + c0.toFixed(0) + '>' + E.A().comp.toFixed(1) + ' ten ' + t + ' hp-' + hpLost() + ' n=' + T.maxN };
  });
  add('Perfect Timing crushes a guard', () => {
    T.reset(-3.0, 2.6, { dummy: 'guard' }); T.motion('623', 'A+C', 2); T.step(80);
    return { ok: T.log[0] === 'A:perfectTiming' && (hpLost() > 0 || __fl.some(t => /crush|break/i.test(t))), info: T.log.join() + ' hp-' + hpLost() + ' ' + __fl.join('|') };
  });
  add('Perfect Timing needs two cues', () => { T.reset(-3.0, 2.6, { res: 1 }); T.motion('623', 'A+C', 2); T.step(30); return { ok: T.log[0] !== 'A:perfectTiming' && T.A().res === 1 && __fl.includes('No cues'), info: T.log.join() + ' ' + __fl.join('|') }; });
  // the two shows (section 21): Method Acting (Super Focus, renamed) and The World Is a Stage
  add('Method Acting (214214A): 8 seconds, Composure full, 50% Tension, then the curtain', () => {
    T.reset(-3.0, 2.6, { fill: false }); E.A().comp = 30; T.motion('214214', 'A', 2); let k = 0; while (!T.A().instKind && k < 120) { T.step(1); k++; } const a = T.A().instKind, c = E.A().comp, t = ten(), left = T.A().inst;
    T.step(485); return { ok: T.log[0] === 'A:method' && a === 'method' && c >= 99 && t === 50 && left > 7.5 && !T.A().instKind && __fl.includes('Curtain'), info: T.log.join() + ` ${a} comp ${c.toFixed(0)} ten ${t} left ${left.toFixed(2)} then ${T.A().instKind} ` + __fl.join('|') };
  });
  add('Method Acting: targeting drains far slower', () => {
    const drain = meth => { T.reset(-3.0, 2.6); if (meth) { T.motion('214214', 'A', 2); T.step(30); } E.hold(); T.step(10); const c0 = E.A().comp; T.step(120); const d = c0 - E.A().comp; E.let(); T.step(20); return d; };
    const a = drain(false), b = drain(true);
    return { ok: b < a * 0.5, info: `plain ${a.toFixed(2)} method ${b.toFixed(2)}` };
  });
  add('The World Is a Stage (214214C): three spots on the floor for 6 seconds, then the house lights', () => {
    T.reset(-3.0, 1.0); T.motion('214214', 'C', 2); let k = 0; while (!T.A().instKind && k < 120) { T.step(1); k++; } const a = T.A().instKind, sp = (T.A().spots || []).map(x => +x.toFixed(1));
    T.step(365); return { ok: T.log[0] === 'A:stage' && a === 'stage' && sp.length === 3 && sp[1] === 1 && !T.A().instKind && !T.A().spots && __fl.includes('House lights'), info: T.log.join() + ` ${a} spots ${sp.join('/')} then ${T.A().instKind} ` + __fl.join('|') };
  });
  add('The two shows do not stack: no Stage during Method Acting', () => {
    T.reset(-3.0, 2.6); T.motion('214214', 'A', 2); T.step(40); T.motion('214214', 'C', 2); T.step(30);
    return { ok: T.log[0] === 'A:method' && !T.log.includes('A:stage') && T.A().instKind === 'method', info: T.log.join() + ' ' + T.A().instKind };
  });
  add('A super cannot be Roman Cancelled: Thunderous Applause plays out', () => {
    T.reset(-3.2, 2.6); press('236236C'); T.step(6); T.g.inBtn(1, 'Trc', 'rc', true); T.step(3); T.g.inBtn(1, 'Trc', 'rc', false); const r = sceneRun();
    return { ok: T.log[0] === 'A:applause' && !__fl.some(t => /cancel/i.test(t)) && r.sc, info: T.log.join() + ' ' + __fl.join('|') + ' ' + JSON.stringify(r) };
  });
