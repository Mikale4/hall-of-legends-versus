  // the CPU answers projectiles (owner report: it let them hit at every difficulty). Here the rival is the CPU
  // at Hard (it answers 95% of what it sees coming): a creature sent at it from range is guarded at the right
  // height, jumped or stepped away from, not walked into. Ten tries each; most must not land
  const aiTries = (cmd, n, x) => `(() => {
    const out = { hit: 0, blocked: 0, clear: 0, log: [] }; T.log = T.log || [];
    for (let i = 0; i < ${n}; i++) {
      T.reset(-${x}, ${x}, { dummy: 'cpu' });
      const B = T.B(); B.lv = T.g.CPU.hard; B.P.proj = 0.95; B.P.guard = 0.5; B.P.evade = 0.15; B.ai.t = 0.1;
      press('${cmd}'); let hit = false, blk = false;
      for (let k = 0; k < 110; k++) {
        T.step(1);
        const own = T.g.ents().some(e => e.F === T.A() && e.hitN > 0);
        if (['stun', 'tumble', 'launch', 'down', 'crush', 'reel'].includes(B.mode) && own) hit = true;
        if (B.mode === 'guard' && B.bs > 0) blk = true;
        if (hit) break;
      }
      if (hit) out.hit++; else if (blk) out.blocked++; else out.clear++;
      out.log.push(hit ? 'H' : blk ? 'b' : '-');
    }
    return out;
  })()`;
  const AIQ = (name, cmd, x, maxHit) => add('CPU answers projectiles: ' + name, new Function(`const r = ${aiTries(cmd, 10, x)}; return { ok: r.hit <= ${maxHit}, info: JSON.stringify(r) };`));
  AIQ('Rampaging Stag (mid): guarded or jumped', '214B', 2.4, 3);
  AIQ('Crawling Serpent (low): crouch-guarded or jumped', '214A', 2.4, 3);
  AIQ('Black Crow (mid, in the air): guarded', '236A', 2.4, 3);
