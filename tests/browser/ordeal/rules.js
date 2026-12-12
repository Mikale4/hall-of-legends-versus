  // spec section 34 (the input conflicts), the universal mechanics he must keep, both facings, the air limits,
  // the projectile rule, and the CPU
  // ---- input conflicts: each command reads as itself, and the near misses don't
  for (const [seq, id, xa, xb] of [
    ['41236A', 'kilnA', -0.9, 0.6], ['236A', 'orbA', -2.6, 1.5], ['623A', 'summitA', -0.6, 0.6], ['421A', 'vaultA', -2.4, 0.6],
    ['214A', 'cycA', -0.6, 0.6], ['22A', 'driftA', -2.6, 0.6], ['222C', 'driftC', -2.6, 0.6],
  ]) add(`Input: ${seq} is ${id}${seq === '222C' ? ' (not awakened: no hidden super)' : ''}`, new Function(`T.reset(${xa}, ${xb}); press('${seq}'); T.step(20); return { ok: firstIs('${id}'), info: T.log.join() };`));
  // the spec: walking forward into a fireball must not be the uppercut (input.js: the 623 forward-walk correction)
  add('Input: walking forward into 236A is the orb, not Summit Fist', () => { T.reset(-2.6, 1.5); T.dir(6); T.step(16); T.motion('236', 'A', 2); T.dir(5); T.step(20); return { ok: firstIs('orbA'), info: T.log.join() }; });
  add('Input: walking forward into 623A (ends on 3) is still Summit Fist', () => { T.reset(-1.6, 0.6); T.dir(6); T.step(16); T.dir(2); T.step(2); T.dir(3); T.step(2); T.tap('A'); T.dir(5); T.step(20); return { ok: firstIs('summitA'), info: T.log.join() }; });
  add('Input: a quick 6236A is still Summit Fist', () => { T.reset(-0.6, 0.6); T.motion('6236', 'A', 2); T.dir(5); T.step(20); return { ok: firstIs('summitA'), info: T.log.join() }; });
  // holding a button (a charged orb's A, here simply held) does not stop other commands
  add('Input: holding A does not block 623B', () => { T.reset(-0.6, 0.6); T.down('A'); T.step(40); ready(); T.motion('623', 'B', 2); T.dir(5); T.step(20); T.up('A'); return { ok: T.log.includes('A:summitB'), info: T.log.join() }; });
  add('Input: A+B+C is Roman Cancel (out of a blocked Summit Fist B)', () => {
    const r = route(['623B', 'RC'], [-0.6, 0.6], { dummy: 'guard', ten: 100 });
    return { ok: __fl.some(x => /Roman Cancel/.test(x)) && T.log[0] === 'A:summitB', info: r };
  });
  add('No Roman Cancel during Thousand Penances', () => {
    T.reset(-0.9, 0.9); press('236236C'); let k = 0; while (!(T.A().mv && T.A().mv.sc) && k < 120) { T.step(1); k++; }
    const t0 = T.g.battle.tension.A; part('RC'); T.step(4); const ten = T.g.battle.tension.A; const r = sceneRun();
    return { ok: !__fl.some(x => /Roman Cancel/.test(x)) && r.sc && r.sc.id === 'penances' && ten >= t0 - 1, info: T.log.join() + ' ' + __fl.join('|') + ' ten ' + t0 + '>' + ten };
  });
  add('No Roman Cancel out of a whiffed Summit Fist EX (a failed reversal)', () => {
    T.reset(-2.6, 2.6); press('623A+C'); T.step(14); const t0 = T.g.battle.tension.A; part('RC'); T.step(6);
    return { ok: T.log[0] === 'A:summitEX' && !__fl.some(x => /Roman Cancel/.test(x)) && T.g.battle.tension.A >= t0 - 1, info: T.log.join() + ' ' + __fl.join('|') };
  });
  // ---- the universal defence he keeps
  add('Shield + Shield Counter', () => { T.reset(-0.6, 0.6); T.g.aiDo(T.B(), '5B', 'neutral'); T.step(6); T.tap('D'); T.step(6); T.tap('D'); T.step(50); return { ok: __fl.includes('Shield!') && T.log.includes('A:shieldCounter'), info: __fl.join('|') + ' ' + T.log.join() }; });
  add('Psych Burst', () => { T.reset(-0.6, 0.6); T.g.aiDo(T.B(), 'dpC', 'neutral'); T.step(20); const m = T.A().mode; T.down('A'); T.down('D'); T.step(3); T.up('A'); T.up('D'); T.step(40); return { ok: __fl.includes('Psych Burst!'), info: m + ' ' + __fl.join('|') }; });
  // ---- facing left: A on the right; T.dir() mirrors by facing
  for (const [name, seq, check, xa, xb, n] of [
    ['236B Cinder Orb', '236B', "firstIs('orbB') && T.D().projs.some(q => q.F === T.A() && q.vx < 0)", 2.6, -1.5, 14],
    ['236B Cinder Orb hits', '236B', "firstIs('orbB') && hpLost() > 0", 2.6, -1.5, 150],
    ['623A Summit Fist', '623A', "firstIs('summitA') && hpLost() > 0", 0.6, -0.6, 60],
    ['214B Ash Cyclone', '214B', "firstIs('cycB') && hpLost() > 0", 0.6, -0.6, 90],
    ['41236A Kiln Palm', '41236A', "firstIs('kilnA') && hpLost() > 0", 0.9, -0.6, 70],
    ['421A Ridge Vault (moves toward them)', '421A', "firstIs('vaultA') && T.A().x < 1.6", 2.4, -0.6, 60],
    ['22A Hollow Drift (moves toward them)', '22A', "firstIs('driftA') && T.A().x < 1.6", 2.6, -0.6, 40],
    ['6B overhead', '6B', "firstIs('6B') && hpLost() > 0", 0.7, -0.7, 60],
    ['236236C Thousand Penances', '236236C', "firstIs('penances') && hpLost() >= 330", 0.9, -0.9, 400],
  ]) add('Facing left: ' + name, new Function(`T.reset(${xa}, ${xb}); const d0 = T.A().dir; press('${seq}'); T.step(${n}); return { ok: d0 === -1 && ${check}, info: T.log.join() + ' dmg ' + hpLost() + ' xA ' + T.A().x.toFixed(2) + ' dir ' + d0 };`));
  // ---- the air actions: one double jump and one air dash a jump; neither comes back in the same jump
  add('Air actions: one double jump, one air dash, no more', () => {
    T.reset(-3, 3); const A = T.A(), jumps = [];
    T.dir(8); T.step(2); T.dir(5); T.step(14); jumps.push(A.jumps);
    T.dir(8); T.step(2); T.dir(5); T.step(3); const vy2 = A.vy; jumps.push(A.jumps); T.step(6);
    T.dir(8); T.step(2); T.dir(5); T.step(3); const vy3 = A.vy; jumps.push(A.jumps);
    T.dir(6); T.step(1); T.dir(5); T.step(1); T.dir(6); T.step(2); T.dir(5); const m1 = A.mode, ad1 = A.adash; T.step(16);
    T.dir(6); T.step(1); T.dir(5); T.step(1); T.dir(6); T.step(2); T.dir(5); const m2 = A.mode;
    let k = 0; while (A.y > 0.01 && k < 200) { T.step(1); k++; } T.step(4);
    return { ok: jumps[0] === 1 && jumps[1] === 0 && vy2 > 4 && vy3 < vy2 && m1 === 'adash' && ad1 === 0 && m2 !== 'adash', info: `jumps ${jumps} vy2 ${vy2.toFixed(1)} vy3 ${vy3.toFixed(1)} dash1 ${m1} dash2 ${m2}` };
  });
  // ---- the projectile rule (owner): one of his projectiles on screen at a time; a refused press is used up
  add('Projectile rule: a second orb waits until the first has resolved', () => {
    T.reset(-3.4, 3.4); press('236A'); ready(); press('236B'); T.step(10); const refused = T.log.join() === 'A:orbA' && __fl.includes('Still out');
    let k = 0; while (T.D().projs.some(q => q.F === T.A()) && k < 300) { T.step(1); k++; } ready(); press('236B'); T.step(10);
    return { ok: refused && T.log.join() === 'A:orbA,A:orbB', info: T.log.join() + ' ' + __fl.join('|') };
  });
  add('Projectile rule: Annihilating Pyre refused while an orb is out (no Tension spent)', () => {
    T.reset(-3.4, 3.4); press('236A'); ready(); const t0 = T.g.battle.tension.A; press('236236A'); T.step(10);
    return { ok: T.log.join() === 'A:orbA' && __fl.includes('Still out') && T.g.battle.tension.A >= t0 - 1, info: T.log.join() + ' ' + __fl.join('|') + ' ten ' + Math.round(t0) + '>' + Math.round(T.g.battle.tension.A) };
  });
  add('Projectile rule: vault j.236A while an orb is out is refused, not read as the palm', () => {
    T.reset(-3.4, 3.4); press('236A'); ready(); press('421B'); T.step(6); T.motion('236', 'A', 2); T.step(60);
    return { ok: T.log.join() === 'A:orbA,A:vaultB' && __fl.includes('Still out'), info: T.log.join() + ' ' + __fl.join('|') };
  });
  // ---- the CPU playing him (Hard): it fights, it uses his kit, it never starts the Vigil. His assist is kept on
  // cooldown: an assist's chase is an async scene that waits on real frames, which this synchronous loop never gives it
  add('CPU Ordeal: uses his specials and never starts the Vigil', () => {
    const D = T.D(), A = T.A(), seen = new Set(); T.reset(-2, 2);
    const keep = A.ctrl; A.ctrl = 'cpu'; A.tac = 'rush'; A.lv = T.g.CPU.hard; A.ai.t = 0.1;
    let errs = 0;
    for (let i = 0; i < 60 * 40; i++) { for (const s of D.slots.A) s.cd = 99; try { T.step(1); } catch (e) { errs++; break; } if (A.mv) seen.add(A.mv.id); if (T.B().u.hp < T.B().u.max * 0.3) T.B().u.hp = T.B().u.max; }
    A.ctrl = keep; for (const s of D.slots.A) s.cd = 0; T.reset(-0.6, 0.6);
    const sp = [...seen].filter(x => /^(orb|summit|cyc|kiln|vault|drift|jOrb|jCyc|v[A-Z])/.test(x));
    return { ok: !errs && sp.length >= 3 && !seen.has('vigil') && !T.A().vigil, info: [...seen].join(',') };
  });
