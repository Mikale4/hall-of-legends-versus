  // ---- Quench Guard (spec 21)
  await p.evaluate(() => {
    // Quench Guard held; the rival's move arrives `late` frames into its active window (0: a Perfect Quench)
    window.quench = (id = '5B', late = 10, cmd = '214D', o = {}) => {
      T.reset(-0.6, 0.6, o); const bst = { '5A': 4, '5B': 7, f5C: 10, c5C: 8, shotA: 9 }[id] ?? 7;
      press(cmd, true); until(() => T.A().mv && /^pb/.test(T.A().mv.id), 20);
      const st = T.A().mv.st * 60; until(() => T.A().mv && T.A().mv.t * 60 >= st + late - bst - 1, 120);
      bDo(id); T.step(30);
    };
  });
  add('Quench Guard takes a strike from the front: 30% of it, no hitstun, the Temper fills by its class', () => {
    quench('5B', 10); const hp = hpLostA(), ab = T.D().train.absorb; T.up('D'); free(120);
    return { ok: fl('Absorb') && ab && ab.cls === 'medium' && Math.round(ab.gain) === 25 && T.A().gauge === 25 && hp > 0 && hp < 15 && !fl('Perfect'), info: `hp lost ${hp}, ` + JSON.stringify(ab) + ' ' + __fl.join('|') };
  });
  add('Perfect Quench: inside its first 5 frames, more Temper (x1.5) and a shorter recovery', () => {
    quench('5B', 1); const ab = T.D().train.absorb; T.up('D');
    return { ok: fl('Perfect absorb') && ab && ab.perfect && Math.round(ab.gain) === 38, info: JSON.stringify(ab) + ' ' + __fl.join('|') };
  });
  add('Quench Guard takes a shot (a special: 40 Temper)', () => {
    T.reset(-2.4, 2.4); press('214D', true); until(() => T.A().mv && T.A().mv.id === 'pb' && T.A().mv.phase === 'ac', 20); bDo('shotA'); T.step(60); const ab = T.D().train.absorb; T.up('D');
    return { ok: fl('Absorb') && ab && ab.cls === 'special' && Math.round(ab.gain) === 40, info: JSON.stringify(ab) + ' ' + __fl.join('|') };
  });
  add('Quench Guard loses to a throw', () => {
    T.reset(-0.45, 0.45); press('214D', true); until(() => T.A().mv && T.A().mv.phase === 'ac', 20); bDo('throw'); T.step(60); T.up('D');
    return { ok: hpLostA() > 50 && !fl('Absorb'), info: `hp lost ${hpLostA()} ` + __fl.join('|') };
  });
  add('Quench Guard doesn’t cover his back', () => {
    T.reset(-0.6, 0.6); press('214D', true); until(() => T.A().mv && T.A().mv.phase === 'ac', 20); T.A().dir = -1; bDo('5B'); T.step(40); T.up('D');
    return { ok: hpLostA() > 20 && !fl('Absorb'), info: `hp lost ${hpLostA()} ` + __fl.join('|') };
  });
  add('Quench Guard is held at most 1.5 s, then its recovery; its 3 s cooldown runs from the commit', () => {
    T.reset(-3, 3); press('214D', true); let n = 0; while (T.A().mv && T.A().mv.phase !== 'rc' && n < 200) { T.step(1); n++; } T.up('D'); const c = cd('pb'); free(120); press('214D'); T.step(3);
    return { ok: n >= 88 && n <= 100 && Math.abs(c - (180 - n)) <= 4 && fl('Not ready'), info: `active ${n} f, cooldown left ${c} (it runs from the commit) ` + __fl.join('|') };
  });
  add('Retaliation (C) only after Quench Guard took a hit; it cancels into Forge Drive', () => {
    T.reset(-0.9, 0.9); press('214D'); T.step(10); press('C'); T.step(30); const without = T.log.includes('A:retal');
    quench('5B', 6); T.up('D'); press('C'); T.step(6); const got = T.log.includes('A:retal'); landed(); press('236A'); T.step(40);
    return { ok: !without && got && T.log.includes('A:rpA'), info: T.log.join() + ' ' + __fl.join('|') };
  });
  add('Shield (D) is not Quench Guard: it works while Quench Guard cools down, and doesn’t start that cooldown', () => {
    T.reset(-3, 3); press('214D'); free(120); const c = cd('pb'); press('D'); T.step(4); const sh = T.A().mv && T.A().mv.kind === 'shield';
    T.reset(-3, 3); press('D'); T.step(4); const sh2 = T.A().mv && T.A().mv.kind === 'shield'; free(60);
    return { ok: c > 0 && sh && sh2 && !(T.A().cd.pb > 0), info: `pb cooldown ${c}; shield then ${sh}; alone ${sh2}; pb cooldown after ${cd('pb')}` };
  });
  // ---- the Temper gauge and Tempered Forge Drive (spec 11, 18)
  add('Temper full: Tempered!, Forge Drive’s cooldown back; the next Forge Drive is the Tempered one and spends it', () => {
    T.reset(-3.4, 3.4); drive('A'); T.step(20); const c0 = cd('rp'); F.gaugeAdd(T.A(), 100); const emp = T.A().emp, c1 = cd('rp'); free(); T.step(4);
    drive('A'); T.step(20);
    return { ok: c0 > 0 && emp && c1 === 0 && fl('Tempered!') && T.log.includes('A:rpAE') && !T.A().emp && T.A().gauge === 0, info: `cooldown ${c0} -> ${c1}; ` + T.log.join() + ' ' + __fl.join('|') };
  });
  add('Tempered Forge Drive against the wall: a wall stagger, and only once a combo', () => {
    T.reset(4.6, 6.2, { emp: true }); drive('B'); T.step(70); const st = fl('Wall stagger!'), w = T.D().train.wst;
    return { ok: st && w && w.frames >= 30, info: `stagger ${st}, ` + JSON.stringify(w) + ' ' + __fl.join('|') };
  });
  add('The wall stagger can’t loop: a second wall hit in the same combo is an ordinary one', () => {
    T.reset(4.6, 6.2, { emp: true }); drive('B'); T.step(30); free(60); F.gaugeAdd(T.A(), 100); T.A().cd.rp = 0; T.step(2); press('236B'); T.step(40);
    const n = __fl.filter(t => t === 'Wall stagger!').length;
    return { ok: n === 1 && T.log.filter(x => x === 'A:rpBE').length === 2, info: `${n} staggers; ` + T.log.join() + ' ' + __fl.join('|') };
  });
  add('A whiffed or cancelled Tempered Forge Drive: a cancel keeps the Temper; a whiff spends it', () => {
    T.reset(-3.4, 3.4, { emp: true }); T.motion('236', null, 2); T.down('A'); T.step(14); T.down('D'); T.step(2); T.up('D'); T.up('A'); T.step(20); const kept = T.A().emp;
    T.reset(-6, 6, { emp: true }); drive('A'); T.step(40); const spent = !T.A().emp;
    return { ok: kept && spent, info: `after the cancel ${kept}, after the whiff spent ${spent} ` + __fl.join('|') };
  });
  add('Temper can’t overfill, and filling it again while Tempered adds nothing', () => {
    T.reset(-3, 3); F.gaugeAdd(T.A(), 160); const g = T.A().gauge; F.gaugeAdd(T.A(), 50);
    return { ok: g === 100 && T.A().gauge === 100 && T.A().emp, info: `gauge ${g}, ${T.A().gauge}` };
  });
