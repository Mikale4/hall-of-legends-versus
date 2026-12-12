  await p.evaluate(() => {
    window.press = (seq, keep) => { const m = /^(jl?\.)?(\d*)(\[?)([A-E](?:\+[A-E])?)\]?$/.exec(seq); if (m[1]) { T.dir(8); T.step(m[1] === 'jl.' ? 5 : 10); T.dir(5); T.step(2); } const d = m[2] === '22' ? '252' : m[2] === '222' ? '25252' : m[2], b = m[4]; if (keep) { if (d) T.motion(d, null, 2); for (const x of b.split('+')) T.down(x); T.step(3); T.dir(5); return; } if (d.length > 1) T.motion(d, b, 2); else { if (d) { T.dir(+d); T.step(1); } for (const x of b.split('+')) T.down(x); T.step(3); for (const x of b.split('+')) T.up(x); } T.dir(5); };
    // a scene that played: its id, the body classes it left behind
    window.sceneRun = (n = 600) => { let sc = null, mono = false, dim = false; for (let i = 0; i < n; i++) { T.step(1); const m = T.A().mv; if (m && m.sc) sc = { id: m.id }; const c = document.body.classList; if (c.contains('mono')) mono = true; if (c.contains('housedim')) dim = true; if (sc && !T.A().mv) break; } T.step(20); return { sc, mono, dim, cls: ['mono', 'monosoft', 'housedim', 'gcflash', 'cine'].filter(c => document.body.classList.contains(c)).join(',') }; };
    // the Spotlight by E: a press held n frames and let go (dir: the stick while it goes in); E.st the state
    window.E = {
      A: () => T.A().aim, st: () => T.A().aim.st,
      tap(n = 4, dir = 5) { T.dir(dir); T.step(1); T.down('E'); T.step(n); T.up('E'); T.dir(5); },
      hold(dir = 5) { T.dir(dir); T.step(1); T.down('E'); T.step(2); T.dir(5); }, let() { T.up('E'); },
      // wait until the Spotlight has settled to i (or n frames), then let go
      settle(i = 0.12, n = 150) { let k = 0; while (T.A().aim.i > i && k < n) { T.step(1); k++; } return k; },
      // wait for the impacts of this press to land (or n frames)
      // (a press still in hand counts: its impact has not been asked for yet)
      land(n = 60) { let k = 0, seen = false; while (k < n) { const A = T.A().aim, busy = T.g.aim.imps().length || A.req || A.ps.some(P => !P.done); if (busy) seen = true; else if (seen) break; T.step(1); k++; } T.step(2); return k; },
      fired: () => T.A().aim.fired,
    };
    // an impact in the air: where, how big, whose
    window.imps = () => T.g.aim.imps().map(ip => ({ x: +ip.x.toFixed(2), y: +ip.y.toFixed(2), r: ip.r, id: ip.m.id, live: ip.live }));
  });
  // ---- the supers' scenes: Thunderous Applause and The Perfect Punchline catch them where they stand
  add('Thunderous Applause: from across the stage, the scene, about 30% in all, the cues back', () => {
    T.reset(-3.2, 2.6, { res: 1 }); press('236236C'); const r = sceneRun(); const hp = hpLost();
    return { ok: T.log[0] === 'A:applause' && r.sc && r.sc.id === 'applause' && r.dim && hp >= 280 && hp <= 350 && T.A().res === 6 && !r.cls, info: T.log.join() + ' ' + JSON.stringify(r) + ' hp-' + hp + ' cues ' + T.A().res };
  });
  add('Thunderous Applause blocked: no scene, no cues back', () => {
    T.reset(-3.2, 2.6, { res: 1, dummy: 'guard' }); press('236236C'); const r = sceneRun(200);
    return { ok: T.log[0] === 'A:applause' && !r.sc && T.A().res === 1 && __fl.includes('Block'), info: JSON.stringify(r) + ' ' + __fl.join('|') + ' cues ' + T.A().res };
  });
  add('Thunderous Applause does not restore Composure', () => {
    T.reset(-3.2, 2.6, { res: 2 }); T.A().aim.comp = 40; press('236236C'); sceneRun();
    // Composure recovers at its own rate over the scene (spec section 11), but nothing tops it up to full
    return { ok: T.A().aim.comp < 95 && T.A().res === 6, info: 'comp ' + T.A().aim.comp.toFixed(1) + ' cues ' + T.A().res };
  });
  add('The Perfect Punchline: the world goes grey, he walks over, about 45% in all, cues and Composure back, the understudy and the mark gone', () => {
    T.reset(-3.4, 2.4, { res: 0 }); press('214B'); T.step(40); press('22B'); T.step(30); T.A().aim.comp = 20;
    const had = T.g.aim.decoys().length, mk = !!T.A().aim.mark, x0 = T.A().x;
    T.g.battle.tension.A = 100; press('236236E'); const r = sceneRun(700); const hp = hpLost();
    return { ok: T.log.includes('A:punchline') && r.sc && r.sc.id === 'punchline' && r.mono && hp >= 420 && hp <= 520 && T.A().res === 6 && T.A().aim.comp >= 99 && had === 1 && mk && !T.g.aim.decoys().length && !T.A().aim.mark && Math.abs(T.A().x - x0) > 2 && !r.cls,
      info: T.log.join() + ' ' + JSON.stringify(r) + ' hp-' + hp + ' cues ' + T.A().res + ' comp ' + T.A().aim.comp + ' decoy ' + had + ' mark ' + mk + ' moved ' + (T.A().x - x0).toFixed(2) };
  });
  add('The Perfect Punchline needs full Tension', () => { T.reset(-3.2, 2.6, { ten: 99, fill: false }); press('236236E'); T.step(40); return { ok: !T.log.includes('A:punchline'), info: T.log.join() + ' ' + __fl.join('|') }; });
  add('The Perfect Punchline blocked: only the first impact, no scene', () => {
    T.reset(-3.2, 2.6, { dummy: 'guard', res: 2 }); press('236236E'); const r = sceneRun(220);
    return { ok: T.log.includes('A:punchline') && !r.sc && T.A().res === 2, info: JSON.stringify(r) + ' ' + __fl.join('|') };
  });
