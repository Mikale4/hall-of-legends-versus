  // ---- the specification's pressure and setplay (section 36): each played through as written, against a dummy that
  // blocks where the setplay is pressure, and checked for what it sets up. docs/characters/elegy.md ("Combo routes").
  await p.evaluate(() => {
    // the Blight's log entries of one kind (who set it off, how the burst resolved)
    window.blE = ev => (T.D().train.blLog || []).filter(e => e.ev === ev);
    // frames the rival spends free (not in hit- or blockstun) while f runs
    window.freeFrames = (f, n) => { let k = 0, free = 0; while (k < n && !f()) { T.step(1); k++; const B = T.B(); if (!(B.bs > 0) && !['stun', 'tumble', 'down', 'crush'].includes(B.mode)) free++; } return free; };
  });
  // SETPLAY 01 (the classic loop): a lantern blocked leaves its moth in front of them; the owl flies to it and puts Blight
  // on them; f.C on their guard sets it off (more blockstun); a lantern again. Not a permanent blockstring: they have
  // free frames before the second lantern arrives
  add('setplay 01: 236A > the moth > 214A (Blight) > f.C (the burst on block) > 236A, with a gap to get out', () => {
    T.reset(-2.3, 1.2, { dummy: 'guard' }); press('236A'); until(() => moths().length, 90); free(60);
    press('214A'); until(() => !!T.B().blight, 90); const b = bl(); free(60);
    T.dir(6); until(() => T.B().x - T.A().x < 2.3, 90); T.dir(5); press('C'); until(() => blev().includes('resolved'), 90); const res = blE('resolved')[0], trig = blE('triggered')[0];
    free(60); const gap = freeFrames(() => false, 2); press('236A'); const g2 = gap + freeFrames(() => __hl.filter(s => /^lnA/.test(s)).length >= 2, 90);
    return { ok: !!b && /^owl/.test(b.by) && trig && trig.by === 'fC' && res && res.r === 'blocked' && __hl.filter(s => /^lnA/.test(s)).length === 2 && !fl('Still out') && g2 > 0,
      info: `bl ${JSON.stringify(b)} trig ${JSON.stringify(trig)} res ${JSON.stringify(res)} free ${g2} [${__hl.join()}] ${__fl.join('|')}` };
  });
  // SETPLAY 02 (high/low sigils on a Blighted rival): the Crown Sigil (an overhead) hits a rival guarding low and the burst
  // converts; the Root Sigil (a low) on a rival who guards it low sets it off on block
  add('setplay 02 (high): Blighted, guarding low > 214E hits > the burst > dash > 5B > c.C', () => {
    const info = route(['214E', 'L', 'bb', 'run10', 'B', 'C'], [-1.6, 0.6], { blight: true, dummy: 'crouch' });
    return { ok: hitBy('sigE') && !__hl.some(s => /^sigE:/.test(s)) && blev().includes('resolved') && hitBy('cC') && oneCombo(), info };
  });
  add('setplay 02 (low): Blighted, guarding > 214C blocked low > the burst on block', () => {
    T.reset(-1.6, 0.8, { blight: true, dummy: 'guard' }); press('214C'); until(() => blev().includes('resolved'), 120); const res = blE('resolved')[0];
    return { ok: __hl.some(s => /^sigC:blocked/.test(s)) && res && res.r === 'blocked' && T.B().lowG !== undefined, info: `res ${JSON.stringify(res)} [${__hl.join()}] ${__fl.join('|')}` };
  });
  // SETPLAY 03 (teleport cross-up): a throw's knockdown, the lantern over them, Moth Passage puts Elegy behind them as they
  // rise, c.C from behind
  add('setplay 03: a throw > 236A (a moth behind them) > 214B > c.C from behind', () => {
    route(['B+C', 'wl', '236A'], [-0.5, 0.5]); until(() => moths().length, 90); const side0 = Math.sign(T.B().x - T.A().x);
    press('214B'); until(() => T.D().train.tele && T.A().mode !== 'atk', 60); free(40); const side1 = Math.sign(T.B().x - T.A().x);
    until(() => T.B().mode !== 'down', 90); press('C'); T.step(40);
    return { ok: side0 > 0 && side1 < 0 && T.D().train.tele.to === 'moth' && __hl.some(s => /^cC#/.test(s)), info: `sides ${side0}>${side1} log ${T.log.join()} [${__hl.join()}]` };
  });
  // SETPLAY 04 (teleport feint): the sweep's knockdown, the lantern over them, False Passage (Elegy stays, the moth is kept),
  // f.C as they rise
  add('setplay 04: 2B > 2E > 236A (a moth behind them) > False Passage 214[B] > f.C', () => {
    route(['2B', '2E', 'P:236A'], [-0.5, 0.5]); until(() => moths().length, 90); free(60); const m = moths()[0], x0 = T.A().x;
    T.motion('214', null, 2); T.down('B'); T.dir(5); T.step(14); T.up('B'); free(60); const t = T.D().train.tele, x1 = T.A().x, kept = moths().length;
    until(() => T.B().mode !== 'down' && T.B().mode !== 'getup', 120); press('C'); T.step(40);
    return { ok: !!m && m.x > T.B().x && t && t.to === 'feint' && Math.abs(x1 - x0) < 0.2 && kept === 1 && hitBy('fC'), info: `moth ${JSON.stringify(m)} tele ${JSON.stringify(t)} x ${x0.toFixed(2)}>${x1.toFixed(2)} kept ${kept} [${__hl.join()}]` };
  });
  // SETPLAY 05 (elevated teleport): to the high moth, then j.2C (setup 02) or an empty landing and a low
  add('setplay 05: 236C (a high moth) > 214B (in the air) > empty landing > 2B', () => {
    const info = route(['236C', 'po', 'wl', '214B!', 'fa', 'wl', '2B'], [-0.6, 2.2]); const t = T.D().train.tele;
    return { ok: t && t.to === 'moth' && t.y > 1 && !T.log.some(s => /^A:j/.test(s)) && __hl.some(s => /^2B#/.test(s)), info: JSON.stringify(t) + ' ' + info };
  });
  // SETPLAY 06 (delayed owl): after a throw, a charged lantern catches them as they rise (its moth where it hit); a pause,
  // the owl to the moth puts Blight on them (their guard holds it), and Elegy runs in after it: 5B on their guard sets it
  // off. Under the projectile rule the owl waits for the lantern (it has: the moth is where the lantern ended)
  add('setplay 06: a throw > charged 236[A] > delay > 214A > run in behind the owl > 5B', () => {
    route(['B+C', 'wl'], [-0.5, 0.5]); T.motion('236', null, 2); T.down('A'); T.step(36); T.up('A'); until(() => moths().length, 90); free(60);
    const m = moths()[0], lv2 = fl('Lantern II'); until(() => T.B().mode === 'idle', 120); T.g.settings.dummy = 'guard'; T.step(20);
    press('214A'); free(60); T.dir(6); T.step(1); T.dir(5); T.step(1); T.dir(6);
    let ran = false; until(() => { ran = ran || T.A().mode === 'dash'; return T.B().x - T.A().x < 1.0; }, 90); T.dir(5);
    press('B'); until(() => blev().includes('resolved'), 60); T.step(10); const res = blE('resolved')[0], trig = blE('triggered')[0];
    return { ok: !!m && lv2 && hitBy('lnA') && /^owl/.test((blE('applied')[0] || {}).by || '') && ran && trig && trig.by === '5B' && res && !fl('Still out'),
      info: `moth ${JSON.stringify(m)} lv2 ${lv2} ran ${ran} trig ${JSON.stringify(trig)} res ${JSON.stringify(res)} [${__hl.join()}] ${__fl.join('|')}` };
  });
  // SETPLAY 07 (mid-range frame trap): f.C on their guard at its range; they dash in as the delayed 4C starts, and its
  // reach catches them; a lantern follows
  add('setplay 07: f.C (blocked) > delayed 4C catches them dashing in > 236A', () => {
    T.reset(-1.1, 1.2, { dummy: 'guard' }); press('C'); free(60); T.g.settings.dummy = 'stand'; until(() => !(T.B().bs > 0), 30); const gap = T.B().x - T.A().x;
    press('4C'); T.step(2); T.g.addPend(T.B(), { kind: 'dash', t: T.g.clock, dx: -1 }); until(() => hitBy('4C'), 30); press('236A'); T.step(90);
    const k = __hl.findIndex(s => /^4C#/.test(s));
    return { ok: __hl.some(s => /^fC:blocked/.test(s)) && k >= 0 && __hl.slice(k).some(s => /^lnA#/.test(s)) && oneCombo(), info: `gap ${gap.toFixed(2)} log ${T.log.join()} [${__hl.join()}] ${__fl.join('|')}` };
  });
  // SETPLAY 08 (Reverse Beat reset): c.C > 3B > 2A, then the combo dropped on purpose; as they recover, a throw (once
  // their throw protection is over) or c.C, a fresh combo
  add('setplay 08 (throw): c.C > 3B > 2A > delay > throw', () => {
    const info = route(['C', '3B', '2A'], [-0.5, 0.5]); const n1 = T.maxN; free(40); until(() => T.B().mode === 'idle' && !(T.B().tprot > 0), 60); const hp0 = T.B().u.hp;
    T.dir(6); until(() => T.B().x - T.A().x < 0.8, 40); T.dir(5); press('B+C'); T.step(60);
    return { ok: n1 >= 3 && ['cC', '3B', '2A'].every(i => __hl.some(s => s.startsWith(i + '#'))) && T.log.includes('A:throw') && T.B().u.hp < hp0, info: `${info} log ${T.log.join()} ${__fl.join('|')}` };
  });
  add('setplay 08 (strike): c.C > 3B > 2A > delay > c.C', () => {
    const info = route(['C', '3B', '2A'], [-0.5, 0.5]); free(40); until(() => T.B().mode === 'idle', 60);
    T.dir(6); until(() => T.B().x - T.A().x < 0.8, 40); T.dir(5); press('C'); T.step(40);
    return { ok: ['cC', '3B', '2A'].every(i => __hl.some(s => s.startsWith(i + '#'))) && __hl.filter(s => /^cC#2/.test(s)).length === 2, info: `${info} log ${T.log.join()} [${__hl.join()}]` };
  });
  // SETPLAY 09 (Blight throw pressure): an ordinary throw doesn't set the Blight off (spec 13), so it is still there for
  // the lantern setup and the next strike: the passage behind them and 2B as they rise
  add('setplay 09: Blighted > throw (the Blight kept) > 236A > 214B > 2B sets it off', () => {
    route(['B+C', 'wl', '236A'], [-0.5, 0.5], { blight: true }); until(() => moths().length, 90); const kept = !!bl() && !blev().includes('triggered');
    press('214B'); until(() => T.D().train.tele && T.A().mode !== 'atk', 60); free(40); press('2B'); until(() => blev().includes('resolved'), 60); T.step(20);
    const trig = blE('triggered')[0];
    return { ok: T.log.includes('A:throw') && kept && trig && trig.by === '2B' && blev().includes('resolved'), info: `kept ${kept} trig ${JSON.stringify(trig)} ev ${blev().join()} [${__hl.join()}]` };
  });
  // SETPLAY 10 (corner garden): a throw into the corner, a garden, the lantern, the owl, then a low. Under the projectile
  // rule the lantern waits for the garden's thorns to come up ("Still out" before), and the owl for the lantern
  add('setplay 10: throw into the corner > 22B > 236A (once the thorns are up) > 214A > 2B', () => {
    route(['B+C', 'wl'], [3.0, 4.0]); press('22B'); free(30); press('236A'); T.step(10); const still = fl('Still out'), early = T.log.filter(s => s === 'A:lnA').length;
    until(() => !T.D().ents.some(e => e.F === T.A() && e.def.field && e.st === 'wait'), 60); press('236A'); until(() => moths().length, 90); free(60);
    until(() => T.B().mode === 'idle', 120); T.g.settings.dummy = 'guard'; press('214A'); until(() => !!T.B().blight, 90); free(60);
    T.dir(6); until(() => T.B().x - T.A().x < 1.0, 90); T.dir(5); press('2B'); until(() => blev().includes('resolved'), 60);
    return { ok: still && early === 0 && T.log.includes('A:lnA') && /^owl/.test((blE('applied')[0] || {}).by || '') && (blE('triggered')[0] || {}).by === '2B' && Math.abs(T.B().x) > 5.5,
      info: `still ${still} early ${early} B ${T.B().x.toFixed(2)} ev ${blev().join()} log ${T.log.join()} [${__hl.join()}] ${__fl.join('|')}` };
  });
  // SETPLAY 11 (moth sacrifice): a lantern on their guard leaves its moth in front of them; Midnight Bloom opens it there
  // (the moth used up), a dash in and a launcher
  add('setplay 11: 236A (blocked: the moth at them) > walk in > 22E > dash > 2C', () => {
    T.reset(-1.5, 2.0, { dummy: 'guard' }); press('236A'); until(() => moths().length, 90); free(60); const m = moths()[0]; T.g.settings.dummy = 'stand';
    T.dir(6); until(() => T.B().x - T.A().x < 2.2, 60); T.dir(5); T.step(2);
    press('22E'); until(() => hitBy('bloom'), 40); const gone = moths().length === 0; free(30);
    T.dir(6); T.step(1); T.dir(5); T.step(1); T.dir(6); until(() => T.B().x - T.A().x < 1.0, 40); T.dir(5); press('2C'); T.step(40);
    const k = __hl.findIndex(s => /^bloom#/.test(s));
    return { ok: !!m && gone && k >= 0 && __hl.slice(k).some(s => /^2C#/.test(s)) && oneCombo(), info: `moth ${JSON.stringify(m)} gone ${gone} [${__hl.join()}] ${__fl.join('|')}` };
  });
  // SETPLAY 12 (two moths in Eternal Twilight): a high moth, then one on the floor just short of them; Moth Passage with
  // back picks the nearer (the high one: Elegy in the air); the owl to the other, at them, while Elegy comes down
  add('setplay 12: 214214A > 236C > 236A > 214B + back (the nearer moth) > 214A > the approach', () => {
    T.reset(-3.0, 2.1); press('214214A'); free(60); press('236C'); until(() => moths().length === 1, 90); free(60); press('236A'); until(() => moths().length === 2, 90); free(60);
    const ms = moths(), near = ms.reduce((a, b) => Math.abs(b.x - T.A().x) < Math.abs(a.x - T.A().x) ? b : a);
    T.motion('214', 'B', 2); T.dir(5); T.step(2); T.dir(4); T.step(3); T.dir(5); until(() => T.D().train.tele && T.A().mode !== 'atk', 60); const t = T.D().train.tele;
    until(() => !T.A().mv && T.A().y < 0.01 && T.A().mode !== 'air', 90);
    press('214A'); until(() => T.D().train.owl, 40); const o = T.D().train.owl; until(() => !!T.B().blight, 90);
    return { ok: ms.length === 2 && t && t.to === 'moth' && t.sel === 'near' && Math.abs(t.x - near.x) < 0.5 && t.y > 1 && o && o.to === 'moth' && /^owl/.test((bl() || {}).by || '') && !fl('Still out'),
      info: `moths ${JSON.stringify(ms)} tele ${JSON.stringify(t)} owl ${JSON.stringify(o)} bl ${JSON.stringify(bl())} log ${T.log.join()} ${__fl.join('|')}` };
  });
