  // ---------------------------------------------------------------------------------- moths, owl, passage --
  // (spec sections 14, 20-23: a lantern leaves a moth where it ends; one moth, two in the install; replaced, expiring,
  // recalled; the owl to the moth or straight; Moth Passage to the moth or a feint)
  add('moths: a Night Lantern that hits nothing leaves a moth where its travel ends (236A level, 4.5 m)', () => {
    T.reset(-3.2, 3.2, { dummy: 'jump' }); T.B().x = 3.4; press('236A'); T.step(1); const x0 = T.A().x; until(() => moths().length, 120);
    const m = moths()[0];
    return { ok: !!m && Math.abs(m.x - (x0 + 4.5)) < 0.5 && m.y > 0.9 && m.y < 1.6, info: JSON.stringify(m) + ' from ' + x0.toFixed(2) };
  });
  add('moths: 236B rises, 236C rises steeply: each moth higher', () => {
    const ys = [];
    for (const c of ['236A', '236B', '236C']) { T.reset(-3.8, 3.8, { dummy: 'jump' }); press(c); until(() => moths().length, 140); ys.push(moths()[0] ? moths()[0].y : -1); T.step(30); }
    return { ok: ys[0] < ys[1] && ys[1] < ys[2], info: ys.join(' < ') };
  });
  add('moths: a held lantern (Lantern II at 20f) travels farther', () => {
    T.reset(-3.8, 3.8, { dummy: 'jump' }); press('236A'); until(() => moths().length, 140); const a = moths()[0].x - T.A().x; T.step(40);
    T.reset(-3.8, 3.8, { dummy: 'jump' }); T.motion('236', null, 2); T.down('A'); T.step(40); T.up('A'); until(() => moths().length, 160); const b = moths()[0] ? moths()[0].x - T.A().x : -1;
    return { ok: b > a + 0.5, info: a.toFixed(2) + ' < ' + b.toFixed(2) + ' ' + __fl.join('/') };
  });
  add('moths: a lantern that hits leaves its moth where it hit', () => {
    T.reset(-1.8, 1.8); press('236A'); until(() => moths().length, 120); const m = moths()[0];
    return { ok: hitBy('lnA') && !!m && Math.abs(m.x - T.B().x) < 1.0, info: JSON.stringify(m) + ' B ' + T.B().x.toFixed(2) + ' [' + __hl.join() + ']' };
  });
  add('moths: one at a time; a new lantern’s moth replaces the old one', () => {
    T.reset(-3.8, 3.8, { moth: [1.5, 1.0] }); const a = moths()[0].x; press('236A'); until(() => moths().length && moths()[0].x !== a, 140);
    return { ok: moths().length === 1 && moths()[0].x !== a, info: JSON.stringify(moths()) };
  });
  add('moths: two in Eternal Twilight; a third replaces the oldest', () => {
    T.reset(-3.8, 3.8, { twi: true, moths: [[1.5, 1.0], [2.5, 1.4]] }); const a = moths().map(m => m.x);
    X.add(T.A(), T.A().x + 3.5, 1.2); const b = moths().map(m => m.x);
    return { ok: a.length === 2 && b.length === 2 && !b.includes(a[0]) && b.includes(a[1]), info: a.join() + ' > ' + b.join() };
  });
  add('moths: a moth lasts 420 frames; an Overdrive one 600; in Eternal Twilight half again', () => {
    T.reset(-3.8, 3.8, { moth: [1.5, 1.0] }); const a = moths()[0].left;
    T.reset(-3.8, 3.8, { moth: [1.5, 1.0, { ex: true }] }); const b = moths()[0].left;
    T.reset(-3.8, 3.8, { twi: true, moth: [1.5, 1.0] }); const c = moths()[0].left;
    return { ok: Math.abs(a - 420) <= 2 && Math.abs(b - 600) <= 2 && Math.abs(c - 630) <= 2, info: [a, b, c].join(' / ') };
  });
  add('moths: it expires when its time is up (not before)', () => {
    T.reset(-3.8, 3.8, { moth: [1.5, 1.0] }); T.step(410); const mid = moths().length; T.step(20);
    return { ok: mid === 1 && moths().length === 0, info: mid + ' > ' + moths().length };
  });
  add('moths: Moth Recall (4E) brings them home', () => {
    T.reset(-3.8, 3.8, { twi: true, moths: [[1.5, 1.0], [2.5, 1.4]] }); press('4E'); T.step(30);
    return { ok: moths().length === 0 && firstIs('recall'), info: moths().length + ' ' + T.log.join() };
  });
  add('moths: never hit and are never hit (the rival’s 5A through one does nothing to it)', () => {
    T.reset(-0.6, 0.6, { moth: [1.2, 1.2] }); T.g.aiDo(T.B(), '5A', 'neutral'); T.step(40);
    return { ok: moths().length === 1 && T.B().u.hp === T.B().u.max, info: JSON.stringify(moths()) + ' hpB ' + T.B().u.hp };
  });
  add('moths: not projectiles (a lantern can go with a moth out)', () => {
    T.reset(-3.8, 3.8, { moth: [1.5, 1.0] }); press('236A'); T.step(2);
    return { ok: firstIs('lnA') && !fl('Still out'), info: T.log.join() + ' ' + __fl.join('/') };
  });
  add('Silent Wing: with a moth, the owl flies to it and uses it up', () => {
    T.reset(-3.8, 3.8, { moth: [2.0, 2.4] }); const m = moths()[0]; press('214A'); until(() => T.D().train.owl, 60);
    const o = T.D().train.owl, busy = moths()[0] && moths()[0].busy; until(() => !moths().length, 120);
    return { ok: o && o.to === 'moth' && Math.abs(o.tx - m.x) < 0.01 && busy && moths().length === 0, info: JSON.stringify(o) + ' busy ' + busy };
  });
  add('Silent Wing: no moth, the owl flies straight ahead', () => {
    T.reset(-3.8, 3.8); press('214A'); until(() => T.D().train.owl, 60); const o = T.D().train.owl;
    return { ok: o && o.to === 'straight' && Math.abs(o.ty - o.ty) < 1e-9 && o.tx > T.A().x + 5, info: JSON.stringify(o) };
  });
  add('Silent Wing: held (214[A]) it flies straight even with a moth, and the moth stays', () => {
    T.reset(-3.8, 3.8, { moth: [2.0, 2.4] }); T.motion('214', null, 2); T.down('A'); T.step(14); T.up('A'); until(() => T.D().train.owl, 60); const o = T.D().train.owl; T.step(60);
    return { ok: o && o.to === 'straight' && moths().length === 1, info: JSON.stringify(o) + ' moths ' + moths().length };
  });
  add('Silent Wing (Overdrive): two owls, straight then to the moth; 25 Tension', () => {
    T.reset(-3.8, 3.8, { moth: [2.0, 2.4], fill: false }); const t0 = T.g.battle.tension.A; press('214A+C'); T.step(8); const spent = t0 - T.g.battle.tension.A; until(() => ents('owl').length === 2, 40);
    const n = ents('owl').length; until(() => !moths().length, 120);
    return { ok: firstIs('owlEX') && n === 2 && Math.round(spent) === 25 && moths().length === 0, info: `owls ${n} spent ${spent} moths ${moths().length}` };
  });
  add('Silent Wing: the owl is a projectile (a second press while it flies: Still out)', () => {
    T.reset(-3.8, 3.8); press('214A'); T.step(40); press('214A'); T.step(2);
    return { ok: fl('Still out') && T.log.filter(s => s === 'A:owlA').length === 1, info: T.log.join() + ' ' + __fl.join('/') };
  });
  add('Moth Passage: to the moth (Elegy ends up there; the moth is used up); hidden and untouchable meanwhile', () => {
    T.reset(-3.8, 3.8, { moth: [2.5, 1.2] }); const m = moths()[0]; press('214B'); until(() => T.A().teleHide, 30);
    const hid = T.A().teleHide && !T.A().u.g.visible && T.A().inv > 0; free(80);
    return { ok: hid && Math.abs(T.A().x - m.x) < 0.05 && moths().length === 0 && T.A().u.g.visible && T.D().train.tele.to === 'moth', info: `hid ${hid} x ${T.A().x.toFixed(2)} moth ${m.x}` };
  });
  add('Moth Passage: no moth, a feint: Elegy stays where they were', () => {
    T.reset(-1.8, 1.8); const x0 = T.A().x; press('214B'); free(80);
    return { ok: Math.abs(T.A().x - x0) < 0.2 && T.D().train.tele.to === 'feint', info: T.A().x.toFixed(2) + ' ' + JSON.stringify(T.D().train.tele) };
  });
  add('Moth Passage: held (214[B]) is False Passage: a feint, the moth kept, a shorter recovery', () => {
    T.reset(-3.8, 3.8, { moth: [2.5, 1.2] }); const x0 = T.A().x; T.motion('214', null, 2); T.down('B'); T.step(14); T.up('B'); const k = free(90);
    return { ok: Math.abs(T.A().x - x0) < 0.2 && moths().length === 1 && T.D().train.tele.to === 'feint', info: `x ${T.A().x.toFixed(2)} moths ${moths().length} ${k}f ${__fl.join('/')}` };
  });
  add('Moth Passage: to a high moth puts Elegy in the air, with no jumps or air dashes left', () => {
    T.reset(-3.8, 3.8, { moth: [2.5, 2.8] }); press('214B'); until(() => T.D().train.tele, 30); T.step(12);
    const A = T.A();
    return { ok: A.y > 1 && A.jumps === 0 && A.adash === 0 && T.D().train.tele.to === 'moth', info: `y ${A.y.toFixed(2)} jumps ${A.jumps} adash ${A.adash}` };
  });
  add('Moth Passage: one teleport a jump (a second j.214B in the same jump does nothing)', () => {
    T.reset(-3.8, 3.8); press('j.214B'); free(40); const n1 = T.log.filter(s => s === 'A:jPass').length;
    press('214B'); T.step(4); const n2 = T.log.filter(s => s === 'A:jPass').length;
    return { ok: n1 === 1 && n2 === 1, info: T.log.join() + ' y ' + T.A().y.toFixed(2) };
  });
  add('Moth Passage: an owl’s moth can’t be stepped to (a feint instead)', () => {
    T.reset(-3.8, 3.8, { moth: [2.0, 2.4] }); press('214A'); until(() => moths()[0] && moths()[0].busy, 40); const x0 = T.A().x; free(60); press('214B'); free(80);
    return { ok: T.D().train.tele.to === 'feint' && Math.abs(T.A().x - x0) < 0.3, info: JSON.stringify(T.D().train.tele) };
  });
  add('Moth Passage (Overdrive): 25 Tension, untouchable from the start', () => {
    T.reset(-3.8, 3.8, { moth: [2.5, 1.2], fill: false }); const t0 = T.g.battle.tension.A; press('214B+E'); T.step(2); const iw = T.A().mv && T.A().mv.invW, inv = !!(iw && iw.strike && iw.strike[0] <= 1 && iw.strike[1] >= 13); T.step(6);
    return { ok: firstIs('passEX') && Math.round(t0 - T.g.battle.tension.A) === 25 && inv, info: T.log.join() + ' spent ' + (t0 - T.g.battle.tension.A) + ' inv ' + inv };
  });
  add('Moth Passage in Eternal Twilight: forward after the button picks the farther moth', () => {
    T.reset(-3.8, 3.8, { twi: true, moths: [[1.2, 1.2], [3.6, 1.2]] }); const far = moths()[1].x;
    T.motion('214', 'B', 2); T.dir(6); T.step(6); T.dir(5); free(80);
    return { ok: Math.abs(T.A().x - far) < 0.1, info: `x ${T.A().x.toFixed(2)} far ${far} sel ${T.D().train.tele && T.D().train.tele.sel}` };
  });
  add('Midnight Bloom (22E) uses the moth up; Moth’s Pulse (6E) only costs it time, and waits 90 frames', () => {
    T.reset(-3.8, 3.8, { moth: [2.5, 1.2] }); const l0 = moths()[0].left; press('6E'); T.step(20); const l1 = moths()[0] ? moths()[0].left : -1;
    free(40); press('6E'); T.step(2); const again = T.log.filter(s => s === 'A:pulse').length;
    T.reset(-3.8, 3.8, { moth: [2.5, 1.2] }); press('22E'); T.step(30);
    return { ok: l0 - l1 >= 100 && again === 1 && moths().length === 0, info: `life ${l0}>${l1} pulses ${again} after bloom ${moths().length}` };
  });
