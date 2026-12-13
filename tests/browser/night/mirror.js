  // ---- the spec's validation list (section 48), the rest: Shield, Burst against a burst on the way, Reverse Beat, Roman
  // Cancel, both facings, reflection (against Halcyon) and the mirror match (each on a new match: this part goes last)
  await p.evaluate(() => {
    // the rival Shields when one of Elegy's shots is within d metres of them
    window.shieldAt = (d) => { const B = T.B(); let k = 0; while (k < 90) { const q = T.D().projs.find(p => p.F === T.A() && !p.done && p.life > 0 && Math.abs(p.x - B.x) < d); if (q) break; T.step(1); k++; } T.g.aiDo(B, 'shield', 'neutral'); T.step(40); return k; };
  });
  add('Shield: the rival Shields Elegy’s Night Lantern ("Shield!"), no damage', () => {
    T.reset(-2.5, 1.0); press('236A'); const k = shieldAt(1.1);
    return { ok: fl('Shield!') && hpLost() === 0, info: `${k}f, ${__hl.join('>')} ` + __fl.join('|') };
  });
  // (the roots are a low: a standing Shield doesn't cover them, a crouching one does)
  add('Shield: a crouching Shield stops the Root Sigil’s roots; a standing one doesn’t (they are a low)', () => {
    const at = () => until(() => (T.D().imps || []).some(ip => ip.F === T.A() && ip.t >= ip.st - 4 / 60), 60);
    T.reset(-2.5, 0.5, { dummy: 'crouch' }); press('214C'); at(); T.g.aiDo(T.B(), 'shield', 'neutral'); T.step(40);
    const low = fl('Shield!') && hpLost() === 0, r1 = __hl.join('>') + ' ' + __fl.join('|');
    T.reset(-2.5, 0.5); press('214C'); at(); T.g.aiDo(T.B(), 'shield', 'neutral'); T.step(40);
    const stand = !fl('Shield!') && hpLost() > 0;
    return { ok: low && stand, info: `crouching: ${r1}; standing: ${__hl.join('>')} ` + __fl.join('|') };
  });
  add('Shield: a Shielded hit doesn’t set off the Blight (it stays on them)', () => {
    T.reset(-0.6, 0.6, { blight: true }); T.g.aiDo(T.B(), 'shield', 'neutral'); T.step(2); press('5B'); T.step(30);
    return { ok: fl('Shield!') && !!bl() && !blev().includes('triggered'), info: `Blight ${JSON.stringify(bl())}; ${blev().join(',')} ` + __fl.join('|') };
  });
  add('Burst: the rival Bursts out of Elegy’s hit before its Blight Burst comes: the burst comes to nothing, no error', () => {
    T.reset(-0.6, 0.6, { blight: true }); press('5B'); landed();
    const pend = T.D().blEv.length; T.g.aiDo(T.B(), '#burst', 'neutral'); T.step(40);
    const L = T.D().train.blLog || [], res = L.find(e => e.ev === 'resolved');
    return { ok: pend === 1 && fl('Psych Burst!') && !!res && res.r !== 'hit' && !hitBy('blBurst'), info: `pending ${pend}; resolved ${res && res.r}; ${__hl.join('>')} ` + __fl.join('|') };
  });
  add('Reverse Beat: c.C > 5B > 2A chains back down (prorated); the same normal twice doesn’t chain', () => {
    const r1 = route(['C', 'B', '2A'], [-0.5, 0.5]), rb = fl('Reverse Beat') && hitBy('cC') && hitBy('5B') && hitBy('2A') && oneCombo();
    T.reset(-0.6, 0.6); press('5B'); landed(); press('2A'); let k = 0; while (T.A().mv && T.A().mv.id === '5B' && k < 30) { T.step(1); k++; }
    landed(); press('5B'); k = 0; while (T.A().mv && T.A().mv.id === '2A' && k < 40) { T.step(1); k++; }
    return { ok: rb && k >= 6, info: `rb ${rb} ${r1}; 2A ran ${k}f before the second 5B` };
  });
  add('Roman Cancel duplicates nothing: a lantern, an owl or a garden then RC is still one', () => {
    T.reset(-1.5, 1.5); press('236A'); T.step(15); part('RC'); T.step(90); const moths = X.anchorsOf(T.A()).length;
    T.reset(-2.5, 2.5, { moth: [2, 1.2] }); press('214A'); T.step(18); part('RC'); T.step(6); const owls = ents('owl').length;
    T.reset(-2.5, 2.5); press('22B'); T.step(14); part('RC'); T.step(6); const gds = ents('field').length;
    return { ok: moths === 1 && owls === 1 && gds === 1, info: `moths ${moths}, owls ${owls}, gardens ${gds} ` + T.log.join() };
  });
  add('Both facings: on the right, facing left, the combo, the moth and the owl go Elegy’s way', () => {
    const r = route(['B', 'C', 'P:236A'], [0.6, -0.6]);
    const combo1 = hitBy('5B') && hitBy('cC') && hitBy('lnA') && oneCombo() && T.A().dir === -1;
    T.reset(2.5, -2.5); press('236A'); T.step(70); const m = moths()[0];
    press('214A'); until(() => ents('owl').length, 40); T.step(6); const o = ents('owl')[0], ox = o && o.x; T.step(60);
    return { ok: combo1 && !!m && m.x < T.A().x - 3 && ox != null && ox < T.A().x && hpLost() > 0, info: r + ` moth at ${m && m.x}, owl at ${ox}` };
  });
  // ---- Blight between rounds: a round won with the Blight on them and a moth out; the next round starts clean
  add('A new round: no Blight, no moths, no owls, no gardens left over', async () => {
    const g = T.g, sv = g.settings.intros; g.settings.intros = false;
    const live = (r) => new Promise(res => { let n = 0; const w = () => { const B = g.battle; if (B && B.round === r && B.duel && B.duel.live) return res(true); if (++n > 600) return res(false); g.simulate(0.05); setTimeout(w, 5); }; w(); });
    g.startMatch({ mode: 'vs', A: { pt: 'elegy', as: null }, B: { pt: 'testbed2', as: null } });
    if (!(await live(1))) return { ok: false, info: 'no round 1' };
    let D = g.battle.duel; const A = D.f.A, B = D.f.B; T.log = []; T.maxN = 0; A.x = -0.6; B.x = 0.6;
    X.add(A, A.x + 2, 1.2); X.apply(A, B); B.u.hp = 1; press('5A'); T.step(40);
    if (!(await live(2))) return { ok: false, info: 'no round 2' };
    D = g.battle.duel; const A2 = D.f.A, B2 = D.f.B;
    const left = { bl: !!B2.blight, moths: X.anchorsOf(A2).length, ents: D.ents.filter(e => e.F === A2 && !e.gone).length, ev: D.blEv.length };
    g.settings.intros = sv;
    return { ok: !left.bl && !left.moths && !left.ents && !left.ev, info: JSON.stringify(left) };
  });
  // ---- reflection: Halcyon's Still Water sends Elegy's lantern back; it is Halcyon's then (no moth of Elegy's comes of it), so
  // Elegy's is resolved and they can throw another
  add('Reflection: Halcyon reflects Elegy’s lantern; it becomes his, no moth is left, and Elegy can throw another', async () => {
    const g = T.g;
    g.startMatch({ mode: 'training', A: { pt: 'elegy', as: null }, B: { pt: 'halcyon', as: null } });
    await new Promise(r => { const w = () => (g.battle && g.battle.duel && g.battle.duel.live ? r() : setTimeout(w, 50)); w(); });
    window.__fl.length = 0;
    T.reset(-2.5, 1.5); const B = T.B(); press('236A');
    let k = 0; while (k < 90 && !T.D().projs.some(q => q.F === T.A() && Math.abs(q.x - B.x) < 2.0)) { T.step(1); k++; }
    g.aiDo(B, 'stillWater', 'neutral'); T.step(10);
    const his = T.D().projs.filter(q => q.F === B && q.m.refl && q.life > 0).length, refl = fl('Reflect!') || fl('Perfect!');
    const A = T.A(); until(() => A.mode !== 'atk' && !T.D().projs.some(q => q.F === A && !q.done && q.life > 0), 150); T.step(30);
    const moth = X.anchorsOf(A).length;
    const n0 = T.log.filter(s => s === 'A:lnA').length; T.reset(-2.5, 1.5); press('236A'); T.step(4);
    const again = T.log.includes('A:lnA') && !fl('Still out');
    T.step(60);
    return { ok: refl && his > 0 && moth === 0 && again, info: `reflected ${his} (${k}f); Elegy's moths ${moth}; threw again ${again} (${n0}) ` + __fl.join('|') };
  });
  // ---- the mirror match (spec 48: "mirror matches maintain correct familiar ownership"): Elegy against Elegy
  add('Mirror: two Elegys; each one’s moths, owls and Blight are their own', async () => {
    const g = T.g;
    g.startMatch({ mode: 'training', A: { pt: 'elegy', as: null }, B: { pt: 'elegy', as: null } });
    await new Promise(r => { const w = () => (g.battle && g.battle.duel && g.battle.duel.live ? r() : setTimeout(w, 50)); w(); });
    window.__fl.length = 0;
    T.reset(-2.5, 2.5); const A = T.A(), B = T.B(); X.reset(B);
    // B's lantern leaves B's moth, not A's
    g.aiDo(B, 'lnA', 'neutral'); T.step(80);
    const mB = X.anchorsOf(B).length, mA0 = X.anchorsOf(A).length;
    // A's owl, with no moth of its own, flies straight (B's moth is not A's to use); its hit Blights B, and the Blight is A's
    press('214A'); until(() => T.D().train.owl, 40); const own = (T.D().train.owl || {}).to; T.step(60);
    const bB = B.blight && B.blight.F === A, mBafter = X.anchorsOf(B).length;
    // B's own hit on A doesn't set off A's Blight on B; A's next hit on B does
    T.reset(-0.6, 0.6, { blight: true }); X.reset(B); X.apply(A, B); T.step(2);
    g.aiDo(B, '5B', 'neutral'); T.step(30); const kept = !!B.blight;
    T.step(20); press('5B'); T.step(40); const used = !B.blight && hitBy('blBurst');
    return { ok: mB === 1 && mA0 === 0 && own === 'straight' && bB && mBafter === 1 && kept && used, info: `B's moths ${mB}, A's ${mA0}; A's owl ${own}; Blight on B is A's ${bB}; B's moth after ${mBafter}; kept ${kept}; used by A ${used} ` + T.log.join() + ' [' + __hl.join('>') + '] ' + __fl.join('|') };
  });
  add('Mirror: the CPU against itself plays a few seconds without a page error', async () => {
    const g = T.g; g.settings.dummy = 'cpu'; T.D().f.B.u.hp = T.D().f.B.u.max;
    for (let k = 0; k < 16; k++) { g.simulate(0.5); await new Promise(r => setTimeout(r, 0)); }
    g.settings.dummy = 'stand';
    const B = T.B();
    return { ok: true, info: `B moths ${X.anchorsOf(B).length}, Blight on A ${!!T.A().blight}` };
  });
