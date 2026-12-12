  // ---- the CPU playing him (Hard): it fights with his kit, it opens Jade Wings when it has the Tension and fights
  // with the Wings' moves, and it sits or Overclocks to get the Dash Charge back. The assist is kept on cooldown
  // (an assist's chase is an async scene that waits on real frames, which this synchronous loop never gives it)
  await p.evaluate(() => {
    // the CPU for n frames from (xa, xb); each(): run every frame (keeps the Tension, the rival's health)
    window.cpuRun = (n, xa, xb, each) => {
      const D = T.D(), A = T.A(), seen = new Set(); T.reset(xa, xb);
      const keep = A.ctrl; A.ctrl = 'cpu'; A.tac = 'rush'; A.lv = T.g.CPU.hard; A.ai.t = 0.1;
      let errs = 0;
      for (let i = 0; i < n; i++) {
        for (const s of D.slots.A || []) s.cd = 99;
        if (each) each(A);
        try { T.step(1); } catch (e) { errs++; break; }
        if (A.mv) seen.add(A.mv.id);
        if (T.B().u.hp < T.B().u.max * 0.3) T.B().u.hp = T.B().u.max;
      }
      A.ctrl = keep; for (const s of D.slots.A || []) s.cd = 0; T.reset(-0.6, 0.6);
      return { errs, seen };
    };
  });
  add('CPU Halcyon: Streaks and his specials, no errors', () => {
    const { errs, seen } = cpuRun(60 * 40, -2, 2);
    const st = [...seen].filter(x => /^(j?[Ss]treak[ABC]|j?[Pp]hantom)$/.test(x)), sp = [...seen].filter(x => /^(darts|fan|lance|jDarts|jFan|jLance|crescent|updraft|storm|wheel|execution|stars)/.test(x));
    return { ok: !errs && st.length >= 2 && sp.length >= 2, info: [...seen].join(',') };
  });
  add('CPU Halcyon: opens Jade Wings with full Tension and fights with its moves', () => {
    // (it may spend the Wings at once on The Last Plunge as a combo's ender: that counts as using them)
    const { errs, seen } = cpuRun(60 * 40, -2.5, 2.5, A => { if (!A.form) T.g.battle.tension.A = 100; });
    const w = [...seen].filter(x => /^w/.test(x) && x !== 'wings' && x !== 'wallRebound');
    return { ok: !errs && seen.has('wings') && (w.length >= 2 || seen.has('lastPlunge')), info: [...seen].join(',') };
  });
  add('CPU Halcyon: with the Dash Charge spent, it sits or Overclocks', () => {
    // (Training refills Tension: off here, so the Wings stay out of reach and the charge stays spent)
    const fill = T.g.settings.tensionFill; T.g.settings.tensionFill = false;
    let r; try { r = cpuRun(60 * 40, -3, 3, A => { T.g.settings.tensionFill = false; A.res = 0; A.resT = 0; T.g.battle.tension.A = 30; }); } finally { T.g.settings.tensionFill = fill; }
    const { errs, seen } = r;
    return { ok: !errs && (seen.has('meditate') || seen.has('overclock')), info: [...seen].join(',') };
  });
