  // ---- the HUD (spec 41): the energy mode's tag, the Excitement gauge (Sugar Rush's time while it runs), the toad
  // stocks as pink pips (hollow while a toad is out); the training readout; the CPU playing her. (The HUD is drawn on
  // real frames: each check sets the state, then waits two frames.)
  await p.evaluate(() => { window.frames2 = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); window.q = s => document.querySelector(s); });
  add('HUD: the energy mode’s tag reads Rapid, then Heavy after a Remix (4E)', async () => {
    T.reset(-1, 1); await frames2();
    const md = q('#spA .rs.md'), a = [md.textContent, md.dataset.m];
    press('4E'); T.step(30); await frames2();
    const b = [md.textContent, md.dataset.m];
    return { ok: a[0] === 'Rapid' && a[1] === 'rapid' && b[0] === 'Heavy' && b[1] === 'heavy', info: JSON.stringify({ a, b }) };
  });
  add('HUD: the Excitement gauge fills; full at 100 (22E open); Sugar Rush names it and shows its time', async () => {
    T.reset(-1, 1); const A = T.A(); A.xc = 40; await frames2();
    const x = q('#spA .rs.xc'), w = parseFloat(x.querySelector('i').style.width), n0 = x.querySelector('span').textContent, f0 = x.classList.contains('full');
    A.xc = 100; await frames2(); const f1 = x.classList.contains('full');
    T.reset(-1, 1, { rush: true }); await frames2();
    const on = x.classList.contains('on'), n1 = x.querySelector('span').textContent, w1 = parseFloat(x.querySelector('i').style.width);
    return { ok: Math.abs(w - 40) < 1 && n0 === 'Excitement' && !f0 && f1 && on && n1 === 'Sugar Rush' && w1 > 0, info: JSON.stringify({ w, n0, f0, f1, on, n1, w1 }) };
  });
  add('HUD: three pink toad pips; a toad on the stage leaves its pip hollow', async () => {
    T.reset(-3, 3); await frames2();
    const ps = () => [...document.querySelectorAll('#spA .rs.pips b i')], cls = () => ps().map(x => (x.classList.contains('on') ? 'on' : x.classList.contains('out') ? 'out' : x.classList.contains('next') ? 'next' : '-')).join(',');
    const a = cls(), pink = q('#spA .rs.pips').classList.contains('pink');
    press('22A'); T.step(40); await frames2(); const b = cls();
    return { ok: ps().length === 3 && pink && a === 'on,on,on' && b === 'on,on,out', info: `${a} → ${b} pink ${pink}` };
  });
  add('Training: her readout (the mode, Excitement, the stocks, the toads out, the rival slowed)', async () => {
    T.reset(-3, 3); press('22A'); T.step(20); await frames2();
    const t1 = q('#trn').textContent;
    T.reset(-0.8, 0.8); press('623C'); T.step(40); await frames2();
    const t2 = q('#trn').textContent;
    T.reset(-1, 1, { rush: true }); T.step(2); await frames2();
    const t3 = q('#trn').textContent;
    const need = [[t1, 'Rapid mode'], [t1, 'Excitement '], [t1, 'Toads 2/3'], [t1, 'Out: '], [t2, 'Rival slowed 15%'], [t3, 'Sugar Rush '], [t3, 'Movement cancel ready']];
    const miss = need.filter(([t, x]) => !t.includes(x)).map(x => x[1]);
    return { ok: !miss.length, info: miss.length ? 'missing ' + miss.join(' | ') + ' in ' + t1.slice(0, 300) + ' / ' + t2.slice(0, 200) : t1.slice(0, 240) };
  });
  // the CPU playing her (Hard, her own tactic 'keep'): the toads, Popcorn, Piñata, a Remix now and then, Sugar Rush at a
  // full gauge
  await p.evaluate(() => {
    window.cpuRun = (n, xa, xb, each, done, tac = 'keep') => {
      const D = T.D(), A = T.A(), seen = new Set(); T.reset(xa, xb);
      const keep = A.ctrl; A.ctrl = 'cpu'; A.tac = tac;   // (her style is 'zone': keep away, or set up) A.lv = T.g.CPU.hard; A.ai.t = 0.1;
      let errs = 0, err = '';
      for (let i = 0; i < n; i++) {
        for (const s of D.slots.A || []) s.cd = 99;
        if (each) each(A, T.B());
        try { T.step(1); } catch (e) { errs++; err = e.message; break; }
        if (A.mv) seen.add(A.mv.id);
        if (T.B().u.hp < T.B().u.max * 0.3) T.B().u.hp = T.B().u.max;
        if (done && !A.mv && done(seen)) break;
      }
      A.ctrl = keep; for (const s of D.slots.A || []) s.cd = 0; T.reset(-0.6, 0.6);
      return { errs, err, seen };
    };
  });
  add('CPU Ruckus: toads, Popcorn, a Piñata and a Remix, no errors', () => {
    const want = [/^toad[ABC]$/, /^pop[ABC]$|^cast/, /^pin[ABC]$/, /^remix$/];
    const all = seen => want.every(re => [...seen].some(x => re.test(x)));
    const { errs, err, seen } = cpuRun(60 * 80, -2.5, 2.5, null, all);
    return { ok: !errs && all(seen), info: [...seen].join(',') + (err ? ' ERR ' + err : '') };
  });
  add('CPU Ruckus: Sugar Rush (22E) once the gauge is full and they’re close', () => {
    // (on a knockdown or within 2.8 m: the pressing tactic, which stays close to a dummy that never comes in)
    const { errs, err, seen } = cpuRun(60 * 30, -1.5, 1.5, A => { if (!T.g.ruck.rushOn(A)) A.xc = 100; }, s => s.has('rush'), 'rush');
    return { ok: !errs && seen.has('rush'), info: [...seen].join(',') + (err ? ' ERR ' + err : '') };
  });
