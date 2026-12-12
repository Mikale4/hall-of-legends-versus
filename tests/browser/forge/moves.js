  // ---- each command reads as itself (from a distance where nothing connects)
  for (const [seq, id, o] of [
    ['5E', 'burst'], ['6E', 'dust'], ['2E', 'sweep'], ['236A', 'rpA'], ['236B', 'rpB'], ['236C', 'rpC'], ['214A', 'slamA'], ['214B', 'slamB'],
    ['214C', 'slamC'], ['623A', 'upA'], ['623B', 'upB'], ['623C', 'upC'], ['214D', 'pb'], ['236E', 'volley'], ['22C', 'gz'], ['22B', 'dstep'],
    ['632146B', 'crush'], ['236A+C', 'rpEX'], ['214A+C', 'slamEX'], ['623A+C', 'upEX'], ['214B+D', 'pbEX'], ['236B+E', 'barrage'],
    ['22A+C', 'shatter'], ['421A+C', 'overclock', { res: 0 }], ['236236C', 'fist'], ['214214D', 'will'], ['214214A', 'will'], ['236236B', 'catastrophe'],
    ['214214C', 'anvil'], ['6A', '6A'], ['6B', '6B'], ['6C', '6C'], ['4B', '4B'], ['4C', '4C'], ['3B', '3B'], ['3C', '3C'], ['2A', '2A'], ['2B', '2B'], ['2C', '2C'],
    ['j.A', 'jA'], ['j.B', 'jB'], ['j.C', 'jC'], ['j.2C', 'j2C'], ['j.6C', 'j6C'], ['j.E', 'jBurst'], ['j.214A', 'jSlamA'], ['j.214B', 'jSlamB'], ['j.214C', 'jSlamC'],
    ['j.214A+C', 'jSlamEX'], ['236A', 'rpAE', { emp: true }], ['236B', 'rpBE', { emp: true }], ['236C', 'rpCE', { emp: true }],
  ]) add(`Input: ${seq} is ${id}${o && o.emp ? ' (Tempered)' : ''}`, new Function(`T.reset(-3.4, 3.4, ${JSON.stringify(o || {})}); press('${seq}'); T.step(20); const ok = T.log.includes('A:${id}'); if (T.A().mv && T.A().mv.sc) sceneRun(); if (T.A().met) { T.step(400); } return { ok, info: T.log.join() + ' ' + __fl.join('|') };`));
  add('Input: close 5C is c.C, far is f.C', () => {
    T.reset(-0.6, 0.6); press('5C'); T.step(30); const a = T.log.join(); T.reset(-3.0, 3.0); press('5C'); T.step(30); const b = T.log.join();
    return { ok: a === 'A:cC' && b === 'A:fC', info: a + ' / ' + b };
  });
  add('Input: throws: B+C, 4B+C behind, j.B+C in the air', () => {
    T.reset(-0.5, 0.5); press('B+C'); T.step(70); const a = T.log.join() + ' hp-' + hpLost();
    T.reset(-0.5, 0.5); press('4B+C'); T.step(70); const b = T.log.join() + ' hp-' + hpLost();
    return { ok: a.startsWith('A:throw') && b.startsWith('A:backThrow') && /hp-[1-9]/.test(a) && /hp-[1-9]/.test(b), info: a + ' / ' + b };
  });
