  await p.evaluate(() => {
    const r1 = T.reset;
    // Myriad starts each scenario with full stocks (o.res to change), no creatures out
    T.reset = (xa = -0.6, xb = 0.6, o = {}) => { const D = T.D(); T.g.clearBeasts && T.g.clearBeasts(); r1(xa, xb, o); const A = T.A(); A.res = o.res ?? 6; A.resT = 0; A.resP = 0; A.inst = 0; A.aonce && A.aonce.clear(); A.gate = null; };
    window.ents = () => T.g.ents();
    window.eSt = () => ents().map(e => e.k + ':' + e.st + (e.hitN ? '#' + e.hitN : '')).join(',');
  });
  if (process.env.SMOKE) {
    const out = await p.evaluate(() => {
      const o = [];
      T.reset(-2.5, 2.5);
      T.motion('236', 'A'); T.dir(5);
      for (let i = 0; i < 90; i++) { T.step(1); if (i % 10 === 0) o.push(i + ' ' + JSON.stringify(T.st()) + ' res ' + T.A().res + ' ents ' + eSt()); }
      return o.join('\n') + '\n' + T.log.join() + ' ' + __fl.join('|') + ' hp-' + hpLost();
    });
    console.log(out); console.log(errs.slice(0, 10).join('\n') || 'no errors'); await b.close(); return;
  }
