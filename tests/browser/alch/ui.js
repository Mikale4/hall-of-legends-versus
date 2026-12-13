  // ---- the HUD: her Homunculus row (a diamond in the homunculus's colour with a ring for its life, its state by name, "+n"
  // with more than one out), the Boiling Point bar and the TT / QED lamps, the portrait glowing in Boiling Point, the health
  // bar filling back as she heals; the training readout; the CPU playing Cinnabar; a knockout by a finisher of hers.
  // (The HUD is drawn on real frames: each check sets the state, then waits two frames.)
  await p.evaluate(() => {
    window.frames2 = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    window.q = s => document.querySelector(s);
    // her health: training refills it to a quarter while this is on, so her healing has room to show
    window.lowHp2 = on => { T.g.settings.trainHp = on ? 'low' : 'full'; };
  });
  add('HUD: the Homunculus row reads None; a call names its state (Forming, Waiting, then striking) with its colour and a life ring', async () => {
    T.reset(-1.5, 1.5); await frames2();
    const row = q('#spA .rs.cnp'), em = row && row.querySelector('em'), ps = row && row.querySelector('.ps');
    const a = ps && ps.textContent, k0 = em && em.dataset.k;
    press('214B'); until(() => T.D().ents.some(e => e.F === T.A() && e.k === 'rubedo'), 30); T.step(2); await frames2();
    const b = ps.textContent, kind = em.dataset.k;
    until(() => { const e = T.D().ents.find(e => e.F === T.A() && e.k === 'rubedo'); return e && e.st === 'wait'; }, 30); T.step(2); await frames2();
    const c = ps.textContent, ring = parseFloat(em.style.getPropertyValue('--k'));
    until(() => { const e = T.D().ents.find(e => e.F === T.A() && e.k === 'rubedo'); return e && e.st !== 'wait'; }, 90); await frames2();
    const d = ps.textContent;
    T.step(120); await frames2(); const e = ps.textContent;
    return { ok: !!row && a === 'None' && !k0 && b === 'Forming' && kind === 'rubedo' && c === 'Waiting' && ring > 50 && /Advancing|Attacking/.test(d) && e === 'None', info: [a, k0, b, kind, c, ring, d, e].join(' → ') };
  });
  add('HUD: Magnum Opus has more than one out: the row adds "+n"', async () => {
    T.reset(-1.5, 1.5); press('236236A'); until(() => T.D().ents.filter(e => e.F === T.A() && e.path === 'phantom' && e.st !== 'pend' && !e.gone).length >= 2, 120); T.step(1); await frames2();
    const t = q('#spA .rs.cnp .ps').textContent; T.step(200);
    return { ok: /\+\d/.test(t), info: t };
  });
  add('HUD: Boiling Point lights its bar under the row (draining), the TT and QED lamps and the portrait; all off after', async () => {
    T.reset(-1.5, 1.5); await frames2();
    const row = q('#spA .rs.cnp'), u = row.querySelector('u'), lm = k => row.querySelector(`s[data-k="${k}"]`), dp = q('#duel .dp.ally');
    const off = !row.classList.contains('boil') && !lm('tt').classList.contains('ok') && !lm('qed').classList.contains('ok') && !dp.classList.contains('boil');
    T.reset(-1.5, 1.5, { boil: true }); T.step(2); await frames2();
    const w1 = parseFloat(u.firstChild.style.width), on = row.classList.contains('boil') && lm('tt').classList.contains('ok') && lm('qed').classList.contains('ok') && dp.classList.contains('boil');
    T.step(120); await frames2(); const w2 = parseFloat(u.firstChild.style.width);
    T.reset(-1.5, 1.5); await frames2(); const after = row.classList.contains('boil') || dp.classList.contains('boil');
    return { ok: off && on && w1 > 90 && w2 < w1 && !after, info: JSON.stringify({ off, on, w1, w2, after }) };
  });
  add('HUD: a Perfect Shield in Boiling Point makes the QED lamp hot (Q.E.D. open)', async () => {
    T.reset(-0.85, 0.85, { boil: true }); const B = T.B(); T.g.aiDo(B, 'f5C', 'neutral');
    until(() => B.mv && Math.round(B.mv.t * 60) >= Math.round(B.mv.st * 60) - 2, 30); T.down('D'); T.step(2); T.up('D');
    until(() => T.A().pShOk > 0, 20); await frames2();
    const hot = q('#spA .rs.cnp s[data-k="qed"]').classList.contains('hot'), ok = T.A().pShOk > 0;
    T.step(60); T.reset(-0.6, 0.6);
    return { ok: ok && hot, info: `open ${ok}, lamp hot ${hot} ` + __fl.join('|') };
  });
  add('HUD: her health bar fills back smoothly as Transfusion heals her (the heal glow while it does)', async () => {
    lowHp2(true); T.reset(-0.7, 0.7); T.step(90); await frames2(); const A = T.A(), hp0 = A.u.hp, t0 = T.D().simT;
    press('632146C'); until(() => ((T.D().train.heal || {}).t || 0) > t0, 400); T.step(1); await frames2();
    const dh = q('#duel .dp.ally .dh'), glow = !!dh && dh.classList.contains('heal'), shown = A.hpShow;
    for (let k = 0; k < 90; k++) { T.step(1); if (k % 20 === 0) await frames2(); }
    await frames2(); const done = !dh.classList.contains('heal');
    lowHp2(false); T.reset(-0.6, 0.6);
    return { ok: A.u.hp > hp0 && glow && done, info: `hp ${hp0} → ${A.u.hp}; shown ${shown && shown.toFixed ? shown.toFixed(0) : shown}; glow ${glow}, done ${done}` };
  });
  add('Training: her readout (each homunculus with its state, place, timers, body and persistence; OTG and relaunch; air actions; the command dash; healing left; Boiling Point; Q.E.D.; cancels; events)', async () => {
    T.reset(-1.5, 1.5); await frames2();
    const t0 = q('#trn').textContent;
    press('214C'); T.step(20); await frames2();
    const t1 = q('#trn').textContent;
    T.step(20); await frames2(); const t1b = q('#trn').textContent;
    T.reset(-0.6, 0.6); press('2E'); until(() => T.B().mode === 'down', 60); ready(); T.motion('2', null, 2); T.down('C'); T.step(16); T.up('C'); T.dir(5); T.step(2); await frames2();
    const t2 = q('#trn').textContent;
    T.reset(-1.5, 1.5, { boil: true }); T.step(2); await frames2();
    const t3 = q('#trn').textContent;
    T.reset(-2.5, 2.5); T.dir(6); T.step(1); T.dir(5); T.step(1); T.dir(6); T.step(6); await frames2();
    const t4 = q('#trn').textContent; T.dir(5); T.step(20);
    T.reset(-0.6, 0.6); press('5B'); T.step(8); await frames2();
    const t5 = q('#trn').textContent;
    const need = [[t0, 'No homunculus'], [t0, 'OTG 0/3'], [t0, 'relaunch ready'], [t0, 'Air: 1 jump, 1 dash'], [t0, 'Healing left'], [t0, 'Boiling Point: ready'], [t0, 'Q.E.D.: in Boiling Point'],
      [t1, 'Nigredo: '], [t1, 'at +0.7 m'], [t1, 'body in'], [t1b, 'body: solid'], [t1b, 'stays if she is hit'], [t2, 'Relaunch ('], [t2, 'used'], [t3, 'Boiling Point '], [t3, 'Q.E.D.: after a Perfect Shield'],
      [t4, 'Command dash: '], [t5, 'Predatory Knee: cancel into']];
    const miss = need.filter(([t, x]) => !t.includes(x)).map(x => x[1]);
    return { ok: !miss.length, info: miss.length ? 'missing ' + miss.join(' | ') + ' in ' + [t0, t1, t1b, t2, t3, t4, t5].map(t => t.slice(0, 200)).join(' / ') : t1b.slice(0, 260) };
  });
  // the CPU playing Cinnabar (Hard): calls (near and afar), Catalyst or Dissolve once one is out, Solve or the Lance, Boiling
  // Point at full Tension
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
  add('CPU Cinnabar: a homunculus near and one from afar, Catalyst or Dissolve, Solve or the Lance, no errors', () => {
    const want = [/^hc[ABC]$/, /^hf[ABC]$/, /^cat$|^dis$/, /^sl[ABC]$|^ln[ABC]$/];
    const all = seen => want.every(re => [...seen].some(x => re.test(x)));
    // (at her own range, 'keep', she calls and commands; up close, 'rush', she combos into Solve and the Lance)
    const noTen = () => { T.g.settings.tensionFill = false; T.g.battle.tension.A = 0; };
    const r1 = cpuRun(60 * 150, -2.5, 2.5, noTen, seen => want.slice(0, 3).every(re => [...seen].some(x => re.test(x))));
    const r2 = cpuRun(60 * 90, -1.2, 1.2, noTen, seen => [...seen].some(x => want[3].test(x)), 'rush');
    const seen = new Set([...r1.seen, ...r2.seen]), errs = r1.errs + r2.errs, err = r1.err || r2.err;
    return { ok: !errs && all(seen), info: [...r1.seen].join(',') + ' / rush: ' + [...r2.seen].join(',') + (err ? ' ERR ' + err : '') };
  });
  add('CPU Cinnabar: Boiling Point (22D) at full Tension, close in or with them down', () => {
    const { errs, err, seen } = cpuRun(60 * 60, -1.5, 1.5, A => { if (!A.form) T.g.battle.tension.A = 100; }, s => s.has('boil'));
    return { ok: !errs && seen.has('boil'), info: [...seen].join(',') + (err ? ' ERR ' + err : '') };
  });
  add('Victory: a knockout by Transfusion is her finisher (its own victory: sated)', () => {
    // (training never knocks anyone out: off for the grab, then the round's ending undone and the rival back up)
    T.reset(-0.7, 0.7); const B = T.B(), D = T.D(); B.u.hp = 5; T.g.battle.training = false;
    press('632146C'); let n = 0; while (B.u.alive && n < 400) { T.step(1); n++; }
    const f = D.finisher, ko = !B.u.alive;
    T.g.battle.training = true; D.finisher = null; D.ending = null; D.endT = 0; B.u.alive = true; B.u.hp = B.u.max; T.step(80); T.reset(-0.6, 0.6);
    return { ok: ko && !!f && f.id === 'tf' && f.side === 'A', info: JSON.stringify(f) + ' KO ' + ko };
  });
