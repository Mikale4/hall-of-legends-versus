  // ------------------------------------------------------------------------------------------------- smoke --
  // every command starts its move, with no page error
  add('smoke: every ground command starts its move', () => {
    const tab = [['5A', '5A'], ['5B', '5B'], ['5C', 'fC'], ['2A', '2A'], ['2B', '2B'], ['2C', '2C'], ['3B', '3B'], ['6A', '6A'], ['6B', '6B'], ['6C', '6C'],
      ['4B', '4B'], ['4C', '4C'], ['3C', '3C'], ['5E', 'dust'], ['2E', 'sweep'], ['236A', 'lnA'], ['236B', 'lnB'], ['236C', 'lnC'],
      ['214A', 'owlA'], ['214B', 'pass'], ['214C', 'sigC'], ['214E', 'sigE'], ['623A', 'thA'], ['623B', 'thB'], ['623C', 'thC'], ['22A', 'gdA'], ['22B', 'gdB'], ['22C', 'gdC'],
      ['421A', 'ret'], ['421B', 'dance'], ['41236C', 'fun'],
      ['236A+C', 'lnEX'], ['214A+C', 'owlEX'], ['214B+E', 'passEX'], ['214C+E', 'sigEX'], ['623A+C', 'thEX'], ['22A+C', 'gdEX'], ['421A+C', 'danceEX'], ['41236A+C', 'funEX'],
      ['236236A', 'waltz'], ['632146C', 'cath'], ['214214A', 'twilight'], ['236236C', 'rest'], ['214214C', 'ult']];
    const bad = [];
    for (const [c, id] of tab) {
      T.reset(-1.6, 1.6); press(c); T.step(2);
      const got = (T.log.find(s => s.startsWith('A:')) || '').slice(2);
      if (got !== id) bad.push(c + '→' + (got || '-') + '(' + __fl.join('/') + ')');
      T.step(300);
    }
    return { ok: !bad.length, info: bad.join(' ') || tab.length + ' ok' };
  });
  add('smoke: close 5C is Crimson Ascension, far 5C Reaper’s Reach', () => {
    T.reset(-0.5, 0.5); press('5C'); T.step(2); const a = T.log.join();
    T.reset(-1.6, 1.6); press('5C'); T.step(2); const b = T.log.join();
    return { ok: a === 'A:cC' && b === 'A:fC', info: a + ' / ' + b };
  });
  add('smoke: with a moth, 6E pulses it, 22E blooms it, 4E recalls it; with none, 4E is refused', () => {
    T.reset(-1.6, 1.6, { moth: [2.4, 1.2] }); press('6E'); T.step(2); const a = T.log.join(); T.step(80);
    T.reset(-1.6, 1.6, { moth: [2.4, 1.2] }); press('22E'); T.step(2); const b = T.log.join(); T.step(80);
    T.reset(-1.6, 1.6, { moth: [2.4, 1.2] }); press('4E'); T.step(30); const c = T.log.join(), left = moths().length;
    T.reset(-1.6, 1.6); press('4E'); T.step(2); const d = T.log.join(), f = fl('Nothing to recall');
    return { ok: a === 'A:pulse' && b === 'A:bloom' && c === 'A:recall' && left === 0 && d === '' && f, info: [a, b, c, left, d, f].join(' / ') };
  });
  add('smoke: air moves', () => {
    const tab = [['j.A', 'jA'], ['j.B', 'jB'], ['j.C', 'jC'], ['j.2C', 'j2C'], ['j.6C', 'j6C'], ['j.E', 'jE'], ['j.236A', 'jlnA'], ['j.236B', 'jlnB'], ['j.236C', 'jlnC'],
      ['j.214A', 'jOwl'], ['j.214B', 'jPass'], ['j.236A+C', 'lnEXj']];
    const bad = [];
    for (const [c, id] of tab) {
      T.reset(-1.6, 1.6); press(c); T.step(2);
      const got = (T.log.find(s => s.startsWith('A:')) || '').slice(2);
      if (got !== id) bad.push(c + '→' + (got || '-'));
      T.step(120);
    }
    return { ok: !bad.length, info: bad.join(' ') || tab.length + ' ok' };
  });
  add('smoke: throws (B+C forward, 4B+C back, in the air)', () => {
    const out = [];
    T.reset(-0.45, 0.45); press('B+C'); T.step(2); out.push(T.log.join()); T.step(200);
    T.reset(-0.45, 0.45); press('4B+C'); T.step(2); out.push(T.log.join()); T.step(200);
    return { ok: out[0] === 'A:throw' && out[1] === 'A:backThrow', info: out.join(' / ') };
  });
