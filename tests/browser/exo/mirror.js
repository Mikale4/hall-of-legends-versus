  // ---- the finisher's own victory: a real knockout (training keeps the rival alive, so not training for this one)
  add('End of All Suffering wins the round with its own victory (finShow: the Requiem victory)', () => {
    req(1.0); T.B().u.hp = 60; T.g.battle.training = false; press('236236E'); sceneRun(); const f = T.D().finisher, show = f && T.A().u.d.finShow[f.id];
    T.g.battle.training = true;
    return { ok: f && f.id === 'endAll' && show === 'exodusRequiem' && !T.B().u.alive, info: JSON.stringify(f) + ' → ' + show };
  });
  // ---- the mirror match (spec 54): last, on a new match (Exodus against Exodus)
  add('Mirror: two of him; each one’s form, gauge, wall and fields are his own', async () => {
    const g = T.g;
    g.startMatch({ mode: 'training', A: { pt: 'exodus', as: null }, B: { pt: 'exodus', as: null } });
    await new Promise(r => { const w = () => (g.battle && g.battle.duel && g.battle.duel.live ? r() : setTimeout(w, 50)); w(); });
    window.__fl.length = 0;
    T.reset(-2.4, 2.4, { cg: 60 }); const A = T.A(), B = T.B(); X.reset(B);
    // A becomes the Colossus: B doesn't
    press('22E'); until(() => A.alt && !A.mv, 60); const one = A.alt && !B.alt && !B.u.shield;
    // B raises a wall: A's pulse stops at it (A is in Cantor again for the pulse)
    X.altSet(A, false, 'round'); A.cgLock = 0; g.aiDo(B, 'barA', 'neutral'); T.step(30); const wB = X.bars().filter(b => b.F === B).length; press('5E'); T.step(60); const stopped = !!tr().barHit && hpLost() === 0;
    // B's Mandala under A: A walks slower in it (A is the one in B's field)
    g.aiDo(B, 'mandA', 'neutral'); T.step(40); const f = X.fields().find(q => q.F === B); if (f) A.x = f.x; T.step(3); const inB = A.fld === f && f && f.F === B;
    // B's gauge fills on its own (Cantor), A's own too: neither depends on the other
    const cA = A.cg, cB = B.cg; T.step(60); const both = A.cg > cA && B.cg > cB;
    X.reset(B);
    return { ok: one && wB === 1 && stopped && inB && both, info: `A Colossus alone ${one}; B wall ${wB}, A's pulse stopped ${stopped}; A in B's Mandala ${inB}; both gauges fill ${both} ` + __fl.join('|') };
  });
  add('Mirror: the CPU against itself plays a few seconds without a page error', async () => {
    const g = T.g; g.settings.dummy = 'cpu'; T.D().f.B.u.hp = T.D().f.B.u.max;
    for (let k = 0; k < 12; k++) { g.simulate(0.5); await new Promise(r => setTimeout(r, 0)); }
    g.settings.dummy = 'stand';
    return { ok: true, info: `B ${T.B().alt ? 'Colossus' : 'Cantor'}, cg ${T.B().cg.toFixed(1)}` };
  });
