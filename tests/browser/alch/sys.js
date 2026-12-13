  // ------------------------------------------------------------------------------------------ the homunculi --
  // (spec 14-15 and 42-43, and the validation list: every near and distant call, Pavo, persistence, collision, Catalyst,
  // Dissolve, one at a time (the projectile rule), the EX calls, Boiling Point's faster ones, a Roman Cancel never makes two)
  await p.evaluate(() => {
    // a homunculus kind's hits that landed (its hit's id is '<kind>~hit')
    window.phHits = k => __hl.filter(s => s.startsWith(k + '~hit') && !/:/.test(s)).length;
    window.phAny = k => __hl.some(s => s.startsWith(k + '~hit'));
    // until one of hers is on the stage (not waiting to come), at most n frames
    window.phUp = (n = 60) => until(() => X.phs(T.A()).some(e => e.st !== 'pend'), n);
    // the rival's 5A at her, until it lands (or n frames)
    window.bHits = (id = '5A', n = 40) => { T.g.aiDo(T.B(), id, 'neutral'); const h0 = T.A().u.hp; return until(() => T.A().u.hp < h0 || T.A().mode === 'stun' || T.A().mode === 'tumble', n); };
  });
  add('Albedo (214A): stands up about 1.05 m ahead of her, facing them, and tears at them: four hits', () => {
    T.reset(-0.9, 0.9); press('214A'); phUp(); const e = X.phs(T.A())[0], x0 = e && +(e.x - T.A().x).toFixed(2), d0 = e && e.dir; T.step(120);
    return { ok: !!e && e.k === 'albedo' && Math.abs(x0 - 1.05) < 0.1 && d0 === 1 && phHits('albedo') === 4, info: `at +${x0} dir ${d0} [${__hl.join('>')}]` };
  });
  add('Albedo from afar (421A): beyond a rival who is nearer than 3.4 m, facing back at them; it still hits', () => {
    T.reset(-1.6, 1.6); press('421A'); phUp(); const e = X.phs(T.A())[0], x = e && +e.x.toFixed(2), d = e && e.dir; T.step(120);
    return { ok: !!e && x > T.B().x && d === -1 && phHits('albedo') >= 3, info: `x ${x} (rival ${T.B().x.toFixed(2)}) dir ${d} [${__hl.join('>')}]` };
  });
  add('Rubedo (214B): crouched beside her, waits, then rushes in and launches them', () => {
    T.reset(-2.0, 1.2); press('214B'); phUp(); const e = X.phs(T.A())[0], x0 = e && +(e.x - T.A().x).toFixed(2);
    let st = []; for (let i = 0; i < 90; i++) { T.step(1); const q = X.phs(T.A())[0]; if (q && st[st.length - 1] !== q.st) st.push(q.st); }
    return { ok: !!e && e.k === 'rubedo' && Math.abs(x0 - 0.35) < 0.1 && st.includes('wait') && st.includes('advance') && phHits('rubedo') === 1 && fl('Launch'), info: `at +${x0}; ${st.join('>')} [${__hl.join('>')}] ${__fl.join('|')}` };
  });
  add('Rubedo from afar (421B) with the rival close: it stands up beyond them and rushes at their back', () => {
    T.reset(-0.8, 0.4); press('421B'); phUp(); const e = X.phs(T.A())[0], x = e && +e.x.toFixed(2), d = e && e.dir; T.step(90);
    return { ok: !!e && x > T.B().x && d === -1 && phAny('rubedo'), info: `x ${x} dir ${d} [${__hl.join('>')}]` };
  });
  add('Nigredo (214C): walks toward them, then the heavy blow', () => {
    T.reset(-2.2, 1.0); press('214C'); phUp(); const e = X.phs(T.A())[0], x0 = e && e.x; let sts = [];
    for (let i = 0; i < 140; i++) { T.step(1); const q = X.phs(T.A())[0]; if (q && sts[sts.length - 1] !== q.st) sts.push(q.st); }
    return { ok: !!e && e.k === 'nigredo' && sts.includes('advance') && sts.includes('wind') && phHits('nigredo') === 1, info: `${sts.join('>')} walked ${e ? (e.x - x0).toFixed(2) : '-'} [${__hl.join('>')}]` };
  });
  add('Nigredo from afar (421C): beyond them, facing back; it walks in and strikes', () => {
    T.reset(-1.6, 1.4); press('421C'); phUp(); const e = X.phs(T.A())[0], x = e && +e.x.toFixed(2); T.step(140);
    return { ok: !!e && x > T.B().x && e.dir === -1 && phHits('nigredo') === 1, info: `x ${x} [${__hl.join('>')}]` };
  });
  add('Pavo (63214C): 25% Tension; behind her; three waves of shards (high, middle, low)', () => {
    T.reset(-2.0, 1.0, { fill: false, ten: 100 }); press('63214C'); phUp(); const e = X.phs(T.A())[0], x = e && +(e.x - T.A().x).toFixed(2), ten = Math.round(T.g.battle.tension.A);
    T.step(160);
    const n = ['pvHigh', 'pvMid', 'pvLow'].filter(id => hitBy(id)).length;
    return { ok: !!e && e.k === 'pavo' && x < -0.8 && ten === 75 && n >= 2, info: `at ${x}, Tension ${ten}, waves hit ${n} [${__hl.join('>')}]` };
  });
  // (the low wave is a low: a standing guard doesn't stop it, a crouching one does)
  add('Pavo: a standing guard blocks the high and middle waves, the low one hits; a crouching guard blocks the low one', () => {
    T.reset(-2.0, 1.0, { dummy: 'guard' }); press('63214C'); T.step(170);
    const r1 = __hl.join('>'), ok1 = /pvHigh:blocked/.test(r1) && /pvMid:blocked/.test(r1) && /pvLow#/.test(r1) && fl('Low!');
    T.reset(-2.0, 1.0, { dummy: 'crouch' }); press('63214C'); T.step(170);
    const r2 = __hl.join('>');
    return { ok: ok1 && /pvLow:blocked/.test(r2), info: `standing [${r1}]; crouching [${r2}]` };
  });
  // (spec 42: Albedo gone if she's hit before it's done; Rubedo stays once 20 frames old, Nigredo once 10)
  add('Persistence: a hit on her while Albedo waits sends it away (it never strikes)', () => {
    T.reset(-0.45, 0.45); press('214A'); phUp(); bHits(); T.step(60);
    return { ok: !X.phs(T.A()).length && !phAny('albedo') && T.D().train.phKeep == null, info: `[${__hl.join('>')}] ${__fl.join('|')}` };
  });
  add('Persistence: Rubedo hit away in its first 20 frames, kept after', () => {
    T.reset(-0.45, 0.45); press('214B'); phUp(); bHits(); const early = X.phs(T.A()).length;
    T.reset(-0.45, 0.45); press('214B'); phUp(); T.step(21); const kept = !!T.D().train.phKeep; bHits(); const late = X.phs(T.A()).length; T.step(60);
    return { ok: early === 0 && kept && late === 1 && phAny('rubedo'), info: `early ${early}, kept ${kept}, late ${late} [${__hl.join('>')}]` };
  });
  add('Persistence: Nigredo hit away in its first 10 frames, kept after', () => {
    T.reset(-0.45, 0.45); press('214C'); phUp(); bHits(); const early = X.phs(T.A()).length;
    T.reset(-0.45, 0.45); press('214C'); phUp(); T.step(11); bHits(); const late = X.phs(T.A()).length;
    return { ok: early === 0 && late === 1, info: `early ${early}, late ${late}` };
  });
  add('Persistence: Pavo stays through her being hit', () => {
    T.reset(-0.45, 0.45); press('63214C'); phUp(); bHits(); const n = X.phs(T.A()).length; T.step(80);
    return { ok: n === 1 && ['pvHigh', 'pvMid', 'pvLow'].some(id => __hl.some(s => s.startsWith(id))), info: `${n} [${__hl.join('>')}]` };
  });
  // (spec 43: Nigredo is a body in the way from frame 25 (39 from afar); it never crushes them or traps them in a corner)
  add('Collision: Nigredo is no body in the way before frame 25, a body from it', () => {
    T.reset(-2.4, 1.6); press('214C'); phUp(); const e = X.phs(T.A())[0];
    T.B().x = e.x + 0.1; T.step(1); const early = Math.abs(T.B().x - e.x), p0 = T.D().train.phPush;
    until(() => e.age * 60 >= 26, 40); T.B().x = e.x + 0.1; T.step(1); const late = Math.abs(T.B().x - e.x);
    return { ok: !p0 && early < 0.2 && late > 0.5 && !!T.D().train.phPush, info: `early gap ${early.toFixed(2)}, from 25: ${late.toFixed(2)} (age ${Math.round(e.age * 60)})` };
  });
  add('Collision: from afar Nigredo is a body only from frame 39', () => {
    // (the rival kept out of its reach until frame 36, so it hasn't struck yet)
    T.reset(-1.6, 0.0); press('421C'); phUp(); const e = X.phs(T.A())[0];
    until(() => e.age * 60 >= 36, 50); T.B().x = e.x - 0.1; T.step(1); const mid = Math.abs(T.B().x - e.x), a1 = Math.round(e.age * 60);
    until(() => e.age * 60 >= 40, 20); T.B().x = e.x - 0.1; T.step(1); const late = Math.abs(T.B().x - e.x), a2 = Math.round(e.age * 60);
    return { ok: mid < 0.2 && late > 0.5, info: `at ${a1}: ${mid.toFixed(2)}, at ${a2}: ${late.toFixed(2)} (${e.st})` };
  });
  add('Collision: Nigredo against a rival in the corner gives way (never pushes them out, never traps them)', () => {
    // (the rival guards its blow, so they stay on the floor beside it)
    const W = T.g.circ.STAGE_X; T.reset(W - 1.5, W - 0.15, { dummy: 'guard' }); press('214C'); phUp(); const e = X.phs(T.A())[0]; until(() => e.age * 60 >= 30, 50);
    const B = T.B(), inside = Math.abs(B.x) <= W + 1e-6, gap = Math.abs(B.x - e.x), ex = e.x;
    const gone = until(() => !X.phs(T.A()).length, 260);
    return { ok: inside && gap > 0.5 && Math.abs(ex) < W && !X.phs(T.A()).length, info: `wall ${W}, rival ${B.x.toFixed(2)}, Nigredo ${ex.toFixed(2)}, gap ${gap.toFixed(2)}, gone after ${gone}f` };
  });
  add('Homunculi are never hit by strikes (the answer to one is her)', () => {
    // (she steps well back once it's up, so the rival's kick can only reach the homunculus)
    T.reset(-2.6, 0.2); press('214C'); phUp(); const e = X.phs(T.A())[0]; ready(); T.A().x = e.x - 3.0; T.B().x = e.x + 0.9; T.B().dir = -1; T.step(1); T.g.aiDo(T.B(), 'f5C', 'neutral'); T.step(30);
    return { ok: X.phs(T.A()).length === 1 && T.A().u.hp === T.A().u.max && T.log.includes('B:f5C'), info: `${X.phs(T.A()).map(q => q.st).join()} hp ${T.A().u.hp} ${T.log.join()}` };
  });
  // (spec 23-24, Phantom Direction: Catalyst sends one that's waiting; nothing to command is used up)
  add('Catalyst (6E): a waiting Rubedo rushes at once (before its own 24 frames)', () => {
    T.reset(-2.0, 1.2); press('214B'); until(() => X.phs(T.A()).some(e => e.st === 'wait'), 60); ready(); const e = X.phs(T.A())[0], t0 = e.t; press('6E'); until(() => e.st !== 'wait', 20);
    const go = T.D().train.phGo, age = Math.round(e.age * 60); T.step(60);
    return { ok: T.log.includes('A:cat') && !!go && go.k === 'rubedo' && age < 33 && phAny('rubedo'), info: `waited ${Math.round(t0 * 60)}f, rushed at ${age} (on its own: 34), ${JSON.stringify(go)} [${__hl.join('>')}]` };
  });
  add('Catalyst (6E) with nothing waiting: used up ("Nothing to command"), no other move', () => {
    T.reset(-1.6, 1.6); press('6E'); T.step(20);
    return { ok: fl('Nothing to command') && !T.log.some(s => /^A:(6A|5E|dust)/.test(s)), info: T.log.join() + ' ' + __fl.join('|') };
  });
  add('Dissolve (22E): a homunculus that hasn’t struck bursts where it stands (hits them, and it is gone)', () => {
    // (Nigredo, with the rival out of its reach until the burst is due: then beside it)
    T.reset(-2.0, 1.6); press('214C'); phUp(); const e = X.phs(T.A())[0]; ready(); press('22E'); until(() => T.A().mv && T.A().mv.id === 'dis' && T.A().mv.t >= T.A().mv.st - 2 / 60, 30);
    T.B().x = e.x + 0.6; T.step(40);
    return { ok: T.log.includes('A:dis') && hitBy('dis') && !X.phs(T.A()).length && !!T.D().train.dissolve, info: `[${__hl.join('>')}] ${T.log.join()}` };
  });
  add('Dissolve (22E) with none out: used up ("No homunculus")', () => {
    T.reset(-1.6, 1.6); press('22E'); T.step(20);
    return { ok: fl('No homunculus') && !hitBy('dis'), info: T.log.join() + ' ' + __fl.join('|') };
  });
  add('Dissolve (22E) on one that already struck: refused', () => {
    T.reset(-0.6, 0.6); press('214A'); until(() => phAny('albedo'), 60); T.step(2); press('22E'); T.step(20);
    return { ok: !hitBy('dis') && (fl('No homunculus') || !T.log.includes('A:dis')), info: `[${__hl.join('>')}] ` + __fl.join('|') };
  });
  // (the projectile rule: a homunculus is hers until it is resolved; one at a time)
  add('One at a time: another call while one is out is "Still out" (used up); once it is gone, it works', () => {
    T.reset(-2.0, 1.4); press('214C'); phUp(); ready(); press('214A'); T.step(4); const n1 = X.phs(T.A()).length, still = fl('Still out');
    until(() => !X.phs(T.A()).length, 240); ready(); __fl.length = 0; press('214A'); phUp(); const n2 = X.phs(T.A()).length;
    return { ok: n1 === 1 && still && n2 === 1 && X.phs(T.A())[0].k === 'albedo', info: `${n1} ${still} then ${n2}` };
  });
  add('One at a time: Pavo and its shards count until the last wave has resolved', () => {
    T.reset(-2.0, 1.4); press('63214C'); phUp(); ready(); press('214A'); T.step(4); const still = fl('Still out');
    return { ok: still && X.phs(T.A()).length === 1, info: __fl.join('|') };
  });
  // (spec 32: EX calls)
  add('Overclock Call (214A+C): Albedo, then Rubedo 18 frames on; 25% Tension; both strike', () => {
    T.reset(-1.4, 1.0, { fill: false, ten: 100 }); press('214A+C'); T.step(16); const ks = X.phs(T.A()).map(e => e.k + ':' + e.st), ten = Math.round(T.g.battle.tension.A); T.step(120);
    return { ok: ks.length === 2 && /albedoEx/.test(ks[0]) && /rubedoEx:pend/.test(ks[1]) && ten === 75 && phAny('albedoEx') && phAny('rubedoEx'), info: `${ks.join()} Tension ${ten} [${__hl.join('>')}]` };
  });
  add('Overclock Cast (421A+C): Rubedo behind them, rushing at their back (they guard the way it comes from)', () => {
    T.reset(-2.0, 0.6, { dummy: 'guard' }); press('421A+C'); phUp(); const e = X.phs(T.A())[0], x = e && +e.x.toFixed(2); T.step(80);
    return { ok: !!e && x > T.B().x + 1.0 && e.dir === -1 && __hl.some(s => /^rubedoEx/.test(s)), info: `x ${x} rival ${T.B().x.toFixed(2)} [${__hl.join('>')}]` };
  });
  // (spec 37: in Boiling Point they establish 25% sooner and last 30% longer)
  add('Boiling Point: homunculi stand up and act sooner (×0.75) and last longer (×1.3)', () => {
    T.reset(-2.0, 1.4, { boil: true }); press('214B'); phUp(); const e = X.phs(T.A())[0];
    return { ok: !!e && e.kE === 0.75 && e.kW === 0.75 && Math.abs(e.lifeT * 60 - 156) < 1, info: e ? `kE ${e.kE} kW ${e.kW} life ${Math.round(e.lifeT * 60)}f` : '-' };
  });
  add('Magnum Opus (236236A): the four in turn (Albedo, Rubedo, Nigredo, Pavo), each with its blow; 50% Tension', () => {
    T.reset(-1.2, 1.0, { fill: false, ten: 100 }); press('236236A'); T.step(12); const ten = Math.round(T.g.battle.tension.A); const seen = new Set(); for (let i = 0; i < 240; i++) { T.step(1); for (const e of X.phs(T.A())) if (e.st !== 'pend') seen.add(e.k); }
    return { ok: ['opAlbedo', 'opRubedo', 'opNigredo', 'opPavo'].every(k => seen.has(k)) && ten === 50 && phAny('opAlbedo') && hpLost() > 150, info: `${[...seen].join()} Tension ${ten} lost ${hpLost()} [${__hl.join('>')}]` };
  });
  add('The Theorem clears her homunculi', () => {
    T.reset(-1.0, 1.0); press('214C'); phUp(); ready(); press('236236E'); sceneRun(900);
    return { ok: !X.phs(T.A()).length && T.log.includes('A:theorem'), info: T.log.join() + ' ' + X.phs(T.A()).length };
  });
  add('Roman Cancel never makes two: a call cancelled after its homunculus is up leaves one', () => {
    T.reset(-2.0, 1.4); press('214C'); phUp(); part('RC'); T.step(6); const n1 = X.phs(T.A()).length; T.step(30);
    return { ok: n1 === 1 && X.phs(T.A()).length === 1, info: `${n1} ${X.phs(T.A()).length} ${__fl.join('|')}` };
  });
  add('Roman Cancel before the homunculus is up: none comes', () => {
    T.reset(-2.0, 1.4); press('214C', true); T.up('C'); T.step(4); part('RC'); T.step(40);
    return { ok: X.phs(T.A()).length === 0 && fl('Roman Cancel'), info: `${X.phs(T.A()).length} ${T.log.join()} ${__fl.join('|')}` };
  });
