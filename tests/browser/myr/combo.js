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
  // a route that does not connect with the data as built: recorded (what happens), not failed; left for the
  // owner's playtest (no tuning now)
  const K = (name, parts, x, o) => add('route (open) ' + name, new Function(`const info = croute(${JSON.stringify(parts)}, ${JSON.stringify(x || [-0.6, 0.6])}, ${JSON.stringify(o || {})}); return { ok: true, info };`));
  const R = (name, parts, need, x, o, extra) => add('combo ' + name, new Function(`const info = croute(${JSON.stringify(parts)}, ${JSON.stringify(x || [-0.6, 0.6])}, ${JSON.stringify(o || {})}); return { ok: T.maxN >= ${need} ${extra || ''}, info };`));
  R('basic: 5A>5B>c.C>2C', ['A', 'B', 'C', '2C'], 4, null, null, "&& T.log.includes('A:cC')");
  R('low confirm: 2A>2B>2E', ['h2', '2A', '2B', '2E'], 3);
  R('launcher: 5A>5B>c.C>3C', ['A', 'B', 'C', '3C'], 4);
  R('air: 3C>jc>j.A>j.B>j.C>air throw', ['3C', 'j9', 'A', 'B', 'C', 'B+C'], 4, null, null, "&& T.log.includes('A:airThrow')");
  K('extended air: 5B>c.C>3C>jc>j.B>j.C>dj>j.B>j.C>j.E', ['B', 'C', '3C', 'j9', 'B', 'C', 'dj', 'B', 'C', 'E']);
  R('summon setup: 2A>2B>2E>Hunting Raven', ['h2', '2A', '2B', '2E', 'h5', 'p:236B', 'wc'], 3, null, null, "&& T.log.includes('A:raven')");
  K('ground control: 5B>f.C>Crawling Serpent', ['B', 'C', 'p:214A', 'wc'], [-0.95, 0.95]);
  K('anti-air: CH 6A>3C>jc>j.B>j.C>air throw', ['B:6B', 'w5', '6A', '3C', 'j9', 'B', 'C', 'B+C']);
  R('creature confirm: raven hit>dash>5B>c.C>3C>air', ['p:236B', 'wc', 'run20', 'B', 'C', '3C', 'j9', 'B', 'C'], 5, [-1.7, 1.7]);
  K('corner: j.C>5B>c.C>2C>EX Nest>3C>air', ['j9', 'f1.5', 'C', 'r', 'B', 'C', '2C', 'p:22A+C', 'wc', '3C', 'j9', 'B', 'C'], [3.6, 6.0]);
  K('RC: 5B>f.C>Stag>RRC>dash>c.C>3C>air', ['B', 'C', 'p:214B', 'wc', 'RC', 'run10', 'C', '3C', 'j9', 'B', 'C'], [-0.95, 0.95]);
  R('metered: 5A>5B>c.C>2C>Throne', ['A', 'B', 'C', '2C', 'p:236236C', 'wc'], 5, null, null, "&& T.log.includes('A:throne')");
  R('ultimate: CH 4C>wall bounce>dash>c.C>3C>Every Living Thing', ['h4', '4C!', 'w9', 'B:6B', 'h5', 'wl', 'run12', 'C', '3C', 'p:236236E'], 4, [3.9, 5.1], null, "&& __fl.includes('COUNTER!') && T.log.includes('A:everyLiving')");
