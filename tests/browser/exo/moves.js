  // ---- helpers for his systems
  await p.evaluate(() => {
    // the rival's move now (testbed2: 5A st 4, 5B st 7, f5C, shotA, throw, suplex: a command grab)
    window.bDo = id => T.g.aiDo(T.B(), id, 'neutral');
    window.cg = () => +T.A().cg.toFixed(1);
    window.bars = () => X.bars().map(b => ({ side: b.F.side, x: +b.x.toFixed(2), hp: Math.round(b.hp), life: Math.round(b.life * 60), ex: b.ex }));
    window.flds = () => X.fields().map(f => ({ side: f.F.side, kind: f.kind, st: f.st, x: +f.x.toFixed(2), tx: +f.tx.toFixed(2), life: Math.round(f.life * 60), n: f.n }));
    window.tr = () => T.D().train || {};
    // a move of his that reads in either form: the id the log shows first
    window.first = () => (T.log.find(s => s.startsWith('A:')) || '').slice(2);
    // into the Colossus with 22E (from Cantor, with the gauge given) and wait for it to finish
    window.toC = (g = 60) => { T.A().cg = g; press('22E'); until(() => T.A().alt && !T.A().mv, 60); };
  });

  // ---- each command reads as itself (from a distance where nothing connects), in its own form
  for (const [seq, id, o] of [
    ['5E', 'pulse'], ['6E', 'dust'], ['2E', 'sweep'], ['236A', 'volA'], ['236B', 'volB'], ['236C', 'volC'], ['214A', 'barA'], ['214B', 'barB'], ['214C', 'barC'],
    ['22A', 'mandA'], ['22B', 'mandB'], ['22C', 'mandC'], ['623A', 'ascA'], ['623B', 'ascB'], ['623C', 'ascC'], ['421A', 'disp'], ['421B', 'adv'], ['41236C', 'comp'],
    ['236A+C', 'volEX'], ['214A+C', 'barEX'], ['22A+C', 'mandEX'], ['623A+C', 'ascEX'], ['421A+C', 'phase'], ['236236A', 'horizon'], ['214214A', 'void'],
    ['214214B', 'dom'], ['214214C', 'requiem'], ['22E', 'xform'],
    ['5E', 'smite1', { alt: true }], ['236A', 'smite1', { alt: true }], ['236B', 'smiteB', { alt: true }], ['236C', 'smiteC', { alt: true }], ['6E', 'cDust', { alt: true }],
    ['2E', 'c2E', { alt: true }], ['214D', 'brace', { alt: true }], ['22A', 'cMandA', { alt: true }], ['22B', 'cMandB', { alt: true }], ['22C', 'cMandC', { alt: true }],
    ['623A', 'upA', { alt: true }], ['623B', 'upB', { alt: true }], ['623C', 'upC', { alt: true }], ['214B', 'tyrant', { alt: true }], ['214C', 'descent', { alt: true }],
    ['632146B', 'grasp', { alt: true }], ['236A+C', 'smiteEX', { alt: true }], ['214A+C', 'braceEX', { alt: true }], ['22A+C', 'mandEX', { alt: true }],
    ['623A+C', 'upEX', { alt: true }], ['421A+C', 'march', { alt: true }], ['632146A+C', 'graspEX', { alt: true }], ['236236C', 'unbound', { alt: true }],
    ['214214B', 'dom', { alt: true }], ['214214C', 'requiem', { alt: true }], ['22E', 'xform', { alt: true }],
  ]) add(`Input: ${seq} is ${id} (${o && o.alt ? 'Colossus' : 'Cantor'})`, new Function(`T.reset(-1.9, 1.9, ${JSON.stringify({ cg: 100, ...(o || {}) })}); press('${seq}'); T.step(4); const got = first(); T.step(240);
    return { ok: got === '${id}', info: got + ' ' + T.log.join() + ' ' + __fl.join('|') };`));
  add('Input: close 5C is c.C, far is f.C, in both forms', () => {
    const r = [];
    for (const o of [{}, { alt: true, cg: 100 }]) { T.reset(-0.45, 0.45, o); press('5C'); T.step(4); r.push(first()); T.step(60); T.reset(-1.1, 1.1, o); press('5C'); T.step(4); r.push(first()); T.step(60); }
    return { ok: r.join() === 'cC,fC,ccC,cfC', info: r.join() };
  });
  add('Input: the Colossus’s air E is Aerial Smite, the Cantor’s is the air Void Pulse', () => {
    const r = [];
    for (const o of [{}, { alt: true, cg: 100 }]) { T.reset(-1.9, 1.9, o); T.dir(8); T.step(10); T.dir(5); T.step(2); press('E'); T.step(4); r.push(first()); T.step(80); }
    return { ok: r.join() === 'jPulse,cjE', info: r.join() + ' ' + __fl.join('|') };
  });

  // ---- every normal connects at its own range: Cantor (spec 14-17) and Colossus (spec 21-24)
  for (const [seq, id, x, o] of [
    ['5A', '5A', 0.4], ['5B', '5B', 0.55], ['5C', 'cC', 0.42], ['5C', 'fC', 0.85], ['2A', '2A', 0.4], ['2B', '2B', 0.5], ['2C', '2C', 0.45],
    ['3B', '3B', 0.7], ['3C', '3C', 0.5], ['6A', '6A', 0.4], ['6B', '6B', 0.5], ['6C', '6C', 0.8], ['4B', '4B', 0.35], ['4C', '4C', 0.55],
    ['6E', 'dust', 0.55], ['2E', 'sweep', 0.75],
    ['5A', 'c5A', 0.55, 1], ['5B', 'c5B', 0.6, 1], ['5C', 'ccC', 0.45, 1], ['5C', 'cfC', 0.95, 1], ['2A', 'c2A', 0.5, 1], ['2B', 'c2B', 0.6, 1], ['2C', 'c2C', 0.5, 1],
    ['3B', 'c3B', 0.75, 1], ['3C', 'c3C', 0.6, 1], ['6A', 'c6A', 0.5, 1], ['6B', 'c6B', 0.7, 1], ['6C', 'c6C', 0.8, 1], ['4B', 'c4B', 0.45, 1], ['4C', 'c4C', 0.6, 1],
    ['6E', 'cDust', 0.6, 1], ['2E', 'c2E', 0.8, 1],
  ]) add(`Normal: ${o ? 'Colossus' : 'Cantor'} ${seq} (${id}) hits from ${(2 * x).toFixed(1)} m`, new Function(`T.reset(${-x}, ${x}, ${o ? "{ alt: true, cg: 100 }" : '{}'}); press('${seq}'); T.step(80);
    const ok = T.log[0] === 'A:${id}' && __hl.some(h => h.startsWith('${id}#') || h === '${id}');
    return { ok, info: T.log.join() + ' [' + __hl.join('>') + '] dmg ' + hpLost() };`));
  // air normals: a forward jump from 2.2 m, the button pressed coming down
  for (const [seq, id, f, o] of [['A', 'jA', 1.2], ['B', 'jB', 1.2], ['C', 'jC', 1.4], ['2C', 'j2C', 1.6], ['6C', 'j6C', 1.8], ['E', 'jPulse', 1.4],
    ['A', 'cjA', 1.2, 1], ['B', 'cjB', 1.2, 1], ['C', 'cjC', 1.4, 1], ['2C', 'cj2C', 1.6, 1], ['6C', 'cj6C', 1.8, 1], ['E', 'cjE', 1.8, 1]])
    add(`Normal: ${o ? 'Colossus' : 'Cantor'} j.${seq} (${id}) hits on a jump-in`, new Function(`route(['j9', 'f${f}', '${seq}'], [-1.1, 1.1], ${o ? "{ alt: true, cg: 100 }" : '{}'});
      return { ok: T.log[0] === 'A:${id}' && __hl.some(h => h.startsWith('${id}')), info: T.log.join() + ' [' + __hl.join('>') + '] dmg ' + hpLost() };`));

  // ---- throws, both forms (spec 18 and 25)
  add('Throws: B+C and 4B+C (behind) in Cantor, the Colossus’s do more', () => {
    const r = {};
    for (const [k, o] of [['c', {}], ['C', { alt: true, cg: 100 }]]) {
      T.reset(-0.45, 0.45, o); press('B+C'); T.step(80); r[k + 'f'] = first() + ':' + hpLost();
      T.reset(-0.45, 0.45, o); press('4B+C'); T.step(80); r[k + 'b'] = first() + ':' + hpLost();
    }
    const d = s => +s.split(':')[1];
    return { ok: r.cf.startsWith('throw:') && r.cb.startsWith('backThrow:') && r.Cf.startsWith('cThrow:') && r.Cb.startsWith('cBackThrow:') && d(r.cf) > 0 && d(r.cb) > 0 && d(r.Cf) > d(r.cf) && d(r.Cb) > d(r.cb), info: JSON.stringify(r) };
  });
  add('Throws: the Colossus throws from further away (1.15 m against 0.95)', () => {
    T.reset(-0.55, 0.55); press('B+C'); T.step(80); const a = first() + ':' + hpLost();
    T.reset(-0.55, 0.55, { alt: true, cg: 100 }); press('B+C'); T.step(80); const b = first() + ':' + hpLost();
    return { ok: !/:[1-9]/.test(a) && /^cThrow:[1-9]/.test(b), info: a + ' / ' + b };
  });
  add('Throws: air throws in both forms (j.B+C on a rival in the air)', () => {
    const r = [];
    for (const o of [{}, { alt: true, cg: 100 }]) {
      T.reset(-0.8, 0.4, o); T.dir(8); T.step(3); T.dir(5); T.step(5); const A = T.A(), B = T.B(); B.mode = 'air'; B.x = A.x + 0.6; B.y = A.y; B.vy = A.vy; B.vx = 0; press('B+C'); T.step(70);
      r.push(first() + ':' + hpLost());
    }
    return { ok: /^airThrow:[1-9]/.test(r[0]) && /^cAirThrow:[1-9]/.test(r[1]), info: r.join(' / ') };
  });
  add('Throws: the rival can tech his throw (both forms)', () => {
    const r = [];
    for (const o of [{}, { alt: true, cg: 100 }]) { T.reset(-0.45, 0.45, { ...o, tech: true }); press('B+C'); T.step(80); r.push(first() + ':' + hpLost() + ':' + (fl('Tech') || fl('tech'))); }
    return { ok: r.every(s => /:0:true$/.test(s)), info: r.join(' / ') + ' ' + __fl.join('|') };
  });
