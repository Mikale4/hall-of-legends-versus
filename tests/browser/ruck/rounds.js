  // ---- across rounds and matches (owner report: her traps stayed on the stage after she had gone). Runs after the
  // mirror: it starts matches of its own
  add('Rounds: what she leaves (waiting toads, the toad that sits with her when beaten) is gone by the next round and the next match', async () => {
    const g = T.g, sim = s => g.simulate(s), yieldN = async () => { for (let k = 0; k < 4; k++) await null; };
    const simA = async s => { for (let t = 0; t < s; t += 1 / 60) { sim(1 / 60); await yieldN(); } };
    const keep = { intros: g.settings.intros, rounds: g.settings.rounds };
    g.settings.intros = false; g.settings.rounds = 2;
    const scn = () => { let s = g.battle.duel.f.A.u.g; while (s.parent) s = s.parent; return s; };
    const inScene = (o, S) => { let s = o; while (s.parent) s = s.parent; return s === S; };
    const go = async (A, B, mode = 'watch') => {
      g.startMatch({ mode, A: { pt: A, as: null }, B: { pt: B, as: null } });
      for (let i = 0; i < 400 && !(g.battle && g.battle.duel && g.battle.duel.live); i++) { await new Promise(r => setTimeout(r, 10)); sim(0.05); }
    };
    // what the stage holds in a quiet match without her (training: nobody moves, nothing in flight)
    g.settings.dummy = 'stand';
    await go('ordeal', 'bulwark', 'training'); await simA(1);
    const S = scn(), base = new Set(S.children.filter(o => o.visible).map(o => o.uuid));
    // round 1: her toads out and waiting, then she loses it on time
    await go('ruckus', 'bulwark');
    const D1 = g.battle.duel, A = D1.f.A, B = D1.f.B; A.x = -2.5; B.x = 2.6;
    g.aiDo(A, 'toadA', 'neutral'); await simA(1.0); g.aiDo(A, 'toadC', 'neutral'); await simA(1.0);
    const seen = new Set(), look = () => { for (const e of g.ents()) if (e.F === A && e.vis) seen.add(e.vis.obj); };
    look(); const waiting = [...seen];
    A.u.hp = Math.floor(A.u.max * 0.5); D1.time = 0.05;
    let toad = null, sat = false;
    for (let i = 0; i < 900; i++) {
      sim(1 / 60); await yieldN(); if (g.battle.duel === D1) look();
      const q = (D1.props || []).find(x => x.tag === 'rkLoss'); if (q) toad = q;
      if (toad && toad.v) sat = true;
      if (g.battle.duel !== D1 && g.battle.duel.live) break;
    }
    const round = g.battle.round, onStage = () => (toad && toad.v && inScene(toad.v.obj, S) ? 1 : 0) + [...seen].filter(o => inScene(o, S)).length;
    const r2 = onStage(); await simA(3); const r2b = onStage();
    // the next match, without her (the same quiet one)
    await go('ordeal', 'bulwark', 'training'); await simA(2);
    const extra = S.children.filter(o => o.visible && !base.has(o.uuid)).length, m2 = onStage();
    g.settings.intros = keep.intros; g.settings.rounds = keep.rounds;
    return { ok: waiting.length >= 1 && sat && round === 2 && !r2 && !r2b && !m2 && !extra,
      info: `toads waiting ${waiting.length} (${seen.size} in the round); beaten, a toad sat with her ${sat}; round ${round}: hers on the stage ${r2}, 3 s later ${r2b}; next match: ${m2}, new objects on the stage ${extra}` };
  });
