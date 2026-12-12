  // ---- the targeting system (spec sections 9-12, 23 and 39): E held and let go, 236C, 214C, dismissal, the gauges
  add('E: a press brings the Spotlight up; letting go fires one cue that lands on them across the stage', () => {
    T.reset(-3.0, 2.6); E.hold(); T.step(10); const st = E.st(); E.settle(0.12); E.let(); E.land(); T.step(10);
    return { ok: st === 'std' && E.fired() === 1 && T.A().res === 5 && hpLost() > 0 && T.A().mode !== 'atk', info: `state ${st} fired ${E.fired()} cues ${T.A().res} hp-${hpLost()} ${T.A().aim.log.map(e => e.what).join('>')}` };
  });
  add('E: a quick tap is a short hold (one cue, wide)', () => { T.reset(-3.0, 2.6); E.tap(3); T.step(40); return { ok: E.fired() === 1 && T.A().res === 5, info: `fired ${E.fired()} ${T.A().aim.log.map(e => e.what + (e.x ? ' ' + e.x : '')).join('>')}` }; });
  add('E: one press, one cue (no second impact from the release of the same press)', () => { T.reset(-3.0, 2.6); E.tap(10); T.step(60); return { ok: E.fired() === 1, info: 'fired ' + E.fired() }; });
  add('E: holding without letting go fires nothing', () => { T.reset(-3.0, 2.6); E.hold(); T.step(120); const f = E.fired(); E.let(); T.step(30); return { ok: f === 0 && E.fired() === 1, info: `held ${f} then ${E.fired()}` }; });
  add('236C (Places, Please) brings the Spotlight up; E then fires', () => {
    T.reset(-3.0, 2.6); press('236C'); T.step(20); const st = E.st(); E.settle(); E.tap(2); E.land();
    return { ok: firstIs('placesPlease') && st === 'std' && E.fired() === 1 && hpLost() > 0, info: T.log.join() + ' ' + st + ' fired ' + E.fired() + ' hp-' + hpLost() };
  });
  add('214C (Limelight): precision; E is a Showstopper (more damage, more Composure)', () => {
    T.reset(-3.0, 2.6); press('214C'); T.step(20); const st = E.st(); E.settle(0.05); const c0 = E.A().comp; E.tap(2); E.land();
    const lg = E.A().log.map(e => e.what);
    return { ok: firstIs('limelight') && st === 'prec' && lg.includes('showstopper') && hpLost() >= 40 && c0 - E.A().comp >= 14, info: T.log.join() + ' ' + st + ' ' + lg.join('>') + ' hp-' + hpLost() + ' comp ' + c0.toFixed(1) + '>' + E.A().comp.toFixed(1) };
  });
  add('2E dismisses standard targeting: no cue, back to off', () => { T.reset(-3.0, 2.6); press('236C'); T.step(20); const f = E.fired(); E.tap(2, 2); T.step(20); return { ok: E.st() === 'off' && E.fired() === f && __fl.includes('Lights up'), info: E.st() + ' fired ' + E.fired() + ' ' + __fl.join('|') }; });
  add('4E dismisses precision targeting', () => { T.reset(-3.0, 2.6); press('214C'); T.step(20); E.tap(2, 4); T.step(20); return { ok: E.st() === 'off' && E.fired() === 0, info: E.st() + ' fired ' + E.fired() }; });
  add('j.4E in the air is a cue, not a dismissal', () => {
    T.reset(-3.0, 2.6); press('236C'); T.step(16); T.dir(9); T.step(8); T.dir(4); T.step(1); T.down('E'); T.step(3); T.up('E'); T.dir(5); T.step(30);
    return { ok: E.fired() === 1, info: 'fired ' + E.fired() + ' ' + E.A().log.map(e => e.what).join('>') };
  });
  add('The Spotlight follows the right fighter (the rival, wherever they go)', () => {
    T.reset(-3.0, 1.0); E.hold(); T.step(60); const x1 = E.A().cx; T.B().x = 3.4; T.step(60); const x2 = E.A().cx; E.let(); T.step(20);
    return { ok: Math.abs(x1 - 1.0) < 0.4 && Math.abs(x2 - 3.4) < 0.4, info: `cx ${x1.toFixed(2)} then ${x2.toFixed(2)}` };
  });
  add('Stability: it settles over time; his dash and a cue shake it', () => {
    T.reset(-3.0, 2.6); E.hold(); T.step(8); const i0 = E.A().i; T.step(50); const i1 = E.A().i; E.let(); T.step(2); const i2 = E.A().i; E.land(); E.hold(); T.step(3);
    T.dir(6); T.step(1); T.dir(5); T.step(1); T.dir(6); T.step(6); T.dir(5); const i3 = E.A().i; E.let(); T.step(30);
    return { ok: i0 > 0.5 && i1 < 0.3 && i2 > i1 + 0.2, info: [i0, i1, i2, i3].map(v => v.toFixed(2)).join(' ') };
  });
  add('Precision settles faster than standard', () => {
    const t = how => { T.reset(-3.0, 2.6); press(how); T.step(12); return E.settle(0.1, 200); };
    const s = t('236C'), q = t('214C'); E.tap(2, 2); T.step(10);
    return { ok: q < s, info: `std ${s}f prec ${q}f` };
  });
  add('Typecast: a cursed rival is settled on faster', () => {
    const t = cursed => { T.reset(-3.0, 2.6); if (cursed) T.B().curse = 5; press('236C'); T.step(12); return E.settle(0.1, 200); };
    const a = t(false), b = t(true); E.tap(2, 2); T.step(10);
    return { ok: b < a, info: `plain ${a}f cursed ${b}f` };
  });
  add('Typecast wears off', () => { T.reset(-3.0, 2.6); T.B().curse = 0.5; T.step(40); return { ok: T.B().curse === 0, info: 'curse ' + T.B().curse }; });
  add('Composure drains while targeting and comes back while it is down; never below 0 or above 100', () => {
    T.reset(-3.0, 2.6); press('236C'); T.step(60); const c1 = E.A().comp; E.tap(2, 2); T.step(120); const c2 = E.A().comp;
    E.A().comp = 2; press('236C'); T.step(60); const c3 = E.A().comp, st = E.st(); T.step(400); const c4 = E.A().comp;
    return { ok: c1 < 100 && c2 > c1 && c3 >= 0 && st !== 'std' && c4 <= 100, info: [c1, c2, c3, c4].map(v => v.toFixed(1)).join(' ') + ' ' + st };
  });
  add('Composure spent: targeting ends and cannot come back until it has rested', () => {
    T.reset(-3.0, 2.6); press('236C'); T.step(12); E.A().comp = 0.1; T.step(20); const st1 = E.st(), dep = E.A().depT; press('236C'); T.step(12); const st2 = E.st();
    return { ok: st1 !== 'std' && dep > 0 && st2 !== 'std' && __fl.includes('Composure spent') && __fl.includes('No composure'), info: st1 + ' ' + dep.toFixed(2) + ' ' + st2 + ' ' + __fl.join('|') };
  });
  add('Cues: no cue at 0 ("No cues"); never below 0', () => { T.reset(-3.0, 2.6, { res: 0 }); E.tap(4); T.step(40); return { ok: E.fired() === 0 && T.A().res === 0 && __fl.includes('No cues'), info: E.fired() + ' ' + T.A().res + ' ' + __fl.join('|') }; });
  add('Cues: Wind the Watch at six is refused ("Cues full"); never above six', () => { T.reset(-3.0, 2.6, { res: 6 }); press('22A'); T.step(40); return { ok: !T.log.includes('A:wind') && T.A().res === 6 && __fl.includes('Cues full'), info: T.log.join() + ' ' + __fl.join('|') }; });
  add('Wind the Watch (22A): one cue back', () => { T.reset(-3.0, 2.6, { res: 2 }); press('22A'); T.step(80); return { ok: firstIs('wind') && T.A().res === 3, info: T.log.join() + ' cues ' + T.A().res }; });
  add('Wind the Watch held (22[A]): a cue every 10 frames while A is held', () => {
    T.reset(-3.0, 2.6, { res: 0 }); T.motion('252', null, 2); T.down('A'); T.step(50); T.up('A'); T.dir(5); T.step(30);
    return { ok: firstIs('wind') && T.A().res >= 4 && T.A().res <= 6, info: T.log.join() + ' cues ' + T.A().res };
  });
  add('Wind the Watch EX (22A+C): all six', () => { T.reset(-3.0, 2.6, { res: 0 }); press('22A+C'); T.step(60); return { ok: firstIs('windEX') && T.A().res === 6, info: T.log.join() + ' cues ' + T.A().res }; });
  add('Between Acts (214A): +50 Composure', () => { T.reset(-3.0, 2.6); E.A().comp = 20; press('214A'); T.step(100); return { ok: firstIs('between') && E.A().comp >= 69, info: T.log.join() + ' comp ' + E.A().comp.toFixed(1) }; });
  add('Between Acts EX (214A+C): full, and a slower drain', () => { T.reset(-3.0, 2.6); E.A().comp = 10; press('214A+C'); T.step(30); return { ok: firstIs('betweenEX') && E.A().comp >= 99 && E.A().lowDrain > 0, info: T.log.join() + ' comp ' + E.A().comp.toFixed(1) + ' low ' + E.A().lowDrain.toFixed(2) }; });
  add('No guard while targeting; guard comes back after dismissal', () => {
    // (down-back: holding back while targeting would walk him out of reach)
    T.reset(-0.6, 0.6); press('236C'); T.step(14); T.dir(1); T.g.aiDo(T.B(), '5B', 'neutral'); T.step(30); const hit1 = hpLostA(); T.dir(5);
    T.reset(-0.6, 0.6); press('236C'); T.step(14); E.tap(2, 2); T.step(14); T.dir(1); T.g.aiDo(T.B(), '5B', 'neutral'); T.step(30); const hit2 = hpLostA(); T.dir(5);
    return { ok: hit1 > 0 && hit2 === 0, info: `targeting: hp-${hit1}; after Lights Up: hp-${hit2}` };
  });
  add('A cue during a normal (5B) and during a roll (236B)', () => {
    T.reset(-3.0, 2.6); press('5B'); T.step(2); E.tap(2); T.step(30); const a = E.fired();
    T.reset(-3.0, 2.6); press('236B'); T.step(2); E.tap(2); T.step(40); const b = E.fired();
    return { ok: a === 1 && b === 1, info: `5B ${a} roll ${b}` };
  });
  add('A cue in the air (j.E)', () => { T.reset(-3.0, 2.6); T.dir(8); T.step(4); T.dir(5); E.hold(); E.settle(0.3, 40); E.let(); T.step(40); return { ok: E.fired() === 1 && hpLost() > 0, info: 'fired ' + E.fired() + ' hp-' + hpLost() }; });
  add('No cue during a move that does not allow one (Falling Curtain before its recovery)', () => {
    T.reset(-3.0, 2.6); press('3C'); T.step(1); E.tap(1); T.step(4); const early = E.fired(); T.step(60);
    return { ok: early === 0, info: 'early ' + early + ' then ' + E.fired() + ' ' + E.A().log.map(e => e.what + (e.x ? ' ' + e.x : '')).join('>') };
  });
  add('No cue while hit (and the press is voided)', () => {
    T.reset(-1.0, 0.6); T.g.aiDo(T.B(), '5B', 'neutral'); T.step(9); E.tap(2); T.step(40);
    return { ok: hpLostA() > 0 && E.fired() === 0, info: 'hp-' + hpLostA() + ' fired ' + E.fired() + ' ' + E.A().log.map(e => e.what).join('>') };
  });
  add('Each player sees their own Spotlight (drawn for him, not for the rival)', () => {
    T.reset(-3.0, 2.6); E.hold(); T.step(20); const vis = !!(T.A().u.aimVis && T.A().u.aimVis.g && T.A().u.aimVis.g.visible), other = !!(T.B().u.aimVis && T.B().u.aimVis.g && T.B().u.aimVis.g.visible); E.let(); T.step(30);
    return { ok: vis && !other, info: `his ${vis} rival ${other}` };
  });
