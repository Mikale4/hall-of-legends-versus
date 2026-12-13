  // ---- Rosary beads (spec 19: the void stocks)
  add('Beads: Void Pulse 1, Rosary Volley 3 / 5 / 7, Void Compression 6, from twelve', () => {
    const r = {};
    for (const [c, id] of [['5E', 'pulse'], ['236A', 'volA'], ['236B', 'volB'], ['236C', 'volC'], ['41236C', 'comp']]) { T.reset(-3.4, 3.4); T.A().resP = 0; press(c); T.step(3); r[id] = first() === id ? T.A().res : 'not ' + first(); T.step(150); }
    return { ok: r.pulse === 11 && r.volA === 9 && r.volB === 7 && r.volC === 5 && r.comp === 6, info: JSON.stringify(r) };
  });
  add('Beads: one back every 20 frames, after 30 frames without spending; never past twelve', () => {
    T.reset(-3.4, 3.4, { res: 0 }); T.A().resP = 0; T.step(19); const a = T.A().res; T.step(2); const b = T.A().res;
    T.reset(-3.4, 3.4, { res: 10 }); T.A().resP = 0; press('5E'); T.step(3); const spent = T.A().res; T.step(45); const c = T.A().res; T.step(10); const d = T.A().res; T.step(200); const full = T.A().res;
    return { ok: a === 0 && b === 1 && spent === 9 && c === 9 && d === 10 && full === 12, info: `from 0: 19f ${a}, 21f ${b}; spent to ${spent}, 45f later ${c}, 55f ${d}, then ${full}` };
  });
  add('Beads: half as fast in the Colossus (40 frames a bead), and nothing there spends them', () => {
    T.reset(-3.4, 3.4, { res: 0, alt: true, cg: 100 }); T.A().resP = 0; T.step(21); const a = T.A().res; T.step(21); const b = T.A().res;
    const costs = Object.values(T.A().C.moves).filter(m => m.altForm && m.res && m.res.cost).map(m => m.id);
    return { ok: a === 0 && b === 1 && !costs.length, info: `21f ${a}, 42f ${b}; Colossus moves with a cost: ${costs.join() || 'none'}` };
  });
  add('Beads: too few refuses the shot (No beads) and the press is used up, not read as another move', () => {
    T.reset(-3.4, 3.4, { res: 2 }); press('236A'); T.step(20); const a = T.log.join(), f1 = fl('No beads');
    T.reset(-3.4, 3.4, { res: 5 }); press('41236C'); T.step(20); const b = T.log.join(), f2 = fl('No beads');
    return { ok: f1 && f2 && a === '' && b === '', info: `[${a}] [${b}] ` + __fl.join('|') };
  });
  add('Rosary Volley held: a bead a stock every 6 frames while the button is down, eight more at most, one volley', () => {
    T.reset(-3.4, 3.4); tr().stream = null; press('236A', true); T.step(30); const mid = (tr().stream || {}).n; until(() => (tr().stream || {}).n === 8, 200); const res = T.A().res; T.step(60); const end = (tr().stream || {}).n; T.up('A'); T.step(10);
    return { ok: mid > 0 && mid < 8 && end === 8 && res === 12 - 3 - 8 && T.log.filter(s => s === 'A:volA').length === 1, info: `after 30f ${mid} more, later ${end}; beads ${res}; ${T.log.join()}` };
  });
  add('Rosary Volley held: let go and it stops; run out and it stops (No beads)', () => {
    T.reset(-3.4, 3.4); tr().stream = null; press('236B', true); T.step(50); T.up('B'); const at = (tr().stream || {}).n; T.step(40); const after = (tr().stream || {}).n;
    T.reset(-3.4, 3.4, { res: 7 }); tr().stream = null; press('236B', true); T.step(80); T.up('B'); const out = (tr().stream || {}).n;
    return { ok: at === after && at >= 1 && at < 8 && out === 2 && T.A().res === 0 && fl('No beads'), info: `let go at ${at}, then ${after}; from 7: ${out} more, beads ${T.A().res} ` + __fl.join('|') };
  });
  add('Rosary Volley: the beads hit the rival (three in a combo)', () => {
    T.reset(-1.2, 1.2); press('236A'); T.step(70); const n = __hl.filter(h => h.startsWith('volA')).length;
    return { ok: n === 3 && hpLost() > 0, info: `[${__hl.join('>')}] dmg ${hpLost()}` };
  });
  add('Projectile rule: a pulse waits until his Void Compression has resolved (Still out)', () => {
    T.reset(-3.4, 3.4); press('41236C'); free(80); const out = mine(); press('5E'); T.step(3); const still = fl('Still out');
    return { ok: out > 0 && still && !T.log.includes('A:pulse'), info: `out ${out}; ${T.log.join()} ` + __fl.join('|') };
  });
  add('Void Tempest (EX volley) spends an EX’s 25 Tension and no beads', () => {
    T.reset(-3.4, 3.4, { fill: false }); press('236A+C'); T.step(4);
    return { ok: first() === 'volEX' && T.A().res === 12 && Math.round(T.g.battle.tension.A) === 75, info: `${T.log.join()} beads ${T.A().res} Tension ${Math.round(T.g.battle.tension.A)}` };
  });

  // ---- Sanctum Wall (spec 20 S02: the barrier)
  add('Sanctum Wall: A near, B mid, C far (1.3 / 2.4 / 3.6 m in front of him); the EX at 2.0', () => {
    const r = [];
    for (const c of ['214A', '214B', '214C', '214A+C']) { T.reset(-2.0, 3.0); press(c); T.step(40); const b = bars()[0]; r.push(b ? +(b.x - T.A().x).toFixed(2) : null); }
    return { ok: r.join() === '1.3,2.4,3.6,2', info: r.join() };
  });
  add('Sanctum Wall: the rival’s shot stops at it and wears it down by its damage (150 → 110), and he is unhurt', () => {
    T.reset(-2.6, 2.6); press('214B'); T.step(30); bDo('shotA'); T.step(80); const b = bars()[0];
    return { ok: b && b.hp === 110 && hpLostA() === 0 && tr().barHit && tr().barHit.wear === 40, info: JSON.stringify(bars()) + ' ' + JSON.stringify(tr().barHit) + ' hp lost ' + hpLostA() };
  });
  add('Sanctum Wall: worn through it breaks (Wall broken) and the shot that broke it is stopped', () => {
    T.reset(-2.6, 2.6); press('214B'); T.step(30); X.bars()[0].hp = 30; bDo('shotA'); T.step(80);
    return { ok: !bars().length && fl('Wall broken') && tr().barEnd && tr().barEnd.why === 'broken' && hpLostA() === 0, info: JSON.stringify(tr().barEnd) + ' hp lost ' + hpLostA() + ' ' + __fl.join('|') };
  });
  add('Sanctum Wall: lasts 3 s (180 frames); the EX is sturdier (250) and lasts 5 s', () => {
    T.reset(-3.4, 3.4); press('214B'); until(() => bars().length, 30); const h = bars()[0].hp; T.step(170); const a = bars().length; T.step(20); const b = bars().length;
    T.reset(-3.4, 3.4); press('214A+C'); until(() => bars().length, 30); const he = bars()[0].hp; T.step(290); const c = bars().length; T.step(20); const d = bars().length;
    return { ok: h === 150 && a === 1 && b === 0 && he === 250 && c === 1 && d === 0 && tr().barEnd.why === 'expired', info: `${h}: ${a}/${b}; EX ${he}: ${c}/${d}` };
  });
  add('Sanctum Wall: his own shots go through it, and strikes and bodies pass', () => {
    T.reset(-3.4, 1.4); press('214A'); T.step(40); press('5E'); T.step(80); const own = __hl.includes('pulse') || __hl.some(h => h.startsWith('pulse'));
    T.reset(-0.6, 3.0); press('214A'); T.step(40); const w = bars()[0]; T.A().x = w.x - 0.5; T.B().x = w.x + 0.35; bDo('5B'); T.step(40); const struck = hpLostA();
    return { ok: own && bars().length === 1 && struck > 0, info: `own pulse [${__hl.join('>')}]; struck through it ${struck}` };
  });
  add('Sanctum Wall: one at a time (a new one replaces it), and changing form doesn’t duplicate it', () => {
    T.reset(-3.4, 3.4); press('214A'); T.step(30); const x1 = bars()[0].x; T.A().cd = {}; press('214C'); T.step(30); const two = bars(), ended = !!tr().barEnd;
    T.reset(-3.4, 3.4, { cg: 60 }); press('214B'); T.step(30); const w = bars(); press('22E'); until(() => T.A().alt && !T.A().mv, 60); const inC = bars(); T.step(70); press('22E'); T.step(40); const back = bars();
    return { ok: two.length === 1 && two[0].x !== x1 && ended && w.length === 1 && inC.length === 1 && back.length === 1 && inC[0].x === w[0].x && back[0].x === w[0].x, info: JSON.stringify({ two, w, inC, back }) };
  });
  add('Sanctum Wall: a 4 s cooldown (Not ready); the EX works through it and starts it again', () => {
    T.reset(-3.4, 3.4); press('214A'); T.step(40); press('214B'); T.step(4); const no = fl('Not ready') && !T.log.includes('A:barB');
    T.step(16); press('214A+C'); T.step(4); const ex = T.log.includes('A:barEX'); const cd = Math.round((T.A().cd.bar || 0) * 60);
    T.reset(-3.4, 3.4); press('214A'); T.step(40); T.step(230); press('214B'); T.step(4); const after = T.log.includes('A:barB');
    return { ok: no && ex && cd > 230 && after, info: `refused ${no}, EX ${ex} (cooldown ${cd}f), after 240f ${after} ` + __fl.join('|') };
  });
  add('Sanctum Wall: each shot it stops gives 3 Colossus gauge (in Cantor)', () => {
    T.reset(-2.6, 2.6, { cg: 10 }); press('214B'); T.step(30); const c0 = T.A().cg; bDo('shotA'); T.step(80); const g = tr().cg;
    return { ok: tr().barHit && g && g.why === 'barrier' && Math.abs(g.add - 3) < 1e-6, info: `${c0.toFixed(2)} → ${T.A().cg.toFixed(2)} ` + JSON.stringify(g) };
  });
  add('Sanctum Wall: only the shots of his rival stop at it (a mirror: whose wall it is)', () => {
    T.reset(-2.6, 2.6); press('214B'); T.step(30); const b = X.bars()[0]; b.F = T.B(); press('5E'); T.step(60); const stopped = !__hl.some(h => h.startsWith('pulse')) && tr().barHit;
    return { ok: !!stopped && hpLost() === 0, info: `[${__hl.join('>')}] ` + JSON.stringify(tr().barHit) };
  });

  // ---- Sinking Mandala (spec 20 S03, NS05: the gravity field)
  await p.evaluate(() => {
    // his own Mandala turned on him (it becomes the rival's: f.F), so its pull can be measured on a body the stick moves;
    // no ticks, and it lasts `life` seconds
    window.onMe = (cmd = '22B', life = 9) => {
      press(cmd); until(() => X.fields().length && X.fields()[0].st === 'on', 60); const f = X.fields()[0];
      f.F = T.B(); f.k = { ...f.k, tick: 1e9 }; f.life = life; T.B().x = 3.6; free(60); return f;
    };
    // how high a straight jump goes, and how far a walk goes in n frames, from x
    window.apex = (x) => { const A = T.A(); A.x = x; A.vx = 0; T.step(2); T.dir(8); let k = 0; while (A.y < 0.05 && k < 15) { T.step(1); k++; } T.dir(5); let top = 0; k = 0; while (k < 90 && (k < 4 || A.y > 0.001)) { T.step(1); top = Math.max(top, A.y); k++; } T.step(12); return +top.toFixed(2); };
    window.walk = (x, n = 24) => { const A = T.A(); A.x = x; A.vx = 0; T.dir(5); T.step(20); T.dir(6); T.step(n); T.dir(5); const d = A.x - x; T.step(8); return +d.toFixed(2); };
  });
  add('Sinking Mandala: A / B / C at 1.4 / 2.4 / 3.4 m in Cantor, 1.0 / 1.8 / 2.6 in the Colossus', () => {
    const r = [];
    for (const o of [{}, { alt: true, cg: 100 }]) for (const c of ['22A', '22B', '22C']) { T.reset(-2.0, 3.0, o); press(c); T.step(60); const f = flds()[0]; r.push(f ? +(f.tx - T.A().x).toFixed(2) : null); }
    return { ok: r.join() === '1.4,2.4,3.4,1,1.8,2.6', info: r.join() };
  });
  add('Sinking Mandala: inside, a walk covers 80% of the ground', () => {
    T.reset(-1.2, 3.6); const f = onMe('22B'); const inn = walk(f.x - 0.6), out = walk(-3.0);
    return { ok: Math.abs(inn / out - 0.8) < 0.04, info: `in ${inn} m, out ${out} m (${(inn / out).toFixed(2)})` };
  });
  add('Sinking Mandala: inside, gravity is 1.35 times as strong (a lower jump); normal again once out of it, and once it ends', () => {
    T.reset(-1.2, 3.6); const f = onMe('22B'); const inn = apex(f.x), out = apex(-3.0); f.life = 0; T.step(2); const after = apex(f.x);
    return { ok: Math.abs(inn / out - 1 / 1.35) < 0.04 && Math.abs(after - out) < 0.02 && !T.A().fld, info: `in ${inn}, out ${out}, after it ended ${after}` };
  });
  add('Sinking Mandala: caught in the air, no double jump and no air dash; his air control is 40%', () => {
    T.reset(-1.2, 3.6); const f = onMe('22B'); const A = T.A(); A.x = f.x; T.step(2); T.dir(8); T.step(3); T.dir(5); T.step(6); const j = A.jumps, ad = A.adash;
    T.dir(5); T.step(1); T.dir(8); T.step(4); T.dir(5); const dj = T.log.includes('A:dj') || A.vy > 5;
    const drift = x => { const A = T.A(); A.x = x; A.vx = 0; T.step(2); T.dir(8); let k = 0; while (A.y < 0.05 && k < 15) { T.step(1); k++; } T.dir(6); T.step(10); const v = A.vx; T.dir(5); T.step(70); return v; };
    T.reset(-1.2, 3.6); const f2 = onMe('22B'); const vIn = drift(f2.x - 0.5); const vOut = drift(-3.0);
    return { ok: j === 0 && ad === 0 && !dj && vIn < vOut * 0.75, info: `jumps ${j}, air dash ${ad}, double jumped ${dj}; drift vx in ${vIn.toFixed(2)} out ${vOut.toFixed(2)}` };
  });
  add('Sinking Mandala: a small hit every 30 frames while they’re in it, 2.5 s (the hits’ hitstop aside), then it ends', () => {
    T.reset(-1.2, 1.2); press('22B'); until(() => X.fields().length && X.fields()[0].st === 'on', 60); const t0 = T.D().simT;
    let n0 = X.fields()[0].n; const at = []; for (let k = 0; k < 300; k++) { T.step(1); const f = X.fields()[0]; if (!f) break; if (f.n !== n0) { at.push(Math.round((T.D().simT - t0) * 60)); n0 = f.n; } }
    const gaps = at.slice(1).map((t, i) => t - at[i]);
    return { ok: !flds().length && tr().fieldEnd.why === 'expired' && gaps.length >= 3 && gaps.every(g => Math.abs(g - 30) <= 3) && hpLost() > 0, info: `hits at ${at.join(',')} (gaps ${gaps.join(',')}), dmg ${hpLost()}, ${JSON.stringify(tr().fieldEnd)}` };
  });
  add('Sinking Mandala: blockable', () => {
    T.reset(-1.2, 1.2, { dummy: 'guard' }); press('22B'); T.step(90);
    return { ok: __hl.some(h => /^mandB:blocked/.test(h)), info: `[${__hl.join('>')}] ` + __fl.join('|') };
  });
  add('Sinking Mandala: works in both forms; the Colossus’s holds them longer (20 frames of hitstun against 14)', () => {
    const r = [];
    for (const [o, id] of [[{}, 'mandB'], [{ alt: true, cg: 100 }, 'cMandB']]) { T.reset(-1.2, 1.2, o); press('22B'); let hs = 0; for (let k = 0; k < 80; k++) { T.step(1); if (T.B().mode === 'stun') hs++; } r.push({ id: first(), hit: __hl.some(h => h.startsWith(id)), hs }); }
    return { ok: r[0].id === 'mandB' && r[1].id === 'cMandB' && r[0].hit && r[1].hit && r[1].hs > r[0].hs, info: JSON.stringify(r) };
  });
  add('Sinking Mandala: one cooldown for both forms (3.5 s): cast in Cantor, refused in the Colossus', () => {
    T.reset(-3.4, 3.4, { cg: 60 }); press('22B'); T.step(30); X.fields().forEach(f => f.life = 0); T.step(2); press('22E'); until(() => T.A().alt && !T.A().mv, 60); press('22B'); T.step(4);
    const no = !T.log.includes('A:cMandB') && fl('Not ready');
    T.reset(-3.4, 3.4, { alt: true, cg: 100 }); T.A().cd = { mand: 1 / 60 }; T.step(3); press('22B'); T.step(4); const yes = T.log.includes('A:cMandB');
    return { ok: no && yes, info: `refused ${no}; after it ran out ${yes} ` + __fl.join('|') };
  });
  add('Sinking Mandala: a projectile under the rule (a pulse waits while it’s out: Still out)', () => {
    T.reset(-3.4, 3.4); press('22C'); free(60); press('5E'); T.step(4);
    return { ok: fl('Still out') && !T.log.includes('A:pulse') && flds().length === 1, info: T.log.join() + ' ' + __fl.join('|') };
  });
  add('Gravitational Collapse (EX Mandala): both forms, bigger, through the cooldown, an EX’s 25 Tension', () => {
    const r = [];
    for (const o of [{}, { alt: true, cg: 100 }]) { T.reset(-3.4, 3.4, { ...o, fill: false }); T.A().cd = { mand: 3 }; press('22A+C'); T.step(40); const f = X.fields()[0]; r.push({ id: first(), r: f && f.k.r, dur: f && Math.round(f.life * 60), ten: Math.round(T.g.battle.tension.A) }); }
    return { ok: r.every(q => q.id === 'mandEX' && q.r === 1.4 && q.ten === 75), info: JSON.stringify(r) };
  });
  add('Sinking Mandala: its first catch gives 8 Colossus gauge in Cantor, the ticks after it none', () => {
    T.reset(-1.2, 1.2, { cg: 10 }); press('22B'); until(() => X.fields().length && X.fields()[0].n >= 1, 60); const a = tr().cg; T.step(80);
    return { ok: a && a.why === 'mandB' && a.add === 8 && X.fields()[0] && X.fields()[0].n >= 2 && tr().cg === a, info: JSON.stringify(a) + ' now ' + T.A().cg.toFixed(1) };
  });
