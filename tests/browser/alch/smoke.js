  // ------------------------------------------------------------------------------------------------- smoke --
  // every command starts its move, with no page error
  add('smoke: every ground command starts its move', () => {
    const tab = [['5A', '5A'], ['5B', '5B'], ['5C', '5C'], ['5E', 'dust'], ['2A', '2A'], ['2B', '2B'], ['2C', '2C'], ['2E', 'sweep'], ['4B', '4B'], ['6A', '6A'], ['6B', '6B'],
      ['3C', '3C'], ['6C', '6C'], ['4C', '4C'], ['236A', 'slA'], ['236B', 'slB'], ['236C', 'slC'], ['623A', 'coA'], ['623B', 'coB'], ['623C', 'coC'],
      ['214A', 'hcA'], ['214B', 'hcB'], ['214C', 'hcC'], ['421A', 'hfA'], ['421B', 'hfB'], ['421C', 'hfC'], ['63214C', 'pavo'], ['236E', 'caE'],
      ['41236A', 'lnA'], ['41236B', 'lnB'], ['41236C', 'lnC'], ['22A', 'pcA'], ['22B', 'pcB'], ['22C', 'pcC'], ['214E', 'bind'], ['421E', 'evap'],
      ['236A+C', 'slEX'], ['623A+C', 'coEX'], ['214A+C', 'hcEX'], ['421A+C', 'hfEX'], ['236B+E', 'caEX'], ['41236A+C', 'lnEX'], ['22A+C', 'pcEX'],
      ['632146C', 'tf'], ['236236A', 'opus'], ['214214C', 'chain'], ['22D', 'boil'], ['236236E', 'theorem']];
    const bad = [];
    for (const [c, id] of tab) {
      T.reset(-1.6, 1.6); press(c); T.step(2);
      const got = (T.log.find(s => s.startsWith('A:')) || '').slice(2);
      if (got !== id) bad.push(c + '→' + (got || '-') + '(' + __fl.join('/') + ')');
      T.step(300);
    }
    return { ok: !bad.length, info: bad.join(' ') || tab.length + ' ok' };
  });
  add('smoke: air moves', () => {
    const tab = [['j.A', 'jA'], ['j.B', 'jB'], ['j.C', 'jC'], ['j.6A', 'j6A'], ['j.2B', 'j2B'], ['j.2C', 'j2C'], ['j.E', 'airDust'], ['j.236A', 'sbA'], ['j.236B', 'sbB'], ['j.236C', 'sbC'],
      ['j.214A', 'dsA'], ['j.214B', 'dsB'], ['j.214C', 'dsC'], ['j.236A+C', 'sbEX'], ['j.214A+C', 'dsEX']];
    const bad = [];
    for (const [c, id] of tab) {
      T.reset(-1.6, 1.6); press(c); T.step(2);
      const got = (T.log.find(s => s.startsWith('A:')) || '').slice(2);
      if (got !== id) bad.push(c + '→' + (got || '-') + '(' + __fl.join('/') + ')');
      T.step(160);
    }
    return { ok: !bad.length, info: bad.join(' ') || tab.length + ' ok' };
  });
  add('smoke: throws (B+C forward, 4B+C back)', () => {
    const out = [];
    T.reset(-0.45, 0.45); press('B+C'); T.step(2); out.push(T.log.join()); T.step(200);
    T.reset(-0.45, 0.45); press('4B+C'); T.step(2); out.push(T.log.join()); T.step(200);
    return { ok: out[0] === 'A:throw' && out[1] === 'A:backThrow', info: out.join(' / ') };
  });
  // every scene plays through to its end and lands its damage
  add('smoke: the grab scenes play (Bind, Transfusion, Total Transfusion)', () => {
    const out = [];
    T.reset(-0.5, 0.5); press('214E'); const a = sceneRun(); out.push('bind ' + JSON.stringify(a) + ' ' + hpLost());
    T.reset(-0.5, 0.5); press('632146C'); const b = sceneRun(); out.push('tf ' + JSON.stringify(b) + ' ' + hpLost());
    T.reset(-0.5, 0.5, { boil: true }); press('632146C'); const c = sceneRun(); out.push('tfX ' + JSON.stringify(c) + ' ' + hpLost());
    return { ok: a.sc && a.sc.id === 'bind' && b.sc && b.sc.id === 'tf' && c.sc && c.sc.id === 'tfX', info: out.join(' / ') };
  });
  add('smoke: the strike scenes play (Chain Reaction, the Theorem)', () => {
    const out = [];
    T.reset(-1.0, 1.0); press('214214C'); const a = sceneRun(); out.push('chain ' + JSON.stringify(a) + ' ' + hpLost());
    T.reset(-1.0, 1.0); press('236236E'); const b = sceneRun(); out.push('theorem ' + JSON.stringify(b) + ' ' + hpLost());
    return { ok: a.sc && a.sc.id === 'chain' && b.sc && b.sc.id === 'theorem', info: out.join(' / ') };
  });
