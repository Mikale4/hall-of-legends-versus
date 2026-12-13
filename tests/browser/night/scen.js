  await p.evaluate(() => {
    window.press = (seq, keep) => { const m = /^(jl?\.)?(\d*)(\[?)([A-E](?:\+[A-E])?)\]?$/.exec(seq); if (m[1]) { T.dir(8); T.step(m[1] === 'jl.' ? 5 : 10); T.dir(5); T.step(2); } const d = m[2] === '22' ? '252' : m[2], b = m[4]; if (keep) { if (d) T.motion(d, null, 2); for (const x of b.split('+')) T.down(x); T.step(3); T.dir(5); return; } if (d.length > 1) T.motion(d, b, 2); else { if (d) { T.dir(+d); T.step(1); } for (const x of b.split('+')) T.down(x); T.step(3); for (const x of b.split('+')) T.up(x); } T.dir(5); };
    // a scene that played: its id
    window.sceneRun = (n = 600) => { let sc = null; for (let i = 0; i < n; i++) { T.step(1); const m = T.A().mv; if (m && m.sc) sc = { id: m.id }; if (sc && !T.A().mv) break; } T.step(20); return { sc, cine: !!T.D().cine }; };
    // the rival fires the testbed's slow shot; the shots on the stage
    window.bShot = (id = 'shotA') => T.g.aiDo(T.B(), id, 'neutral');
    window.projs = () => T.D().projs.filter(q => q.life > 0).map(q => ({ side: q.F.side, x: +q.x.toFixed(2), y: +q.y.toFixed(2), kind: q.kind, refl: !!q.m.refl, perfect: !!q.m.perfect }));
    window.mine = () => T.D().projs.filter(q => q.life > 0 && q.F === T.A()).length;
    // until he is free (on the floor or in the air), at most n frames
    window.free = (n = 120) => { let k = 0; while ((T.A().mv || T.g.hitstop > 0) && k < n) { T.step(1); k++; } return k; };
    window.until = (f, n = 120) => { let k = 0; while (!f() && k < n) { T.step(1); k++; } return k; };
    window.X = T.g.el;
    window.vis = n => { const p = T.A().u.rig.parts[n]; return p ? p.visible : 'none'; };
    // Elegy's moths (x, y, life left, Overdrive, reserved), the Blight on the rival, the Blight events so far, owls and gardens out
    window.moths = () => X.anchorsOf(T.A()).sort((a, b) => a.id - b.id).map(e => ({ x: +e.x.toFixed(2), y: +e.y.toFixed(2), left: Math.round(((e.lifeT || 0) - e.age) * 60), ex: !!e.ex, busy: !!e.busy }));
    window.bl = () => { const B = T.B().blight; return B ? { t: Math.round(B.t * 60), by: B.by, id: B.id } : null; };
    window.blev = () => (T.D().train.blLog || []).map(e => e.ev);
    window.ents = path => T.D().ents.filter(e => e.F === T.A() && (path === 'field' ? e.def.field : e.path === path) && !e.gone && e.st !== 'gone');
    // a move of Elegy's that landed (by id), and how many times
    window.hitBy = id => __hl.some(s => s.split(/[#:]/)[0] === id);
    window.hitsBy = id => __hl.filter(s => s.split(/[#:]/)[0] === id).length;
    // every hit of the route in one combo: the counts never start again
    window.oneCombo = () => { const ns = __hl.filter(s => !/:/.test(s)).map(s => +(s.split('#')[1] || 0)); return ns.every((n, i) => i === 0 || n > ns[i - 1]); };
    window.fl = s => __fl.some(t => t.includes(s));
    window.combo = () => T.D().combo.A;
    window.through = (n = 20) => { const d = T.A().dir; return until(() => T.A().dir !== d, n); };
  });
