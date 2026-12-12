  // ---- the rest of the specification's validation list (section 35)
  add('a creature that misses expires', () => { T.reset(-3, 3); press('22A'); const w = watch(300); const live = ents().filter(e => e.st !== 'gone').length; return { ok: T.log[0] === 'A:viper' && w.seen === 'viper' && live === 0 && hpLost() === 0, info: T.log.join() + ' seen ' + w.seen + ' left out ' + live + ' stocks ' + T.A().res + ' hp-' + hpLost() }; });
  add('summons make no infinite (even with endless stocks)', () => {
    // every free frame, a summon; stocks kept full the whole time; the longest combo must end (auto-tech after 8 s)
    T.reset(-2.4, 1.0); const order = ['crow', 'serpent', 'hound', 'viper', 'murder', 'stag', 'pit'];
    let k = 0, run = 0, longest = 0, hits = 0, combos = 0, prev = null;
    for (let f = 0; f < 1200; f++) {
      const A = T.A(); A.res = 6;
      if (!A.mv && A.y < 0.01) { T.g.aiDo(A, order[k++ % order.length], 'neutral'); }
      T.step(1);
      const c = T.D().combo.A;
      if (c) { run++; longest = Math.max(longest, run); if (c !== prev) combos++; } else run = 0;
      prev = c;
    }
    return { ok: combos > 0 && longest / 60 <= 8.5, info: combos + ' combos, longest ' + (longest / 60).toFixed(2) + ' s, B lost ' + hpLost() + ' ' + [...new Set(__fl)].slice(0, 8).join('|') };
  });
  add('Consumption respects throw protection', () => {
    // a viper is blocked while Myriad is free (he is then set 0.95 m from the dummy, inside grab range); Consumption
    // is entered later and later: it must whiff while the dummy is in blockstun or within the protection after it
    // (UNI.throwProt 6), and grab after that. N = the grab's first active frame minus blockstun's last.
    const out = []; let got = 0, miss = 0, early = 0;
    for (let k = 0; k <= 20; k += 2) {
      T.reset(-0.7, 0.7, { dummy: 'crouch' }); press('22A'); let n = 0, f = 0, end = null, act = null;
      while (!T.B().stunned && n < 160) { T.step(1); n++; }
      T.A().x = T.B().x - 0.95;
      const tick = () => { T.step(1); f++; if (end == null && !T.B().stunned) end = f; const m = T.A().mv; if (act == null && m && m.id === 'consume' && m.phase === 'ac') act = f; };
      for (let i = 0; i < k; i++) tick();
      for (const d of [6, 3, 2, 1, 4, 6]) { T.dir(d); tick(); }
      T.down('A'); for (let i = 0; i < 60; i++) { tick(); if (i === 2) T.up('A'); }
      T.dir(5); T.step(80);
      if (act == null) { out.push('k' + k + ':none'); continue; }
      const g = hpLost() >= 150, d = act - end; out.push(d + 'f:' + (g ? 'grab' : 'whiff'));
      if (g) { got++; if (d < 6) early++; } else miss++;
    }
    return { ok: miss > 0 && got > 0 && early === 0, info: 'grab active N frames after blockstun ends: ' + out.join(' ') };
  });
  add('Reverse Beat: c.C > 5B > 2B', () => { const info = route(['C', 'B', '2B'], [-0.55, 0.55]); return { ok: T.maxN >= 3 && T.log.join() === 'A:cC,A:5B,A:2B' && __fl.includes('Reverse Beat'), info }; });
  add('no chain out of 4C', () => { const info = route(['h4', '4C', 'h5', 'A'], [-0.7, 0.7]); return { ok: T.maxN <= 1, info }; });
  add('no chain out of 3C', () => { const info = route(['3C', 'A'], [-0.6, 0.6]); return { ok: T.maxN <= 1, info }; });
  add('Roman Cancel does not duplicate a summon', () => {
    T.reset(-3, 3); press('236A'); let n = 0; while (!ents().length && n < 40) { T.step(1); n++; }
    const seen = new Set(ents()); part('RC'); for (let i = 0; i < 120; i++) { T.step(1); for (const e of ents()) seen.add(e); }
    const crows = [...seen].filter(e => e.k === 'crow').length;
    return { ok: crows === 1 && T.A().res === 5 && __fl.some(x => /Roman Cancel/.test(x)), info: 'crows ' + crows + ' stocks ' + T.A().res + ' ' + __fl.join('|') };
  });
  add('Shield works against a creature', () => {
    T.reset(-3, 0.5); press('236A'); let n = 0; const C = () => ents().find(e => e.k === 'crow');
    while (!(C() && Math.abs(C().x - T.B().x) < 0.9) && n < 120) { T.step(1); n++; }
    T.g.aiDo(T.B(), 'shield', 'neutral'); T.step(60);
    return { ok: __fl.includes('Shield!') && hpLost() === 0, info: T.log.join() + ' ' + __fl.join('|') + ' hp-' + hpLost() };
  });
  add('meter: EX 25, supers 50, the ultimate 100', () => {
    const out = [], bad = [];
    for (const [seq, id, cost, xa, xb] of [['236A+C', 'crowEX', 25, -3, 3], ['623A+C', 'leviathan', 25, -0.6, 0.6], ['421A+C', 'migEX', 25, -3, 3], ['236236C', 'throne', 50, -3, 3], ['214214C', 'openCollection', 50, -3, 3], ['632146C', 'devourer', 50, -0.4, 0.4], ['236236E', 'everyLiving', 100, -3, 3]]) {
      T.reset(xa, xb, { ten: 100, fill: false }); press(seq); let n = 0; while (!T.log.includes('A:' + id) && n < 20) { T.step(1); n++; }
      const spent = 100 - T.g.battle.tension.A; out.push(id + ' ' + spent.toFixed(1));
      if (!T.log.includes('A:' + id) || Math.abs(spent - cost) > 0.6) bad.push(id);
      T.step(200);
    }
    return { ok: !bad.length, info: out.join(', ') + (bad.length ? ' BAD ' + bad.join(',') : '') };
  });
  // 22 needs a fresh first tap (owner fix): a down held for a normal is not the start of 22B
  add('2A, release down, 2B is 2B (not Distant Viper)', () => { T.reset(-0.6, 0.6); T.dir(2); T.step(2); T.tap('A'); T.step(5); T.dir(5); T.step(3); T.dir(2); T.step(1); T.tap('B'); T.dir(5); T.step(50); return { ok: T.log.join() === 'A:2A,A:2B' && !ents().length, info: T.log.join() + ' ' + __fl.join('|') }; });
  add('2A, then a fresh 2,5,2+B is still Distant Viper', () => { T.reset(-1.5, 1.5); T.dir(2); T.step(2); T.tap('A'); T.step(5); T.dir(5); T.step(3); T.dir(2); T.step(3); T.dir(5); T.step(3); T.dir(2); T.step(1); T.tap('B'); T.dir(5); T.step(40); return { ok: T.log.join() === 'A:2A,A:viperFar', info: T.log.join() + ' ' + __fl.join('|') }; });
