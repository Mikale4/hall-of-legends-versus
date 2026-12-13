  // ----------------------------------------------------------------------------------------------- systems --
  // (spec 13, 16-19, 30, 33-38, 40, 44 and the validation list: charged normals, the command dash, the flip kick, the dive's
  // height and its mid, OTG and its relaunch limit, the dive grab, the clash, healing and its cap, Boiling Point, Total
  // Transfusion, Q.E.D. by a Perfect Shield, EX and super costs, the supers' damage)
  await p.evaluate(() => {
    // a held button: the direction (or motion) and the button pressed, held n frames, let go
    window.held = (d, b, n) => { if (d) T.motion(d, null, 2); T.down(b); T.step(n); T.up(b); T.dir(5); };
    // knock the rival down (2E, a hard knockdown) and wait until she is free again (they are still down)
    window.downB = () => { press('2E'); until(() => T.B().mode === 'down', 60); free(); };
    // her forward dash (66), until it is at frame f
    window.dashTo = f => { T.dir(6); T.step(1); T.dir(5); T.step(1); T.dir(6); until(() => T.A().mode === 'dash' && Math.round(T.A().mt * 60) >= f, 40); };
    // the rival's 5A, timed so it is active when her move is at frame f; then a Shield of hers
    window.bAt = (id, f) => { const m = T.B().C.moves[id]; until(() => T.A().mv && Math.round(T.A().mv.t * 60) >= f - Math.round(m.st * 60), 30); T.g.aiDo(T.B(), id, 'neutral'); };
    // a Shield of hers, k frames before the rival's 5A is active (perfect: within its first 4)
    window.shieldBefore = (k, id = 'f5C') => { const B = T.B(); T.g.aiDo(B, id, 'neutral'); until(() => B.mv && Math.round(B.mv.t * 60) >= Math.round(B.mv.st * 60) - k, 30); T.down('D'); T.step(2); T.up('D'); };
    // a Perfect Shield of hers against the rival's far kick (11 frames of start-up)
    window.pShield = () => { shieldBefore(2); until(() => T.A().pShOk > 0, 20); };
    // (training refills health once things are calm: the lowest it got)
    window.lost = () => hpLost();
    // her health: training refills it to a quarter (237) while this is on, so her healing has room to show
    window.lowHp = on => { T.g.settings.trainHp = on ? 'low' : 'full'; };
  });
  add('Charged normals and specials: holding the button gives the held version (5[B] 5[C] 2[C] 6[B] 6[C] 236[B] 41236[B] 236[E])', () => {
    const tab = [['', 'B', '5B', 'Charged Predatory Knee'], ['', 'C', '5C', 'Devouring Claw'], ['2', 'C', '2C', 'Charged Crimson Sweep'], ['6', 'B', '6B', 'Charged Quicksilver Drill'],
      ['6', 'C', '6C', 'Charged Blood Somersault'], ['236', 'B', 'slB', 'Charged Solve'], ['41236', 'B', 'lnB', 'Charged Lance'], ['236', 'E', 'caE', 'Calcination (overhead)']];
    const bad = [];
    for (const [d, b, id, nm] of tab) {
      // (and the held version keeps the frames its data gives: start-up in frames, then it ends)
      T.reset(-1.0, 1.0); let held1 = false, stF = 0; const want = T.A().C.moves[id].tapHold.set.stF;
      if (d) T.motion(d, null, 1); T.down(b); for (let i = 0; i < 26; i++) { T.step(1); const m = T.A().mv; if (m && m.id === id && m.tapHeld) { held1 = true; stF = Math.round(m.st * 60); } } T.up(b); T.dir(5); const k = free(150);
      if (!held1 || !fl(nm) || (want != null && stF !== want) || k >= 150) bad.push(`${d}[${b}]→${T.log.join()} st ${stF}/${want} free ${k} ${__fl.join('/')}`);
      T.reset(-1.0, 1.0); press(d + b); free();
      if (fl(nm)) bad.push(`${d}${b} tapped gave ${nm}`);
    }
    return { ok: !bad.length, info: bad.join(' ; ') || tab.length + ' ok' };
  });
  add('5[E]: held, Crimson Descent becomes Crimson Eclipse (launches them, she follows)', () => {
    // (it charges from the end of its start-up: 22 frames more)
    T.reset(-0.6, 0.6); T.down('E'); let nm = ''; for (let i = 0; i < 48; i++) { T.step(1); if (T.A().mv && T.A().mv.charged) nm = T.A().mv.name; } T.up('E'); T.step(50);
    return { ok: T.log.includes('A:dust') && nm === 'Crimson Eclipse' && fl('Charged') && hitBy('dust') && fl('Launch'), info: `${T.log.join()} ${nm} [${__hl.join('>')}] ${__fl.join('|')}` };
  });
  add('5E is an overhead (a crouching guard doesn’t stop it); 2E is a low (a standing guard doesn’t)', () => {
    T.reset(-0.6, 0.6, { dummy: 'crouch' }); press('5E'); T.step(60); const oh = hitBy('dust');
    T.reset(-0.6, 0.6, { dummy: 'guard' }); press('2E'); T.step(60); const lo = hitBy('sweep');
    return { ok: oh && lo, info: `5E ${oh}, 2E ${lo}` };
  });
  add('Forward dash reaches its speed (a run at 9.1 m/s)', () => {
    T.reset(-4.0, 4.0); T.dir(6); T.step(1); T.dir(5); T.step(1); T.dir(6); let vx = 0; for (let i = 0; i < 30; i++) { T.step(1); vx = Math.max(vx, T.A().vx); } T.dir(5);
    return { ok: vx >= 9.0, info: `top ${vx.toFixed(2)} m/s` };
  });
  add('Command dash (6+A+B): in frames 10-19 of the forward dash, not before', () => {
    T.reset(-4.0, 4.0); dashTo(12); T.down('A'); T.down('B'); T.step(3); T.up('A'); T.up('B'); T.step(4); const ok1 = T.log.includes('A:cdash'); T.dir(5); T.step(40);
    T.reset(-4.0, 4.0); dashTo(4); T.down('A'); T.down('B'); T.step(3); T.up('A'); T.up('B'); T.step(4); const no = !T.log.includes('A:cdash'); T.dir(5); T.step(40);
    return { ok: ok1 && no, info: `at 12 ${ok1}; at 4 none ${no}` };
  });
  add('Command dash: through them (no collision on its frames), a fixed distance on, no attack until it ends', () => {
    T.reset(-3.4, 0.3); dashTo(11); T.down('A'); T.down('B'); T.step(3); T.up('A'); T.up('B'); T.dir(5);
    const x0 = T.A().x; T.tap('A'); let noAtk = true; while (T.A().mv && T.A().mv.id === 'cdash') { if (T.log.includes('A:5A')) noAtk = false; T.step(1); }
    const crossed = T.A().x > T.B().x;
    return { ok: T.log.includes('A:cdash') && crossed && noAtk && T.B().u.hp === T.B().u.max, info: `from ${x0.toFixed(2)} to ${T.A().x.toFixed(2)} (rival ${T.B().x.toFixed(2)}) ${T.log.join()}` };
  });
  add('6C: an overhead that sails over lows (the rival’s 2A goes under it)', () => {
    T.reset(-0.6, 0.6, { dummy: 'crouch' }); press('6C'); T.step(50); const oh = hitBy('6C');
    T.reset(-0.6, 0.6); press('6C'); bAt('2A', 9); T.step(40); const over = T.A().u.hp === T.A().u.max;
    return { ok: oh && over, info: `crouching rival hit ${oh}; under it ${over} [${__hl.join('>')}] ${T.log.join()}` };
  });
  add('j.2B: not below 1.1 m (a low jump has none), and it hits mid (a crouching guard blocks it)', () => {
    T.reset(-1.6, 1.6); press('jl.2B'); T.step(4); const low = !T.log.includes('A:j2B'); T.step(60);
    T.reset(-0.9, 0.3, { dummy: 'crouch' }); press('j.2B'); T.step(50); const blk = __hl.some(s => /^j2B:blocked/.test(s));
    return { ok: low && blk, info: `low jump none ${low}; crouching [${__hl.join('>')}]` };
  });
  add('j.2B: once a jump', () => {
    T.reset(-3.0, 3.0); press('j.2B'); T.step(4); const a = T.log.includes('A:j2B'); T.step(6); press('2B'); T.step(4);
    return { ok: a && T.log.filter(s => s === 'A:j2B').length === 1, info: T.log.join() };
  });
  // (spec 40: OTG hits, a relaunch once a combo, at most three OTG hits)
  add('OTG: 2C hits a rival on the floor (a small bounce, they stay down)', () => {
    T.reset(-0.6, 0.6); downB(); press('2C'); T.step(30);
    return { ok: fl('OTG') && !!T.D().train.otgPop && T.D().train.otgPop.id === '2C', info: `[${__hl.join('>')}] ${__fl.join('|')}` };
  });
  add('OTG: 2[C] relaunches them, once a combo; a second 2[C] only bounces them', () => {
    T.reset(-0.6, 0.6); downB(); held('2', 'C', 14); until(() => !!T.D().train.relaunch, 30); const r = T.D().train.relaunch;
    until(() => T.B().mode === 'down', 120); free(); T.D().train.otgPop = null; held('2', 'C', 14); T.step(30); const p2 = T.D().train.otgPop;
    return { ok: !!r && r.n === 1 && fl('Relaunch') && !!p2 && p2.rel === 1, info: `${JSON.stringify(r)} then ${JSON.stringify(p2)} [${__hl.join('>')}] ${__fl.join('|')}` };
  });
  add('OTG: EX Precipitate relaunches once more than a combo’s one', () => {
    T.reset(-0.6, 0.6); downB(); held('2', 'C', 14); until(() => !!T.D().train.relaunch, 30);
    T.step(8); press('22A+C'); T.step(60); const r = T.D().train.relaunch;
    return { ok: !!r && r.n === 2 && r.id === 'pcEX', info: `${JSON.stringify(r)} [${__hl.join('>')}]` };
  });
  add('OTG: no more than three OTG hits in a combo (no endless floor loop)', () => {
    T.reset(-0.6, 0.6); downB(); const out = [];
    for (let i = 0; i < 4; i++) { const n0 = __hl.length; press('2C'); T.step(26); free(); out.push(__hl.slice(n0).join('/') || 'miss'); if (T.B().mode !== 'down') until(() => T.B().mode === 'down', 60); }
    const c = combo();
    return { ok: (c ? c.otg || 0 : 3) <= 3 && out.filter(s => /2C#/.test(s)).length <= 3, info: out.join(' ; ') + ' otg ' + (c && c.otg) };
  });
  add('Precipitate (22A/B/C): spikes at 1.3, 2.4 and 3.6 m; a low', () => {
    const out = [];
    for (const [c, x] of [['22A', 1.3], ['22B', 2.4], ['22C', 3.6]]) { T.reset(-1.0, -1.0 + x, { dummy: 'guard' }); press(c); T.step(50); out.push(c + (hitBy(c === '22A' ? 'pcA' : c === '22B' ? 'pcB' : 'pcC') ? ':hit' : ':miss')); }
    return { ok: out.every(s => s.endsWith(':hit')), info: out.join(' ') };
  });
  // (spec 21: 236B clashes with a hit into its start-up)
  add('Solve (236B): a hit into its start-up clashes ("Clash!") and her move goes on', () => {
    T.reset(-0.6, 0.6); press('236B'); bAt('5A', 8); T.step(50);
    return { ok: fl('Clash!') && T.A().u.hp === T.A().u.max && hitBy('slB'), info: `[${__hl.join('>')}] ${__fl.join('|')} hp ${T.A().u.hp}` };
  });
  add('Distillation (grab, j.214B): unblockable on a guarding rival on the ground; never on one in the air', () => {
    T.reset(-1.0, 0.2, { dummy: 'guard' }); press('j.214B'); const a = sceneRun(300);
    T.reset(-1.0, 0.2); press('j.214B'); until(() => T.A().mv && T.A().mv.id === 'dsB' && T.A().mv.t >= T.A().mv.st - 3 / 60, 40); bJump(7); T.step(60); const air = !hitBy('dsB');
    return { ok: !!a.sc && a.sc.id === 'dsB' && air, info: `${JSON.stringify(a)}; air ${air} [${__hl.join('>')}]` };
  });
  add('Distillation (j.214A): an overhead that grabs them on a hit', () => {
    T.reset(-1.0, 0.2, { dummy: 'crouch' }); press('j.214A'); const a = sceneRun(300);
    return { ok: !!a.sc && a.sc.id === 'dsA' && lost() > 40, info: `${JSON.stringify(a)} lost ${lost()}` };
  });
  add('EX Distillation: held 6 she lands across them, held 4 on her own side', () => {
    T.reset(-1.0, 0.2); press('j.214A+C'); T.dir(6); for (let i = 0; i < 300 && !(T.A().mv && T.A().mv.sc); i++) T.step(1); T.dir(6); sceneRun(400); const side6 = Math.sign(T.A().x - T.B().x), ls6 = T.D().train.landSide;
    T.reset(-1.0, 0.2); press('j.214A+C'); T.dir(4); for (let i = 0; i < 300 && !(T.A().mv && T.A().mv.sc); i++) T.step(1); T.dir(4); sceneRun(400); const side4 = Math.sign(T.A().x - T.B().x), ls4 = T.D().train.landSide; T.dir(5);
    return { ok: side6 > 0 && side4 < 0 && ls6 && ls6.h > 0 && ls4 && ls4.h < 0, info: `6: ${side6} ${JSON.stringify(ls6)}; 4: ${side4} ${JSON.stringify(ls4)}` };
  });
  add('Overclock Coagula (623A+C): can’t be blocked in the air (it catches a jumping rival who guards)', () => {
    T.reset(-0.6, 0.6, { dummy: 'guard' }); bJump(6); T.step(6); press('623A+C'); const a = sceneRun(400);
    return { ok: !!a.sc && a.sc.id === 'coEX', info: `${JSON.stringify(a)} [${__hl.join('>')}]` };
  });
  add('Evaporate (421E): slips back about 2.3 m; the rival’s 5A goes over her', () => {
    T.reset(-0.6, 0.6); const x0 = T.A().x; press('421E'); bAt('5A', 6); T.step(40);
    return { ok: x0 - T.A().x > 1.8 && T.A().u.hp === T.A().u.max, info: `${(x0 - T.A().x).toFixed(2)} m, hp ${T.A().u.hp}` };
  });
  // (spec 33, 34, 44: healing 5% and 11%, 20% a round at most)
  add('Healing: Transfusion heals 5% of her health (48), Total Transfusion 11% (105)', () => {
    lowHp(true); T.reset(-0.5, 0.5); T.A().u.hp = 237; press('632146C'); sceneRun(600); const h1 = T.D().train.heal;
    T.reset(-0.5, 0.5, { boil: true }); T.A().u.hp = 237; press('632146C'); sceneRun(600); const h2 = T.D().train.heal; lowHp(false);
    return { ok: h1 && Math.abs(h1.got - 47.5) <= 1 && h2 && Math.abs(h2.got - 104.5) <= 1, info: `${JSON.stringify(h1)} ${JSON.stringify(h2)}` };
  });
  add('Healing: never more than 20% a round (190): the rest of it, then "Sated" and nothing', () => {
    lowHp(true); T.reset(-0.5, 0.5); T.A().u.hp = 237; T.A().healed = 170; press('632146C'); sceneRun(600); const h1 = T.D().train.heal;
    T.reset(-0.5, 0.5); T.A().u.hp = 237; T.A().healed = 190; press('632146C'); sceneRun(600); const h2 = T.D().train.heal, sated = fl('Sated'); lowHp(false);
    return { ok: h1 && Math.round(h1.got) === 20 && h1.total === 190 && h2 && h2.got === 0 && sated, info: `${JSON.stringify(h1)} ${JSON.stringify(h2)} ${__fl.join('|')}` };
  });
  add('Healing: none from a Transfusion that misses or is blocked', () => {
    lowHp(true); T.reset(-2.6, 2.6); T.A().u.hp = 237; press('632146C'); T.step(120); const h = T.D().train.heal;
    T.reset(-0.5, 0.5); T.A().u.hp = 237; bJump(8); T.step(4); press('632146C'); T.step(120); const h2 = T.D().train.heal; lowHp(false);
    return { ok: !h && !h2, info: JSON.stringify(h) + ' ' + JSON.stringify(h2) };
  });
  add('Transfusion: unblockable on a guarding rival; never on one in the air', () => {
    T.reset(-0.5, 0.5, { dummy: 'guard' }); press('632146C'); const a = sceneRun(600);
    T.reset(-0.5, 0.5); bJump(8); T.step(4); press('632146C'); const b = sceneRun(200);
    return { ok: !!a.sc && a.sc.id === 'tf' && !b.sc, info: `${JSON.stringify(a)} ${JSON.stringify(b)}` };
  });
  // (spec 37: Boiling Point)
  add('Boiling Point (22D): all of a full Tension bar; 600 frames; faster walk and dash; then "Cooled"', () => {
    T.reset(-1.6, 1.6, { fill: false, ten: 100 }); press('22D'); until(() => !!T.A().form, 60); T.step(2);
    const A = T.A(), on = !!A.form && A.form.kind === 'boil', ten = Math.round(T.g.battle.tension.A), inst = Math.round(A.instMax * 60), w = +(A.mvk.walk / 3.63).toFixed(2);
    T.step(610); const end = !A.form && fl('Cooled');
    return { ok: on && ten === 0 && inst === 600 && w === 1.1 && end, info: `on ${on}, Tension ${ten}, ${inst}f, walk ×${w}, ended ${end}` };
  });
  add('Boiling Point: not without 100% Tension', () => {
    T.reset(-1.6, 1.6, { fill: false, ten: 90 }); press('22D'); T.step(30);
    return { ok: !T.A().form && !T.log.includes('A:boil'), info: T.log.join() + ' ' + __fl.join('|') };
  });
  add('Boiling Point: specials recover 15% sooner', () => {
    T.reset(-2.6, 2.6); press('236A'); T.step(2); const r0 = T.A().mv && T.A().mv.rc; free();
    T.reset(-2.6, 2.6, { boil: true }); press('236A'); T.step(2); const r1 = T.A().mv && T.A().mv.rc;
    return { ok: r0 && r1 && Math.abs(r1 / r0 - 0.85) < 0.01, info: `${Math.round(r0 * 60)}f → ${Math.round(r1 * 60)}f` };
  });
  add('Boiling Point: 632146C is Total Transfusion, which spends what is left of it; the Theorem isn’t there', () => {
    T.reset(-0.5, 0.5, { boil: true }); press('632146C'); const a = sceneRun(700); const off = !T.A().form;
    T.reset(-1.0, 1.0, { boil: true }); press('236236E'); T.step(20); const noTh = !T.log.includes('A:theorem');
    return { ok: !!a.sc && a.sc.id === 'tfX' && off && noTh, info: `${JSON.stringify(a)} form off ${off}; no Theorem ${noTh} ${T.log.join()}` };
  });
  add('Perfect Shield: a Shield in its first 4 frames ("Perfect Shield!"); a later one is an ordinary Shield', () => {
    T.reset(-0.85, 0.85, { boil: true }); shieldBefore(2); T.step(20); const perf = fl('Perfect Shield!') && !!T.D().train.pShield;
    T.reset(-0.85, 0.85, { boil: true }); shieldBefore(9); T.step(20); const late = fl('Shield!') && !fl('Perfect Shield!');
    return { ok: perf && late, info: `perfect ${perf}, late ${late} ${__fl.join('|')}` };
  });
  add('Q.E.D.: a Perfect Shield in Boiling Point, then E: the stage goes dark, the claw falls on them, Boiling Point is spent', () => {
    T.reset(-0.85, 0.85, { boil: true }); pShield(); press('E'); const a = sceneRun(900);
    return { ok: !!a.sc && a.sc.id === 'qed' && !T.A().form && lost() >= 300, info: `${JSON.stringify(a)} lost ${lost()} ${T.log.join()}` };
  });
  add('Q.E.D.: not outside Boiling Point (a Perfect Shield then E is her Dust)', () => {
    T.reset(-0.85, 0.85); pShield(); press('E'); T.step(20);
    return { ok: !T.log.includes('A:qed'), info: T.log.join() + ' ' + __fl.join('|') };
  });
  add('Q.E.D.: more damage with more of Boiling Point left (about 53% full, 32% at the end)', () => {
    const run = left => { T.reset(-0.85, 0.85, { boil: true }); T.A().inst = T.A().instMax * left; pShield(); press('E'); sceneRun(900); return lost(); };
    const full = run(1), low = run(0.12);
    return { ok: full >= 480 && full <= 560 && low >= 300 && low <= 360, info: `full ${full}, at the end ${low}` };
  });
  // (spec 32: every EX 25%; supers 50%; the ultimate and Boiling Point 100%)
  add('Costs: every EX 25% of Tension; the supers 50%; the Theorem and Boiling Point 100%', () => {
    const tab = [['236A+C', 25], ['623A+C', 25], ['214A+C', 25], ['421A+C', 25], ['236B+E', 25], ['41236A+C', 25], ['22A+C', 25], ['j.236A+C', 25], ['j.214A+C', 25],
      ['632146C', 50], ['236236A', 50], ['214214C', 50], ['236236E', 100], ['22D', 100]], bad = [];
    for (const [c, k] of tab) { T.reset(-2.6, 2.6, { fill: false, ten: 100 }); press(c); T.step(6); const used = 100 - Math.round(T.g.battle.tension.A); if (used !== k) bad.push(`${c}: ${used}`); T.step(200); }
    return { ok: !bad.length, info: bad.join(' ') || tab.length + ' ok' };
  });
  add('Damage: Bind 13-16%, Transfusion 23-28%, Total Transfusion 34-40%, Chain Reaction 30-36%, the Theorem 42-48% (of 1,000)', () => {
    const out = [], ok = [];
    for (const [c, x, o, lo, hi] of [['214E', 0.5, {}, 130, 160], ['632146C', 0.5, {}, 230, 280], ['632146C', 0.5, { boil: true }, 340, 400], ['214214C', 1.0, {}, 300, 360], ['236236E', 1.0, {}, 420, 480]]) {
      T.reset(-x, x, o); press(c); sceneRun(900); const d = lost(); out.push(`${c}${o.boil ? '(BP)' : ''} ${d}`); ok.push(d >= lo && d <= hi);
    }
    return { ok: ok.every(Boolean), info: out.join(', ') };
  });
