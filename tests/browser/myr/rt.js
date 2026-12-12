  // route debugging: runtime data patches and a frame timeline
  await p.evaluate(() => {
    const st0 = T.step;
    window.__tr = null;
    T.step = (n = 1) => { for (let i = 0; i < n; i++) { st0(1); if (window.__tr) { const A = T.A(), B = T.B(), D = T.D(), c = D.combo.A; const m = A.mv; window.__tr.push((window.__tr.length) + ':' + (m ? m.id + '.' + m.phase + Math.round(m.t * 60) + (m.hit ? '*' : '') : A.mode) + ' A(' + A.x.toFixed(2) + ',' + A.y.toFixed(2) + ') B ' + B.mode + Math.round((B.dur - B.mt) * 60) + '(' + B.x.toFixed(2) + ',' + B.y.toFixed(2) + ') n' + (c ? c.n : 0) + (D.ents.length ? ' E ' + D.ents.map(e => e.k + '.' + e.st + '@' + e.x.toFixed(2)).join('/') : '') + (T.g.hitstop > 0 ? ' hs' : '')); } } };
    window.patch = (o) => { const undo = []; for (const [path, v] of Object.entries(o)) { const ks = path.split('.'); let obj = T.A().C; for (const k of ks.slice(0, -1)) obj = obj[k]; const last = ks[ks.length - 1]; undo.push([obj, last, obj[last]]); obj[last] = v; } return () => { for (const [obj, k, v] of undo.reverse()) obj[k] = v; }; };
    window.rt = (parts, x, o, pt, from = 0, to = 400, every = 1) => { const un = pt ? patch(pt) : () => {}; window.__tr = []; let info; try { info = croute(parts, x || [-0.6, 0.6], o || {}); } finally { un(); } const tr = window.__tr; window.__tr = null; return info + '\n' + tr.slice(from, to).filter((_, i) => i % every === 0).join('\n'); };
  });
  const DBG = (name, code) => add('dbg ' + name, new Function(`return { ok: true, info: ${code} };`));
  // e.g. DBG('air', `rt(['B', 'C', '3C', 'j9', 'B', 'C', 'dj', 'B', 'C', 'E'], null, null, null, 30, 160, 2)`);
  //      a route's frame-by-frame trace from frame 30 to 160, every 2nd frame; the 4th argument patches the
  //      fighter's compiled data for the run (e.g. { 'moves.fC.hitstunF': 30 }) and undoes it after
