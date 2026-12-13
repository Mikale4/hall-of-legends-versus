  await p.evaluate(() => {
    window.press = (seq, keep) => { const m = /^(jl?\.)?(\d*)(\[?)([A-E](?:\+[A-E])?)\]?$/.exec(seq); if (m[1]) { T.dir(8); T.step(m[1] === 'jl.' ? 5 : 10); T.dir(5); T.step(2); } const d = m[2] === '22' ? '252' : m[2], b = m[4]; if (keep) { if (d) T.motion(d, null, 2); for (const x of b.split('+')) T.down(x); T.step(3); T.dir(5); return; } if (d.length > 1) T.motion(d, b, 2); else { if (d) { T.dir(+d); T.step(1); } for (const x of b.split('+')) T.down(x); T.step(3); for (const x of b.split('+')) T.up(x); } T.dir(5); };
    // a scene that played: its id
    window.sceneRun = (n = 600) => { let sc = null; for (let i = 0; i < n; i++) { T.step(1); const m = T.A().mv; if (m && m.sc) sc = { id: m.id }; if (sc && !T.A().mv) break; } T.step(20); return { sc, cine: !!T.D().cine }; };
    // the rival fires the testbed's slow shot; the shots on the stage
    window.bShot = (id = 'shotA') => T.g.aiDo(T.B(), id, 'neutral');
    window.projs = () => T.D().projs.filter(q => q.life > 0).map(q => ({ side: q.F.side, x: +q.x.toFixed(2), y: +q.y.toFixed(2), kind: q.kind, refl: !!q.m.refl }));
    window.mine = () => T.D().projs.filter(q => q.life > 0 && q.F === T.A()).length;
    // until they are free (on the floor or in the air), at most n frames
    window.free = (n = 120) => { let k = 0; while ((T.A().mv || T.g.hitstop > 0) && k < n) { T.step(1); k++; } return k; };
    window.until = (f, n = 120) => { let k = 0; while (!f() && k < n) { T.step(1); k++; } return k; };
    window.X = T.g.ps;
    // their creatures on the stage (the familiar, the liquid copies): id, state, x
    window.ents = () => T.D().ents.filter(e => e.F === T.A() && !e.gone && e.st !== 'gone').map(e => ({ id: e.def.id || e.id, st: e.st, x: +e.x.toFixed(2) }));
    // their fields on the stage (the domains)
    window.fields = () => (T.D().fields || []).filter(f => f.F === T.A()).map(f => ({ k: f.k || f.kind || (f.def && f.def.id), x: +f.x.toFixed(2) }));
    // a move of theirs that landed (by id), and how many times
    window.hitBy = id => __hl.some(s => s.split(/[#:]/)[0] === id);
    window.hitsBy = id => __hl.filter(s => s.split(/[#:]/)[0] === id).length;
    // every hit of the route in one combo: the counts never start again
    window.oneCombo = () => { const ns = __hl.filter(s => !/:/.test(s)).map(s => +(s.split('#')[1] || 0)); return ns.every((n, i) => i === 0 || n > ns[i - 1]); };
    window.fl = s => __fl.some(t => t.includes(s));
    window.combo = () => T.D().combo.A;
    window.through = (n = 20) => { const d = T.A().dir; return until(() => T.A().dir !== d, n); };
    // the training readout's events (D.train.<k>)
    window.tr = k => T.D().train[k];
    // the essence, the Analysis, the form, the recoverable health
    window.ess = () => Math.round(T.A().res);
    window.ana = () => T.A().ana;
    window.prim = () => !!T.A().alt;
    window.rec = () => Math.round(T.A().u.rec || 0);
    // each command of the table starts its move (id), in the setup o, x metres from the middle each
    window.SMK = (tab, o, after = 300, x = 1.6) => {
      const bad = [];
      for (const [c, id] of tab) {
        T.reset(-x, x, o); press(c); T.step(2);
        const got = (T.log.find(s => s.startsWith('A:')) || '').slice(2);
        if (got !== id) bad.push(c + '→' + (got || '-') + '(' + __fl.join('/') + ')');
        T.step(after);
      }
      return { ok: !bad.length, info: bad.join(' ') || tab.length + ' ok' };
    };
  });
