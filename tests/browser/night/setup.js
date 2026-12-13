  // ---- the specification's moth and teleport setups (section 34): "some of these sequences are pressure setups rather
  // than true combos". Each is played through as written and checked for what it sets up (a moth where it should be, the
  // owl to it, the Blight, Elegy where the passage puts them) and for the hits it promises.
  // docs/characters/elegy.md ("Combo routes") gives the results.
  add('setup 01: 2B > 2E > 236A (a moth beyond them) > 214A: the owl flies to it through them, Blighted', () => {
    route(['2B', '2E', 'P:236A'], [-0.5, 0.5]); const m = moths()[0], bx = T.B().x;
    press('214A'); until(() => T.D().train.owl, 60); const o = T.D().train.owl; until(() => !!T.B().blight, 90);
    return { ok: hitBy('sweep') && !!m && m.x > bx && o && o.to === 'moth' && !!bl() && /^owl/.test(bl().by), info: `moth ${JSON.stringify(m)} B ${bx.toFixed(2)} owl ${JSON.stringify(o)} bl ${JSON.stringify(bl())} [${__hl.join()}]` };
  });
  // (j.2C a few frames after the passage's recovery, low enough that c.C reaches them on landing)
  add('setup 02: 236C (a high moth) > 214B (in the air under it) > j.2C > c.C > 2C', () => {
    const info = route(['236C', 'po', 'wl', '214B!', 'fa', 'w8', '2C', 'wl', 'C', '2C'], [-0.6, 2.2]); const t = T.D().train.tele;
    return { ok: t && t.to === 'moth' && hitBy('j2C') && hitBy('cC') && hitBy('2C') && oneCombo(), info: JSON.stringify(t) + ' ' + info };
  });
  add('setup 03: charged 236[A] > 214A (Blighted) > False Passage 214[B] > f.C sets the Blight off', () => {
    // (the charge counts from the end of the start-up, 13 frames: held 36 frames, Lantern II)
    T.reset(-1.1, 1.3); T.motion('236', null, 2); T.down('A'); T.step(36); T.up('A'); until(() => moths().length, 90); free(60);
    const lv2 = fl('Lantern II'); press('214A'); until(() => !!T.B().blight, 90); const b = bl(); free(60);
    const x0 = T.A().x; T.motion('214', null, 2); T.down('B'); T.dir(5); T.step(14); T.up('B'); free(90); const t = T.D().train.tele, x1 = T.A().x;
    T.step(20); T.dir(6); until(() => T.B().x - T.A().x < 2.2, 90); T.dir(5); press('C'); until(() => blev().includes('resolved'), 60); T.step(30);
    return { ok: lv2 && !!b && t && t.to === 'feint' && Math.abs(x1 - x0) < 0.2 && hitBy('fC') && blev().includes('triggered') && blev().includes('resolved') && hitBy('blBurst'),
      info: `lv2 ${lv2} bl ${JSON.stringify(b)} tele ${JSON.stringify(t)} x ${x0.toFixed(2)}>${x1.toFixed(2)} ev ${blev().join()} [${__hl.join()}]` };
  });
  // (a moth just behind them: after a throw the lantern goes over them while they're down, its moth 0.3 m beyond them;
  // the passage puts Elegy behind them as they rise; then a low, or a throw once their wake-up throw protection is over)
  await p.evaluate(() => {
    window.setup04 = (b) => {
      route(['B+C', 'wl', '236A'], [-0.5, 0.5]); until(() => moths().length, 90); const m = moths()[0], side0 = Math.sign(T.B().x - T.A().x), hp0 = T.B().u.hp;
      press('214B'); until(() => T.D().train.tele && T.A().mode !== 'atk', 60); free(40); const t = T.D().train.tele, side1 = Math.sign(T.B().x - T.A().x);
      if (b === 'B+C') until(() => T.B().mode === 'idle' && !(T.B().tprot > 0), 90);
      press(b); T.step(60); const lost = hp0 - T.B().u.hp;
      const ok2 = b === '2B' ? __hl.some(s => /^2B#/.test(s)) : (T.log.includes('A:throw') || T.log.includes('A:backThrow')) && lost > 0;
      return { ok: !!m && t && t.to === 'moth' && side0 > 0 && side1 < 0 && ok2, info: `moth ${JSON.stringify(m)} tele ${JSON.stringify(t)} sides ${side0}>${side1} lost ${lost} log ${T.log.join()} [${__hl.join()}]` };
    };
  });
  add('setup 04 (low): a throw > 236A (a moth behind them) > 214B > 2B from behind', () => setup04('2B'));
  add('setup 04 (throw): a throw > 236A (a moth behind them) > 214B > B+C from behind', () => setup04('B+C'));
  // (a moth at head height: the lantern catches them on the way; the owl flies to it and puts Blight on them; Elegy dashes
  // in once free; 5B sets it off)
  add('setup 05: 236B (a moth at head height) > 214A > forward dash > 5B sets the Blight off', () => {
    T.reset(-2.0, 1.5); press('236B'); until(() => moths().length, 90); free(60); const m = moths()[0];
    press('214A'); until(() => !!T.B().blight, 90); const b = bl(); free(60);
    T.dir(6); T.step(1); T.dir(5); T.step(1); T.dir(6); until(() => T.B().x - T.A().x < 1.0, 90); T.dir(5); until(() => T.B().mode === 'idle', 90);
    press('B'); until(() => blev().includes('resolved'), 60); T.step(30);
    return { ok: !!m && m.y > 1.5 && !!b && hitBy('5B') && blev().includes('resolved'), info: `moth ${JSON.stringify(m)} bl ${JSON.stringify(b)} ev ${blev().join()} x ${T.A().x.toFixed(2)},${T.B().x.toFixed(2)} log ${T.log.join()} [${__hl.join()}]` };
  });
  // (Blighted; the lantern stops just short of them: its moth hovers in front of them; Elegy walks in to put the near garden
  // under them; Moth's Pulse at the moth as the thorns lift them; the Blight goes off and a lantern catches them coming down)
  add('setup 06: 236A (a moth) > 22A (a garden under them) > 6E as the thorns lift them > the Blight Burst > 236A', () => {
    T.reset(-3.0, 2.15, { blight: true }); press('236A'); until(() => moths().length, 90); free(60); const m = moths()[0], t0 = blev().includes('triggered');
    T.dir(6); until(() => T.A().x >= 0.95, 120); T.dir(5); T.step(2);
    press('22A'); const gd = () => T.D().ents.find(e => e.F === T.A() && e.def.field && !e.gone); until(() => gd() && gd().hitN > 0, 120); const g = gd(), gHit = !!g && g.hitN > 0;
    T.step(4); press('6E'); until(() => blev().includes('resolved'), 60); free(40); const x6 = [T.A().x, T.B().x, T.B().y, T.B().vy, T.B().mode].map(v => v.toFixed ? v.toFixed(2) : v).join(); press('236A'); T.step(90);
    return { ok: !!m && T.B().x > m.x && !t0 && gHit && hitBy('pulse') && blev().includes('resolved') && hitBy('lnA') && oneCombo(),
      info: `at ${x6} moth ${JSON.stringify(m)} garden ${g && g.x.toFixed(2)} ${gHit} ev ${blev().join()} [${__hl.join()}] ${__fl.join('|')}` };
  });
  // (they block the Waltz: each blocked hit of a super takes 40 of their guard (the engine's rule, every fighter), so the
  // third crushes it and the rest land, leaving them Blighted and down. Elegy walks in behind the moths and meets them as
  // they rise: c.C sets the Blight off, 3B, the burst, 4C, one combo)
  add('setup 07: 236236A (blocked) > walk in behind the moths > c.C > 3B > the Blight Burst > 4C', () => {
    // (Elegy walks while they are more than 1 m away, so Elegy stays this side of them)
    const walk = () => T.dir(T.B().x - T.A().x > 1.0 ? 6 : 5);
    T.reset(-1.2, 1.4, { dummy: 'guard' }); press('236236A');
    const wz = e => e.F === T.A() && e.path === 'line' && !e.gone && e.st !== 'gone';
    until(() => T.D().ents.some(wz), 60); until(() => { walk(); return !T.D().ents.some(wz); }, 240); const b = bl(), crush = fl('Guard crush'); T.g.settings.dummy = 'stand';
    until(() => { walk(); return T.B().mode === 'idle' && T.B().x - T.A().x <= 1.0; }, 150); T.dir(5);
    const x7 = [T.A().x, T.B().x].map(v => v.toFixed(2)).join();
    press('C'); until(() => hitBy('cC'), 20); press('3B'); until(() => blev().includes('resolved'), 60); T.step(2); press('4C'); T.step(90);
    const k = __hl.findIndex(s => /^cC#/.test(s)), ns = __hl.slice(Math.max(0, k)).map(s => +(s.split('#')[1] || 0)), one = k >= 0 && ns.every((n, i) => i === 0 || n > ns[i - 1]);
    return { ok: !!b && hitBy('cC') && hitBy('3B') && blev().includes('resolved') && hitBy('4C') && one && T.B().x > T.A().x,
      info: `crush ${crush} at ${x7} bl ${JSON.stringify(b)} log ${T.log.join()} ev ${blev().join()} [${__hl.join()}] ${__fl.join('|')}` };
  });
