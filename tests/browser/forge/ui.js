  // ---- the HUD (spec 39): Overhealth as a cyan extension of the health bar, the Temper gauge, the ability lamps, the
  // gold Kinetic pips, the meteor's aim; the training readout; the victories. (The HUD is drawn on real frames: each
  // check sets the state, then waits two frames.)
  await p.evaluate(() => { window.frames2 = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); window.q = s => document.querySelector(s); });
  add('HUD: Overhealth is a cyan extension from the end of his health (the white shield strip stays empty)', async () => {
    T.reset(-1, 1); const A = T.A(); A.u.shield = 150; A.ohT = 5; A.u.hp = A.u.max * 0.6; await frames2();
    const oh = q('#duel .dp.ally .dh .oh'), sh = q('#duel .dp.ally .dh .sh'), w = oh && parseFloat(oh.style.width), o = oh && parseFloat(oh.style.getPropertyValue('--o'));
    const k = A.u.hp / A.u.max, want = 100 * 150 / A.u.max;
    const full = (() => { A.u.hp = A.u.max; })(); await frames2();
    const o2 = oh && parseFloat(oh.style.getPropertyValue('--o'));
    return { ok: !!oh && Math.abs(w - want) < 0.6 && Math.abs(o - 100 * Math.min(k, 1 - 150 / A.u.max)) < 1.5 && parseFloat(sh.style.width) === 0 && Math.abs(o2 - (100 - want)) < 1, info: `width ${w} (want ${want.toFixed(1)}), at ${o}, at full health ${o2}, strip ${sh && sh.style.width}` };
  });
  add('HUD: the Temper gauge fills orange to blue; Tempered lights it and names it', async () => {
    T.reset(-1, 1); const A = T.A(); A.gauge = 50; A.emp = false; await frames2();
    const g = q('#spA .rs.tmp'), w = parseFloat(g.querySelector('i').style.width), bg = g.querySelector('i').style.background, n0 = g.querySelector('span').textContent;
    A.emp = true; A.gauge = 100; await frames2();
    const on = g.classList.contains('on'), n1 = g.querySelector('span').textContent;
    return { ok: Math.abs(w - 50) < 1 && /gradient/.test(bg) && n0 === 'Temper' && on && n1 === 'Tempered', info: `${w}% ${n0} → ${on} ${n1}; ${bg.slice(0, 60)}` };
  });
  add('HUD: four ability lamps: ready, cooling down (ring and frames left), in use, a flash when back', async () => {
    T.reset(-3, 3); const A = T.A(); A.cd = { slam: 1.0 }; A.cdMax = { slam: 3 }; await frames2();
    const L = k => q(`#spA .rs.cdl em[data-k="${k}"]`), n = document.querySelectorAll('#spA .rs.cdl em').length;
    const s1 = [L('rp').className, L('slam').className, L('slam').style.getPropertyValue('--k'), L('slam').title];
    A.cd.slam = 0; await frames2(); const s2 = L('slam').className;
    T.reset(-3, 3); press('214D'); T.step(10); await frames2(); const s3 = L('pb').className;
    return { ok: n === 4 && s1[0] === '' && /cd/.test(s1[1]) && /^6[6-9]%$/.test(s1[2]) && /Anvil Fall: \d+f/.test(s1[3]) && /done/.test(s2) && /act/.test(s3), info: JSON.stringify({ n, s1, s2, s3 }) };
  });
  add('HUD: the Kinetic stocks are four gold pips', async () => {
    T.reset(-3, 3, { res: 2 }); await frames2();
    const ps = [...document.querySelectorAll('#spA .rs.pips.gold b i')];
    return { ok: ps.length === 4 && ps.filter(x => x.classList.contains('on')).length === 2, info: ps.map(x => x.className).join(',') };
  });
  add('HUD: Heaven’s Anvil shows the aim left under his name, then that it’s locked', async () => {
    T.reset(-3, 3); press('214214C'); let n = 0; while (!(T.A().met && T.A().met.st === 'aim') && n < 90) { T.step(1); n++; }
    T.step(10); await frames2(); const a = q('#duel .dp.ally .stt').textContent;
    T.A().met.key = 'B'; T.step(3); await frames2(); const b = q('#duel .dp.ally .stt').textContent;
    T.step(200);
    return { ok: /^Aim 1\.\ds$/.test(a) && /Locked/.test(b), info: `${a} / ${b}` };
  });
  add('HUD: an install is named by its own name under the fighter (Unbreakable Will, not another fighter’s)', async () => {
    T.reset(-3, 3); press('214214D'); T.step(40); await frames2(); const t = q('#duel .dp.ally .stt').textContent;
    T.g.circ.formEnd(T.A());
    return { ok: /^Unbreakable Will \ds$/.test(t), info: t };
  });
  add('Training: his readout (health, Overhealth and its delay, Temper, stocks, cooldowns, speed, the wall and floor, cancels)', async () => {
    T.reset(-0.6, 0.6); const A = T.A(); A.u.shield = 80; A.ohT = 1; press('5B'); T.step(9); await frames2();
    const t = q('#trn').textContent;
    const need = ['Overhealth 80/230 (decays in', 'Temper 0/100', 'Kinetic 4/4', 'FD ready', 'AF ready', 'QG ready', 'BR ready', 'vx ', 'Wall stagger ready', 'ground bounce ready', 'Cancels: normal, special, super'];
    const miss = need.filter(x => !t.includes(x));
    return { ok: !miss.length, info: miss.length ? 'missing ' + miss.join(' | ') + ' in ' + t.slice(0, 400) : t.slice(0, 300) };
  });
  add('Victory: a knockout by Heaven’s Anvil is his finisher (its own victory, the crater)', () => {
    // (training never knocks anyone out: off for the landing, then the round's ending undone and the rival back up)
    T.reset(-3, 3); const B = T.B(), D = T.D(); press('214214C'); let n = 0; while (!(T.A().met && T.A().met.st === 'aim') && n < 90) { T.step(1); n++; }
    T.A().met.x = B.x; T.A().met.key = 'A'; B.u.hp = 5; T.g.battle.training = false;
    n = 0; while (B.u.alive && n < 60) { T.step(1); n++; }
    const f = D.finisher, ko = !B.u.alive;
    T.g.battle.training = true; D.finisher = null; D.ending = null; D.endT = 0; B.u.alive = true; B.u.hp = B.u.max; T.step(80); T.reset(-0.6, 0.6);
    return { ok: ko && !!f && f.id === 'anvil' && f.side === 'A', info: JSON.stringify(f) + ' KO ' + ko };
  });
  for (const n of ['crucibleIntro', 'crucibleAdversity', 'crucibleFolded', 'crucibleCharge', 'crucibleCrater'])
    add(`Show: ${n} plays to its end`, new Function(`T.reset(-1.5, 1.5); let done = false; const pr = T.g.show('${n}', 'A'); if (pr) pr.then(() => { done = true; });
      T.step(60 * 4); return new Promise(r => setTimeout(() => { const ok = !!pr && done; T.A().u.body.visible = true; T.A().u.g.visible = true; T.reset(-0.6, 0.6); r({ ok, info: 'resolved ' + done + ' ' + __fl.join('|') }); }, 0));`));
