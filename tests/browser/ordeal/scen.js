  await p.evaluate(() => {
    window.press = (seq, keep) => { const m = /^(jl?\.)?(\d*)(\[?)([A-E](?:\+[A-E])?)\]?$/.exec(seq); if (m[1]) { T.dir(8); T.step(m[1] === 'jl.' ? 5 : 10); T.dir(5); T.step(2); } const d = m[2] === '22' ? '252' : m[2] === '222' ? '25252' : m[2], b = m[4]; if (keep) { if (d) T.motion(d, null, 2); for (const x of b.split('+')) T.down(x); T.step(3); T.dir(5); return; } if (d.length > 1) T.motion(d, b, 2); else { if (d) { T.dir(+d); T.step(1); } for (const x of b.split('+')) T.down(x); T.step(3); for (const x of b.split('+')) T.up(x); } T.dir(5); };
    // a scene that played: its id, whether its low-health version ran, the body classes it left behind
    // your health held at a quarter (the training option) for what needs low health; back to full after
    window.lowHp = on => { T.g.settings.trainHp = on ? 'low' : 'full'; if (on) { T.A().u.hp = Math.floor(T.A().u.max * 0.25); T.minA = T.A().u.hp; } };
    window.sceneRun = (n = 400) => { let sc = null, ash = false; for (let i = 0; i < n; i++) { T.step(1); const m = T.A().mv; if (m && m.sc) sc = { id: m.id, low: m.sc.low }; if (document.body.classList.contains('ashen')) ash = true; if (sc && !T.A().mv) break; } T.step(20); return { sc, ash, cls: ['ashen', 'ashhit', 'ashwhite', 'cine'].filter(c => document.body.classList.contains(c)).join(',') }; };
  });
  // the scenes: Hollow Grasp out of the drift, Thousand Penances (and its low-health version), Last Ordeal
  add('Hollow Grasp out of Hollow Drift', () => { T.reset(-2.6, 0.6); press('22A'); T.step(16); press('B+C'); const r = sceneRun(); return { ok: T.log.join() === 'A:driftA,A:grasp' && r.sc && r.sc.id === 'grasp' && hpLost() >= 150 && !r.cls, info: T.log.join() + ' ' + JSON.stringify(r) + ' hp-' + hpLost() + ' ' + __fl.join('|') }; });
  add('Thousand Penances: the scene, about 40% in all', () => { T.reset(-0.9, 0.9); press('236236C'); const r = sceneRun(); return { ok: T.log[0] === 'A:penances' && r.sc && !r.sc.low && hpLost() >= 330 && hpLost() <= 430 && !r.cls, info: T.log.join() + ' ' + JSON.stringify(r) + ' hp-' + hpLost() }; });
  add('Thousand Penances at low health: the harder ending', () => { T.reset(-0.9, 0.9); lowHp(true); press('236236C'); const r = sceneRun(); lowHp(false); return { ok: T.log[0] === 'A:penances' && r.sc && r.sc.low && hpLost() >= 350 && !r.cls, info: T.log.join() + ' ' + JSON.stringify(r) + ' hp-' + hpLost() }; });
  add('Last Ordeal: A > 4A > 6 > B > C at low health, the ash, the emblem', () => {
    T.reset(-1.6, 0.6); lowHp(true);
    T.tap('A'); T.step(4); T.dir(4); T.step(1); T.tap('A'); T.step(2); T.dir(6); T.step(3); T.dir(5); T.step(1); T.tap('B'); T.step(2); T.tap('C'); T.dir(5);
    let em = false, yaw = null; const r = (() => { let sc = null, ash = false; for (let i = 0; i < 500; i++) { T.step(1); const m = T.A().mv; if (m && m.sc) sc = { id: m.id }; if (document.body.classList.contains('ashen')) ash = true; if (T.A().u.rig.parts.emblem.visible) em = true; if (T.A().yawHold != null) yaw = T.A().yawHold; if (sc && !T.A().mv) break; } return { sc, ash }; })();
    T.step(20); lowHp(false);
    return { ok: T.log.includes('A:lastOrdeal') && r.sc && r.ash && em && yaw != null && hpLost() >= 450 && !document.body.classList.contains('ashen') && !T.A().u.rig.parts.emblem.visible && T.A().yawHold == null, info: T.log.join() + ' ' + JSON.stringify(r) + ' em ' + em + ' yaw ' + yaw + ' hp-' + hpLost() + ' ' + __fl.join('|') };
  });
