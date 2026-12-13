  // ---- the HUD: Elegy's moth pips (one, two in Eternal Twilight; a ring for the life left, gold from an Overdrive lantern,
  // dim while an owl has it), the Twilight bar under them, and the Blight chip by the rival's name (a ring for the time
  // left, the seconds, popping in when applied, flashing out with its burst); the training readout; the CPU playing Elegy.
  // (The HUD is drawn on real frames: each check sets the state, then waits two frames.)
  await p.evaluate(() => { window.frames2 = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); window.q = s => document.querySelector(s); });
  add('HUD: one moth pip (the second off outside Eternal Twilight); a lantern lights it, its life as a ring; Overdrive gold', async () => {
    T.reset(-1.5, 1.5); await frames2();
    const pips = () => [...document.querySelectorAll('#spA .rs.elm em')], cls = () => pips().map(x => (x.classList.contains('off') ? 'off' : x.classList.contains('ex') ? 'ex' : x.classList.contains('on') ? 'on' : '-')).join(',');
    const a = cls();
    press('236A'); T.step(60); await frames2(); const b = cls(), k = pips()[0].style.getPropertyValue('--k');
    T.reset(-1.5, 1.5, { moth: [2, 1.2, { ex: true }] }); await frames2(); const c = cls();
    return { ok: pips().length === 2 && a === '-,off' && b === 'on,off' && parseFloat(k) > 50 && c === 'ex,off', info: `${a} → ${b} (ring ${k}) → OD ${c}` };
  });
  add('HUD: Eternal Twilight opens the second pip and shows its time under them', async () => {
    T.reset(-1.5, 1.5, { twi: true }); await frames2();
    const em = q('#spA .rs.elm'), u = em.querySelector('u'), off = [...em.querySelectorAll('em')].filter(x => x.classList.contains('off')).length;
    const w = parseFloat(u.firstChild.style.width), on = u.classList.contains('on');
    T.reset(-1.5, 1.5); await frames2(); const after = u.classList.contains('on');
    return { ok: off === 0 && on && w > 90 && !after, info: `off ${off}, bar ${on} ${w}%, after ${after}` };
  });
  add('HUD: the Blight chip by the rival’s name: on with its seconds; popped when applied; out with a burst when used', async () => {
    T.reset(-0.6, 0.6); await frames2();
    const bt = q('#duel .dp.foe .blt'), mine = q('#duel .dp.ally .blt');
    const a = bt && bt.classList.contains('on');
    T.reset(-0.6, 0.6, { blight: true }); await frames2();
    const on = bt.classList.contains('on'), pop = bt.classList.contains('pop'), tx = bt.lastChild.textContent, k = parseFloat(bt.style.getPropertyValue('--k'));
    press('5A'); landed(); T.step(2); await frames2();
    const out = bt.classList.contains('out'), burst = bt.classList.contains('burst');
    T.step(60); await frames2(); T.step(2); await frames2();
    const gone = !bt.classList.contains('on') && !bt.classList.contains('out');
    return { ok: !!bt && !mine && !a && on && pop && /^\d+(\.\d)?s$/.test(tx) && k > 90 && out && burst && gone, info: JSON.stringify({ chip: !!bt, onHer: !!mine, a, on, pop, tx, k, out, burst, gone }) };
  });
  add('HUD: the Blight chip runs low in its last second, and fades when it expires', async () => {
    T.reset(-1.5, 1.5, { blight: true }); const B = T.B(); B.blight.t = 50 / 60; T.step(2); await frames2();
    const bt = q('#duel .dp.foe .blt'), low = bt.classList.contains('low');
    T.step(60); await frames2(); const out = bt.classList.contains('out'), burst = bt.classList.contains('burst');
    return { ok: low && out && !burst && fl('Blight faded'), info: JSON.stringify({ low, out, burst }) + ' ' + __fl.join('|') };
  });
  add('Training: Elegy’s readout (the Blight with its frames and what set it; the burst coming; the moths; owls; Twilight; events)', async () => {
    T.reset(-1.5, 1.5); await frames2();
    const t0 = q('#trn').textContent;
    T.reset(-1.5, 1.5, { blight: true, moth: [2, 1.2] }); await frames2();
    const t1 = q('#trn').textContent;
    T.reset(-0.6, 0.6, { blight: true }); press('2B'); landed(); T.step(1); await frames2();
    const t2 = q('#trn').textContent;
    T.reset(-2.5, 2.5, { moth: [2, 1.2] }); press('214A'); T.step(24); await frames2();
    const t3 = q('#trn').textContent;
    T.reset(-1.5, 1.5, { twi: true }); T.step(2); await frames2();
    const t4 = q('#trn').textContent;
    const need = [[t0, 'No Blight'], [t0, 'No moth'], [t1, 'Blight '], [t1, 'Moths: '], [t2, 'Burst in '], [t2, 'Blight triggered by Low Courtesy'], [t3, 'owl out'], [t3, 'Owl to the moth'], [t4, 'Eternal Twilight ']];
    const miss = need.filter(([t, x]) => !t.includes(x)).map(x => x[1]);
    return { ok: !miss.length, info: miss.length ? 'missing ' + miss.join(' | ') + ' in ' + [t0, t1, t2, t3, t4].map(t => t.slice(0, 160)).join(' / ') : t2.slice(0, 240) };
  });
  // the CPU playing Elegy (Hard, their own style 'zone'): lanterns, the owl, the gardens, Moth Passage, the moth commands,
  // Eternal Twilight at full Tension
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
  add('CPU Elegy: lanterns, the owl, a garden, a passage or a moth command, no errors', () => {
    const want = [/^ln[ABC]$|^jln/, /^owl|^jOwl/, /^gd[ABC]$/, /^pass$|^jPass$|^pulse$|^bloom$/];
    const all = seen => want.every(re => [...seen].some(x => re.test(x)));
    const { errs, err, seen } = cpuRun(60 * 150, -2.5, 2.5, () => { T.g.settings.tensionFill = false; T.g.battle.tension.A = 0; }, all);   // (no Tension: the specials, not the supers)
    return { ok: !errs && all(seen), info: [...seen].join(',') + (err ? ' ERR ' + err : '') };
  });
  add('CPU Elegy: Eternal Twilight (214214A) at full Tension', () => {
    const { errs, err, seen } = cpuRun(60 * 60, -3, 3, A => { if (!T.g.el.twiOn(A)) T.g.battle.tension.A = 100; }, s => s.has('twilight'));
    return { ok: !errs && seen.has('twilight'), info: [...seen].join(',') + (err ? ' ERR ' + err : '') };
  });
