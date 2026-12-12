  // ---- the CPU playing him (Hard): his abilities, Quench Guard into Retaliation against strikes, the stance against
  // shots, Overclock when his abilities are cooling down, Will and Heaven's Anvil with full Tension. The assist is kept on
  // cooldown (an assist's chase is an async scene that waits on real frames, which this synchronous loop never gives it)
  await p.evaluate(() => {
    window.cpuRun = (n, xa, xb, each, done) => {
      const D = T.D(), A = T.A(), seen = new Set(); T.reset(xa, xb);
      const keep = A.ctrl; A.ctrl = 'cpu'; A.tac = 'rush'; A.lv = T.g.CPU.hard; A.ai.t = 0.1;
      let errs = 0;
      for (let i = 0; i < n; i++) {
        for (const s of D.slots.A || []) s.cd = 99;
        if (each) each(A, T.B());
        try { T.step(1); } catch (e) { errs++; break; }
        if (A.mv) seen.add(A.mv.id);
        if (T.B().u.hp < T.B().u.max * 0.3) T.B().u.hp = T.B().u.max;
        if (done && !A.mv && done(seen)) break;   // (stop once it has shown what the check wants)
      }
      A.ctrl = keep; for (const s of D.slots.A || []) s.cd = 0; if (A.met) T.g.forge.meteorClear(A); T.reset(-0.6, 0.6);
      return { errs, seen };
    };
  });
  add('CPU Crucible: Forge Drive, Anvil Fall, Bellows Rise and the stocks, no errors', () => {
    // (the CPU rolls its choices: up to 80 s, ended as soon as all four have come up)
    const want = [/^rp[ABC]/, /^j?[sS]lam/, /^up[ABC]$/, /^(burst|volley|jBurst)$/];
    const all = seen => want.every(re => [...seen].some(x => re.test(x)));
    const { errs, seen } = cpuRun(60 * 80, -2, 2, null, all);
    return { ok: !errs && all(seen), info: [...seen].join(',') };
  });
  add('CPU Crucible: Quench Guard against a slow strike, then Retaliation', () => {
    // (the rival throws its 20-frame overhead whenever it's free and close)
    // (up to two minutes, stopping once both have come out: the CPU follows an absorb only some of the time)
    const { errs, seen } = cpuRun(60 * 120, -1.2, 1.2, (A, B) => { if (!B.mv && B.mode === 'idle' && Math.abs(B.x - A.x) < 1.8) T.g.aiDo(B, '6B', 'neutral'); }, s => s.has('pb') && s.has('retal'));
    return { ok: !errs && seen.has('pb') && seen.has('retal'), info: [...seen].join(',') };
  });
  add('CPU Crucible: Quench Guard against shots on their way', () => {
    const { errs, seen } = cpuRun(60 * 30, -3.4, 3.4, (A, B) => { if (!B.mv && B.mode === 'idle' && !T.D().projs.some(q => q.F === B)) T.g.aiDo(B, 'shotA', 'neutral'); A.x = Math.min(A.x, B.x - 2.6); });
    return { ok: !errs && seen.has('pb'), info: [...seen].join(',') };
  });
  add('CPU Crucible: Overclock when his abilities are cooling down and his stocks are low', () => {
    const fill = T.g.settings.tensionFill; T.g.settings.tensionFill = false;
    let r; try { r = cpuRun(60 * 30, -3.4, 3.4, A => { T.g.settings.tensionFill = false; A.res = 0; A.resT = 0; T.g.battle.tension.A = 30; for (const k of ['rp', 'slam', 'up']) if (!(A.cd[k] > 1)) A.cd[k] = 2.5; if (!A.mv) A.x = Math.min(A.x, T.B().x - 3); }); } finally { T.g.settings.tensionFill = fill; }
    return { ok: !r.errs && r.seen.has('overclock'), info: [...r.seen].join(',') };
  });
  add('CPU Crucible: Unbreakable Will or Heaven’s Anvil with full Tension and room', () => {
    const { errs, seen } = cpuRun(60 * 40, -3.4, 3.4, (A, B) => { if (!A.form && !A.met) T.g.battle.tension.A = 100; if (!A.mv && !A.form) A.x = Math.min(A.x, B.x - 3.6); });
    return { ok: !errs && (seen.has('will') || seen.has('anvil')), info: [...seen].join(',') };
  });
