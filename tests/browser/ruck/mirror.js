  // ---- the spec's validation list (section 47), the rest: Shield, Reverse Beat, Roman Cancel, both facings, reflection
  // (against Halcyon) and the mirror match (each on a new match: this part goes last)
  await p.evaluate(() => {
    // the rival Shields when one of her things is about to reach them (a shot within d metres, or a toad set to bite)
    window.shieldAt = (d) => { const B = T.B(); let k = 0; while (k < 90) { const q = T.D().projs.find(p => p.F === T.A() && !p.done && p.life > 0 && Math.abs(p.x - B.x) < d); if (q) break; T.step(1); k++; } T.g.aiDo(B, 'shield', 'neutral'); T.step(40); return k; };
  });
  // (a Shield ends when it works, as in its source game: the pellets after the first are guarded)
  add('Shield: the rival Shields her Popcorn pellet ("Shield!"), and guards the rest', () => {
    T.reset(-1.5, 1.5, { dummy: 'guard' }); press('236A'); const k = shieldAt(1.0);
    return { ok: fl('Shield!') && /^popA:shielded/.test(__hl[0] || '') && __hl.slice(1).every(s => /:blocked/.test(s)), info: `${k}f, ${__hl.join('>')} ` + __fl.join('|') };
  });
  add('Shield: the rival Shields a Piñata burst', () => {
    T.reset(-1.5, 1.5); press('214B'); const k = shieldAt(1.1);
    return { ok: fl('Shield!') && hpLost() === 0, info: `${k}f, lost ${hpLost()} ` + __fl.join('|') };
  });
  add('Shield: the rival Shields a toad’s bite (it still counts as resolved: the stock comes back)', () => {
    T.reset(-1.5, 1.5); const B = T.B(); press('22A'); until(() => toadsAt().some(e => e.st === 'wait'), 90);
    const e = toadsAt()[0]; T.g.aiDo(B, 'shield', 'neutral'); T.step(2); B.x = e.x + 0.35; T.step(30);
    const gone = !toadsAt().length; until(() => T.A().res === 3, 90);
    return { ok: !!e && fl('Shield!') && hpLost() === 0 && gone && T.A().res === 3, info: `toad gone ${gone}, stocks ${T.A().res}, lost ${hpLost()} ` + __fl.join('|') };
  });
  add('Reverse Beat: 5B > 5A chains back down (prorated); 5A > 6C and 5A > 4C don’t chain (limited access)', () => {
    const r1 = route(['5B', 'A'], [-0.6, 0.6]), rb = fl('Reverse Beat') && hitBy('5B') && hitBy('5A') && oneCombo();
    // (the C pressed with 6 or 4 during the string comes out as her plain C, close or far, as the engine reads a command
    // normal that can't chain: 6C and 4C themselves never chain in)
    const chainTo = (id) => { T.reset(-0.6, 0.6); press('5A'); landed(); press(id); let k = 0; while (T.A().mv && T.A().mv.id === '5A' && k < 40) { T.step(1); k++; } return { k, after: T.A().mv && T.A().mv.id }; };
    const c6 = chainTo('6C'), c4 = chainTo('4C');
    const no6 = c6.after !== '6C' && !T.log.includes('A:6C'), no4 = c4.after !== '4C';
    return { ok: rb && no6 && no4, info: `rb ${rb} ${r1}; 6C after ${c6.k}f (${c6.after}), 4C after ${c4.k}f (${c4.after})` };
  });
  add('Reverse Beat: a normal comes out once a string (5B > 5A > 5B: the second 5B doesn’t chain)', () => {
    T.reset(-0.6, 0.6); press('5B'); landed(); press('5A'); let k = 0; while (T.A().mv && T.A().mv.id === '5B' && k < 30) { T.step(1); k++; }
    landed(); press('5B'); k = 0; while (T.A().mv && T.A().mv.id === '5A' && k < 40) { T.step(1); k++; }
    return { ok: k >= 6, info: `5A ran ${k}f before the second 5B ` + T.log.join() };
  });
  add('Roman Cancel duplicates nothing: a toad tossed then RC is still one toad and one stock spent; a volley then RC no more pellets', () => {
    T.reset(-1.5, 1.5); press('22A'); T.step(14); part('RC'); T.step(60);
    const toads = toadsAt().length, res = T.A().res;
    T.reset(-1.5, 1.5); press('236A'); T.step(16); const n0 = T.D().projs.filter(q => q.F === T.A()).length; part('RC'); T.step(4);
    const n1 = T.D().projs.filter(q => q.F === T.A()).length;
    return { ok: toads === 1 && res === 2 && n1 <= n0 && n0 <= 3, info: `toads ${toads} stocks ${res}; pellets ${n0} > ${n1} ` + T.log.join() };
  });
  add('Both facings: on the right, facing left, the combo and the toad go her way', () => {
    const r = route(['5B', 'C', 'P:214A'], [0.6, -0.6]);
    const combo1 = hitBy('5B') && hitBy('cC') && hitBy('pinA') && oneCombo();
    T.reset(0.6, -2.4); press('22C'); until(() => toadsAt().some(e => e.st !== 'move' && e.st !== 'emerge'), 90); const e = toadsAt()[0];
    return { ok: combo1 && T.A().dir === -1 && !!e && e.x < T.A().x - 3, info: r + ` toad at ${e && e.x.toFixed(2)}` };
  });
  // ---- Excitement between rounds (spec 10: it doesn't decay over a round's change): a real round won, then the next
  add('Excitement carries into the next round (no decay between rounds); a Sugar Rush running at the end ends with it', async () => {
    const g = T.g, sv = g.settings.intros; g.settings.intros = false;
    const live = (r) => new Promise(res => { let n = 0; const w = () => { const B = g.battle; if (B && B.round === r && B.duel && B.duel.live) return res(true); if (++n > 600) return res(false); g.simulate(0.05); setTimeout(w, 5); }; w(); });
    const one = async (rush) => {
      g.startMatch({ mode: 'vs', A: { pt: 'ruckus', as: null }, B: { pt: 'testbed2', as: null } });
      if (!(await live(1))) return 'no round 1';
      const D = g.battle.duel, A = D.f.A, B = D.f.B; T.log = []; T.maxN = 0; A.x = -0.6; B.x = 0.6; A.xc = 60; if (rush) X.rush(A); B.u.hp = 1;
      press('5A'); T.step(40); const end = +A.xc.toFixed(1);
      if (!(await live(2))) return 'no round 2';
      return [end, +g.battle.duel.f.A.xc.toFixed(1)];
    };
    const kept = await one(false), afterRush = await one(true);
    g.settings.intros = sv;
    return { ok: kept[0] >= 60 && kept[1] === kept[0] && afterRush[1] === 0, info: `end of round 1 ${kept[0]} > round 2 ${kept[1]}; with Sugar Rush running ${afterRush[0]} > ${afterRush[1]}` };
  });
  // ---- reflection: Halcyon's Still Water sends her pellets back; they are Halcyon's then, so hers are resolved
  add('Reflection: Halcyon reflects her Popcorn; the pellets become his, and she can shoot again', async () => {
    const g = T.g;
    g.startMatch({ mode: 'training', A: { pt: 'ruckus', as: null }, B: { pt: 'halcyon', as: null } });
    await new Promise(r => { const w = () => (g.battle && g.battle.duel && g.battle.duel.live ? r() : setTimeout(w, 50)); w(); });
    window.__fl.length = 0;
    T.reset(-1.5, 1.5); const B = T.B(); press('236A');
    let k = 0; while (k < 90 && !T.D().projs.some(q => q.F === T.A() && Math.abs(q.x - B.x) < 2.0)) { T.step(1); k++; }
    g.aiDo(B, 'stillWater', 'neutral'); T.step(10);
    const his = T.D().projs.filter(q => q.F === B && q.m.refl && q.life > 0).length, refl = fl('Reflect!') || fl('Perfect!');
    // (the reflected pellets come back at her: once she is free again, and the third of hers has gone)
    const A = T.A(); until(() => A.mode === 'idle' && !A.mv && !T.D().projs.some(q => q.F === A && !q.done && q.life > 0), 150);
    const left = T.D().projs.filter(q => q.F === A && !q.done && q.life > 0).length;
    press('236A'); T.step(4);
    const again = T.log.filter(s => s === 'A:popA').length === 2 && !fl('Still out');
    T.step(60);
    return { ok: refl && his > 0 && again, info: `reflected ${his} (${k}f); hers left ${left}, A ${A.mode}; shot again ${again} ` + T.log.join() + ' ' + __fl.join('|') };
  });
  // ---- the mirror match (spec 47): Ruckus against Ruckus
  add('Mirror: two of her; each one’s toads, stocks, Excitement and mode are her own', async () => {
    const g = T.g;
    g.startMatch({ mode: 'training', A: { pt: 'ruckus', as: null }, B: { pt: 'ruckus', as: null } });
    await new Promise(r => { const w = () => (g.battle && g.battle.duel && g.battle.duel.live ? r() : setTimeout(w, 50)); w(); });
    window.__fl.length = 0;
    T.reset(-1.5, 1.5); const A = T.A(), B = T.B(); X.reset(B);
    // B's far toad lands by A and bites A (not B); B spent the stock, A didn't
    g.aiDo(B, 'toadC', 'neutral'); T.step(120);
    const bitA = hpLostA() > 0 && fl('Snapped!'), stocks = A.res === 3 && B.res <= 2, mineNone = !toadsAt().length;
    // A's 5A: A's Excitement, not B's; A's Remix: A's mode, not B's
    T.reset(-0.6, 0.6); X.reset(B); press('5A'); T.step(30); const xcOwn = A.xc > 0 && B.xc === 0;
    press('4E'); free(); const modeOwn = A.emode === 'heavy' && B.emode === 'rapid';
    return { ok: bitA && stocks && mineNone && xcOwn && modeOwn, info: `B's toad bit A ${bitA}; stocks A ${A.res} B ${B.res}; xc A ${A.xc} B ${B.xc}; modes ${A.emode}/${B.emode} ` + __fl.join('|') };
  });
  add('Mirror: the CPU against itself plays a few seconds without a page error', async () => {
    const g = T.g; g.settings.dummy = 'cpu'; T.D().f.B.u.hp = T.D().f.B.u.max;
    for (let k = 0; k < 16; k++) { g.simulate(0.5); await new Promise(r => setTimeout(r, 0)); }
    g.settings.dummy = 'stand';
    const B = T.B();
    return { ok: true, info: `B ${B.emode}, xc ${B.xc.toFixed(1)}, toads ${X.traps(B).length}, stocks ${B.res}` };
  });
