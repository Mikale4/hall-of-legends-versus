  // ------------------------------------------------------------------------------------------------ the Blight --
  // (spec section 13 and the validation list: applied, refreshed, triggered, consumed, expired, resolved as separate
  // events; one burst a status; the burst a mid, scheduled by the trigger's class, part of the combo)
  add('Blight: Silent Wing’s owl puts it on them on hit (applied; 360 frames)', () => {
    T.reset(-1.6, 1.6); press('214A'); until(() => bl(), 120); const b = bl();
    return { ok: !!b && /^owl/.test(b.by) && b.t >= 350 && blev().join() === 'applied' && fl('Blighted'), info: JSON.stringify(b) + ' ' + blev().join() };
  });
  add('Blight: the owl puts it on them on a conventional block too', () => {
    T.reset(-1.6, 1.6, { dummy: 'guard' }); press('214A'); until(() => bl(), 120);
    return { ok: !!bl() && __hl.some(s => /^owl.*:blocked/.test(s)), info: JSON.stringify(bl()) + ' [' + __hl.join() + ']' };
  });
  add('Blight: it runs out after 360 frames (expired), not before', () => {
    T.reset(-1.6, 1.6, { blight: true }); T.step(350); const mid = !!bl(); T.step(15);
    return { ok: mid && !bl() && blev().join() === 'applied,expired' && fl('Blight faded'), info: mid + ' ' + blev().join() };
  });
  add('Blight: put on again it is refreshed (the same status, its time back), never two', () => {
    T.reset(-1.6, 1.6, { blight: true }); T.step(200); const id = bl().id, t0 = bl().t;
    X.apply(T.A(), T.B()); const b = bl();
    return { ok: b.id === id && b.t >= 355 && t0 < 170 && blev().join() === 'applied,refreshed', info: `${t0} > ${b.t} ${blev().join()}` };
  });
  add('Blight: Elegy’s next hit consumes it (triggered, consumed) and the burst resolves on the frame its class gives (A: 8)', () => {
    T.reset(-0.6, 0.6, { blight: true }); press('5A'); until(() => blev().includes('resolved'), 60);
    const L = T.D().train.blLog, tr = L.find(e => e.ev === 'triggered'), rs = L.find(e => e.ev === 'resolved');
    const gap = tr && rs ? Math.round((rs.t - tr.t) * 60) : -1;
    return { ok: blev().join() === 'applied,triggered,consumed,resolved' && gap === 8 && rs.r === 'hit' && !bl(), info: blev().join() + ' gap ' + gap + ' ' + (rs && rs.r) };
  });
  add('Blight: the burst’s delay by class (B 10, C 12, a special 10)', () => {
    const out = [];
    for (const [c, x, want] of [['5B', 0.6, 10], ['5C', 1.0, 12], ['623A', 0.6, 10]]) {
      T.reset(-x, x, { blight: true }); press(c); until(() => blev().includes('resolved'), 70);
      const L = T.D().train.blLog, tr = L.find(e => e.ev === 'triggered'), rs = L.find(e => e.ev === 'resolved');
      out.push(c + ':' + (tr && rs ? Math.round((rs.t - tr.t) * 60) : '-') + '/' + want);
      T.step(80);
    }
    return { ok: out.every(s => { const [, g, w] = /:(.*)\/(.*)/.exec(s); return g === w; }), info: out.join(' ') };
  });
  add('Blight: a multi-hit move sets off one burst (j.E, four hits)', () => {
    T.reset(-0.5, 0.5, { blight: true }); press('j.E'); T.step(90);
    return { ok: blev().filter(e => e === 'resolved').length === 1 && hitsBy('jE') >= 2, info: blev().join() + ' [' + __hl.join() + ']' };
  });
  add('Blight: one burst a status: two quick hits consume it once', () => {
    T.reset(-0.6, 0.6, { blight: true }); route(['5A', '5B'], [-0.6, 0.6], { blight: true });
    return { ok: blev().filter(e => e === 'triggered').length === 1 && hitsBy('blBurst') === 1, info: blev().join() + ' [' + __hl.join() + ']' };
  });
  add('Blight: the burst never triggers itself, and leaves no Blight behind', () => {
    T.reset(-0.6, 0.6, { blight: true }); press('5A'); T.step(60);
    return { ok: !bl() && blev().filter(e => e === 'resolved').length === 1 && !blev().includes('refreshed'), info: blev().join() };
  });
  add('Blight: a whiff doesn’t consume it', () => {
    T.reset(-2.6, 2.6, { blight: true }); press('5A'); T.step(40);
    return { ok: !!bl() && blev().join() === 'applied', info: blev().join() };
  });
  add('Blight: a throw doesn’t consume it', () => {
    T.reset(-0.45, 0.45, { blight: true }); press('B+C'); T.step(90);
    return { ok: !!bl() && fl('Throw') && !blev().includes('triggered'), info: blev().join() + ' [' + __hl.join() + ']' };
  });
  add('Blight: a blocked hit consumes it; the burst is blocked too (a mid)', () => {
    T.reset(-0.6, 0.6, { blight: true, dummy: 'guard' }); press('5A'); T.step(60);
    const rs = T.D().train.blLog.find(e => e.ev === 'resolved');
    return { ok: !!rs && rs.r === 'blocked' && !bl(), info: blev().join() + ' ' + (rs && rs.r) };
  });
  add('Blight: crouch-guarding doesn’t make the burst a low hit (it is a mid: blocked crouching or standing)', () => {
    T.reset(-0.6, 0.6, { blight: true, dummy: 'crouch' }); press('2A'); T.step(60);
    const rs = T.D().train.blLog.find(e => e.ev === 'resolved');
    return { ok: !!rs && rs.r === 'blocked', info: blev().join() + ' ' + (rs && rs.r) };
  });
  add('Blight: the burst is part of the combo (a hit of it: the count, and so the scaling, goes on)', () => {
    T.reset(-0.6, 0.6, { blight: true }); press('5A'); T.step(40);
    const i = __hl.findIndex(s => s.startsWith('blBurst')), n = i >= 0 ? +(__hl[i].split('#')[1] || 0) : 0, n0 = +(__hl[0].split('#')[1] || 0);
    const c = combo();
    return { ok: i > 0 && n === n0 + 1 && oneCombo() && c && c.n === 2, info: __hl.join('>') + ' scale ' + (c && c.scale) };
  });
  add('Blight: the applying move doesn’t trigger it (an owl on a Blighted rival refreshes, no burst)', () => {
    T.reset(-1.6, 1.6, { blight: true }); T.step(100); press('214A'); until(() => blev().includes('refreshed'), 120); T.step(20);
    return { ok: blev().join() === 'applied,refreshed' && !hitBy('blBurst'), info: blev().join() };
  });
  add('Blight: an owl that is shielded puts none on them', () => {
    T.reset(-1.6, 1.6); press('214A'); T.step(18); T.g.aiDo(T.B(), 'shield', 'neutral'); T.step(90);
    const shielded = fl('Shield') || __hl.some(s => /shield/.test(s));
    return { ok: !bl() || !shielded, info: 'blight ' + JSON.stringify(bl()) + ' shielded ' + shielded + ' [' + __hl.join() + '] ' + __fl.join('/') };
  });
  add('Blight: on hit, the burst opens a jump or dash cancel (Blight jump / dash)', () => {
    T.reset(-0.6, 0.6, { blight: true }); press('5B'); until(() => blev().includes('resolved'), 40); T.step(1);
    const ok1 = T.D().simT - T.A().blDash < 0.2; until(() => T.g.hitstop <= 0, 30); T.dir(9); T.step(8); T.dir(5);
    const jumped = T.A().y > 0.02 || ['air', 'pre'].includes(T.A().mode);
    return { ok: ok1 && jumped && fl('Blight jump'), info: 'blDash ' + ok1 + ' jumped ' + jumped + ' ' + T.A().mode + ' ' + __fl.join('/') };
  });
  add('Blight: the status shows on them (a ring and a mark) and goes with it', () => {
    T.reset(-1.6, 1.6, { blight: true }); T.step(2); const u = T.B().u, on = !!(u.blVis && u.blVis.visible);
    T.step(370); const off = !(u.blVis && u.blVis.visible);
    return { ok: on && off, info: on + ' ' + off };
  });
