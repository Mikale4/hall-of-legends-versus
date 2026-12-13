  // ---- the HUD: the Essence bar (violet, bright and full at 100, Spring Tide's time in silver), the Analysis segments (the
  // copy named in gold once full), the recoverable band on the health bar (its fade, Reconstruction mending it), the margin
  // notes (and their setting); the move list's Replication table; the training readout; the CPU playing Palimpsest.
  // (The HUD is drawn on real frames: each check sets the state, then waits two frames.)
  await p.evaluate(() => {
    window.frames2 = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    window.q = s => document.querySelector(s);
  });
  add('HUD: the Essence bar reads Essence 25 (a quarter); full at 100 (bright); Spring Tide names it and drains in silver', async () => {
    T.reset(-1.5, 1.5); await frames2();
    const rs = q('#spA .rs.ess'), sp = () => rs.querySelector('span').textContent, w = () => parseFloat(rs.querySelector('i').style.width);
    const a = sp(), wa = w(), fa = rs.classList.contains('full');
    T.A().res = 100; T.step(1); await frames2(); const b = sp(), wb = w(), fb = rs.classList.contains('full');
    T.reset(-1.5, 1.5, { tide: true }); T.step(2); await frames2(); const c = sp(), wc = w(), tc = rs.classList.contains('tide');
    T.step(120); await frames2(); const wd = w();
    T.reset(-1.5, 1.5); await frames2(); const after = rs.classList.contains('tide');
    return { ok: !!rs && a === 'Essence 25' && Math.abs(wa - 25) < 1 && !fa && b === 'Essence 100' && wb > 99 && fb && c === 'Spring Tide' && tc && wc > 95 && wd < wc && !after,
      info: [a, wa, fa, b, wb, fb, c, wc, tc, wd, after].join(' · ') };
  });
  add('HUD: the Analysis segments light one by one; full, the rival’s copy is named under them (gold)', async () => {
    T.reset(-1.5, 1.5); await frames2();
    const an = q('#spA .rs.ana'), lit = () => [...an.querySelectorAll('em')].filter(e => e.classList.contains('on')).length;
    const n0 = lit(); X.ana(T.A(), 1); T.step(1); await frames2(); const n1 = lit();
    X.ana(T.A(), 1); T.step(1); await frames2(); const n2 = lit(), f2 = an.classList.contains('full');
    X.ana(T.A(), 1); T.step(1); await frames2(); const n3 = lit(), f3 = an.classList.contains('full'), nm = an.querySelector('s').textContent;
    const want = T.A().C.moves[X.repId(T.A(), false)].name;
    T.reset(-1.5, 1.5); await frames2(); const n4 = lit(), nm4 = an.querySelector('s').textContent;
    return { ok: an.querySelectorAll('em').length === 3 && n0 === 0 && n1 === 1 && n2 === 2 && !f2 && n3 === 3 && f3 && nm === want && n4 === 0 && nm4 === '',
      info: [n0, n1, n2, f2, n3, f3, nm, want, n4].join(' · ') };
  });
  add('HUD: the recoverable band shows after a hit, holds, then shrinks as it fades; Reconstruction mends it (glowing)', async () => {
    T.reset(-0.7, 0.7, { ess: 100 }); T.g.aiDo(T.B(), 'f5C', 'neutral'); T.step(30); await frames2();
    const rc = q('#duel .dp.ally .dh .rec'), w = () => parseFloat(rc.style.width) || 0;
    const w0 = w(), r0 = rec(); T.step(120); await frames2(); const w1 = w();
    T.step(150); await frames2(); const w2 = w();
    T.reset(-1.6, 1.6, { ess: 100 }); T.A().u.hp = 900; T.A().u.rec = 60; T.A().u.recT = 0; T.step(1); await frames2(); const w3 = w();
    press('63214E'); until(() => T.A().mv && T.A().mv.type === 'recon' && T.A().mv.phase === 'ac', 60); T.step(20); await frames2();
    const mend = rc.classList.contains('mend'), w4 = w(); free(200); await frames2(); const w5 = w(), mend2 = rc.classList.contains('mend');
    return { ok: !!rc && r0 > 0 && w0 > 0 && Math.abs(w1 - w0) < 0.2 && w2 < w0 && Math.abs(w3 - 6) < 0.5 && mend && w4 < w3 && w5 < 0.2 && !mend2,
      info: `after the hit ${w0}% (${r0}) · at 2 s ${w1}% · faded ${w2}% · 60 of 1000: ${w3}% · mending ${mend} ${w4}% · done ${w5}% ${mend2}` };
  });
  add('HUD: a margin note under the bar names an absorption, then goes; with Margin notes off there is none', async () => {
    T.reset(-1.8, 1.8); await frames2();
    const mg = q('#duel .dp.ally .mg'), e0 = mg.textContent;
    bShot(); T.step(14); press('214A'); until(() => tr('assim'), 90); T.step(2); await frames2();
    const t1 = mg.textContent, on1 = mg.classList.contains('on');
    // (the note's time is the game clock: 2.6 s of it)
    T.step(170); await frames2(); const t2 = mg.textContent;
    T.g.settings.marg = false; T.reset(-1.8, 1.8); await frames2();
    bShot(); T.step(14); press('214A'); until(() => tr('assim'), 90); T.step(2); await frames2();
    const t3 = mg.textContent, logged = (tr('marg') || []).length; T.g.settings.marg = true; T.step(60);
    return { ok: e0 === '' && /^§ /.test(t1) && on1 && t2 === '' && t3 === '' && logged > 0, info: `"${e0}" → "${t1}" (${on1}) → "${t2}"; off: "${t3}", still in the readout's log ${logged}` };
  });
  add('Move list: the Replication table lists a copy for every roster fighter and anyone else, each with its frames', async () => {
    T.g.togglePause(); await frames2();
    q('[data-p="moves"]').click(); await frames2();
    const h = [...document.querySelectorAll('#moves h4')].find(e => /^Replication/.test(e.textContent));
    const rows = h ? [...h.nextElementSibling.querySelectorAll('tr')] : [];
    const who = rows.map(r => r.querySelector('kbd').textContent), fds = rows.map(r => r.querySelector('.fd').textContent), fd = fds.every(t => /^\d+f\b/.test(t));
    const roster = Object.values(T.g.units).filter(u => u.d && u.d.replica !== undefined).map(u => u.d.name);
    const miss = roster.filter(n => !who.includes(n));
    // (closed the way the screen closes: the list, then the pause)
    q('#moves .mx').click(); T.g.togglePause(false); await frames2();
    return { ok: !!h && who.includes('Anyone else') && rows.length >= 11 && !miss.length && fd, info: `${rows.length} rows: ${who.join(', ')}${miss.length ? ' · MISSING ' + miss.join(', ') : ''}${fd ? '' : ' · frames: ' + fds.join(' / ')}` };
  });
  add('Training: their readout (the form, Essence and its combo share, transform cancels, Analysis, the Ward, recoverable health, the familiar, the Tide; events)', async () => {
    T.reset(-1.8, 1.8); await frames2();
    const t0 = q('#trn').textContent;
    bShot(); T.step(14); press('214A'); until(() => tr('assim'), 90); T.step(2); await frames2(); const t1 = q('#trn').textContent;
    T.reset(-2.5, 2.5, { ess: 60 }); press('214E'); free(); press('41236E'); T.step(20); await frames2(); const t2 = q('#trn').textContent;
    T.reset(-0.6, 0.6, { ess: 60 }); press('5B'); landed(); press('22E'); T.step(6); await frames2(); const t3 = q('#trn').textContent;
    T.reset(-1.5, 1.5, { tide: true }); T.step(2); await frames2(); const t4 = q('#trn').textContent;
    T.reset(-1.5, 1.5, { ana: 3 }); T.step(2); await frames2(); const t5 = q('#trn').textContent;
    const need = [[t0, 'Humanoid'], [t0, 'Essence 25/100'], [t0, 'from hits this combo 0/30'], [t0, 'Transform cancels 2/2'], [t0, 'Analysis 0/3'], [t0, 'Recoverable 0'],
      [t0, 'Reconstruction 2/2'], [t0, 'No familiar or copy'], [t0, 'Spring Tide: Essence 100'], [t1, 'Absorbed'], [t1, 'Analysis 1'], [t2, 'Ward 1 hit'], [t2, 'Liquid Familiar: '],
      [t3, 'Primordial'], [t3, 'Transform cancel 1'], [t4, 'Spring Tide '], [t5, 'ready']];
    const miss = need.filter(([t, x]) => !t.includes(x)).map(x => x[1]);
    T.reset(-0.6, 0.6);
    return { ok: !miss.length, info: miss.length ? 'missing ' + miss.join(' | ') + ' in ' + [t0, t1, t2, t3, t4, t5].map(t => t.slice(0, 220)).join(' / ') : t0.slice(0, 300) };
  });
  // the CPU playing Palimpsest (Hard): its elements, the familiar, a change of form; Spring Tide at 100 Essence
  await p.evaluate(() => {
    window.cpuRun = (n, xa, xb, each, done, tac = 'keep') => {
      const D = T.D(), A = T.A(), seen = new Set(); T.reset(xa, xb);
      const keep = A.ctrl; A.ctrl = 'cpu'; A.tac = tac; A.lv = T.g.CPU.hard; A.ai.t = 0.1;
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
  add('CPU Palimpsest: an element (water, fire or lightning), the familiar, a change of form, no errors', () => {
    const want = [/^(tidal|inferno|lightning)/, /^fam$/, /^xform$/];
    const all = seen => want.every(re => [...seen].some(x => re.test(x)));
    const noTen = () => { T.g.settings.tensionFill = false; T.g.battle.tension.A = 0; };
    const r1 = cpuRun(60 * 120, -2.8, 2.8, noTen, all);
    const r2 = all(r1.seen) ? { seen: new Set(), errs: 0 } : cpuRun(60 * 90, -1.2, 1.2, noTen, all, 'rush');
    const seen = new Set([...r1.seen, ...r2.seen]), errs = r1.errs + r2.errs, err = r1.err || r2.err;
    T.g.settings.tensionFill = true;
    return { ok: !errs && all(seen), info: [...r1.seen].join(',') + ' / rush: ' + [...r2.seen].join(',') + (err ? ' ERR ' + err : '') };
  });
  add('CPU Palimpsest: Spring Tide (4A+E) at 100 Essence, close in or with them down', () => {
    const { errs, err, seen } = cpuRun(60 * 60, -1.5, 1.5, A => { if (!(A.form && A.inst > 0)) A.res = 100; }, s => s.has('tide'));
    return { ok: !errs && seen.has('tide'), info: [...seen].join(',') + (err ? ' ERR ' + err : '') };
  });
  add('CPU Palimpsest: the copy once the Analysis is full', () => {
    const { errs, err, seen } = cpuRun(60 * 60, -1.2, 1.2, A => { A.ana = 3; A.res = Math.max(A.res, 60); }, s => [...s].some(x => T.A().C.moves[x] && T.A().C.moves[x].repOf));
    const got = [...seen].filter(x => T.A().C.moves[x] && T.A().C.moves[x].repOf);
    return { ok: !errs && got.length > 0, info: got.join(',') + ' of ' + [...seen].join(',') + (err ? ' ERR ' + err : '') };
  });
