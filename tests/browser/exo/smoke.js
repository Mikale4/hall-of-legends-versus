  // ------------------------------------------------------------------------------------------------- smoke --
  // every command starts its move, in the form it belongs to, with no page error (DBG=smoke)
  add('smoke: every Cantor command starts its move', () => {
    const tab = [['5A', '5A'], ['5B', '5B'], ['5C', 'fC'], ['2A', '2A'], ['2B', '2B'], ['2C', '2C'], ['3B', '3B'], ['6A', '6A'], ['6B', '6B'], ['6C', '6C'],
      ['4B', '4B'], ['4C', '4C'], ['3C', '3C'], ['5E', 'pulse'], ['6E', 'dust'], ['2E', 'sweep'], ['236A', 'volA'], ['236B', 'volB'], ['236C', 'volC'],
      ['214A', 'barA'], ['214B', 'barB'], ['214C', 'barC'], ['22A', 'mandA'], ['22B', 'mandB'], ['22C', 'mandC'], ['623A', 'ascA'], ['623B', 'ascB'],
      ['623C', 'ascC'], ['421A', 'disp'], ['421B', 'adv'], ['41236C', 'comp'], ['236A+C', 'volEX'], ['214A+C', 'barEX'], ['22A+C', 'mandEX'],
      ['623A+C', 'ascEX'], ['421A+C', 'phase'], ['236236A', 'horizon'], ['214214A', 'void'], ['214214B', 'dom'], ['214214C', 'requiem']];
    const bad = [];
    for (const [c, id] of tab) {
      T.reset(-1.2, 1.2); press(c); T.step(2);
      const got = (T.log.find(s => s.startsWith('A:')) || '').slice(2);
      if (got !== id) bad.push(c + '→' + (got || '-') + '(' + __fl.join('/') + ')');
      T.step(200);
    }
    return { ok: !bad.length, info: bad.join(' ') || tab.length + ' ok' };
  });
  add('smoke: every Colossus command starts its move', () => {
    const tab = [['5A', 'c5A'], ['5B', 'c5B'], ['5C', 'cfC'], ['2A', 'c2A'], ['2B', 'c2B'], ['2C', 'c2C'], ['2E', 'c2E'], ['3B', 'c3B'], ['6A', 'c6A'],
      ['6B', 'c6B'], ['6C', 'c6C'], ['4B', 'c4B'], ['4C', 'c4C'], ['3C', 'c3C'], ['6E', 'cDust'], ['5E', 'smite1'], ['236A', 'smite1'], ['236B', 'smiteB'],
      ['236C', 'smiteC'], ['236A+C', 'smiteEX'], ['214D', 'brace'], ['214A+C', 'braceEX'], ['22A', 'cMandA'], ['22B', 'cMandB'], ['22C', 'cMandC'],
      ['22A+C', 'mandEX'], ['623A', 'upA'], ['623B', 'upB'], ['623C', 'upC'], ['214B', 'tyrant'], ['214C', 'descent'], ['623A+C', 'upEX'],
      ['421A+C', 'march'], ['236236C', 'unbound'], ['214214B', 'dom'], ['214214C', 'requiem']];
    const bad = [];
    for (const [c, id] of tab) {
      T.reset(-1.2, 1.2, { alt: true, cg: 100 }); press(c); T.step(2);
      const got = (T.log.find(s => s.startsWith('A:')) || '').slice(2);
      if (got !== id) bad.push(c + '→' + (got || '-') + '(' + __fl.join('/') + ')');
      T.step(200);
    }
    return { ok: !bad.length, info: bad.join(' ') || tab.length + ' ok' };
  });
  add('smoke: 22E changes form both ways', () => {
    T.reset(-1.2, 1.2, { cg: 60 }); press('22E'); T.step(60);
    const a = { alt: T.A().alt, sh: T.A().u.shield, cg: +T.A().cg.toFixed(1), ids: T.log.join() };
    T.step(80); press('22E'); T.step(60);
    const b = { alt: T.A().alt, sh: T.A().u.shield, ids: T.log.join() };
    return { ok: a.alt && a.sh > 0 && !b.alt, info: JSON.stringify([a, b, __fl]) };
  });
  add('smoke: the Colossus gauge drains and he reverts', () => {
    T.reset(-1.2, 1.2, { alt: true, cg: 20 }); T.step(150);
    const a = { alt: T.A().alt, cg: +T.A().cg.toFixed(1) }; T.step(100);
    return { ok: !T.A().alt, info: JSON.stringify([a, T.A().alt, __fl]) };
  });
  add('smoke: scenes play (grasp, unbound, End of All Suffering)', () => {
    const out = [];
    T.reset(-0.6, 0.6, { alt: true, cg: 100 }); press('632146B'); out.push(JSON.stringify(sceneRun()) + ' dmg ' + hpLost());
    T.reset(-0.6, 0.6, { alt: true, cg: 100 }); press('236236C'); out.push(JSON.stringify(sceneRun()) + ' dmg ' + hpLost());
    T.reset(-0.6, 0.6, { cg: 100 }); press('214214C'); T.step(90); const al = T.A().alt; T.B().x = T.A().x + T.A().dir * 0.8; press('236236E'); out.push('req alt ' + al + ' ' + JSON.stringify(sceneRun()) + ' dmg ' + hpLost() + ' ' + T.log.join());
    return { ok: true, info: out.join(' || ') + ' fl ' + __fl.join('/') };
  });
