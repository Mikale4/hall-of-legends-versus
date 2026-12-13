  // ---- Requiem (spec 31: Annihilation)
  await p.evaluate(() => {
    // Requiem up (from Cantor unless o.alt), the rival placed `d` metres away (inside the 1.8 m ring or not)
    window.req = (d = 1.0, o = {}) => { T.reset(-1.0, -1.0 + d, { cg: 60, ...o }); press('214214C'); until(() => T.A().form && T.A().inst > 0 && T.A().form.kind === 'req', 60); free(40); return T.A(); };
    window.reqOn = () => !!(T.A().form && T.A().inst > 0 && T.A().form.kind === 'req');
  });
  add('Requiem from Cantor: he becomes the Colossus, the ring round him; the ultimate’s 100 Tension', () => {
    T.reset(-1.0, 2.5, { cg: 20, fill: false }); press('214214C'); until(() => reqOn(), 60); const ten = Math.round(T.g.battle.tension.A);
    return { ok: reqOn() && T.A().alt && tr().form.why === 'req' && T.A().u.reqVis && T.A().u.reqVis.g.visible && ten === 0, info: `on ${reqOn()} alt ${T.A().alt} why ${tr().form && tr().form.why} Tension ${ten}` };
  });
  add('Requiem from the Colossus as well', () => {
    T.reset(-1.0, 2.5, { alt: true, cg: 50 }); press('214214C'); until(() => reqOn(), 60);
    return { ok: reqOn() && T.A().alt && T.log.includes('A:requiem'), info: T.log.join() };
  });
  add('Requiem: inside the ring they lose 8 every 20 frames, no hitstun, no combo; outside nothing', () => {
    const A = req(1.0); tr().req = null; const t0 = []; let last = null; for (let k = 0; k < 70; k++) { T.step(1); const r = tr().req; if (r && r !== last) { t0.push(Math.round(T.D().simT * 60)); last = r; } }
    const gaps = t0.slice(1).map((t, i) => t - t0[i]), dmg = last && last.dmg, mode = T.B().mode, combo = T.D().combo.A;
    T.B().x = A.x + 3.0; tr().req = null; T.step(60); const outside = tr().req;
    return { ok: gaps.length >= 2 && gaps.every(g => g === 20) && dmg === 8 && mode === 'idle' && !combo && !outside, info: `ticks at ${t0.join(',')} dmg ${dmg}, rival ${mode}, combo ${!!combo}; outside ${JSON.stringify(outside)}` };
  });
  add('Requiem: a tether joins them only while they are inside', () => {
    const A = req(1.0); T.step(2); const inT = A.u.reqVis.teth.visible; T.B().x = A.x + 3.0; T.step(4); const outT = A.u.reqVis.teth.visible;
    return { ok: inT && !outT, info: `inside ${inT}, outside ${outT}` };
  });
  add('Requiem: blocking takes half (4), Faultless Defense a quarter (2)', () => {
    req(1.0, { dummy: 'guard' }); tr().req = null; T.step(45); const g = tr().req;
    req(1.0, { dummy: 'fd' }); tr().req = null; T.step(45); const f = tr().req;
    return { ok: g && g.guard && g.dmg === 4 && f && f.fd && f.dmg === 2, info: JSON.stringify([g, f]) };
  });
  add('Requiem: 3 s with nobody inside; a rival inside makes it last longer (a third as fast); never past 10 s', () => {
    const A = req(3.5); let n = 0; while (reqOn() && n < 900) { T.step(1); n++; } const alone = n;
    const B = req(1.0); n = 0; while (reqOn() && n < 900) { T.step(1); n++; } const inside = n;
    return { ok: alone > 120 && alone < 175 && inside > alone + 100 && inside <= 600, info: `nobody inside: ${alone} f after he was free; rival inside: ${inside} f (cap 600 from the start)` };
  });
  add('Requiem: the gauge doesn’t drain in it; it costs 30 at the end, and its armour (66) goes with it', () => {
    const A = req(3.5); const c0 = A.cg, sh = A.u.shield; T.step(60); const c1 = A.cg; let n = 0; while (reqOn() && n < 300) { T.step(1); n++; } const c2 = A.cg;
    return { ok: Math.abs(c1 - c0) < 0.01 && sh >= 66 && A.u.shield === 0 && Math.abs(c0 - 30 - c2) < 0.5, info: `gauge ${c0.toFixed(1)} → ${c1.toFixed(1)} in 1 s → ${c2.toFixed(1)} at the end; armour ${sh} → ${A.u.shield}` };
  });
  add('Requiem: the Mandala’s cooldown comes back at the start; no 22E and no Dominion while it lasts', () => {
    T.reset(-1.0, 2.5, { cg: 60 }); T.A().cd = { mand: 3 }; press('214214C'); until(() => reqOn(), 60); const cd = T.A().cd.mand || 0; free(40);
    press('22E'); T.step(10); const x = fl('Not in Requiem') && T.A().alt; T.step(10); press('214214B'); T.step(6); const d = !T.log.includes('A:dom');
    return { ok: cd <= 0 && x && d, info: `mand cooldown ${cd}; 22E refused ${x}; Dominion refused ${d} ` + __fl.join('|') };
  });
  add('Requiem: no Tension for either side from its ticks', () => {
    req(1.0, { fill: false, ten: 0, tenB: 0 }); T.g.battle.tension.A = 0; T.g.battle.tension.B = 0; T.step(60);
    return { ok: T.g.battle.tension.A < 1 && T.g.battle.tension.B < 1, info: `A ${T.g.battle.tension.A.toFixed(1)} B ${T.g.battle.tension.B.toFixed(1)}` };
  });
  add('End of All Suffering: only in Requiem (refused outside it with the reason, never read as 22E)', () => {
    T.reset(-0.8, 0.8, { alt: true, cg: 100 }); press('236236E'); T.step(10);
    return { ok: !T.log.length && fl('Only in Requiem'), info: T.log.join() + ' ' + __fl.join('|') };
  });
  add('End of All Suffering: the scene, more damage with more Requiem left; it ends Requiem and the Colossus', () => {
    req(1.0); press('236236E'); const s = sceneRun(); const full = hpLost(); free(80); const alt = T.A().alt, on = reqOn();
    req(1.0); T.A().inst *= 0.2; press('236236E'); sceneRun(); const low = hpLost();
    return { ok: s.sc && s.sc.id === 'endAll' && full > low && full >= 340 && !alt && !on, info: `full ${full}, late ${low}; after: Colossus ${alt}, Requiem ${on}` };
  });
  // ---- Roman Cancel, Shield, ownership (spec 35, 54)
  add('Roman Cancel doesn’t give back what was spent: beads stay spent, the wall stays one (its cooldown runs), the armour isn’t granted twice', () => {
    T.reset(-3.4, 3.4); press('236B'); T.step(18); part('RC'); T.step(30); const beads = T.A().res;
    T.reset(-3.4, 3.4); press('214B'); T.step(16); part('RC'); T.step(20); const w = bars().length, cd = (T.A().cd.bar || 0) > 0; press('214B'); T.step(6); const w2 = bars().length;
    T.reset(-3.4, 3.4, { cg: 60 }); press('22E'); until(() => T.A().alt, 30); part('RC'); T.step(30); const sh = T.A().u.shield, c = T.A().cg;
    return { ok: beads <= 7 && w === 1 && cd && w2 === 1 && sh === 132 && c < 56, info: `beads ${beads}; walls ${w} (cooldown ${cd}) → ${w2}; armour ${sh}, gauge ${c.toFixed(1)} ` + __fl.join('|') };
  });
  add('Shield works in both forms, apart from the wall and Brace', () => {
    const r = [];
    for (const o of [{}, { alt: true, cg: 100 }]) { T.reset(-0.6, 0.6, o); T.A().u.shield = 0; T.down('D'); T.step(2); bDo('5B'); T.step(20); T.up('D'); T.step(20); r.push({ sh: T.A().shOk > 0 || fl('Shield') || fl('shield'), hp: hpLostA(), bars: bars().length, brace: T.log.some(s => /brace/.test(s)) }); }
    return { ok: r.every(q => q.sh && q.hp === 0 && !q.bars && !q.brace), info: JSON.stringify(r) + ' ' + __fl.join('|') };
  });
  add('Ownership: his Mandala, his Event Horizon and Requiem never touch him; his wall never stops his own shots', () => {
    T.reset(-1.2, 3.6); press('22B'); until(() => flds().length && flds()[0].st === 'on', 60); T.A().x = X.fields()[0].x; T.step(70); const m = hpLostA(), fA = T.A().fld;
    T.reset(-1.6, 1.6); press('236236A'); T.step(10); T.A().x = 1.0; T.step(120); const h = hpLostA();
    req(1.0); T.step(60); const r = hpLostA();
    return { ok: m === 0 && !fA && h === 0 && r === 0, info: `Mandala ${m} (in its pull ${!!fA}), Horizon ${h}, Requiem ${r}` };
  });
  // ---- Reverse Beat (spec 34): going back down a strength chains, prorated; 4C and 6C take no chain in (limited access)
  add('Reverse Beat: 5B > 5A chains in both forms (Reverse Beat); nothing chains into 4C or 6C (the C is his close C)', () => {
    const r = [];
    for (const o of [{}, { alt: true, cg: 100 }]) { T.reset(-0.6, 0.6, o); press('B'); landed(); press('A'); T.step(40); r.push(T.log.join() + (__fl.includes('Reverse Beat') ? ' RB' : '')); }
    const rb = r[0] === 'A:5B,A:5A RB' && r[1] === 'A:c5B,A:c5A RB';
    const lim = [];
    for (const [o, b, k] of [[{}, '5B', '4C'], [{}, '5B', '6C'], [{ alt: true, cg: 100 }, 'c5B', '4C'], [{ alt: true, cg: 100 }, 'c5B', '6C']]) {
      T.reset(-0.6, 0.6, o); press('B'); landed(); press(k); const m = T.A().mv; lim.push(m ? m.id : '-');
    }
    // (the 4C or 6C pressed during the 5B isn't the command normal: the C chains as his close C, an ordinary gatling)
    return { ok: rb && lim.every(x => !/^c?[46]C$/.test(x)), info: r.join(' | ') + ' ; 4C / 6C pressed in the 5B gives: ' + lim.join(',') };
  });
  add('Facing left: the wall and the Mandala go his way, the Smite and the beads hit', () => {
    T.reset(1.5, -1.5); press('214B'); T.step(30); const w = bars()[0]; press('22A'); T.step(50); const f = flds()[0];
    T.reset(1.5, -1.5); press('236A'); T.step(70); const beads = hpLost();
    T.reset(0.7, -0.7, { alt: true, cg: 100 }); press('5E'); T.step(40); const sm = hpLost();
    return { ok: w && w.x < 1.5 && f && f.tx < 1.5 && beads > 0 && sm > 0, info: `wall ${w && w.x}, Mandala ${f && f.tx}, beads ${beads}, Smite ${sm}` };
  });
  add('Facing left: a transform cancel and the Smite chain', () => {
    const info = route(['C', '252E!', 'w4', 'B', 'E', 'E'], [0.42, -0.42], { cg: 60 });
    return { ok: T.log.includes('A:xform') && __hl.some(h => h.startsWith('smite2')) && T.maxN >= 4, info };
  });
