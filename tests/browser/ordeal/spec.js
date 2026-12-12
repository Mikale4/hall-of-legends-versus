  // spec section 37: the specials, EX, supers, the ultimate's conditions, the hidden awakening
  await p.evaluate(() => {
    // a projectile of A's on screen: its speed, the level it was charged to
    window.shotOf = () => { const q = T.D().projs.find(x => x.F === T.A()); return q ? { vx: Math.abs(q.vx), lv: q.m && q.m.chgLv, hits: q.m && q.m.multi ? q.m.multi.hits : 1 } : null; };
    window.air = (y = 1.6, vy = 0) => { const A = T.A(); A.mode = 'air'; A.y = y; A.vy = vy; A.vx = 0; };
    window.hold2DE = (n) => { T.dir(2); T.down('D'); T.down('E'); T.step(n); T.up('D'); T.up('E'); T.dir(5); };
    // the round over: no longer awakened (the checks after this one start plain)
    window.unawake = () => { const A = T.A(), u = A.u; A.awake = A.vigil = false; u.awake = false; if (u.stance0) u.stance = u.stance0; if (u.rig.parts.emblem) u.rig.parts.emblem.visible = false; };
    window.vigilDone = () => { T.reset(-2.5, 2.5); hold2DE(70); let k = 0; while (!T.A().awake && k < 1700) { T.step(1); k++; } T.step(30); return T.A().awake; };
  });
  // the Cinder Orb: three speeds, charge levels, the projectile rule
  add('Cinder Orb: A slow, B steady, C fast, each one hits', () => {
    const r = {}; for (const b of 'ABC') { T.reset(-2.5, 1.5); press('236' + b); T.step(16); r[b] = shotOf(); T.step(120); r[b + 'hp'] = hpLost(); }
    return { ok: r.A && r.B && r.C && r.A.vx < r.B.vx && r.B.vx < r.C.vx && r.Ahp > 0 && r.Bhp > 0 && r.Chp > 0, info: JSON.stringify(r) };
  });
  // the charge builds from the end of the start-up (13 frames for the slow orb), as every held move's does
  add('Charged Cinder Orb: 20 frames of charge is level 2 (two hits), 45 is level 3 (three)', () => {
    const lv = n => { T.reset(-2.6, 1.5); press('236A', true); T.step(n); T.up('A'); T.step(14); const s = shotOf(); T.step(150); return { s, hp: hpLost() }; };
    const a = lv(2), b = lv(13 + 22), c = lv(13 + 45);
    return { ok: a.s && b.s && c.s && (a.s.lv || 1) === 1 && b.s.lv === 2 && b.s.hits === 2 && c.s.lv === 3 && c.s.hits === 3 && c.hp > b.hp && b.hp > a.hp, info: JSON.stringify([a, b, c]) };
  });
  // (the levels' blockstun was in the data but read from the wrong place: a fix after he shipped)
  add('Charged Cinder Orb, blocked: level 2 keeps them 18 frames, level 3 20 (an uncharged one its level’s 13)', () => {
    const bs = n => { T.reset(-2.6, 1.5, { dummy: 'guard' }); press('236A', true); T.step(n); T.up('A'); let mx = 0; for (let k = 0; k < 160; k++) { T.step(1); mx = Math.max(mx, T.B().bs); } return Math.round(mx * 60) - 1; };
    const a = bs(2), b = bs(13 + 22), c = bs(13 + 45);
    return { ok: a === 13 && b === 18 && c === 20 && hpLost() < 60, info: `blockstun ${a} / ${b} / ${c} frames` };
  });
  add('Charged Cinder Orb goes by itself at 60 frames', () => { T.reset(-2.6, 1.5); press('236A', true); T.step(75); const s = shotOf(); T.up('A'); return { ok: !!s && s.lv === 3, info: JSON.stringify(s) + ' ' + T.log.join() }; });
  add('Falling Cinder: once a jump, needs height', () => {
    T.reset(-2.6, 1.5); air(1.7, 3); T.motion('236', 'A', 1); T.step(10); const first = !!shotOf();
    for (const q of T.D().projs) q.life = 0; T.step(2); T.motion('236', 'B', 1); T.step(10); const second = T.log.filter(x => /jOrb/.test(x)).length;
    T.reset(-2.6, 1.5); air(0.45, 0); T.motion('236', 'A', 1); T.step(10); const low = T.log.filter(x => /jOrb/.test(x)).length;
    return { ok: first && second === 1 && low === 0, info: `first ${first} in-one-jump ${second} low ${low}` };
  });
  // the uppercut and the spinning kicks
  for (const b of 'ABC') add(`Summit Fist 623${b}: comes out and sends them up`, new Function(`T.reset(-0.6, 0.6); press('623${b}'); let my = 0; for (let i = 0; i < 60; i++) { T.step(1); my = Math.max(my, T.B().y); } return { ok: T.log[0] === 'A:summit${b}' && hpLost() > 0 && my > 0.6, info: T.log.join() + ' hp-' + hpLost() + ' maxY ' + my.toFixed(2) };`));
  add('Summit Fist EX: invincible as it starts (through a 5C)', () => { T.reset(-0.6, 0.6); T.g.aiDo(T.B(), '5C', 'neutral'); T.step(1); press('623A+C'); T.step(60); return { ok: T.log.includes('A:summitEX') && hpLostA() === 0 && hpLost() > 0, info: T.log.join() + ' A-' + hpLostA() + ' B-' + hpLost() }; });
  add('Ash Cyclone 214A/B/C: 2, 3 and 5 hits', () => {
    const n = {}; for (const b of 'ABC') { T.reset(-0.6, 0.6); press('214' + b); T.step(90); n[b] = T.maxN + ':' + T.log[0]; }
    return { ok: n.A === '2:A:cycA' && n.B === '3:A:cycB' && n.C === '5:A:cycC', info: JSON.stringify(n) };
  });
  add('Ash Cyclone in the air is its own move (j.214), once a jump', () => { T.reset(-1.2, 0.6); air(1.6, 2); T.motion('214', 'B', 1); T.step(6); T.motion('214', 'A', 1); T.step(60); const ids = T.log.filter(x => /Cyc/.test(x)); return { ok: ids.length === 1 && ids[0] === 'A:jCycB', info: T.log.join() }; });
  // the Kiln Palm and its second firing
  add('Kiln Palm 41236A > 6C: Second Firing', () => { const r = route(['41236A', '6C'], [-0.9, 0.6]); return { ok: T.log.includes('A:kilnA') && T.log.includes('A:firing'), info: r }; });
  add('Kiln Palm EX 41236A+C > 6C: the EX Second Firing', () => { const r = route(['41236A+C', '6C'], [-0.9, 0.6]); return { ok: T.log.includes('A:kilnEX') && T.log.includes('A:firingEX'), info: r }; });
  // the Ridge Vault: three distances, the EX, every follow-up, the empty vault
  add('Ridge Vault 421A/B/C: short, medium, long; C lands behind them', () => {
    const d = {}; for (const b of 'ABC') { T.reset(-3.0, 3.5); const x0 = T.A().x; press('421' + b); let k = 0; while ((T.A().mv || T.A().y > 0) && k < 120) { T.step(1); k++; } d[b] = +(T.A().x - x0).toFixed(2); }
    T.reset(-1.0, 0.9); press('421C'); let k = 0; while ((T.A().mv || T.A().y > 0) && k < 120) { T.step(1); k++; } const behind = T.A().x > T.B().x;
    return { ok: d.A > 0.5 && d.A < d.B && d.B < d.C && behind, info: JSON.stringify(d) + ' behind ' + behind };
  });
  const VF = [['vPalm', 'A'], ['vDive', 'B'], ['vHammer', 'C'], ['vReaper', 'E'], ['vSeize', 'B+C'], ['vOrbA', '236A'], ['vOrbB', '236B'], ['vOrbC', '236C']];
  for (const [id, inp] of VF) add(`Vault follow-up ${id} (j.${inp})`, new Function(`T.reset(${id === 'vSeize' || id === 'vReaper' ? -2.0 : id.startsWith('vOrb') ? -3.2 : -2.4}, 0.6); press('421B'); T.step(${id.startsWith('vOrb') ? 6 : 10}); ${inp.startsWith('236') ? `T.motion('236', '${inp[3]}', 2);` : `for (const x of '${inp}'.split('+')) T.down(x); T.step(3); for (const x of '${inp}'.split('+')) T.up(x);`} T.step(90); return { ok: T.log.includes('A:${id}'), info: T.log.join() + ' hp-' + hpLost() + ' ' + __fl.join('|') };`));
  add('Vault follow-ups: one per vault', () => { T.reset(-2.4, 0.6); press('421B'); T.step(9); T.tap('A'); T.step(2); T.tap('B'); T.step(80); return { ok: T.log.filter(x => /:v[A-Z]/.test(x)).length === 1, info: T.log.join() }; });
  add('Empty vault: he lands with a landing recovery and no hitbox', () => {
    T.reset(-2.6, 1.6); press('421A'); let k = 0, land = null; while (k < 120) { T.step(1); k++; const m = T.A().mv; if (m && m.kind === 'land') { land = m.rc; break; } if (!m && T.A().y === 0) break; }
    T.step(40); return { ok: land != null && land >= 12 / 60 && hpLost() === 0 && T.log.join() === 'A:vaultA', info: T.log.join() + ' land ' + (land && Math.round(land * 60)) + 'f' };
  });
  add('Vault Shift (EX vault only): down behind them', () => {
    T.reset(-2.0, 0.6, { fill: false }); press('421A+C'); T.step(8); T.down('A'); T.down('E'); T.step(3); T.up('A'); T.up('E'); let k = 0; while ((T.A().mv || T.A().y > 0) && k < 120) { T.step(1); k++; }
    const ex = T.log.includes('A:vShift') && T.A().x > T.B().x && Math.round(T.g.battle.tension.A) <= 76;
    T.reset(-2.0, 0.6); press('421A'); T.step(8); T.down('A'); T.down('E'); T.step(3); T.up('A'); T.up('E'); T.step(80);
    return { ok: ex && !T.log.includes('A:vShift'), info: 'EX ' + ex + ' / plain ' + T.log.join() };
  });
  // the Hollow Drift: both ways, through shots, never off the stage
  add('Hollow Drift: 22A and 22B forward, 22C back', () => {
    const d = {}; for (const b of 'ABC') { T.reset(-0.5, 3.6); const x0 = T.A().x; press('22' + b); T.step(50); d[b] = +(T.A().x - x0).toFixed(2); }
    return { ok: d.A > 1.2 && d.B > d.A && d.C < -1.2, info: JSON.stringify(d) };
  });
  add('Hollow Drift passes through a shot', () => { T.reset(-3.4, 0.6); T.g.aiDo(T.B(), 'shotA', 'neutral'); let k = 0; while (!T.D().projs.some(q => q.F === T.B() && Math.abs(q.x - T.A().x) < 3.2) && k < 90) { T.step(1); k++; } press('22B'); T.step(60); return { ok: T.log.includes('A:driftB') && hpLostA() === 0, info: T.log.join() + ' A-' + hpLostA() }; });
  add('Hollow Drift never leaves the stage', () => {
    // back into the left wall; forward through them in the right corner
    T.reset(-1.0, 2.0); T.dir(4); T.step(240); T.dir(5); const wall = T.A().x; press('22C'); T.step(50); const a = T.A().x;
    T.reset(5.4, 6.6); press('22B'); T.step(60); const b = T.A().x;
    return { ok: a >= wall - 0.01 && b <= -wall + 0.01, info: `walls ±${(-wall).toFixed(2)} back ${a.toFixed(2)} forward ${b.toFixed(2)}` };
  });
  // EX: each costs 25 Tension, and nothing is spent on a press that is refused
  add('Every EX special costs 25 Tension', () => {
    const EX = [['orbEX', '236A+C', 0], ['summitEX', '623A+C', 0], ['cycEX', '214A+C', 0], ['kilnEX', '41236A+C', 0], ['vaultEX', '421A+C', 0], ['driftEX', '22A+C', 0], ['jOrbEX', '236A+C', 1], ['jCycEX', '214A+C', 1]];
    const bad = []; for (const [id, inp, a] of EX) { T.reset(-2.2, 0.6, { fill: false }); if (a) air(1.7, 2); const d = inp.split('A+C')[0].replace(/^22$/, '252'); T.motion(d, 'A+C', 2); T.step(3); const t = Math.round(T.g.battle.tension.A); if (!T.log.includes('A:' + id) || t !== 75) bad.push(id + ':' + t + ':' + T.log.join() + ':' + __fl.join('/')); T.step(60); }
    return { ok: !bad.length, info: bad.join(' ') || 'all 8 at 75' };
  });
  add('No Tension is spent on a refused EX (a Cinder Orb still out)', () => { T.reset(-3.2, 3.2, { fill: false }); press('236A'); T.step(14); ready(); const t0 = Math.round(T.g.battle.tension.A); press('236A+C'); T.step(10); return { ok: !T.log.includes('A:orbEX') && Math.round(T.g.battle.tension.A) === t0 && __fl.includes('Still out'), info: T.log.join() + ' ten ' + t0 + '->' + Math.round(T.g.battle.tension.A) + ' ' + __fl.join('|') }; });
  // the Overdrives
  add('Pyre Comet 236236A: a projectile super, 50 Tension', () => { T.reset(-2.6, 1.0, { fill: false }); T.motion('236236', 'A', 1); T.step(4); const t = Math.round(T.g.battle.tension.A); T.step(120); return { ok: T.log[0] === 'A:pyre' && t === 50 && hpLost() > 80, info: T.log.join() + ' ten ' + t + ' hp-' + hpLost() }; });
  add('Ashfall Rain j.236236A: in the air', () => { T.reset(-1.8, 0.6, { fill: false }); air(1.8, 2); T.motion('236236', 'A', 1); T.step(120); return { ok: T.log[0] === 'A:ashfall' && hpLost() > 60, info: T.log.join() + ' hp-' + hpLost() }; });
  add('Summit Breaker 214214B: tapped launches, held sends them off the wall', () => {
    T.reset(-0.6, 0.6); T.motion('214214', 'B', 1); T.step(90); const tap = T.log[0] === 'A:breaker' && hpLost() > 100;
    // held from mid-stage: Gathered, and they fly into the wall and off it (in the corner the full wall gauge breaks the wall instead)
    T.reset(2.3, 3.5); T.motion('214214', null, 1); T.down('B'); T.step(60); T.up('B'); T.step(150); const held = T.log[0] === 'A:breaker' && __fl.includes('Gathered') && __fl.includes('Wall bounce!');
    return { ok: tap && held, info: `tap ${tap} held ${held} ` + __fl.join('|') };
  });
  // the ultimate's conditions (the scene itself is in scen.js)
  add('Last Ordeal: the second input 6321463214E', () => { T.reset(-1.6, 0.6); lowHp(true); T.motion('6321463214', 'E', 1); const r = sceneRun(); lowHp(false); return { ok: T.log[0] === 'A:lastOrdeal' && r.sc && r.sc.id === 'lastOrdeal', info: T.log.join() + ' ' + JSON.stringify(r) }; });
  add('Last Ordeal: not at full health, not without 100 Tension', () => {
    T.reset(-1.6, 0.6); T.motion('6321463214', 'E', 1); T.step(40); const full = !T.log.includes('A:lastOrdeal');
    T.reset(-1.6, 0.6, { ten: 99, fill: false }); lowHp(true); T.motion('6321463214', 'E', 1); T.step(40); lowHp(false); const meter = !T.log.includes('A:lastOrdeal');
    return { ok: full && meter, info: `full-health refused ${full}, 99-Tension refused ${meter} ` + T.log.join() };
  });
  add('Last Ordeal: an airborne rival is not taken', () => { T.reset(-1.4, 0.6); lowHp(true); T.motion('6321463214', null, 1); bJump(7); T.tap('E'); T.step(120); lowHp(false); return { ok: T.log.includes('A:lastOrdeal') && !(T.A().mv && T.A().mv.sc) && hpLost() === 0, info: T.log.join() + ' hp-' + hpLost() + ' ' + __fl.join('|') }; });
  // the hidden awakening
  add('Vigil of Seven Stones: a hit ends it', () => { T.reset(-0.7, 0.7); hold2DE(70); T.step(30); const on = T.A().mv && T.A().mv.id === 'vigil'; T.g.aiDo(T.B(), '5A', 'neutral'); T.step(60); return { ok: on && !(T.A().mv && T.A().mv.id === 'vigil') && !T.A().awake && hpLostA() > 0, info: 'sitting ' + on + ' ' + JSON.stringify(T.st()) }; });
  add('Vigil of Seven Stones: D gets him up', () => { T.reset(-2.5, 2.5); hold2DE(70); T.step(30); T.tap('D'); T.step(40); return { ok: __fl.includes('Ritual broken') && !T.A().awake, info: __fl.join('|') }; });
  add('Vigil of Seven Stones: let go early and nothing happens', () => { T.reset(-2.5, 2.5); hold2DE(20); T.step(30); return { ok: __fl.includes('Ritual abandoned') && !(T.A().mv && T.A().mv.id === 'vigil'), info: __fl.join('|') + ' ' + T.log.join() }; });
  add('Vigil of Seven Stones: off with the hidden techniques switched off', () => { T.g.settings.secrets = false; T.reset(-2.5, 2.5); hold2DE(70); T.step(10); T.g.settings.secrets = true; return { ok: !T.log.includes('A:vigil'), info: T.log.join() }; });
  add('Vigil of Seven Stones: 25 seconds untouched and he is awakened', () => {
    const ok0 = vigilDone();
    return { ok: ok0 && T.A().vigil && __fl.includes('Awakened'), info: 'awake ' + ok0 + ' ' + __fl.join('|') };
  });
  add('Awakened: Earthsunder Pillar 222C, Hand of the Pyre 214214C, Twin Falling Cinders', () => {
    const r = {}; T.reset(-0.6, 0.6); T.motion('25252', 'C', 1); T.step(100); r.pillar = T.log.join();
    T.reset(-0.6, 0.6); T.motion('214214', 'C', 1); T.step(100); r.pyreHand = T.log.join();
    T.reset(-2.6, 1.5); air(1.8, 2); T.motion('236', 'C', 1); let mx = 0; for (let i = 0; i < 30; i++) { T.step(1); mx = Math.max(mx, T.D().projs.filter(q => q.F === T.A()).length); } r.twin = T.log.join() + ' shots ' + mx;
    return { ok: T.A().awake && r.pillar.startsWith('A:pillar') && r.pyreHand.startsWith('A:pyreHand') && r.twin.startsWith('A:jOrbTwin') && / shots 2$/.test(r.twin), info: JSON.stringify(r) };
  });
  add('Awakened: once a round, the ritual is not offered again', () => { T.reset(-2.5, 2.5); hold2DE(70); T.step(10); const r = { ok: T.A().awake && !T.log.includes('A:vigil'), info: T.log.join() }; unawake(); return r; });
