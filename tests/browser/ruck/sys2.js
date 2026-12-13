  // ------------------------------------------------------------------------------------------ Tin Toads --
  add('toads: 22A / 22B / 22C land near, mid-screen and far (0.9, 2.2, 3.6 m ahead)', () => {
    const r = [];
    for (const c of ['22A', '22B', '22C']) { T.reset(-3, 4); press(c); T.step(60); const e = X.traps(T.A())[0]; r.push(e ? +(e.x - T.A().x).toFixed(2) : null); }
    return { ok: Math.abs(r[0] - 0.9) < 0.15 && Math.abs(r[1] - 2.2) < 0.15 && Math.abs(r[2] - 3.6) < 0.15, info: r.join(' / ') };
  });
  add('toads: each spends a stock (3 > 2 > 1 > 0); with none, 22A is refused ("No toads") and used up', () => {
    T.reset(-3, 4); const r = [T.A().res];
    for (const c of ['22A', '22B', '22C']) { press(c); T.step(70); r.push(T.A().res); }
    T.log.length = 0; press('22A'); T.step(4);
    return { ok: r.join() === '3,2,1,0' && fl('No toads') && !T.log.length && toadsAt().length === 3, info: r.join() + ' ' + T.log.join() + ' ' + __fl.join('/') };
  });
  add('toads: flying, then arming (25 frames from landing), then waiting', () => {
    T.reset(-3, 4); press('22B'); const seen = []; let landT = null, armT = null;
    for (let i = 0; i < 90; i++) { T.step(1); const e = toadsAt()[0]; if (!e) continue; if (seen[seen.length - 1] !== e.st) seen.push(e.st); if (e.st === 'arm' && landT == null) landT = i; if (e.st === 'wait' && armT == null) armT = i; }
    return { ok: seen.join() === 'emerge,move,arm,wait' && armT - landT >= 24 && armT - landT <= 26, info: seen.join() + ' armed in ' + (armT - landT) };
  });
  add('toads: an armed toad bites when they step near: 40 damage, held standing ("Snapped!")', () => {
    T.reset(-3, 4); press('22A'); T.step(60); const e = toadsAt()[0], hp = T.B().u.hp;
    T.B().x = e.x + 0.6; T.step(4); const mode = T.B().mode; T.step(30);
    return { ok: hp - T.B().u.hp === 40 && fl('Snapped') && mode === 'stun', info: `dmg ${hp - T.B().u.hp} mode ${mode} ${__fl.join('/')}` };
  });
  add('toads: one still arming doesn\'t bite', () => {
    T.reset(-3, 4); press('22A'); let n = 0; while (!(toadsAt()[0] && toadsAt()[0].st === 'arm') && n < 60) { T.step(1); n++; }
    const e = toadsAt()[0]; T.B().x = e.x + 0.4; T.step(8); const hp = T.B().u.hp;
    return { ok: hp === T.B().u.max && e.st === 'arm', info: 'hp ' + hp + ' st ' + e.st };
  });
  add('toads: no bite on a rival in the air (it waits)', () => {
    T.reset(-3, 4); press('22A'); T.step(60); const e = toadsAt()[0]; T.B().x = e.x + 0.3; bJump(8); T.step(6);
    return { ok: e.st === 'wait' && T.B().u.hp === T.B().u.max, info: 'st ' + e.st + ' hp ' + T.B().u.hp };
  });
  add('toads: after the bite it goes, and its stock is back 60 frames later', () => {
    T.reset(-3, 4); press('22A'); T.step(60); const e = toadsAt()[0]; T.B().x = e.x + 0.6;
    let gone = null, back = null;
    for (let i = 0; i < 200; i++) { T.step(1); if (gone == null && e.st === 'gone') gone = i; if (gone != null && back == null && T.A().res === 3) back = i; }
    return { ok: gone != null && back - gone >= 58 && back - gone <= 62, info: `gone ${gone} back +${back - gone}` };
  });
  add('toads: waiting 300 frames with nobody near, it winds down (expired); the stock is back 60 after', () => {
    T.reset(-3, 6); press('22A'); let armAt = null, gone = null, back = null;
    for (let i = 0; i < 500; i++) { T.step(1); const e = T.D().ents.find(q => q.F === T.A()); if (e && e.st === 'wait' && armAt == null) armAt = i; if (armAt != null && gone == null && (!e || e.st === 'gone')) gone = i; if (gone != null && back == null && T.A().res === 3) back = i; }
    return { ok: gone - armAt >= 298 && gone - armAt <= 302 && back - gone >= 58 && back - gone <= 62, info: `waited ${gone - armAt} back +${back - gone}` };
  });
  add('toads: 22D wakes every waiting toad at once (they bite from where they sit)', () => {
    T.reset(-3, 4); press('22A'); T.step(70); press('22C'); T.step(70);
    T.B().x = toadsAt()[1].x + 0.9;
    const st0 = toadsAt().map(e => e.st).join(); press('22D'); T.step(14);
    return { ok: st0 === 'wait,wait' && T.log.includes('A:wake') && T.D().train.trapGo && T.D().train.trapGo.how === 'command', info: st0 + ' ' + T.log.join() + ' ' + JSON.stringify(T.D().train.trapGo) };
  });
  add('toads: 22D with no toad out is refused ("Nothing to command")', () => {
    T.reset(-3, 4); press('22D'); T.step(4); return { ok: fl('Nothing to command') && !T.log.includes('A:wake'), info: T.log.join() + ' ' + __fl.join('/') };
  });
  add('toads: 22D ignores a toad still flying or arming', () => {
    T.reset(-3, 4); press('22C'); let n = 0; while (!(toadsAt()[0] && toadsAt()[0].st === 'move') && n < 40) { T.step(1); n++; }
    // (the throw's recovery first: 22D comes out of it free)
    press('22D'); T.step(8); const e = toadsAt()[0];
    return { ok: e && (e.st === 'move' || e.st === 'arm' || e.st === 'wait') && !e.byCmd, info: (e && e.st) + ' ' + T.log.join() + ' ' + __fl.join('/') };
  });
  add('Triple Trouble (22[B]): a toad near, mid and far, one stock each', () => {
    T.reset(-3, 4.5); press('22B', true); T.step(30); T.up('B'); T.step(80);
    const xs = toadsAt().map(e => +(e.x - T.A().x).toFixed(1)).sort((a, b) => a - b);
    return { ok: xs.length === 3 && T.A().res === 0 && T.log.includes('A:toadB'), info: xs.join(' / ') + ' res ' + T.A().res + ' ' + T.log.join() };
  });
  add('Triple Trouble with one stock: one toad', () => {
    T.reset(-3, 4.5, { res: 1 }); press('22B', true); T.step(30); T.up('B'); T.step(80);
    return { ok: toadsAt().length === 1 && T.A().res === 0, info: 'toads ' + toadsAt().length + ' res ' + T.A().res };
  });
  add('projectile rule: a toad in flight or arming is out (236A: "Still out"); once it waits, she can shoot', () => {
    T.reset(-3, 5); press('22C'); free(); const st = toadsAt()[0].st; press('236A'); T.step(3);
    const refused = fl('Still out') && !T.log.includes('A:popA');
    let n = 0; while (toadsAt()[0].st !== 'wait' && n < 60) { T.step(1); n++; }
    __fl.length = 0; press('236A'); T.step(3);
    return { ok: (st === 'move' || st === 'arm') && refused && T.log.includes('A:popA'), info: st + ' ' + refused + ' ' + T.log.join() };
  });
  add('projectile rule: three waiting toads don\'t stop a shot', () => {
    T.reset(-3, 5.5); for (const c of ['22A', '22B', '22C']) { press(c); T.step(70); }
    press('236A'); T.step(3); return { ok: toadsAt().length === 3 && T.log.includes('A:popA'), info: T.log.join() + ' ' + traps() };
  });
  add('toads: a rival\'s hit destroys one (one hit); its stock comes back 60 frames later', () => {
    T.reset(-3, 4); press('22A'); T.step(60); const e = toadsAt()[0]; T.B().x = e.x + 1.4; T.B().dir = -1;
    T.g.aiDo(T.B(), '2B', 'neutral'); let gone = null, back = null;
    for (let i = 0; i < 160; i++) { T.step(1); if (gone == null && e.st === 'gone') gone = i; if (gone != null && back == null && T.A().res === 3) back = i; }
    return { ok: gone != null && e.why !== 'expired' && back - gone >= 58 && back - gone <= 62, info: `why ${e.why} back +${back - gone} hp ${T.B().u.hp}` };
  });
  add('toads: a later bite in one combo does less and holds less (0.7x damage, 0.75x hold)', () => {
    T.reset(-3, 4); press('22A'); T.step(70); press('22B'); T.step(70);
    const [a, b] = toadsAt(); T.B().x = a.x + 0.55;
    const hp0 = T.B().u.hp; until(() => a.hitN > 0, 30); T.step(1); const d1 = hp0 - T.B().u.hp, s1 = T.B().dur;
    // carried to the second one in the same combo
    T.B().x = b.x + 0.55; const hp1 = T.B().u.hp; until(() => b.hitN > 0, 30); T.step(1); const d2 = hp1 - T.B().u.hp, s2 = T.B().dur, n = combo() && combo().n;
    return { ok: d1 === 40 && d2 > 0 && d2 < d1 * 0.8 && s2 < s1 && n >= 2, info: `bite ${d1} / ${d2} hold ${(s1 * 60).toFixed(0)} / ${(s2 * 60).toFixed(0)} combo ${n}` };
  });
  add('Overdrive Toads (22A+C): three big toads at once, no stocks spent; they arm faster (12 frames)', () => {
    T.reset(-3, 5); press('22A+C'); T.step(60);
    const t = toadsAt(); return { ok: t.length === 3 && T.A().res === 3 && t.every(e => e.def.hp === 2 && Math.round(e.armT * 60) === 12), info: traps() + ' res ' + T.A().res };
  });
  add('Overdrive Toads: one formation at a time (a new one replaces the old)', () => {
    T.reset(-3, 5); press('22A+C'); T.step(60); const old = toadsAt().slice(); T.g.battle.tension.A = 100; press('22A+C'); T.step(60);
    return { ok: old.every(e => e.st === 'gone') && toadsAt().length === 3, info: old.map(e => e.why).join() + ' now ' + toadsAt().length };
  });
  add('Overdrive Toads: a big toad takes two hits', () => {
    T.reset(-3, 5); press('22A+C'); T.step(60); const e = toadsAt()[0];
    T.D().ents.forEach(q => q.F === T.A() && q !== e && (q.st = 'gone'));
    T.g.ruck.strike(e, 1); const one = e.st; T.step(1); T.g.ruck.strike(e, 1); T.step(1);
    return { ok: one !== 'gone' && e.st === 'gone', info: one + ' > ' + e.st };
  });
  add('Overdrive Toads and her stocks: 22A still works beside them', () => {
    T.reset(-3, 5); press('22A+C'); T.step(60); press('22A'); T.step(60);
    return { ok: toadsAt().length === 4 && T.A().res === 2, info: traps() + ' res ' + T.A().res };
  });
  add('air toads: j.22A drops one below her; it arms once it lands', () => {
    T.reset(-3, 4); press('j.22A'); T.step(60); const e = toadsAt()[0];
    return { ok: e && Math.abs(e.x - T.A().x) < 1.2 && (e.st === 'arm' || e.st === 'wait') && T.log.includes('A:jToadA'), info: (e ? e.st + '@' + (e.x - T.A().x).toFixed(2) : '-') + ' ' + T.log.join() };
  });
  add('fast fall (j.22, no button): she drops faster; once a jump; no hitbox', () => {
    T.reset(-3, 4); T.dir(8); T.step(8); T.dir(5); T.step(4);
    const vy0 = T.A().vy; T.motion('252', null, 1); T.dir(5); T.step(8); const vy1 = T.A().vy, used = T.A().ffUsed;
    return { ok: used && vy1 < vy0 - 5 && !T.log.some(s => s.startsWith('A:')), info: `vy ${vy0.toFixed(1)} > ${vy1.toFixed(1)} used ${used} ${T.log.join()}` };
  });
  add('fast fall waits for a button: j.22A is an air toad, not a fast fall', () => {
    T.reset(-3, 4); T.dir(8); T.step(8); T.dir(5); T.step(4); T.motion('252', 'A', 1); T.step(6);
    return { ok: T.log.includes('A:jToadA') && !T.A().ffUsed, info: T.log.join() + ' ff ' + T.A().ffUsed };
  });
  add('fast fall: once a jump (after a double jump, j.22 does nothing)', () => {
    T.reset(-3, 4); T.dir(8); T.step(8); T.dir(5); T.step(2); T.motion('252', null, 1); T.dir(5); T.step(6);
    const ff = T.A().vy; T.dir(8); T.step(3); T.dir(5); T.step(2); const dj = T.A().vy; T.motion('252', null, 1); T.dir(5); T.step(8);
    return { ok: ff <= -12 && dj > 5 && T.A().vy > -6 && T.A().y > 0, info: `ff ${ff.toFixed(1)} dj ${dj.toFixed(1)} then ${T.A().vy.toFixed(1)} y ${T.A().y.toFixed(2)}` };
  });
  add('wall jump: in the air by the wall, away + up kicks off it ("Wall jump"); once a jump', () => {
    T.reset(-6.6, 0); const A = T.A(); A.dir = 1; T.dir(7); T.step(10); T.dir(5); T.step(4);
    A.x = -6.95; T.dir(9); T.step(3); T.dir(5); const one = fl('Wall jump') && A.wjUsed && A.vx > 3;
    T.step(6); A.x = -6.95; __fl.length = 0; T.dir(9); T.step(3); T.dir(5);
    return { ok: one && !fl('Wall jump'), info: `first ${one} second ${fl('Wall jump')} x ${A.x.toFixed(2)}` };
  });
