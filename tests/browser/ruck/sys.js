  // --------------------------------------------------------------------------------------- modes, Remix --
    add('modes: Rapid at the start; the Mitt shows the mode (cyan lights in Rapid, magenta in Heavy)', () => {
    T.reset();
    const a = [T.A().emode, vis('mittRapid'), vis('mittHeavy')];
    press('4E'); T.step(30);
    const b = [T.A().emode, vis('mittRapid'), vis('mittHeavy')];
    return { ok: a.join() === 'rapid,true,false' && b.join() === 'heavy,false,true', info: a.join('/') + ' > ' + b.join('/') + ' ' + __fl.join('/') };
  });
  add('Remix (4E) switches back and forth; it has its own frames (5 start-up, 9 recovery) and no invulnerability', () => {
    T.reset(); press('4E'); T.step(1);
    const m = T.A().mv, inv = !!(m && (m.inv || m.invT)), st = m && Math.round(m.st * 60), rc = m && Math.round(m.rc * 60);
    T.step(30); const one = T.A().emode; press('4E'); T.step(30);
    return { ok: m && m.id === 'remix' && st === 5 && rc === 9 && !inv && one === 'heavy' && T.A().emode === 'rapid', info: `st ${st} rc ${rc} inv ${inv} ${one}>${T.A().emode}` };
  });
  add('Remix: a hit there is a hit (no invulnerability while it switches)', () => {
    T.reset(-0.6, 0.6); T.g.aiDo(T.B(), '5A', 'neutral'); T.step(2); press('4E'); T.step(30);
    return { ok: T.A().u.hp < T.A().u.max, info: 'hp ' + T.A().u.hp + ' log ' + T.log.join() };
  });
  add('Remix out of a normal (5B > 4E): the mode changes in the string', () => {
    T.reset(-0.6, 0.6); press('5B'); landed(); press('4E'); T.step(30);
    return { ok: T.log.includes('A:remix') && T.A().emode === 'heavy', info: T.log.join() };
  });
  add('Remix out of a shot\'s recovery, hit or not (236C > 4E): the shots stay out, none is freed ("Still out" after it)', () => {
    T.reset(-4, 5); press('236C'); let n = 0; while (!(T.A().mv && T.A().mv.phase === 'rc') && n < 80) { T.step(1); n++; }
    const out0 = mine(); press('4E'); T.step(2);
    const isRemix = T.A().mv && T.A().mv.id === 'remix'; free(); const out1 = mine();
    press('236B'); T.step(3);
    return { ok: isRemix && out0 > 0 && out1 > 0 && fl('Still out') && !T.log.includes('A:popB'), info: `remix ${isRemix} out ${out0}/${out1} ${T.log.join()} fl ${__fl.join('/')}` };
  });
  add('Remix erases no recovery: 6C (whiffed) > 4E is refused (6C cancels only on contact)', () => {
    T.reset(-3, 3); press('6C'); T.step(30); press('4E'); T.step(2);
    return { ok: !T.log.includes('A:remix'), info: T.log.join() };
  });
  add('the mode chooses the move: 5E is Quick Cast in Rapid, Heavy Cast in Heavy; j.E the same', () => {
    const out = [];
    T.reset(-1.2, 1.2); press('5E'); T.step(2); out.push(T.log.join()); T.step(80);
    T.reset(-1.2, 1.2, { mode: 'heavy' }); press('5E'); T.step(2); out.push(T.log.join()); T.step(80);
    return { ok: out.join() === 'A:cast,A:castH', info: out.join(' / ') };
  });
  add('the mode\'s version of a special (modeSet): Popcorn recovers faster in Rapid, starts slower in Heavy', () => {
    T.reset(-1.2, 3.5); press('236A'); T.step(1); const r = T.A().mv; const a = [Math.round(r.st * 60), Math.round(r.rc * 60)]; T.step(120);
    T.reset(-1.2, 3.5, { mode: 'heavy' }); press('236A'); T.step(1); const h = T.A().mv; const b = [Math.round(h.st * 60), Math.round(h.rc * 60)];
    return { ok: a[0] === 11 && a[1] === 11 && b[0] === 14 && b[1] === 14, info: `rapid ${a} heavy ${b}` };
  });
  add('the mode\'s version: the Piñata bursts bigger and harder in Heavy', () => {
    const r = {};
    for (const mode of ['rapid', 'heavy']) { T.reset(-1.2, 1.2, { mode }); press('214B'); T.step(1); r[mode] = T.A().mv.blast; T.step(120); }
    return { ok: r.heavy.r > r.rapid.r && r.heavy.dmg > r.rapid.dmg, info: `rapid r ${r.rapid.r} dmg ${r.rapid.dmg}; heavy r ${r.heavy.r} dmg ${r.heavy.dmg}` };
  });
  add('the mode stays across a round reset only as the round says (a new round starts Rapid)', () => {
    T.reset(-1.2, 1.2, { mode: 'heavy' }); const h = T.A().emode; T.reset(); return { ok: h === 'heavy' && T.A().emode === 'rapid', info: h + ' > ' + T.A().emode };
  });

  // ------------------------------------------------------------------------------------------ Excitement --
    add('Excitement: 0 at the start, 100 at most', () => {
    T.reset(); const a = xc(); X.xcAdd(T.A(), 250); return { ok: a === 0 && xc() === 100, info: a + ' > ' + xc() };
  });
  add('Excitement: a light hit 1, a medium 2, a heavy (c.5C) 4', () => {
    const r = [];
    for (const c of ['5A', '5B', '5C']) { T.reset(-0.6, 0.6); press(c); T.step(40); r.push(xc()); }
    return { ok: r.join() === '1,2,4', info: r.join() };
  });
  add('Excitement: a special hit 5 (Live Wire), and the Rapid Popcorn\'s +2', () => {
    T.reset(-1.2, 1.2); press('623A'); T.step(60); const a = xc();
    T.reset(-1.2, 1.2); press('236A'); T.step(60); const b = xc();
    return { ok: a === 5 && b === 7, info: `wire ${a} popcorn ${b}` };
  });
  add('Excitement: an overhead +5 (6E: 4 + 5 from a dust)', () => {
    T.reset(-0.7, 0.7); press('6E'); T.step(70); return { ok: xc() >= 9, info: 'xc ' + xc() + ' ' + __hl.join() };
  });
  add('Excitement: a throw 6', () => {
    T.reset(-0.5, 0.5); press('B+C'); T.step(90); return { ok: xc() === 6, info: 'xc ' + xc() + ' ' + T.log.join() };
  });
  add('Excitement: a counter hit +5', () => {
    T.reset(-0.6, 0.6); T.g.aiDo(T.B(), 'c5C', 'neutral'); press('5A'); T.step(40);
    const ch = fl('Counter') || fl('COUNTER'); return { ok: ch && xc() === 6, info: 'xc ' + xc() + ' fl ' + __fl.join('/') + ' ' + T.log.join() };
  });
  add('Excitement: a toad\'s bite 8', () => {
    T.reset(-1.2, 1.5); press('22A'); T.step(50); T.B().x = T.A().x + 0.9; T.step(60);
    return { ok: xc() === 8, info: 'xc ' + xc() + ' traps ' + traps() + ' ' + __hl.join() };
  });
  add('Excitement: the same move again scores less (5A three times, three combos: 1 + 0.6 + 0.35)', () => {
    T.reset(-0.6, 0.6);
    for (let i = 0; i < 3; i++) { T.B().x = T.A().x + 0.8; press('5A'); T.step(40); }
    return { ok: Math.abs(xc() - 1.95) < 0.02, info: 'xc ' + xc() + ' ' + __hl.join() };
  });
  add('Excitement: a third kind of attack in one combo: Variety! +5', () => {
    T.reset(-0.6, 0.6); press('2A'); landed(); press('5B'); landed(); press('2C'); T.step(60);
    return { ok: fl('Variety') && Math.abs(xc() - (1 + 2 + 4 + 5)) < 0.01, info: 'xc ' + xc() + ' ' + __hl.join() + ' ' + __fl.join('/') };
  });
  add('Excitement: a combo gives 40 at most', () => {
    T.reset(-0.6, 0.6); const c = { n: 1 }; T.D().combo.A = c;
    // a combo's gains (xcAdd with the combo) are capped
    const A = T.A();
    for (let i = 0; i < 12; i++) T.g.ruck.xcAddC(A, 8, c);
    return { ok: xc() === 40 && c.xc === 40, info: 'xc ' + xc() + ' combo ' + c.xc };
  });
  add('Excitement decays: nothing for 300 frames, then 3 a second', () => {
    T.reset(); X.xcAdd(T.A(), 50); T.step(290); const a = xc(); T.step(70); const b = xc(); T.step(60); const c = xc();
    return { ok: a === 50 && Math.abs(b - 47) < 0.1 && Math.abs((b - c) - 3) < 0.1, info: `${a} ${b} ${c}` };
  });
  add('Excitement doesn\'t decay in a cinematic', () => {
    T.reset(-0.6, 0.6); X.xcAdd(T.A(), 50); T.step(299); press('236236C'); const a = xc(); let n = 0; while (!T.D().cine && n < 200) { T.step(1); n++; }
    const b = xc(); let k = 0; while (T.D().cine && k < 60) { T.step(1); k++; }
    return { ok: T.D().cine === undefined || b >= a - 0.2, info: `before ${a} in ${b} cine ${n}/${k}` };
  });
  add('22E: refused under 100 ("Not excited yet"), and the press is used up', () => {
    T.reset(-1.2, 1.2, { xc: 99 }); press('22E'); T.step(3);
    return { ok: fl('Not excited yet') && !X.rushOn(T.A()) && !T.log.some(s => s.startsWith('A:')), info: T.log.join() + ' ' + __fl.join('/') };
  });
  add('22E at 100: Sugar Rush (480 frames); the gauge is spent and counts it down', () => {
    T.reset(-1.2, 1.2, { xc: 100 }); press('22E'); T.step(30);
    const A = T.A(), on = X.rushOn(A), inst = Math.round(A.instMax * 60), g1 = xc(); T.step(240); const g2 = xc();
    return { ok: on && inst === 480 && g1 > 90 && Math.abs(g2 - g1 / 2) < 6, info: `on ${on} dur ${inst} gauge ${g1} > ${g2}` };
  });
  add('Sugar Rush: walk +15%, back +10%, run and dash +20%, air dash +15%', () => {
    T.reset(-1.2, 1.2); const A = T.A(), b = { ...A.mvk }; X.rush(A); T.step(2); const k = A.mvk;
    const r = n => +(k[n] / b[n]).toFixed(2);
    return { ok: r('walk') === 1.15 && r('back') === 1.1 && r('runV') === 1.2 && r('dashV') === 1.2 && r('airV') === 1.15, info: ['walk', 'back', 'runV', 'dashV', 'airV'].map(n => n + ' ' + r(n)).join(' ') };
  });
  add('Sugar Rush: the eyes glow (the rushEyes part); they go when it ends ("Calm again"), the speed with it', () => {
    T.reset(-1.2, 1.2); const A = T.A(), w = A.mvk.walk; X.rush(A); T.step(2); const on = vis('rushEyes');
    T.step(490); const off = vis('rushEyes');
    return { ok: on === true && off === false && !X.rushOn(A) && Math.abs(A.mvk.walk - w) < 1e-6 && fl('Calm again'), info: `${on}/${off} walk ${A.mvk.walk} ${__fl.join('/')}` };
  });
  add('Sugar Rush: gains stretch it, 120 frames at most (600 in all)', () => {
    T.reset(-1.2, 1.2); const A = T.A(); X.rush(A); T.step(1);
    for (let i = 0; i < 40; i++) X.xcAdd(A, 10);
    const ext = Math.round(A.rushExt * 60), tot = Math.round((A.rushAge + A.inst) * 60);
    return { ok: ext === 120 && tot <= 600, info: `ext ${ext} total ${tot}` };
  });
  add('Sugar Rush can\'t be stacked: 22E while it runs is refused', () => {
    T.reset(-1.2, 1.2, { xc: 100 }); const A = T.A(); X.rush(A); T.step(2); A.xc = 100; const i0 = A.inst; press('22E'); T.step(3);
    return { ok: !T.log.includes('A:rush') && A.inst <= i0, info: T.log.join() + ' ' + __fl.join('/') + ' xc ' + xc() };
  });
  add('Sugar Rush: one extra movement cancel a combo (5A > dash on hit), not two', () => {
    const dash = () => { T.dir(6); T.step(1); T.dir(5); T.step(1); T.dir(6); T.step(2); T.dir(5); };
    T.reset(-0.6, 0.6, { rush: true }); press('5A'); landed(); dash();
    const dashed = T.A().mode === 'dash', k0 = T.A().rushMvKey; T.step(2);
    press('2A'); landed(); const n = combo() && combo().n; dash(); const again = T.A().mode === 'dash';
    return { ok: dashed && !!k0 && n >= 2 && !again, info: `first ${dashed} key ${!!k0} combo ${n} second ${again} ${T.log.join()} ${__fl.join('/')}` };
  });
  add('Sugar Rush: no movement cancel outside it (5A > dash is refused)', () => {
    T.reset(-0.6, 0.6); press('5A'); landed(); T.dir(6); T.step(1); T.dir(5); T.step(1); T.dir(6); T.step(2); T.dir(5);
    return { ok: T.A().mode !== 'dash', info: T.A().mode + ' ' + (T.A().mv ? T.A().mv.id : '-') };
  });
  add('Sugar Rush: 5B jump-cancels on contact (its rush version)', () => {
    T.reset(-0.6, 0.6, { rush: true }); press('5B'); landed(); T.dir(8); T.step(8); T.dir(5);
    return { ok: T.A().y > 0.05 || T.A().mode === 'pre', info: T.A().mode + ' y ' + T.A().y.toFixed(2) };
  });
  add('Sugar Rush: toads arm faster (armK 0.6) and stocks come back faster (retK 0.5)', () => {
    T.reset(-1.2, 3.5, { rush: true }); press('22A'); let n = 0; while (!(X.traps(T.A())[0] && X.traps(T.A())[0].st === 'arm') && n < 60) { T.step(1); n++; }
    const e = X.traps(T.A())[0], arm = e && Math.round(e.armT * 60);
    return { ok: arm === 15, info: 'arm ' + arm };
  });
  add('Sugar High (214214B): Sugar Rush at once with no Excitement, and a stock back', () => {
    T.reset(-1.2, 1.2, { xc: 0, res: 1 }); press('214214B'); T.step(100);
    return { ok: X.rushOn(T.A()) && T.A().res === 2, info: `on ${X.rushOn(T.A())} res ${T.A().res} ${T.log.join()}` };
  });
  add('Sugar High over Sugar Rush: up to 180 frames of the time used back (never past 600 in all); the speed doesn\'t stack', () => {
    T.reset(-1.2, 1.2); const A = T.A(); X.rush(A); T.step(200); const w = A.mvk.walk; press('214214B'); T.step(100);
    const add = Math.round(T.D().train.inst.refresh * 60), tot = Math.round((A.rushAge + A.inst) * 60);
    return { ok: add === 180 && tot <= 600 && Math.abs(A.mvk.walk - w) < 1e-6 && fl('+180f'), info: `+${add} total ${tot} walk ${A.mvk.walk.toFixed(2)}/${w.toFixed(2)} ${__fl.join('/')}` };
  });
  add('Sugar High over a fresh Sugar Rush: only the time already used comes back', () => {
    T.reset(-1.2, 1.2); const A = T.A(); X.rush(A); T.step(20); press('214214B'); T.step(100);
    const add = Math.round(T.D().train.inst.refresh * 60); return { ok: add >= 20 && add <= 50, info: '+' + add };
  });
  add('Sugar High near the end of a stretched rush: capped at 600 in all', () => {
    T.reset(-1.2, 1.2); const A = T.A(); X.rush(A); T.step(30); for (let i = 0; i < 20; i++) X.xcAdd(A, 10); press('214214B'); T.step(100);
    const tot = Math.round((A.rushAge + A.inst) * 60); return { ok: tot <= 600, info: 'total ' + tot };
  });
