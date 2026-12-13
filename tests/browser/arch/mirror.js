  // ---- the rest of the spec's validation list: Shield, Burst with the familiar out, Reverse Beat, Roman Cancel, both
  // facings, a versus round (no training refill: what isn't recoverable stays lost), a new round, reflection (against
  // Halcyon) and the mirror match (each on a new match: this part goes last)
  add('Shield: the rival Shields Tidal Formula ("Shield!"), no damage', () => {
    T.reset(-2.2, 1.0); const B = T.B(); press('236A'); until(() => T.D().projs.some(q => q.F === T.A() && Math.abs(q.x - B.x) < 1.4), 60);
    T.g.aiDo(B, 'shield', 'neutral'); T.step(40);
    return { ok: fl('Shield!') && hpLost() === 0, info: `${__hl.join('>')} ` + __fl.join('|') };
  });
  add('Burst: the rival Bursts out of their combo with the familiar out: the Burst sends them off, the familiar stays, no error', () => {
    T.reset(-0.6, 0.6, { ess: 60 }); press('41236E'); ready(); press('5B'); landed();
    T.g.aiDo(T.B(), '#burst', 'neutral'); T.step(12);
    const kept = !!X.fam(T.A()); T.step(90);
    return { ok: fl('Psych Burst!') && kept, info: `familiar kept ${kept} ` + T.log.join() + ' [' + __hl.join('>') + '] ' + __fl.join('|') };
  });
  // (in the Primordial: the Humanoid 5C slides them out of the reach of what follows; P.5B draws them back in)
  add('Reverse Beat: P.5C > P.5B > P.5A chains back down (prorated); the same normal twice doesn’t chain', () => {
    const r1 = route(['C', 'B', 'A'], [-0.5, 0.5], { prim: true }), rb = fl('Reverse Beat') && hitBy('p5C') && hitBy('p5B') && hitBy('p5A') && oneCombo();
    T.reset(-0.6, 0.6); press('2B'); landed(); press('2A'); let k = 0; while (T.A().mv && T.A().mv.id === '2B' && k < 30) { T.step(1); k++; }
    landed(); press('2B'); k = 0; while (T.A().mv && T.A().mv.id === '2A' && k < 40) { T.step(1); k++; }
    return { ok: rb && k >= 6, info: `rb ${rb} ${r1}; 2A ran ${k}f before the second 2B` };
  });
  add('Roman Cancel duplicates nothing: Twin Inferno (one volley of two), the familiar, then RC is still the same', () => {
    // (every projectile or creature of theirs that comes out over the next n frames: how many)
    const seen = n => { const P = new Set(), E = new Set(); for (let i = 0; i < n; i++) { T.step(1); for (const q of T.D().projs) if (q.F === T.A()) P.add(q); for (const e of T.D().ents) if (e.F === T.A() && e.def.budget) E.add(e); } return [P.size, E.size]; };
    T.reset(-2.5, 2.5, { ess: 60 }); press('236B+E'); until(() => T.A().mv && T.A().mv.phase !== 'st', 40); T.step(1); part('RC'); const [p1] = seen(40);
    T.reset(-2.5, 2.5, { ess: 60 }); press('41236E'); until(() => T.A().mv && T.A().mv.phase !== 'st', 40); T.step(1); part('RC'); const [, e1] = seen(40);
    T.step(120);
    return { ok: p1 === 2 && e1 === 1, info: `Twin Inferno shots ${p1}, familiars ${e1} ` + T.log.join() };
  });
  add('Both facings: on the right, facing left, the combo, the teleports and the lightning go their way', () => {
    const r = route(['2B', '5B', 'P:236A'], [0.6, -0.6]);
    const combo1 = hitBy('2B') && hitBy('c5B') && hitBy('tidal') && oneCombo() && T.A().dir === -1;
    T.reset(2.5, -0.5, { ess: 60 }); const x0 = T.A().x; press('22A'); free(60); const back = T.A().x - x0;
    T.reset(2.5, -0.5, { ess: 60 }); const B = T.B(); press('22C'); free(60); const behind = T.A().x < B.x;
    T.reset(2.5, -2.5, { ess: 60 }); T.motion('236', null, 2); T.dir(4); T.down('C'); T.step(3); T.up('C'); const zf = (until(() => tr('zone'), 40), tr('zone')); T.dir(5); T.step(80);
    return { ok: combo1 && back > 1.5 && behind && zf && /close/i.test(zf.z), info: r + ` back ${back.toFixed(2)}, behind ${behind}, zone held 4: ${zf && zf.z}` };
  });
  // ---- a versus round: no training refill; a hit's recoverable half comes back with Reconstruction, the rest stays lost.
  // Then the round won with the familiar out, the Primordial on, Analysis two segments in and Essence high: the next starts
  // clean (Humanoid, Essence 25, no Analysis, nothing out, two Reconstructions, nothing recoverable)
  add('Versus: what isn’t recoverable stays lost (no refill); Reconstruction gives back only the recoverable half', async () => {
    const g = T.g, sv = g.settings.intros; g.settings.intros = false;
    window.live = (r) => new Promise(res => { let n = 0; const w = () => { const B = g.battle; if (B && B.round === r && B.duel && B.duel.live) return res(true); if (++n > 600) return res(false); g.simulate(0.05); setTimeout(w, 5); }; w(); });
    g.startMatch({ mode: 'vs', A: { pt: 'palimpsest', as: null }, B: { pt: 'testbed2', as: null } });
    if (!(await live(1))) return { ok: false, info: 'no round 1' };
    const D = g.battle.duel, A = D.f.A, B = D.f.B; T.log = []; A.x = -0.7; B.x = 0.7; A.res = 100;
    g.aiDo(B, 'f5C', 'neutral'); T.step(40); const lost = A.u.max - A.u.hp, r0 = Math.round(A.u.rec || 0);
    A.x = -2.4; B.x = 2.4; press('63214E'); T.step(140); const hp1 = A.u.hp;
    T.step(300); const hp2 = A.u.hp;
    g.settings.intros = sv;
    return { ok: lost > 0 && Math.abs(r0 - lost / 2) <= 1 && hp1 === A.u.max - (lost - r0) && hp2 === hp1, info: `lost ${lost}, recoverable ${r0}; after Reconstruction ${hp1} of ${A.u.max}; 5 s later ${hp2}` };
  });
  add('A new round: Humanoid, Essence 25, no Analysis or copy, no familiar, two Reconstructions, nothing recoverable', async () => {
    const g = T.g, sv = g.settings.intros; g.settings.intros = false;
    let D = g.battle.duel; const A = D.f.A, B = D.f.B; A.x = -0.6; B.x = 0.6; A.res = 90;
    press('41236E'); T.step(30); X.ana(A, 2); press('22E'); T.step(20); A.u.rec = 30; A.reconN = 1;
    const before = { fam: !!X.fam(A), alt: !!A.alt, ana: A.ana };
    B.u.hp = 1; press('5A'); T.step(40);
    if (!(await live(2))) { g.settings.intros = sv; return { ok: false, info: 'no round 2 ' + JSON.stringify(before) }; }
    D = g.battle.duel; const A2 = D.f.A;
    const left = { ents: D.ents.filter(e => e.F === A2 && !e.gone && e.st !== 'gone').length, alt: !!A2.alt, res: Math.round(A2.res), ana: A2.ana || 0, rec: A2.u.rec || 0, recon: A2.reconN || 0, form: !!(A2.form && A2.inst > 0), repFree: A2.repFree || 0 };
    g.settings.intros = sv;
    return { ok: before.fam && before.alt && before.ana === 2 && !left.ents && !left.alt && left.res === 25 && !left.ana && !left.rec && !left.recon && !left.form && !left.repFree, info: JSON.stringify(before) + ' → ' + JSON.stringify(left) };
  });
  // ---- reflection: Halcyon's Still Water sends Tidal Formula back; it is Halcyon's then, so theirs has resolved and they can
  // cast again
  add('Reflection: Halcyon reflects Tidal Formula; it becomes his, and Palimpsest can cast again', async () => {
    const g = T.g;
    g.startMatch({ mode: 'training', A: { pt: 'palimpsest', as: null }, B: { pt: 'halcyon', as: null } });
    await new Promise(r => { const w = () => (g.battle && g.battle.duel && g.battle.duel.live ? r() : setTimeout(w, 50)); w(); });
    window.__fl.length = 0;
    T.reset(-2.5, 1.5); const B = T.B(); press('236A');
    let k = 0; while (k < 90 && !T.D().projs.some(q => q.F === T.A() && Math.abs(q.x - B.x) < 2.0)) { T.step(1); k++; }
    g.aiDo(B, 'stillWater', 'neutral'); T.step(10);
    const his = T.D().projs.filter(q => q.F === B && q.m.refl && q.life > 0).length, refl = fl('Reflect!') || fl('Perfect!');
    const A = T.A(); until(() => A.mode !== 'atk' && !T.D().projs.some(q => q.F === A && !q.done && q.life > 0), 200); T.step(40);
    T.reset(-2.5, 1.5); press('236A'); T.step(4);
    const again = T.log.includes('A:tidal') && !fl('Still out');
    T.step(90);
    return { ok: refl && his > 0 && again, info: `reflected ${his} (${k}f); cast again ${again} ` + __fl.join('|') };
  });
  // ---- the mirror match: Palimpsest against Palimpsest; each one's familiar is their own; a shot of the other's is taken in
  // (Analysis); the copy of the mirror is the static profile (never a copy of a copy)
  add('Mirror: two Palimpsests; each one’s familiar is their own (41236E commands only theirs), never hits its owner', async () => {
    const g = T.g;
    g.startMatch({ mode: 'training', A: { pt: 'palimpsest', as: null }, B: { pt: 'palimpsest', as: null } });
    await new Promise(r => { const w = () => (g.battle && g.battle.duel && g.battle.duel.live ? r() : setTimeout(w, 50)); w(); });
    window.__fl.length = 0;
    T.reset(-2.5, 2.5, { ess: 60 }); const A = T.A(), B = T.B(); X.reset(B, { ess: 60 });
    g.aiDo(B, 'fam', 'neutral'); T.step(30);
    const fB = X.fam(B), fA0 = X.fam(A);
    press('41236E'); T.step(30); const fA = X.fam(A), bSt = fB && fB.st;
    // A's familiar attacks: only B is hit; B's stays waiting
    T.reset(-1.6, 1.6, { ess: 60 }); X.reset(B, { ess: 60 }); g.aiDo(B, 'fam', 'neutral'); T.step(30); press('41236E'); T.step(20); press('41236E'); T.step(90);
    const hitB = hpLost() > 0, hitA = hpLostA() > 0, fB2 = X.fam(B);
    return { ok: !!fB && fB.F === B && !fA0 && !!fA && fA.F === A && fA !== fB && bSt === 'wait' && hitB && !hitA && !!fB2 && fB2.F === B,
      info: `B's ${fB && fB.st}, A had none ${!fA0}, A's own ${!!fA}; B's still ${bSt}; A's attack hit B ${hitB}, A ${hitA} ` + T.log.join() };
  });
  add('Mirror: a shot of the other’s is taken in (Analysis); full, the copy is the mirror’s static profile', () => {
    T.reset(-2.4, 2.4); const A = T.A(), B = T.B(); X.reset(B);
    T.g.aiDo(B, 'tidal', 'neutral'); T.step(8); press('214A'); until(() => tr('assim'), 60); T.step(20);
    const a1 = A.ana, what = (tr('assim') || {}).what;
    X.ana(A, 3); const id = X.repId(A, false), m = A.C.moves[id];
    T.reset(-0.6, 0.6, { ana: 3, ess: 60 }); X.reset(B); press('236E'); T.step(4); const used = T.log[0];
    T.step(120);
    return { ok: a1 === 1 && what === 'tidal' && !!m && m.repOf === 'palimpsest' && used === 'A:' + id, info: `Analysis ${a1} (${what}); copy ${id} (${m && m.name}, of ${m && m.repOf}); used ${used}` };
  });
  add('Mirror: the CPU against itself plays a few seconds without a page error', async () => {
    const g = T.g; g.settings.dummy = 'cpu'; T.D().f.B.u.hp = T.D().f.B.u.max;
    for (let k = 0; k < 16; k++) { g.simulate(0.5); await new Promise(r => setTimeout(r, 0)); }
    g.settings.dummy = 'stand';
    const B = T.B();
    return { ok: true, info: `B: ${B.alt ? 'Primordial' : 'Humanoid'}, Essence ${Math.round(B.res)}` };
  });
