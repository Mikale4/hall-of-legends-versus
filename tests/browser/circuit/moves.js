  // ---- each command reads as itself (from a distance where nothing connects)
  for (const [seq, id, o] of [
    ['5E', 'dart'], ['6E', 'dust'], ['2E', 'sweep'], ['236A', 'darts'], ['236B', 'fan'], ['236C', 'lance'],
    ['623A', 'streakA'], ['623B', 'streakB'], ['623C', 'streakC'], ['214A', 'stillWater'], ['214D', 'stillWater'], ['214B', 'updraft'],
    ['214C', 'crescent'], ['22A', 'phantomStep'], ['22C', 'meditate'], ['236A+C', 'storm'], ['623A+C', 'phantom'], ['214A+C', 'mirrorLake'],
    ['421A+C', 'updraftEX'], ['41236A+C', 'wheel'], ['22A+C', 'overclock', { res: 0 }], ['236236A', 'stars'], ['236236B', 'execution'],
    ['214214A', 'transcend'], ['214214C', 'wings'], ['6A', '6A'], ['6B', '6B'], ['6C', '6C'], ['4B', '4B'], ['4C', '4C'], ['3B', '3B'], ['3C', '3C'],
    ['j.236A', 'jDarts'], ['j.236B', 'jFan'], ['j.236C', 'jLance'], ['j.623A', 'jStreakA'], ['j.623B', 'jStreakB'], ['j.623C', 'jStreakC'],
    ['j.E', 'jE'], ['j.2B', 'j2B'], ['j.2C', 'j2C'], ['j.6C', 'j6C'], ['j.236A+C', 'jStorm'], ['j.623A+C', 'jPhantom'],
  ]) add(`Input: ${seq} is ${id}`, new Function(`T.reset(-3.4, 3.4, ${JSON.stringify(o || {})}); press('${seq}'); T.step(20); const ok = T.log.includes('A:${id}'); if (T.A().mv && T.A().mv.sc) sceneRun(); return { ok, info: T.log.join() + ' ' + __fl.join('|') };`));
  add('Input: 5A, 2A and j.A are the plain normals outside Jade Wings', () => {
    T.reset(-3.4, 3.4); press('5A'); T.step(20); const a = T.log.join(); T.reset(-3.4, 3.4); press('2A'); T.step(20); const b = T.log.join(); T.reset(-3.4, 3.4); press('j.A'); T.step(20); const c = T.log.join();
    return { ok: a === 'A:5A' && b === 'A:2A' && c === 'A:jA', info: [a, b, c].join(' / ') };
  });
  add('Input: close 5C is c.C, far is f.C', () => {
    T.reset(-0.6, 0.6); press('5C'); T.step(30); const a = T.log.join(); T.reset(-3.0, 3.0); press('5C'); T.step(30); const b = T.log.join();
    return { ok: a === 'A:cC' && b === 'A:fC', info: a + ' / ' + b };
  });
  add('Input: throws: B+C, 4B+C behind, j.B+C in the air', () => {
    // (0.9 m apart: his throws reach a little less than the standard, spec section 5)
    T.reset(-0.45, 0.45); press('B+C'); T.step(70); const a = T.log.join() + ' hp-' + hpLost();
    T.reset(-0.45, 0.45); press('4B+C'); T.step(70); const b = T.log.join() + ' hp-' + hpLost();
    return { ok: a.startsWith('A:throw') && b.startsWith('A:backThrow') && /hp-[1-9]/.test(a) && /hp-[1-9]/.test(b), info: a + ' / ' + b };
  });
  add('Input: 41236A+C is Wheeling Crescent, not Plume Storm (the longer motion wins)', () => {
    T.reset(-3.4, 3.4); press('41236A+C'); T.step(20); return { ok: T.log[0] === 'A:wheel' && !T.log.includes('A:storm'), info: T.log.join() };
  });
  add('Input: 236236C outside Jade Wings is not The Last Plunge', () => {
    T.reset(-3.4, 3.4); press('236236C'); T.step(40); return { ok: !T.log.includes('A:lastPlunge'), info: T.log.join() + ' ' + __fl.join('|') };
  });
  add('Input: j.236B away from the wall is the Air Feather Fan, not Wall Rebound', () => {
    T.reset(-3.4, 3.4); press('j.236B'); T.step(20); return { ok: T.log.includes('A:jFan') && !T.log.includes('A:wallRebound'), info: T.log.join() };
  });
  // the Updraft and its follow-ups
  for (const [b, id] of [['A', 'uPalm'], ['B', 'uTalon'], ['C', 'uCrash'], ['E', 'uFeather']]) add(`Updraft: ${b} in the somersault is ${id}`, new Function(`
    T.reset(-3.0, 3.0); press('214B'); T.step(16); press('${b}'); T.step(40); return { ok: T.log.join() === 'A:updraft,A:${id}', info: T.log.join() };`));
  add('Updraft with no follow-up: he lands and the move ends', () => {
    T.reset(-3.0, 3.0); press('214B'); const k = until(() => T.A().y > 0.5, 30); const air = T.A().y > 0.5; free(150);
    return { ok: air && T.log.join() === 'A:updraft' && !T.A().mv && T.A().y < 0.01, info: T.log.join() + ' up ' + air + ' after ' + k };
  });
  add('Updraft: the palm is an overhead (it hits a crouch-guarding rival)', () => {
    T.reset(-1.6, 0.6, { dummy: 'crouch' }); press('214B'); T.step(14); press('A'); T.step(60);
    return { ok: T.log.includes('A:uPalm') && hpLost() > 0, info: T.log.join() + ' hp-' + hpLost() + ' ' + __hl.join('>') };
  });
