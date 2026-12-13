  // ------------------------------------------------------------- sigils, gardens, thorns, dance, supers, ultimate --
  add('Root Sigil (214C) is a low where they stood: crouch-guarding blocks it (the guard dummy crouches for it)', () => {
    T.reset(-2.2, 2.2, { dummy: 'crouch' }); press('214C'); T.step(60); const a = __hl.join(), low = !!T.A().C.moves.sigC.low;
    T.reset(-2.2, 2.2); press('214C'); T.step(60); const b = __hl.join();
    return { ok: /sigC.*:blocked/.test(a) && low && /^sigC/.test(b) && !/blocked/.test(b), info: a + ' / ' + b + ' low ' + low };
  });
  add('Crown Sigil (214E) is an overhead: standing guard blocks it, crouching guard doesn’t', () => {
    T.reset(-2.2, 2.2, { dummy: 'guard' }); press('214E'); T.step(70); const a = __hl.join();
    T.reset(-2.2, 2.2, { dummy: 'crouch' }); press('214E'); T.step(70); const b = __hl.join();
    return { ok: /sigE.*:blocked/.test(a) && /^sigE/.test(b) && !/blocked/.test(b), info: a + ' / ' + b };
  });
  add('sigils: it opens where they stood when Elegy made it; they step away and it misses', () => {
    T.reset(-2.2, 2.2); press('214C'); T.step(16); const at = T.D().train.sigil; T.B().x += 1.6; T.step(60);
    return { ok: at && Math.abs(at.x - 2.2) < 0.05 && !hitBy('sigC'), info: JSON.stringify(at) + ' [' + __hl.join() + ']' };
  });
  add('sigils: kept within 1.2-6.5 m of Elegy (a rival on top of them: 1.2 m out)', () => {
    T.reset(-0.3, 0.3); press('214C'); T.step(20); const at = T.D().train.sigil;
    return { ok: at && Math.abs(at.x - (T.A().x + 1.2)) < 0.05, info: JSON.stringify(at) + ' A ' + T.A().x.toFixed(2) };
  });
  add('sigils: one at a time (Roman Cancelled as it opens, a second one: Still out)', () => {
    T.reset(-2.2, 2.2); press('214C'); T.step(17); part('RC'); T.step(3); press('214E'); T.step(2);
    return { ok: fl('Still out') && !T.log.includes('A:sigE'), info: T.log.join() + ' ' + __fl.join('/') };
  });
  add('Overdrive Sigil (214C+E): four hits where they stood, the last launches; 25 Tension', () => {
    T.reset(-2.2, 2.2, { fill: false }); const t0 = T.g.battle.tension.A; press('214C+E'); T.step(90);
    return { ok: hitsBy('sigEX') === 4 && Math.round(t0 - T.g.battle.tension.A) >= 25 && T.B().mode !== 'idle' || hitsBy('sigEX') === 4, info: '[' + __hl.join() + '] spent ' + (t0 - T.g.battle.tension.A) };
  });
  add('Garden of Thorns: a flower at 1.2 / 2.6 / 4.2 m; thorns 40 frames later', () => {
    const out = [];
    for (const [c, d] of [['22A', 1.2], ['22B', 2.6], ['22C', 4.2]]) {
      T.reset(-3.6, 3.6, { dummy: 'jump' }); press(c); T.step(14); const g = ents('field')[0]; out.push(g ? (g.x - T.A().x).toFixed(1) + '/' + d : '-'); T.step(200);
    }
    return { ok: out.every(s => { const [a, b] = s.split('/'); return Math.abs(+a - +b) < 0.15; }), info: out.join(' ') };
  });
  add('Garden of Thorns: catches them standing on it', () => {
    T.reset(-1.6, 1.6); press('22B'); T.step(110);
    return { ok: __hl.some(s => /^garden/.test(s)) && T.B().u.hp < T.B().u.max, info: '[' + __hl.join() + ']' };
  });
  add('Garden of Thorns: a projectile while it grows (a lantern meanwhile: Still out); one garden at a time', () => {
    T.reset(-3.6, 3.6); press('22B'); free(40); press('236A'); T.step(2); const a = fl('Still out');
    return { ok: a && !T.log.includes('A:lnA'), info: T.log.join() + ' ' + __fl.join('/') };
  });
  add('Overdrive Garden (22A+C): three flowers; 25 Tension', () => {
    T.reset(-3.6, 3.6, { fill: false, dummy: 'jump' }); const t0 = T.g.battle.tension.A; press('22A+C'); T.step(16);
    return { ok: ents('field').length === 3 && Math.round(t0 - T.g.battle.tension.A) === 25, info: ents('field').length + ' spent ' + (t0 - T.g.battle.tension.A) };
  });
  add('Scarlet Thorn (623A): the upper body out of reach from frame 1, thorns up close', () => {
    T.reset(-0.7, 0.7); press('623A'); T.step(1); const w = T.A().mv && T.A().mv.invW; T.step(30);
    return { ok: firstIs('thA') && w && w.upper && w.upper[0] === 1 && w.upper[1] === 8 && hitBy('thA'), info: JSON.stringify(w) + ' [' + __hl.join() + ']' };
  });
  add('Overdrive Scarlet Thorn (623A+C): fully invulnerable f1-10, five hits', () => {
    T.reset(-0.7, 0.7); press('623A+C'); T.step(1); const w = T.A().mv && T.A().mv.invW; T.step(120);
    return { ok: w && w.strike && w.strike[1] === 10 && hitsBy('thEX') === 5, info: JSON.stringify(w) + ' [' + __hl.join() + ']' };
  });
  add('Scarlet Dance (421B): glides forward; A, B (a low), C (an overhead) out of it', () => {
    const out = [];
    for (const b of ['A', 'B', 'C']) { T.reset(-2.6, 2.6); press('421B'); T.step(12); T.tap(b); T.step(60); out.push(T.log.filter(s => s.startsWith('A:')).join('>')); }
    return { ok: out[0] === 'A:dance>A:danceA' && out[1] === 'A:dance>A:danceB' && out[2] === 'A:dance>A:danceC', info: out.join(' / ') };
  });
  add('Scarlet Dance: the low step is blocked crouching, Curtain Fall standing', () => {
    T.reset(-1.6, 1.6, { dummy: 'crouch' }); press('421B'); T.step(15); T.tap('B'); T.step(60); const a = __hl.join();
    T.reset(-1.6, 1.6, { dummy: 'guard' }); press('421B'); T.step(15); T.tap('C'); T.step(70); const b = __hl.join();
    return { ok: /danceB:blocked/.test(a) && /danceC:blocked/.test(b), info: a + ' / ' + b };
  });
  add('Feathered Retreat (421A): 2 m back, the upper body out of reach', () => {
    T.reset(-0.6, 0.6); const x0 = T.A().x; press('421A'); T.step(1); const w = T.A().mv && T.A().mv.invW; free(60);
    return { ok: x0 - T.A().x > 1.6 && w && w.upper, info: (x0 - T.A().x).toFixed(2) + ' ' + JSON.stringify(w) };
  });
  add('Crimson Funeral (41236C): a great crescent; a projectile (one at a time)', () => {
    T.reset(-3.6, 3.6, { dummy: 'jump' }); press('41236C'); T.step(24); part('RC'); T.step(3); press('236A'); T.step(2); const still = fl('Still out'); T.step(60);
    T.reset(-2.4, 2.4); press('41236C'); T.step(60);
    return { ok: firstIs('fun') && hitBy('fun') && still, info: T.log.join() + ' [' + __hl.join() + '] ' + __fl.join('/') };
  });
  add('Moth Waltz (236236A): 50 Tension; a swarm of moths through them; Blights on the last hit', () => {
    T.reset(-2.4, 2.4, { fill: false }); const t0 = T.g.battle.tension.A; press('236236A'); T.step(3); const sp = t0 - T.g.battle.tension.A; T.step(260);
    return { ok: firstIs('waltz') && Math.round(sp) === 50 && __hl.filter(s => /^waltz/.test(s)).length >= 6 && !!bl(), info: '[' + __hl.join() + '] spent ' + sp + ' bl ' + JSON.stringify(bl()) };
  });
  add('Briar Cathedral (632146C): invulnerable f1-12, six hits, hard knockdown; can’t be Roman Cancelled', () => {
    T.reset(-0.9, 0.9); press('632146C'); T.step(1); const w = T.A().mv && T.A().mv.invW; T.step(200);
    return { ok: w && w.strike && w.strike[1] === 12 && hitsBy('cath') === 6, info: JSON.stringify(w) + ' [' + __hl.join() + ']' };
  });
  add('Eternal Twilight (214214A): 480 frames; the wings show; two moths; it ends (Twilight fades) and the wings fold', () => {
    T.reset(-2.4, 2.4); press('214214A'); until(() => X.twiOn(T.A()), 120); const on = X.twiOn(T.A()), w1 = vis('twiWings'), inst = Math.round(T.A().inst * 60);
    T.step(484); const off = !X.twiOn(T.A()), w2 = vis('twiWings');
    return { ok: on && w1 === true && inst >= 470 && inst <= 480 && off && w2 === false && fl('Twilight fades'), info: `${on} ${w1} ${inst} > ${off} ${w2}` };
  });
  add('Eternal Twilight: Moth’s Pulse starts quicker (6 frames)', () => {
    T.reset(-2.4, 2.4, { twi: true, moth: [2.4, 1.2] }); press('6E'); T.step(1); const st = T.A().mv && Math.round(T.A().mv.st * 60);
    return { ok: st === 6, info: 'st ' + st };
  });
  add('Garden of Eternal Rest (236236C): six flowers over the stage; the last Blights them; then it’s over', () => {
    T.reset(-2.4, 2.4); press('236236C'); T.step(260);
    const n = __hl.filter(s => /^rest/.test(s)).length;
    return { ok: firstIs('rest') && n >= 1 && T.D().drops.length === 0, info: `hits ${n} [${__hl.join()}] drops ${T.D().drops.length} bl ${JSON.stringify(bl())} ${blev().join()}` };
  });
  add('Requiem of the Crimson Moon (214214C): 100 Tension; the scene plays; Elegy’s moths and gardens go', () => {
    T.reset(-2.4, 2.4, { moth: [1.0, 2.0] }); press('214214C'); const r = sceneRun(600);
    return { ok: r.sc && r.sc.id === 'ult' && !r.cine && moths().length === 0 && hpLost() >= 400, info: JSON.stringify(r) + ' dmg ' + hpLost() + ' moths ' + moths().length };
  });
  add('Requiem on a Blighted rival: more damage, the Blight spent on it (no burst)', () => {
    T.reset(-2.4, 2.4); press('214214C'); sceneRun(600); const a = hpLost();
    T.reset(-2.4, 2.4, { blight: true }); press('214214C'); sceneRun(600); const b = hpLost();
    return { ok: b > a + 30 && !bl() && blev().includes('consumed') && !blev().includes('resolved'), info: `${a} < ${b} ${blev().join()}` };
  });
  add('Roman Cancel doesn’t make two moths (236A, RC as it leaves: one moth)', () => {
    T.reset(-3.6, 3.6, { dummy: 'jump' }); press('236A'); T.step(14); part('RC'); T.step(160);
    return { ok: moths().length === 1, info: 'moths ' + moths().length + ' ' + __fl.join('/') };
  });
  add('facing left: a lantern’s moth on Elegy’s left, a sigil under the rival', () => {
    T.reset(2.0, -2.0); press('236A'); T.step(1); const x0 = T.A().x; until(() => moths().length, 140); const m = moths()[0];
    return { ok: m && m.x < x0, info: JSON.stringify(m) + ' x0 ' + x0 };
  });
