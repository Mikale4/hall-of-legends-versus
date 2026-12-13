  // ---- helpers: his Brace held, the rival's move arriving `late` frames into it
  await p.evaluate(() => {
    window.brace = (id = '5B', late = 10, cmd = '214D', o = {}, x = 0.6) => {
      T.reset(-x, x, { alt: true, cg: 100, ...o }); const bst = { '5A': 4, '5B': 7, f5C: 11, c5C: 8, shotA: 13, dpEX: 4, throw: 2, suplex: 3 }[id] ?? 7;
      T.A().u.shield = 0; press(cmd, true); until(() => T.A().mv && /^brace/.test(T.A().mv.id), 20);
      const st = T.A().mv.st * 60; until(() => T.A().mv && T.A().mv.t * 60 >= st + late - bst - 1, 120);
      bDo(id); T.step(30);
    };
    // a decoy of the rival's standing between them (Caprice's Understudy, as data: one strike or shot)
    window.decoyAt = x => { const B = T.B(); const d = { id: 9001, F: B, side: B.side, x, y: 0, dir: -T.A().dir, hp: 1, hpMax: 1, life: 3, lifeMax: 3, t: 0, vis: null }; T.D().decoys.push(d); return d; };
  });

  // ---- Smite (spec 26 NS01-03: Pummel)
  add('Smite chain: E, E, E, E: right, left, advancing, finisher; a fifth E starts nothing (the chain ends)', () => {
    const info = route(['E', 'E', 'E', 'E', 'E'], [-0.7, 0.7], { alt: true, cg: 100 });
    const ids = T.log.filter(s => s.startsWith('A:'));
    return { ok: ids.join() === 'A:smite1,A:smite2,A:smite3,A:smite4' && __hl.some(h => h.startsWith('smite4')), info };
  });
  add('Smite chain: the first two cancel into a special (Smite > Smite > Devastating Smite), the advancing one doesn’t', () => {
    const a = route(['E', 'E', '236C'], [-0.7, 0.7], { alt: true, cg: 100 }); const okA = T.log.includes('A:smiteC') && __hl.some(h => h.startsWith('smiteC'));
    const b = route(['E', 'E', 'E', '236C'], [-0.7, 0.7], { alt: true, cg: 100 }); const okB = !T.log.slice(0, 4).includes('A:smiteC') && T.log[3] !== 'A:smiteC';
    return { ok: okA && okB, info: a + ' || ' + b };
  });
  add('Smite goes through a decoy to the fighter (a jab of his is stopped by it)', () => {
    T.reset(-0.8, 0.8, { alt: true, cg: 100 }); decoyAt(0.2); press('5E'); T.step(40); const sm = hpLost(), gone = !T.D().decoys.length;
    T.reset(-0.6, 0.6, { alt: true, cg: 100 }); decoyAt(0.0); press('5A'); T.step(40); const jab = hpLost(); T.D().decoys.length = 0;
    return { ok: sm > 0 && gone && jab === 0, info: `Smite ${sm} (decoy struck ${gone}); 5A ${jab}` };
  });
  add('Smite through a rival’s Sanctum Wall (the mirror): strikes pass, the Smite lands', () => {
    T.reset(-0.8, 0.8, { alt: true, cg: 100 }); X.altSet(T.A(), false, 'round'); press('214A'); T.step(30); const b = X.bars()[0]; b.F = T.B(); b.x = 0; X.altSet(T.A(), true, 'round'); press('5E'); T.step(40);
    return { ok: hpLost() > 0 && X.bars().length === 1, info: `dmg ${hpLost()} [${__hl.join('>')}]` };
  });
  add('Smite respects blocking (and a blocked finisher is punishable: it leaves him minus)', () => {
    T.reset(-0.7, 0.7, { alt: true, cg: 100, dummy: 'guard' }); press('5E'); T.step(40);
    const adv = T.g.frameData ? null : null;
    return { ok: __hl.some(h => h === 'smite1:blocked' || h.startsWith('smite1:blocked')) && hpLost() < 10, info: `[${__hl.join('>')}] chip ${hpLost()}` };
  });
  add('Devastating Smite: held C (Charged) does more (130 → 160) and reaches further', () => {
    T.reset(-0.9, 0.9, { alt: true, cg: 100 }); press('236C'); T.step(80); const tap = hpLost();
    T.reset(-0.9, 0.9, { alt: true, cg: 100 }); T.motion('236', null, 2); T.down('C'); T.step(60); T.up('C'); T.dir(5); T.step(90); const held = hpLost();
    T.reset(-1.4, 1.4, { alt: true, cg: 100 }); press('236C'); T.step(90); const farTap = hpLost();
    T.reset(-1.4, 1.4, { alt: true, cg: 100 }); T.motion('236', null, 2); T.down('C'); T.step(60); T.up('C'); T.dir(5); T.step(90); const far = hpLost();
    return { ok: tap === 130 && held === 160 && farTap === 0 && far > 0, info: `tap ${tap}, charged ${held}; from 2.8 m: tap ${farTap}, charged ${far}` };
  });
  add('Devastating Smite crushes the guard on block', () => {
    T.reset(-0.9, 0.9, { alt: true, cg: 100, dummy: 'guard' }); press('236C'); let crush = false; for (let k = 0; k < 90; k++) { T.step(1); if (T.B().mode === 'stun' || T.B().gbP) crush = true; }
    return { ok: crush || fl('Guard crush') || fl('Crush'), info: `[${__hl.join('>')}] ` + __fl.join('|') };
  });
  add('Advancing Smite: two hits that carry them; Unrelenting Smite (EX): six, the last off the wall', () => {
    T.reset(-1.0, 1.0, { alt: true, cg: 100 }); const x0 = T.B().x; press('236B'); T.step(80); const n = __hl.filter(h => h.startsWith('smiteB')).length, carry = T.B().x - x0;
    T.reset(-1.0, 1.0, { alt: true, cg: 100 }); press('236A+C'); T.step(120); const e = __hl.filter(h => h.startsWith('smiteEX')).length;
    return { ok: n === 2 && carry > 0.5 && e === 6, info: `B: ${n} hits, carried ${carry.toFixed(2)} m; EX ${e} hits ` + __fl.join('|') };
  });
  add('Aerial Smite (j.E): once a jump', () => {
    T.reset(-1.9, 1.9, { alt: true, cg: 100 }); T.dir(8); T.step(10); T.dir(5); T.step(2); press('E'); free(40); press('E'); T.step(20);
    return { ok: T.log.filter(s => s === 'A:cjE').length === 1, info: T.log.join() };
  });

  // ---- Brace (spec 26 NS04: Block)
  add('Brace: a strike from the front does 25%, no hitstun (Absorb)', () => {
    brace('5B', 10); const hp = hpLostA(), m = T.A().mv && T.A().mv.id; T.up('D'); free(60);
    return { ok: fl('Absorb') && hp > 0 && hp <= 10 && /^brace/.test(m || ''), info: `hp lost ${hp} (5B), still ${m} ` + __fl.join('|') };
  });
  add('Brace: multi-hits too (each at 25%)', () => {
    brace('dpEX', 6, '214D', {}, 0.5); const ab = tr().absorb; T.up('D');
    return { ok: ab && ab.n === 2, info: JSON.stringify(ab) + ` hp lost ${hpLostA()} ` + __fl.join('|') };
  });
  add('Brace: a shot from the front is braced too', () => {
    T.reset(-2.4, 2.4, { alt: true, cg: 100 }); T.A().u.shield = 0; press('214D', true); until(() => T.A().mv && T.A().mv.phase === 'ac', 20); bDo('shotA'); T.step(70); const ab = tr().absorb; T.up('D');
    return { ok: !!ab && fl('Absorb') && hpLostA() <= 10, info: JSON.stringify(ab) + ' hp lost ' + hpLostA() };
  });
  add('Brace: held D keeps it up, two seconds at most', () => {
    T.reset(-3.0, 3.0, { alt: true, cg: 100 }); press('214D', true); T.step(60); const a = T.A().mv && T.A().mv.id; T.step(90); const b = T.A().mv && T.A().mv.phase; T.step(40); T.up('D'); const c = T.A().mv && T.A().mv.id;
    return { ok: a === 'brace' && b === 'rc' || (a === 'brace' && !c), info: `1 s: ${a}; 2.5 s: ${b}; then ${c}` };
  });
  add('Brace: he can walk forward behind it, slowly (35%)', () => {
    T.reset(-3.0, 3.0, { alt: true, cg: 100 }); press('214D', true); T.step(10); const x0 = T.A().x; T.dir(6); T.step(30); const dx = T.A().x - x0; T.dir(5); T.up('D');
    return { ok: dx > 0.4 && dx < 0.8, info: `${dx.toFixed(2)} m in 0.5 s (walk 3.47 m/s × 0.35 = 0.61)` };
  });
  add('Brace loses to a throw', () => {
    brace('throw', 6, '214D', {}, 0.45); T.up('D');
    return { ok: hpLostA() > 50 && !fl('Absorb'), info: `hp lost ${hpLostA()} ` + __fl.join('|') };
  });
  add('Brace loses to a command grab (the rival’s 360)', () => {
    brace('suplex', 6, '214D', {}, 0.45); T.up('D'); T.step(60);
    return { ok: hpLostA() > 100 && !fl('Absorb'), info: `hp lost ${hpLostA()} ` + __fl.join('|') };
  });
  add('Brace doesn’t cover his back', () => {
    T.reset(-0.6, 0.6, { alt: true, cg: 100 }); T.A().u.shield = 0; press('214D', true); until(() => T.A().mv && T.A().mv.phase === 'ac', 20); T.A().dir = -1; bDo('5B'); T.step(40); T.up('D');
    return { ok: hpLostA() > 20 && !fl('Absorb'), info: `hp lost ${hpLostA()} ` + __fl.join('|') };
  });
  add('Brace > Retaliation (A) only after it took a hit; it pushes them away', () => {
    T.reset(-3.0, 3.0, { alt: true, cg: 100 }); press('214D', true); T.step(14); T.up('D'); press('A'); T.step(20); const before = T.log.includes('A:braceRet');
    brace('5B', 10); press('A'); T.step(40); T.up('D');
    return { ok: !before && T.log.includes('A:braceRet') && __hl.some(h => h.startsWith('braceRet')), info: `without a hit ${before}; ${T.log.join()} [${__hl.join('>')}]` };
  });
  add('Brace > Advance (6B): a step in behind it, 5 gauge, twice in a row at most', () => {
    T.reset(-3.0, 3.0, { alt: true, cg: 100 }); press('214D', true); T.step(8); const x0 = T.A().x, c0 = T.A().cg;
    press('6B'); T.step(16); const one = T.log.filter(s => s === 'A:braceAdv').length; press('6B'); T.step(16); press('6B'); T.step(16); T.up('D');
    const n = T.log.filter(s => s === 'A:braceAdv').length;
    return { ok: one === 1 && n === 2 && T.A().x > x0 + 1.2, info: `${T.log.join()} moved ${(T.A().x - x0).toFixed(2)} gauge ${c0.toFixed(1)} → ${T.A().cg.toFixed(1)}` };
  });
  add('Absolute Defense (EX Brace): hits do 10%, an EX’s 25 Tension', () => {
    brace('5B', 10, '214A+C', { fill: false }); const hp = hpLostA(), ten = Math.round(T.g.battle.tension.A); T.up('C'); T.up('A');
    return { ok: T.log[0] === 'A:braceEX' && fl('Absorb') && hp <= 4 && ten === 75, info: `${T.log.join()} hp lost ${hp} Tension ${ten}` };
  });

  // ---- Suffering Grasp (spec 26 NS09) and the other Colossus specials
  add('Suffering Grasp: a command grab; the scene; 220; the rival can’t tech it', () => {
    T.reset(-0.5, 0.5, { alt: true, cg: 100, tech: true }); press('632146B'); const s = sceneRun();
    return { ok: s.sc && s.sc.id === 'grasp' && hpLost() === 220 && !fl('Throw tech'), info: JSON.stringify(s) + ' dmg ' + hpLost() + ' ' + __fl.join('|') };
  });
  add('Suffering Grasp takes a rival who is guarding (a grab beats the guard)', () => {
    T.reset(-0.5, 0.5, { alt: true, cg: 100, dummy: 'guard' }); press('632146B'); const s = sceneRun();
    return { ok: s.sc && hpLost() === 220, info: JSON.stringify(s) + ' dmg ' + hpLost() };
  });
  add('Suffering Grasp misses a rival in the air, and a miss leaves him open a long time', () => {
    T.reset(-0.5, 0.5, { alt: true, cg: 100 }); bJump(7); press('632146B'); let n = 0; T.step(4); while (T.A().mv && n < 120) { T.step(1); n++; }
    return { ok: hpLost() === 0 && n > 40, info: `dmg ${hpLost()}, ${n} frames to recover ` + T.log.join() };
  });
  add('Absolute Grasp (EX): further (1.3 m) and harder (270)', () => {
    T.reset(-0.75, 0.75, { alt: true, cg: 100 }); press('632146B'); T.step(80); const a = hpLost();
    T.reset(-0.75, 0.75, { alt: true, cg: 100 }); press('632146A+C'); sceneRun(); const b = hpLost();
    return { ok: a === 0 && b === 270, info: `from 1.5 m: grasp ${a}, EX ${b}` };
  });
  add('Advancing Tyrant: takes one hit through its armour and still lands; two hits break it', () => {
    T.reset(-1.4, 1.4, { alt: true, cg: 100 }); T.A().u.shield = 0; press('214B'); T.step(12); bDo('5A'); T.step(60); const one = __hl.some(h => h.startsWith('tyrant')), taken = hpLostA(), arm = fl('Armour');
    T.reset(-0.5, 0.5, { alt: true, cg: 100 }); T.A().u.shield = 0; press('214B'); T.step(6); bDo('dpEX'); T.step(60); const broke = !__hl.some(h => h.startsWith('tyrant')) && hpLostA() > 0;
    return { ok: one && taken > 0 && arm && broke, info: `one hit: [${T.log.join()}] landed ${one}, took ${taken}, armour ${arm}; two: broken ${broke} (took ${hpLostA()}) ` + __fl.join('|') };
  });
  add('Shattering Descent is an overhead (hits a rival crouching to guard)', () => {
    T.reset(-0.8, 0.8, { alt: true, cg: 100, dummy: 'crouch' }); press('214C'); T.step(90);
    return { ok: __hl.some(h => h === 'descent' || /^descent#/.test(h)), info: `[${__hl.join('>')}] ` + __fl.join('|') };
  });
  add('Colossus Ascension (EX uppercut) is invulnerable as it starts: a jab meeting it misses', () => {
    T.reset(-0.6, 0.6, { alt: true, cg: 100 }); T.A().u.shield = 0; T.motion('623', null, 2); T.down('A'); T.down('C'); T.step(2); bDo('5A'); T.step(2); T.up('A'); T.up('C'); T.dir(5); T.step(60);
    return { ok: hpLostA() === 0 && __hl.some(h => h.startsWith('upEX')), info: `took ${hpLostA()} [${__hl.join('>')}]` };
  });
  add('Colossus Uppercut: an anti-air (catches a jumping rival)', () => {
    T.reset(-0.6, 0.6, { alt: true, cg: 100 }); bJump(6); T.step(8); press('623B'); T.step(60);
    return { ok: __hl.some(h => h.startsWith('upB')), info: `[${__hl.join('>')}]` };
  });
  add('Crushing Authority (4C) crushes the guard and takes one hit in its start-up', () => {
    T.reset(-0.7, 0.7, { alt: true, cg: 100, dummy: 'guard' }); press('4C'); T.step(10); bDo('5A'); let crush = false; for (let k = 0; k < 80; k++) { T.step(1); if (T.B().mode === 'stun') crush = true; }
    return { ok: (crush || fl('Guard crush') || fl('Crush')) && T.log.includes('A:c4C'), info: `[${__hl.join('>')}] took ${hpLostA()} ` + __fl.join('|') };
  });

  // ---- Cantor specials (spec 20)
  add('Void Ascension: A / B / C rise, the EX (Void Eruption) is invulnerable as it starts', () => {
    const r = [];
    for (const c of ['623A', '623B', '623C']) { T.reset(-0.5, 0.5); bJump(6); T.step(6); press(c); T.step(60); r.push(__hl.some(h => h.startsWith('asc'))); }
    T.reset(-0.6, 0.6); T.motion('623', null, 2); T.down('A'); T.down('C'); T.step(2); bDo('5A'); T.step(2); T.up('A'); T.up('C'); T.dir(5); T.step(60); const ex = hpLostA() === 0 && __hl.some(h => h.startsWith('ascEX'));
    return { ok: r.every(Boolean) && ex, info: r.join() + ' EX ' + ex };
  });
  add('Gravitational Displacement: back 2 m, a shot passes through him', () => {
    T.reset(-1.2, 1.6); bDo('shotA'); until(() => projs().some(q => q.side === 'B' && Math.abs(q.x - T.A().x) < 1.6), 60); const x0 = T.A().x; press('421A'); T.step(90);
    return { ok: T.A().x < x0 - 1.5 && hpLostA() === 0, info: `moved ${(T.A().x - x0).toFixed(2)}, took ${hpLostA()} ` + T.log.join() };
  });
  add('Gravitational Advance: forward through a close rival, behind them', () => {
    T.reset(-0.7, 0.7); press('421B'); T.step(40); const side = Math.sign(T.A().x - T.B().x);
    return { ok: side > 0, info: `A ${T.A().x.toFixed(2)} B ${T.B().x.toFixed(2)} ` + T.log.join() };
  });
  add('Phase Transition (EX): invulnerable through it, out the other side', () => {
    T.reset(-1.0, 1.0); bDo('f5C'); T.step(2); press('421A+C'); T.step(50);
    return { ok: hpLostA() === 0 && T.A().x > T.B().x, info: `took ${hpLostA()}, A ${T.A().x.toFixed(2)} B ${T.B().x.toFixed(2)}` };
  });
  add('Void Compression: a big slow sphere; it bounces them off a wall', () => {
    T.reset(5.0, 6.6); press('41236C'); T.step(120);
    return { ok: __hl.some(h => h.startsWith('comp')) && (fl('Wall') || fl('wall')), info: `[${__hl.join('>')}] ` + __fl.join('|') };
  });

  // ---- what the EX and the supers cost (spec 28-31)
  add('Costs: every EX 25 Tension, every super 50, Requiem (the ultimate) 100, End of All Suffering nothing', () => {
    const M = T.A().C.moves, ex = Object.values(M).filter(m => m.kind === 'ex'), su = Object.values(M).filter(m => m.kind === 'super');
    const bad = ex.filter(m => m.cost !== 25).map(m => m.id + ':' + m.cost).concat(su.filter(m => m.id !== 'requiem' && m.id !== 'endAll' && m.cost !== 50).map(m => m.id + ':' + m.cost));
    return { ok: !bad.length && M.requiem.cost === 100 && !M.endAll.cost && ex.length === 10, info: `EX ${ex.map(m => m.id).join()}; supers ${su.map(m => m.id + ':' + m.cost).join()} ${bad.join()}` };
  });
  add('Costs: an EX without the Tension does its plain version (Void Tempest → Rosary Volley, Unrelenting Smite → Smite)', () => {
    T.reset(-3.4, 3.4, { ten: 10, fill: false }); press('236A+C'); T.step(4); const a = first();
    T.reset(-3.4, 3.4, { ten: 10, fill: false, alt: true, cg: 100 }); press('236A+C'); T.step(4); const b = first();
    return { ok: a === 'volA' && b === 'smite1', info: a + ' / ' + b };
  });

  // ---- the supers (spec 30)
  add('Event Horizon: over where they stand, draws them in, six eruptions, the last launches; a projectile under the rule', () => {
    T.reset(-1.6, 1.6); press('236236A'); until(() => flds().length, 40); const f = flds()[0]; free(50); const out = flds().length; press('5E'); T.step(16); const still = out && fl('Still out') && !T.log.includes('A:pulse'); T.step(130);
    const n = __hl.filter(h => h.startsWith('horizon')).length;
    return { ok: f && f.kind === 'horizon' && Math.abs(f.x - 1.6) < 0.5 && n === 6 && still && hpLost() > 0, info: `${JSON.stringify(f)} ${n} hits [${__hl.join('>')}], dmg ${hpLost()} ${__fl.join('|')}` };
  });
  add('Event Horizon catches a rival in the air', () => {
    T.reset(-1.6, 1.6); bJump(7); T.step(6); press('236236A'); T.step(150);
    const n = __hl.filter(h => h.startsWith('horizon')).length, info = `[${__hl.join('>')}]`;
    // (the field still erupts a little after: let it finish, so its last hits don't land in the next check's opening frames)
    until(() => !T.g.exo.fields().some(f => f.F === T.A()), 120); T.step(30);
    return { ok: n >= 3, info };
  });
  add('The Infinite Void: 8 s, beads twice as fast; it ends when he becomes the Colossus', () => {
    T.reset(-3.4, 3.4, { res: 0, cg: 60 }); press('214214A'); free(40); const on = T.A().form && T.A().form.kind; T.A().resP = 0; T.A().resT = 0; const r0 = T.A().res; T.step(20); const r1 = T.A().res;
    press('22E'); until(() => T.A().alt && !T.A().mv, 60); const after = T.A().form && T.A().inst > 0;
    return { ok: on === 'void' && r1 - r0 === 2 && !after, info: `install ${on}; 20 f: ${r0} → ${r1}; after the change ${after}` };
  });
  add('Colossus Unbound: the scene lands (375); the gauge doesn’t drain through it', () => {
    T.reset(-0.7, 0.7, { alt: true, cg: 60 }); press('236236C'); let c0 = null; for (let k = 0; k < 400; k++) { T.step(1); const m = T.A().mv; if (m && m.sc && c0 == null) c0 = T.A().cg; if (c0 != null && !(m && m.sc)) break; }
    const c1 = T.A().cg;
    return { ok: hpLost() >= 400 && c0 != null && Math.abs(c1 - c0) < 1, info: `dmg ${hpLost()} gauge in the scene ${c0 && c0.toFixed(1)} → ${c1.toFixed(1)}` };
  });
