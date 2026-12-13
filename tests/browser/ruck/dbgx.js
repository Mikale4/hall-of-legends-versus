  await p.evaluate(() => {
    const st = T.step;
    window.TR = null;
    T.step = (n = 1) => { for (let i = 0; i < n; i++) { st(1); if (window.TR) { const A = T.A(), B = T.B(), m = A.mv; TR.push(`${TR.length} A ${m ? m.id + '/' + m.phase + (m.hit ? 'H' : '') : (A.mode || '-')} ${A.x.toFixed(2)},${A.y.toFixed(2)} | B ${B.state || ''}/${B.mode || ''} ${B.x.toFixed(2)},${B.y.toFixed(2)} vy${(B.vy || 0).toFixed(1)} hs${T.g.hitstop}`); } } };
  });
  add('dbg od', () => { TR = []; const i = route(['B', 'C', 'P:252A+C', 'rb', '2C', 'j9', 'C', 'tb', 'wl', '214C'], [-0.55, 0.55]); const t = TR; TR = null; return { ok: false, info: i + '\n' + t.join('\n') }; });
  await p.evaluate(() => { const st = T.step; T.step = (n = 1) => { for (let i = 0; i < n; i++) { st(1); if (window.TR) { const q = T.D().projs.find(p => p.m.bounce); if (q) TR[TR.length - 1] += ` | ball ${q.x.toFixed(2)},${q.y.toFixed(2)} bn${q.bn}${q.done ? ' done' : ''}`; } } }; });
  await p.evaluate(() => { const st = T.step; T.step = (n = 1) => { for (let i = 0; i < n; i++) { st(1); if (window.TR) { const t = T.D().ents.filter(e => e.F === T.A()); if (t.length) TR[TR.length - 1] += ' | toads ' + t.map(e => e.st + '@' + e.x.toFixed(2)).join(' '); } } }; });
