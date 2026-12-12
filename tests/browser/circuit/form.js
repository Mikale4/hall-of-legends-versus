  // ---- the installs (spec sections 21-23), the supers' scenes and the finisher (section 24)
  await p.evaluate(() => {
    window.wings = (o = {}) => { T.reset(-0.6, 0.6, o); press('214214C'); until(() => T.A().form && T.A().form.kind === 'wings' && !T.A().mv, 60); };
    window.vis = n => !!T.A().u.rig.parts[n] && T.A().u.rig.parts[n].visible;
  });
  add('Spiritual Transcendence: 50 Tension, 8 s, the charge back at once, talons of light (no wings)', () => {
    T.reset(-3.4, 3.4, { res: 0, fill: false }); press('214214A'); until(() => T.A().form, 120); const F = T.A();
    return { ok: F.form && F.form.kind === 'trans' && Math.abs(F.instMax - 8) < 0.01 && F.res === 1 && Math.round(T.g.battle.tension.A) === 50 && vis('talonL') && vis('talonR') && !vis('wings'),
      info: `${F.form && F.form.kind} ${F.instMax} res ${F.res} ten ${T.g.battle.tension.A} talons ${vis('talonL')} wings ${vis('wings')}` };
  });
  add('Spiritual Transcendence: faster on his feet (×1.15), cooldowns and the charge come back faster (×1.6)', () => {
    T.reset(-3.4, 3.4); press('214A'); free(80); const c0 = T.A().cd.refl; T.step(10); const n0 = c0 - T.A().cd.refl;
    press('214214A'); until(() => T.A().form && !T.A().mv, 120); const c1 = T.A().cd.refl; T.step(10); const n1 = c1 - T.A().cd.refl;
    T.dir(6); T.step(10); const x0 = T.A().x; T.step(30); const v = (T.A().x - x0) * 2; T.dir(5);
    return { ok: Math.abs(n1 / n0 - 1.6) < 0.05 && Math.abs(v - 3.96 * 1.15) < 0.12, info: `cooldown ×${(n1 / n0).toFixed(2)}, walk ${v.toFixed(2)}` };
  });
  add('Spiritual Transcendence ends after 8 s ("Install over"): the talons go, the speed comes back', () => {
    T.reset(-3.4, 3.4); press('214214A'); until(() => T.A().form, 120); const k = until(() => !T.A().form, 600);
    T.dir(6); T.step(10); const x0 = T.A().x; T.step(30); const v = (T.A().x - x0) * 2; T.dir(5);
    return { ok: !T.A().form && k >= 470 && k <= 490 && fl('Install over') && !vis('talonL') && Math.abs(v - 3.96) < 0.1, info: `over after ${k}f; form ${!!T.A().form} talons ${vis('talonL')} walk ${v.toFixed(2)} ` + __fl.join('|') };
  });
  add('Installs don’t stack: no Spiritual Transcendence in Jade Wings', () => {
    wings(); T.g.battle.tension.A = 100; press('214214A'); T.step(20); return { ok: !T.log.includes('A:transcend') && T.A().form.kind === 'wings', info: T.log.join() };
  });
  add('Jade Wings needs full Tension', () => {
    T.reset(-3.4, 3.4, { ten: 99, fill: false }); press('214214C'); T.step(30); return { ok: !T.log.includes('A:wings') && !T.A().form, info: T.log.join() };
  });
  add('Jade Wings: 7 s, wings and talons of light, the charge back at once', () => {
    T.reset(-0.6, 0.6, { res: 0, fill: false }); press('214214C'); until(() => T.A().form, 120); T.step(2); const F = T.A();
    return { ok: F.form && F.form.kind === 'wings' && Math.abs(F.instMax - 7) < 0.01 && vis('wings') && vis('talonL') && F.res === 1 && Math.round(T.g.battle.tension.A) === 0, info: `${F.form && F.form.kind} ${F.instMax} wings ${vis('wings')} res ${F.res}` };
  });
  for (const [seq, id] of [['5A', 'w5A'], ['5B', 'w5B'], ['5C', 'w5C'], ['2A', 'w2A'], ['2B', 'w2B'], ['2C', 'w2C'], ['6C', 'w6C'], ['5E', 'w5E'], ['j.B', 'wjB'], ['j.C', 'wjC'], ['j.2C', 'wj2C']])
    add(`Jade Wings: ${seq} is ${id}`, new Function(`wings(); T.A().x = -3.4; T.B().x = 3.4; T.log.length = 0; press('${seq}'); T.step(20); return { ok: T.log[0] === 'A:${id}', info: T.log.join() };`));
  add('Jade Wings: the darts are put away ("Wings out")', () => {
    wings(); T.log.length = 0; press('236A'); T.step(20); return { ok: !T.log.length && fl('Wings out'), info: T.log.join() + ' ' + __fl.join('|') };
  });
  add('Jade Wings: Spirit Wave, then 40 frames before the next ("Not ready")', () => {
    wings(); T.A().x = -1.6; T.log.length = 0; press('5E'); free(60); until(() => !mine(), 40); press('5E'); T.step(8);
    return { ok: T.log.join() === 'A:w5E' && fl('Not ready') && hpLost() > 0, info: T.log.join() + ' hp-' + hpLost() + ' ' + __fl.join('|') };
  });
  add('Jade Wings: the arcs reach further than his fists (5B hits at 1.7 m)', () => {
    wings(); T.A().x = -1.1; T.B().x = 0.6; T.log.length = 0; press('5B'); T.step(30); return { ok: T.log[0] === 'A:w5B' && hpLost() > 0, info: T.log.join() + ' hp-' + hpLost() };
  });
  add('Jade Wings: Streaks hit harder (×1.2)', () => {
    T.reset(-1.2, 0.6); press('623A'); T.step(40); const a = hpLost();
    wings(); T.A().x = -1.2; T.B().x = 0.6; T.minB = T.B().u.max; press('623A'); T.step(40); const b = hpLost();
    return { ok: Math.abs(b / a - 1.2) < 0.03, info: `${a} -> ${b}` };
  });
  add('Jade Wings ends after 7 s ("Wings fold"): the wings go, the plain normals are back', () => {
    wings(); until(() => !T.A().form, 460); const f = fl('Wings fold'), w = vis('wings'); T.log.length = 0; press('5A'); T.step(10);
    return { ok: f && !w && T.log[0] === 'A:5A', info: `${f} wings ${w} ` + T.log.join() };
  });
  add('Jade Wings ending in the middle of an attack: the attack finishes as it began', () => {
    wings(); T.A().inst = 4 / 60; T.log.length = 0; press('5C'); const id = T.A().mv && T.A().mv.id; T.step(30);
    return { ok: id === 'w5C' && !T.A().form && hpLost() > 0 && __hl.includes('w5C#2') || __hl.some(x => x.startsWith('w5C')), info: `${id} form ${!!T.A().form} hp-${hpLost()} ` + __hl.join('>') };
  });
  add('The Last Plunge: only in Jade Wings; the scene; the wings fold; the charge isn’t needed', () => {
    wings({ res: 0 }); T.A().res = 0; T.log.length = 0; press('236236C'); const r = sceneRun(700);
    return { ok: T.log.includes('A:lastPlunge') && r.sc && r.sc.id === 'lastPlunge' && !T.A().form && !vis('wings') && !r.cine, info: T.log.join() + ' ' + JSON.stringify(r) + ' wings ' + vis('wings') };
  });
  add('The Last Plunge: more time left, more damage (20-32% raw, spec section 24)', () => {
    wings(); T.log.length = 0; T.minB = T.B().u.max; press('236236C'); sceneRun(700); const a = hpLost();
    wings(); T.A().inst = 0.25; T.log.length = 0; T.minB = T.B().u.max; press('236236C'); sceneRun(700); const b = hpLost();
    return { ok: a > b && a >= 290 && a <= 320 && b >= 200 && b <= 230, info: `full ${a}, nearly out ${b}` };
  });
  add('The Last Plunge missed: the wings fold anyway, no scene', () => {
    wings(); T.A().x = -6.5; T.B().x = 6.5; T.log.length = 0; press('236236C'); const r = sceneRun(200);
    return { ok: T.log.includes('A:lastPlunge') && !r.sc && !T.A().form, info: T.log.join() + ' ' + JSON.stringify(r) + ' form ' + !!T.A().form };
  });
  add('The Last Plunge blocked: no scene, the wings fold', () => {
    wings({ dummy: 'guard' }); T.log.length = 0; press('236236C'); const r = sceneRun(200);
    return { ok: T.log.includes('A:lastPlunge') && !r.sc && !T.A().form && fl('Block'), info: JSON.stringify(r) + ' ' + __fl.join('|') };
  });
  add('Phantom Execution: the Streak, the scene, 30-35% raw, the charge back at the end', () => {
    T.reset(-1.6, 0.6, { res: 0 }); press('236236B'); const r = sceneRun(700); const hp = hpLost();
    return { ok: T.log[0] === 'A:execution' && r.sc && r.sc.id === 'execution' && hp >= 300 && hp <= 350 && T.A().res === 1 && !r.cine, info: T.log.join() + ' ' + JSON.stringify(r) + ' hp-' + hp + ' res ' + T.A().res };
  });
  add('Phantom Execution blocked: no scene', () => {
    T.reset(-1.6, 0.6, { dummy: 'guard', res: 0 }); press('236236B'); const r = sceneRun(200);
    return { ok: T.log[0] === 'A:execution' && !r.sc && fl('Block'), info: JSON.stringify(r) + ' ' + __fl.join('|') };
  });
  add('Phantom Execution can’t be Roman Cancelled once it connects', () => {
    T.reset(-1.6, 0.6, { res: 0 }); press('236236B'); landed(); T.g.inBtn(1, 'Trc', 'rc', true); T.step(3); T.g.inBtn(1, 'Trc', 'rc', false); const r = sceneRun(700);
    return { ok: r.sc && r.sc.id === 'execution' && !fl('Roman Cancel'), info: JSON.stringify(r) + ' ' + __fl.join('|') };
  });
  add('Wheeling Crescent (EX): four hits, both sides, off the wall they come', () => {
    T.reset(5.4, 6.6, { fill: false }); press('41236A+C'); T.step(140); const n = __hl.filter(x => x.startsWith('wheel')).length;
    return { ok: n === 4 && fl('Wall bounce'), info: `${n} hits hp-${hpLost()} ` + __fl.join('|') };
  });
  add('Spiritual Crescent: hits a rival behind him too', () => {
    T.reset(0.4, -0.3); T.A().dir = 1; T.B().dir = 1; press('214C'); T.step(60);
    return { ok: hpLost() > 0, info: `hp-${hpLost()} ` + __hl.join('>') };
  });
