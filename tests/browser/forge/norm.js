  // ---- every normal connects at its own range (ground normals from the distance given, air ones on a jump-in)
  // (4B steps back as it strikes, spec "short retreating movement": it reaches a rival close in, 0.9 m)
  for (const [seq, id, x, o] of [
    ['5A', '5A', 0.55], ['5B', '5B', 0.75], ['5C', 'cC', 0.5], ['5C', 'fC', 0.95], ['2A', '2A', 0.5], ['2B', '2B', 0.65], ['2C', '2C', 0.5],
    ['3B', '3B', 0.8], ['3C', '3C', 0.7], ['6A', '6A', 0.5], ['6B', '6B', 0.5], ['6C', '6C', 0.75], ['4B', '4B', 0.4], ['4C', '4C', 0.8],
    ['6E', 'dust', 0.65], ['2E', 'sweep', 1.0],
  ]) add(`Normal: ${seq} (${id}) hits from ${(2 * x).toFixed(1)} m`, new Function(`T.reset(${-x}, ${x}); press('${seq}'); T.step(70);
    const ok = T.log[0] === 'A:${id}' && __hl.some(h => h.startsWith('${id}#') || h === '${id}');
    return { ok, info: T.log.join() + ' [' + __hl.join('>') + '] dmg ' + hpLost() };`));
  // air normals: a forward jump from 2.2 m, the button pressed coming down
  for (const [seq, id, f] of [['A', 'jA', 1.2], ['B', 'jB', 1.2], ['C', 'jC', 1.4], ['2C', 'j2C', 1.6], ['6C', 'j6C', 1.8], ['E', 'jBurst', 1.6]])
    add(`Normal: j.${seq} (${id}) hits on a jump-in`, new Function(`route(['j9', 'f${f}', '${seq}'], [-1.1, 1.1]);
      return { ok: T.log[0] === 'A:${id}' && __hl.some(h => h.startsWith('${id}')), info: T.log.join() + ' [' + __hl.join('>') + '] dmg ' + hpLost() };`));
