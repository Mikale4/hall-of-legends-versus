  // ---- the spec's validation list (section 61), the rest: Shield, Burst with a homunculus on its way, Reverse Beat, Roman
  // Cancel, both facings, a new round, reflection (against Halcyon) and the mirror match (each on a new match: this part goes
  // last)
  add('Shield: the rival Shields Solve ("Shield!"), no damage', () => {
    T.reset(-1.2, 0.6); const B = T.B(); press('236A'); until(() => T.A().mv && T.A().mv.id === 'slA' && Math.round(T.A().mv.t * 60) >= 5, 30);
    T.g.aiDo(B, 'shield', 'neutral'); T.step(40);
    return { ok: fl('Shield!') && hpLost() === 0, info: `${__hl.join('>')} ` + __fl.join('|') };
  });
  add('Shield: the rival Shields Albedo’s flurry (its first hit); the homunculus finishes and goes, nothing breaks', () => {
    T.reset(-0.9, 0.9); const B = T.B(); press('214A'); until(() => T.D().ents.some(e => e.F === T.A() && e.k === 'albedo' && e.st === 'wait'), 40);
    T.g.aiDo(B, 'shield', 'neutral'); T.step(150);
    const left = T.D().ents.filter(e => e.F === T.A() && e.path === 'phantom' && !e.gone && e.st !== 'gone').length;
    return { ok: fl('Shield!') && __hl[0] === 'albedo~hit:shielded' && left === 0, info: `left ${left} ${__hl.join('>')} ` + __fl.join('|') };
  });
  add('Burst: the rival Bursts out of her combo with Rubedo waiting: the Burst sends her off, Rubedo still comes, no error', () => {
    T.reset(-0.6, 0.6); press('214B'); ready(); press('5B'); landed();
    T.g.aiDo(T.B(), '#burst', 'neutral'); T.step(12);
    const kept = T.D().ents.some(e => e.F === T.A() && e.k === 'rubedo' && !e.gone && e.st !== 'gone'); T.step(90);
    return { ok: fl('Psych Burst!') && kept, info: `Rubedo kept ${kept} ` + T.log.join() + ' [' + __hl.join('>') + '] ' + __fl.join('|') };
  });
  add('Reverse Beat: 5C > 5B > 2A chains back down (prorated); the same normal twice doesn’t chain', () => {
    const r1 = route(['C', 'B', '2A'], [-0.5, 0.5]), rb = fl('Reverse Beat') && hitBy('5C') && hitBy('5B') && hitBy('2A') && oneCombo();
    T.reset(-0.6, 0.6); press('5B'); landed(); press('2A'); let k = 0; while (T.A().mv && T.A().mv.id === '5B' && k < 30) { T.step(1); k++; }
    landed(); press('5B'); k = 0; while (T.A().mv && T.A().mv.id === '2A' && k < 40) { T.step(1); k++; }
    return { ok: rb && k >= 6, info: `rb ${rb} ${r1}; 2A ran ${k}f before the second 5B` };
  });
  add('Roman Cancel duplicates nothing: Pavo, Magnum Opus or an Overclock Call then RC is still one call', () => {
    // (every homunculus of hers that comes out over the next n frames, by kind: each once)
    const seen = n => { const S = new Map(); for (let i = 0; i < n; i++) { T.step(1); for (const e of T.D().ents) if (e.F === T.A() && e.path === 'phantom') S.set(e.uid ?? e, e.k); } return [...S.values()].sort().join(','); };
    T.reset(-2.5, 2.5); press('63214C'); T.step(16); part('RC'); const pv = seen(30);
    T.reset(-2.5, 2.5); press('236236A'); until(() => T.A().mv && T.A().mv.phase !== 'st', 60); T.step(1); part('RC'); const op = seen(90);
    T.reset(-2.5, 2.5); press('214A+C'); T.step(16); part('RC'); const ex = seen(40);
    T.step(120);
    return { ok: pv === 'pavo' && op === 'opAlbedo,opNigredo,opPavo,opRubedo' && ex === 'albedoEx,rubedoEx', info: `Pavo ${pv}; Opus ${op}; Overclock Call ${ex} ` + T.log.join() };
  });
  add('Both facings: on the right, facing left, the combo, the calls (near, afar, behind) go her way', () => {
    const r = route(['B', 'C', 'P:236A'], [0.6, -0.6]);
    const combo1 = hitBy('5B') && hitBy('5C') && hitBy('slA') && oneCombo() && T.A().dir === -1;
    const at = k => { const e = T.D().ents.find(e => e.F === T.A() && e.k === k); return e ? +(e.x - T.A().x).toFixed(2) : null; };
    T.reset(2.5, -2.5); press('214C'); T.step(20); const near = at('nigredo'); T.step(150);
    T.reset(2.5, -2.5); press('421C'); T.step(24); const far = at('nigredo'); T.step(150);
    T.reset(2.5, -2.5); press('63214C'); T.step(20); const pv = at('pavo'); T.step(120);
    T.reset(0.6, -0.6); press('421B'); T.step(24); const bh = at('rubedo'), bx = T.B().x - T.A().x; T.step(150);
    return { ok: combo1 && near < 0 && far < near && pv > 0 && bh < bx, info: r + ` near ${near}, far ${far}, Pavo ${pv}, behind ${bh} (rival ${bx.toFixed(2)})` };
  });
  // ---- a new round: a round won with a homunculus out and Boiling Point on; the next starts clean (healing too)
  add('A new round: no homunculi, no Boiling Point, the healing cap new', async () => {
    const g = T.g, sv = g.settings.intros; g.settings.intros = false;
    const live = (r) => new Promise(res => { let n = 0; const w = () => { const B = g.battle; if (B && B.round === r && B.duel && B.duel.live) return res(true); if (++n > 600) return res(false); g.simulate(0.05); setTimeout(w, 5); }; w(); });
    g.startMatch({ mode: 'vs', A: { pt: 'cinnabar', as: null }, B: { pt: 'testbed2', as: null } });
    if (!(await live(1))) return { ok: false, info: 'no round 1' };
    let D = g.battle.duel; const A = D.f.A, B = D.f.B; T.log = []; T.maxN = 0; A.x = -0.6; B.x = 0.6;
    g.cn.boil(A); A.healed = 40; press('214C'); T.step(30); B.u.hp = 1; press('5A'); T.step(40);
    if (!(await live(2))) return { ok: false, info: 'no round 2' };
    D = g.battle.duel; const A2 = D.f.A;
    const left = { ents: D.ents.filter(e => e.F === A2 && !e.gone && e.st !== 'gone').length, form: !!(A2.form && A2.inst > 0), healed: A2.healed || 0 };
    g.settings.intros = sv;
    return { ok: !left.ents && !left.form && !left.healed, info: JSON.stringify(left) };
  });
  // ---- reflection: Halcyon's Still Water sends a Pavo shard back; it is Halcyon's then, so hers has resolved and she can
  // call again
  add('Reflection: Halcyon reflects a Pavo shard; it becomes his, and once Pavo is done she can call again', async () => {
    const g = T.g;
    g.startMatch({ mode: 'training', A: { pt: 'cinnabar', as: null }, B: { pt: 'halcyon', as: null } });
    await new Promise(r => { const w = () => (g.battle && g.battle.duel && g.battle.duel.live ? r() : setTimeout(w, 50)); w(); });
    window.__fl.length = 0;
    T.reset(-2.5, 1.5); const B = T.B(); press('63214C');
    let k = 0; while (k < 90 && !T.D().projs.some(q => q.F === T.A() && Math.abs(q.x - B.x) < 2.0)) { T.step(1); k++; }
    g.aiDo(B, 'stillWater', 'neutral'); T.step(10);
    const his = T.D().projs.filter(q => q.F === B && q.m.refl && q.life > 0).length, refl = fl('Reflect!') || fl('Perfect!');
    const A = T.A(); until(() => A.mode !== 'atk' && !T.D().projs.some(q => q.F === A && !q.done && q.life > 0) && !T.D().ents.some(e => e.F === A && e.path === 'phantom' && !e.gone && e.st !== 'gone'), 200); T.step(10);
    T.reset(-2.5, 1.5); press('63214C'); T.step(4);
    const again = T.log.includes('A:pavo') && !fl('Still out');
    T.step(90);
    return { ok: refl && his > 0 && again, info: `reflected ${his} (${k}f); called again ${again} ` + __fl.join('|') };
  });
  // ---- the mirror match (spec 61: "mirror matches maintain correct phantom ownership"): Cinnabar against Cinnabar
  add('Mirror: two Cinnabars; each one’s homunculi are their own (Catalyst and Dissolve ignore the other’s)', async () => {
    const g = T.g;
    g.startMatch({ mode: 'training', A: { pt: 'cinnabar', as: null }, B: { pt: 'cinnabar', as: null } });
    await new Promise(r => { const w = () => (g.battle && g.battle.duel && g.battle.duel.live ? r() : setTimeout(w, 50)); w(); });
    window.__fl.length = 0;
    T.reset(-2.5, 2.5); const A = T.A(), B = T.B(); g.cn.reset(B);
    // B's Nigredo is B's: A has none to command or burst
    g.aiDo(B, 'hcC', 'neutral'); T.step(30);
    const nB = T.D().ents.filter(e => e.F === B && e.k === 'nigredo' && !e.gone).length, nA = T.D().ents.filter(e => e.F === A && e.path === 'phantom' && !e.gone).length;
    press('6E'); T.step(10); const cmd = fl('Nothing to command'); press('22E'); T.step(10); const dis = fl('No homunculus');
    const stillB = T.D().ents.some(e => e.F === B && e.k === 'nigredo' && !e.gone && e.st !== 'gone');
    T.step(120);
    // A's own Rubedo hits B (and only B: B's homunculus never hits its owner)
    T.reset(-0.6, 0.6); g.cn.reset(B); press('214B'); T.step(90); const hitB = phAny('rubedo') && hpLost() > 0;
    return { ok: nB === 1 && nA === 0 && cmd && dis && stillB && hitB, info: `B's Nigredo ${nB}, A's ${nA}; 6E ${cmd}; 22E ${dis}; B's still out ${stillB}; A's Rubedo hit B ${hitB} ` + __fl.join('|') };
  });
  add('Mirror: the CPU against itself plays a few seconds without a page error', async () => {
    const g = T.g; g.settings.dummy = 'cpu'; T.D().f.B.u.hp = T.D().f.B.u.max;
    for (let k = 0; k < 16; k++) { g.simulate(0.5); await new Promise(r => setTimeout(r, 0)); }
    g.settings.dummy = 'stand';
    const B = T.B();
    return { ok: true, info: `B's homunculi ${T.D().ents.filter(e => e.F === B && e.path === 'phantom' && !e.gone).length}` };
  });
