  // the specification's combo routes (section 25), pressed as each hit lands; reported, not tuned (no balance
  // changes until the owner's group has played the full roster)
  await p.evaluate(() => {
    // extra route steps: 'p:SEQ' presses a command (summons, 22 motions) and goes on at once; 'wc' waits for the
    // next hit of the combo (a creature's); 'runN' dashes forward and keeps running N frames
    window.croute = (parts, x = [-0.6, 0.6], o = {}, end = true) => {
      T.reset(x[0], x[1], o); let hold = 5;
      for (let i = 0; i < parts.length; i++) {
        const k = parts[i];
        if (/^w\d+$/.test(k)) { T.step(+k.slice(1)); continue; }
        if (/^h\d$/.test(k)) { hold = +k[1]; T.dir(hold); continue; }
        if (k === 'r') { ready(); continue; }
        if (/^f[\d.]+$/.test(k)) { let n = 0; while (!(T.A().vy < 0 && T.A().y < +k.slice(1)) && n < 60) { T.step(1); n++; } continue; }
        if (k.startsWith('B:')) { T.g.aiDo(T.B(), k.slice(2), 'neutral'); continue; }
        if (k === 'wc') { const n0 = T.maxN; let n = 0; while (T.maxN <= n0 && n < 200) { T.step(1); n++; } continue; }
        if (/^run\d+$/.test(k)) { T.dir(6); T.step(1); T.dir(5); T.step(1); T.dir(6); T.step(+k.slice(3)); T.dir(hold); continue; }
        if (k === 'wl') { landed(); continue; }
        if (k.startsWith('p:') || k.startsWith('P:')) { const prev = T.A().mv; press(k.slice(2)); let n = 0; while (T.A().mv === prev && n < 30) { T.step(1); n++; } continue; }
        const nw = k.endsWith('!'), kk = nw ? k.slice(0, -1) : k;
        const prev = T.A().mv; part(kk, hold);
        if (k === 'j9' || k === 'dj') continue;
        if (k === 'RC') { T.step(4); continue; }
        let n = 0; while (T.A().mv === prev && n < 30) { T.step(1); n++; }
        if (nw) continue;
        // 'P:SEQ' next: the motion goes in during the hitstop, as a player would (it waits only for the contact)
        if (parts[i + 1] && parts[i + 1].startsWith('P:')) { let n = 0; while (!(T.A().mv && (T.A().mv.hit || T.A().mv.blk)) && n < 60) { T.step(1); n++; } continue; }
        if (parts.slice(i + 1).some(q => !/^(w\d+|h\d|r|B:.*|wc)$/.test(q))) landed();
      }
      if (!end) return;
      T.dir(5); T.step(150);
      return T.log.join() + ' n=' + T.maxN + ' dmg ' + hpLost() + ' ' + __fl.join('|');
    };
  });
  // every route of the specification connects (the five that didn't were fixed at the owner's request: see
  // docs/characters/myriad.md, "Owner-requested changes")
  const R = (name, parts, need, x, o, extra) => add('combo ' + name, new Function(`const info = croute(${JSON.stringify(parts)}, ${JSON.stringify(x || [-0.6, 0.6])}, ${JSON.stringify(o || {})}); return { ok: T.maxN >= ${need} ${extra || ''}, info };`));
  R('basic: 5A>5B>c.C>2C', ['A', 'B', 'C', '2C'], 4, null, null, "&& T.log.includes('A:cC')");
  R('low confirm: 2A>2B>2E', ['h2', '2A', '2B', '2E'], 3);
  R('launcher: 5A>5B>c.C>3C', ['A', 'B', 'C', '3C'], 4);
  R('air: 3C>jc>j.A>j.B>j.C>air throw', ['3C', 'j9', 'A', 'B', 'C', 'B+C'], 4, null, null, "&& T.log.includes('A:airThrow')");
  R('extended air: 5B>c.C>3C>jc>j.B>j.C>dj>j.B>j.C>j.E', ['B', 'C', '3C', 'j9', 'B', 'C', 'dj', 'B', 'C', 'E'], 9, null, null, "&& T.log.join().includes('A:jB,A:jC,A:jB,A:jC,A:airDust')");
  R('summon setup: 2A>2B>2E>Hunting Raven', ['h2', '2A', '2B', '2E', 'h5', 'p:236B', 'wc'], 3, null, null, "&& T.log.includes('A:raven')");
  R('ground control: 5B>f.C>Crawling Serpent', ['B', 'C', 'P:214A', 'wc'], 3, [-0.95, 0.95], null, "&& T.log.includes('A:fC') && T.log.includes('A:serpent')");
  R('anti-air: CH 6A>3C>jc>j.B>j.C>air throw', ['B:6B', 'w5', '6A', '3C', 'j9', 'B', 'C', 'B+C'], 5, null, null, "&& __fl.some(f => /counter/i.test(f)) && T.log.includes('A:airThrow') && __fl.includes('Throw')");
  R('creature confirm: raven hit>dash>5B>c.C>3C>air', ['p:236B', 'wc', 'run20', 'B', 'C', '3C', 'j9', 'B', 'C'], 5, [-1.7, 1.7]);
  R('corner: j.C>5B>c.C>2C>EX Nest>3C>air', ['j9', 'f1.5', 'C', 'r', 'B', 'C', '2C', 'wc', 'wc', 'p:22A+C', 'wc', 'wc', '3C', 'j9', 'B', 'C'], 12, [3.6, 6.0], null, "&& T.log.join().includes('A:2C,A:nestEX,A:3C,A:jB,A:jC') && __fl.includes('OTG')");
  R('RC: 5B>f.C>Stag>RRC>dash>c.C>3C>air', ['B', 'C', 'P:214B', 'wc', 'h6', 'RC', 'w32', 'h5', 'run8', 'C', '3C', 'j9', 'B', 'C'], 7, [-0.95, 0.95], null, "&& __fl.includes('Red Roman Cancel') && T.log.join().includes('A:stag,A:cC,A:3C,A:jB,A:jC')");
  R('metered: 5A>5B>c.C>2C>Throne', ['A', 'B', 'C', '2C', 'p:236236C', 'wc'], 5, null, null, "&& T.log.includes('A:throne')");
  R('ultimate: CH 4C>wall bounce>dash>c.C>3C>Every Living Thing', ['h4', '4C!', 'w9', 'B:6B', 'h5', 'wl', 'run12', 'C', '3C', 'p:236236E'], 4, [3.9, 5.1], null, "&& __fl.includes('COUNTER!') && T.log.includes('A:everyLiving')");
  // Sky Hunter's long reach upward (comboY) is for a rival caught in a combo; a neutral air throw keeps the
  // ordinary air-throw reach (the rival 1.5 m above is missed, 0.5 m above is caught)
  add('Sky Hunter reaches up only in a combo', () => {
    const tryAt = dy => {
      T.reset(-0.35, 0.35); const A = T.A(), B = T.B();
      A.mode = 'air'; A.y = 0.8; A.vy = 0; B.mode = 'air'; B.y = 0.8 + dy; B.vy = 0;
      press('B+C'); let caught = false;
      for (let i = 0; i < 30; i++) { T.step(1); if (B.mode === 'thrown') caught = true; }
      return { caught, log: T.log.join() };
    };
    const hi = tryAt(1.5), lo = tryAt(0.5);
    return { ok: !hi.caught && lo.caught && hi.log.includes('A:airThrow'), info: 'dy 1.5: ' + JSON.stringify(hi) + ' / dy 0.5: ' + JSON.stringify(lo) };
  });
  // the Roman Cancel's colour after a summon: Red only once its creature has connected (5B > f.C > Stag above);
  // cancelled while the creature is still coming out, it is Purple
  add('a summon cancelled before its creature connects: Purple Roman Cancel', () => {
    T.reset(-2.2, 2.2); press('214B'); let n = 0; while (!(T.A().mv && T.A().mv.id === 'stag' && T.A().mv.phase === 'rc') && n < 40) { T.step(1); n++; }
    part('RC'); T.step(30);
    return { ok: __fl.includes('Purple Roman Cancel'), info: __fl.join('|') + ' ' + T.log.join() };
  });
