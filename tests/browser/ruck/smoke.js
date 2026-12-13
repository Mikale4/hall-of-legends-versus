  // ------------------------------------------------------------------------------------------------- smoke --
  // every command starts its move (in the mode it belongs to), with no page error (DBG=smoke)
  add('smoke: every ground command starts its move (Rapid)', () => {
    const tab = [['5A', '5A'], ['5B', '5B'], ['5C', 'fC'], ['2A', '2A'], ['2B', '2B'], ['2C', '2C'], ['3B', '3B'], ['6A', '6A'], ['6B', '6B'], ['6C', '6C'],
      ['4B', '4B'], ['4C', '4C'], ['3C', '3C'], ['5E', 'cast'], ['6E', 'dust'], ['2E', 'sweep'], ['4E', 'remix'], ['236A', 'popA'], ['236B', 'popB'], ['236C', 'popC'],
      ['214A', 'pinA'], ['214B', 'pinB'], ['214C', 'pinC'], ['623A', 'wireA'], ['623B', 'wireB'], ['623C', 'wireC'], ['22A', 'toadA'], ['22B', 'toadB'], ['22C', 'toadC'],
      ['41236A', 'bncA'], ['41236B', 'bncB'], ['41236C', 'bncC'], ['421A', 'blast'], ['421B', 'come'], ['421C', 'wipe'],
      ['236A+C', 'popEX'], ['214A+C', 'pinEX'], ['623A+C', 'wireEX'], ['22A+C', 'toadEX'], ['41236A+C', 'bncEX'], ['421A+C', 'exit'], ['236B+E', 'dbl'],
      ['236236C', 'pinSuper'], ['214214A', 'party'], ['214214B', 'high'], ['236236A', 'pink'], ['214214C', 'ult']];
    const bad = [];
    for (const [c, id] of tab) {
      T.reset(-1.2, 1.2); press(c); T.step(2);
      const got = (T.log.find(s => s.startsWith('A:')) || '').slice(2);
      if (got !== id) bad.push(c + '→' + (got || '-') + '(' + __fl.join('/') + ')');
      T.step(240);
    }
    return { ok: !bad.length, info: bad.join(' ') || tab.length + ' ok' };
  });
  add('smoke: 5E and j.E in Heavy mode', () => {
    const out = [];
    T.reset(-1.2, 1.2, { mode: 'heavy' }); press('5E'); T.step(2); out.push(T.log.join()); T.step(80);
    T.reset(-1.2, 1.2, { mode: 'heavy' }); press('j.E'); T.step(2); out.push(T.log.join()); T.step(80);
    T.reset(-1.2, 1.2); press('j.E'); T.step(2); out.push(T.log.join());
    return { ok: out[0] === 'A:castH' && out[1] === 'A:jCastH' && out[2] === 'A:jCast', info: out.join(' / ') };
  });
  add('smoke: air specials and the leap follow-ups', () => {
    const tab = [['j.236A', 'jPopA'], ['j.236B', 'jPopB'], ['j.236C', 'jPopC'], ['j.214A', 'jPinA'], ['j.214B', 'jPinB'], ['j.214C', 'jPinC'], ['j.22A', 'jToadA'], ['j.22B', 'jToadB'],
      ['j.22C', 'jToadC'], ['j.623B', 'sky'], ['j.2B', 'j2B'], ['j.2C', 'j2C'], ['j.6C', 'j6C'], ['j.236A+C', 'popEXj'], ['j.214A+C', 'pinEXj']];
    const bad = [];
    for (const [c, id] of tab) {
      T.reset(-1.2, 1.2); press(c); T.step(2);
      const got = (T.log.find(s => s.startsWith('A:')) || '').slice(2);
      if (got !== id) bad.push(c + '→' + (got || '-') + '(' + __fl.join('/') + ')');
      T.step(200);
    }
    for (const [b, id] of [['A', 'hopA'], ['B', 'hopB'], ['C', 'hopC'], ['E', 'hopE']]) {
      T.reset(-1.2, 1.2); press('421B'); T.step(16); press(b); T.step(2);
      if (!T.log.includes('A:' + id)) bad.push('421B>' + b + '→' + T.log.join('/'));
      T.step(200);
    }
    return { ok: !bad.length, info: bad.join(' ') || 'ok' };
  });
  add('smoke: Sugar Rush (22E at 100) and the scenes', () => {
    const out = [];
    T.reset(-1.2, 1.2, { xc: 100 }); press('22E'); T.step(30); out.push('rush ' + X.rushOn(T.A()) + ' ' + T.log.join());
    T.reset(-0.6, 0.6); press('236236C'); out.push(JSON.stringify(sceneRun()) + ' dmg ' + hpLost());
    T.reset(-0.6, 1.2); press('214214C'); out.push(JSON.stringify(sceneRun()) + ' dmg ' + hpLost() + ' rush ' + X.rushOn(T.A()) + ' res ' + T.A().res);
    return { ok: out[0].startsWith('rush true'), info: out.join(' || ') + ' fl ' + __fl.join('/') };
  });
