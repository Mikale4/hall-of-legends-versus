  // ---- movement in the air (spec section 8): the wall, fast fall, two jumps, the air dash, j.E twice a jump
  await p.evaluate(() => {
    // next to the left wall, facing the rival: a jump back into the wall, holding toward it
    window.wallUp = (o = {}) => { T.reset(-6.6, -3.4, o); T.dir(7); T.step(3); T.dir(4); return until(() => T.A().mode === 'wall', 40); };
    window.airFrames = () => { let k = 0; while ((T.A().y > 0.001 || T.A().mode === 'air') && k < 200) { T.step(1); k++; } return k; };
  });
  add('Wall climb: a jump into the wall, holding toward it: he takes hold and climbs', () => {
    const k = wallUp(); const y0 = T.A().y; T.step(15); const y1 = T.A().y;
    return { ok: T.A().mode === 'wall' && y1 > y0 + 0.5 && T.A().x <= -6.95, info: `on the wall after ${k}f, y ${y0.toFixed(2)} -> ${y1.toFixed(2)}, x ${T.A().x.toFixed(2)}` };
  });
  add('Wall cling: after half a second of climbing he holds still while you hold toward it, then drops', () => {
    wallUp(); T.step(32); const y0 = T.A().y, m0 = T.A().mode; T.step(10); const y1 = T.A().y, m1 = T.A().mode; T.step(30);
    return { ok: m0 === 'wall' && m1 === 'wall' && Math.abs(y1 - y0) < 0.02 && T.A().mode !== 'wall', info: `${m0} ${y0.toFixed(2)} -> ${m1} ${y1.toFixed(2)} -> ${T.A().mode}` };
  });
  add('Letting go of the wall drops him', () => {
    wallUp(); T.step(10); T.dir(5); T.step(3); return { ok: T.A().mode === 'air' && T.A().vy <= 0.01, info: T.A().mode + ' vy ' + T.A().vy.toFixed(2) };
  });
  add('Wall jump: up off the wall, away from it ("Wall jump")', () => {
    wallUp(); T.step(8); T.dir(9); T.step(3); T.dir(5); const vx = T.A().vx, vy = T.A().vy;
    return { ok: T.A().mode === 'air' && vx > 3 && vy > 4 && fl('Wall jump'), info: `vx ${vx.toFixed(2)} vy ${vy.toFixed(2)} ` + __fl.join('|') };
  });
  add('The wall: once a jump (after a wall jump it won’t take hold again)', () => {
    wallUp(); T.step(8); T.dir(9); T.step(3); T.dir(4); T.step(40); return { ok: T.A().mode !== 'wall', info: T.A().mode + ' x ' + T.A().x.toFixed(2) };
  });
  add('Wall Rebound (j.236B from the wall; the 236 takes the stick off it, a short grace): off it at them, an overhead, no Dash Charge', () => {
    // (it comes down at an angle and stops at the floor: from this low on the wall it reaches about 2.4 m out)
    wallUp({ res: 0, dummy: 'crouch' }); T.B().x = -4.6; T.step(10); T.motion('236', 'B', 2); T.dir(5); T.step(50);
    return { ok: T.log.includes('A:wallRebound') && hpLost() > 0 && T.A().res === 0, info: T.log.join() + ' hp-' + hpLost() + ' ' + __hl.join('>') };
  });
  add('Wall Rebound only from the wall: not later in the fall', () => {
    wallUp(); T.step(8); T.dir(5); T.step(20); T.motion('236', 'B', 2); T.dir(5); T.step(20); return { ok: !T.log.includes('A:wallRebound'), info: T.log.join() };
  });
  add('Any air attack comes off the wall (j.C)', () => {
    wallUp(); T.step(10); press('C'); T.step(20); return { ok: T.log.includes('A:jC'), info: T.log.join() };
  });
  add('Fast fall (j.22, no button): straight down, faster; lands sooner', () => {
    T.reset(-3.4, 3.4); T.dir(8); T.step(4); T.dir(5); const a = airFrames();
    T.reset(-3.4, 3.4); T.dir(8); T.step(4); T.dir(5); until(() => T.A().vy < 2, 40); T.dir(2); T.step(2); T.dir(5); T.step(2); T.dir(2); T.step(2); T.dir(5); const vy = T.A().vy; const b = airFrames();
    return { ok: vy <= -12.9 && b < a - 6, info: `vy ${vy.toFixed(2)}; ${a}f normally, ${b}f with it` };
  });
  add('Fast fall: once a jump', () => {
    T.reset(-3.4, 3.4); T.dir(8); T.step(4); T.dir(5); until(() => T.A().vy < 5, 40); for (let i = 0; i < 2; i++) { T.dir(2); T.step(2); T.dir(5); T.step(2); T.dir(2); T.step(2); T.dir(5); if (!i) { T.A().vy = 6; T.step(2); } }
    return { ok: T.A().vy > 0, info: 'vy after the second ' + T.A().vy.toFixed(2) };
  });
  add('Double jump: twice in all, not three times', () => {
    T.reset(-3.4, 3.4); T.dir(8); T.step(3); T.dir(5); T.step(8); T.dir(8); T.step(3); T.dir(5); const v1 = T.A().vy; T.step(6); T.dir(8); T.step(3); T.dir(5); const v2 = T.A().vy;
    return { ok: v1 > 6 && v2 < v1 - 1, info: `after the 2nd ${v1.toFixed(2)}, after a 3rd try ${v2.toFixed(2)}` };
  });
  add('Air dash forward, once a jump; and back', () => {
    T.reset(-3.4, 3.4); T.dir(8); T.step(3); T.dir(5); T.step(8); const n0 = T.A().adash; T.dir(6); T.step(1); T.dir(5); T.step(1); T.dir(6); T.step(2); T.dir(5); const vx = T.A().vx, n1 = T.A().adash; T.step(14); T.dir(6); T.step(1); T.dir(5); T.step(1); T.dir(6); T.step(2); T.dir(5); const n2 = T.A().adash, vx2 = T.A().vx;
    T.reset(-3.4, 3.4); T.dir(8); T.step(3); T.dir(5); T.step(8); T.dir(4); T.step(1); T.dir(5); T.step(1); T.dir(4); T.step(2); T.dir(5); const bx = T.A().vx;
    return { ok: vx > 8 && n0 === 1 && n1 === 0 && n2 === 0 && bx < -5, info: `forward ${vx.toFixed(2)} (dashes ${n0} -> ${n1} -> ${n2}), again ${vx2.toFixed(2)}, back ${bx.toFixed(2)}` };
  });
  add('Falling Feather (j.E): twice a jump, each once the one before has resolved', () => {
    T.reset(-3.4, 3.4); T.dir(2); T.step(2); T.dir(8); T.step(3); T.dir(5); T.step(6); const out = [];
    // (each dart is made to run out as soon as the move is over, so the jump isn't over first)
    let n2 = 0; for (let i = 0; i < 3; i++) { press('E'); T.step(2); out.push(T.log.length); n2 = T.A().airN.jE; until(() => !T.A().mv, 40); for (const q of T.D().projs) if (q.F === T.A()) q.life = 0; T.step(2); }
    const air = T.A().y > 0.2;
    return { ok: out.join() === '1,2,2' && n2 === 2 && air, info: out.join() + ' count ' + n2 + ' still in the air ' + air + ' ' + T.log.join() + ' ' + __fl.join('|') };
  });
  add('Falling Feather: a second while the first is out is refused ("Still out")', () => {
    T.reset(-3.4, 3.4); T.dir(2); T.step(2); T.dir(8); T.step(3); T.dir(5); T.step(6); press('E'); until(() => !T.A().mv, 40); const out = mine(); press('E'); T.step(4);
    return { ok: out === 1 && T.log.join() === 'A:jE' && fl('Still out'), info: 'out ' + out + ' ' + T.log.join() + ' ' + __fl.join('|') };
  });
  add('Air shots: one a jump (j.236A, then j.236B in the same jump: no)', () => {
    T.reset(-3.4, 3.4); T.dir(2); T.step(2); T.dir(8); T.step(3); T.dir(5); T.step(4); press('236A'); until(() => !mine() && !T.A().mv, 60); press('236B'); T.step(10);
    return { ok: T.log.join() === 'A:jDarts', info: T.log.join() + ' ' + __fl.join('|') };
  });
  add('Air throw (Stooping Catch): j.B+C on a rival in the air', () => {
    T.reset(-0.8, 0.4); T.dir(8); T.step(3); T.dir(5); T.step(5); const A = T.A(), B = T.B(); B.mode = 'air'; B.x = A.x + 0.6; B.y = A.y; B.vy = A.vy; B.vx = 0; press('B+C'); T.step(60);
    return { ok: T.log.includes('A:airThrow') && hpLost() > 0, info: T.log.join() + ' hp-' + hpLost() };
  });
  add('Walk speed: forward 3.96 m/s, back 2.86 m/s (spec: 120% and 110%)', () => {
    T.reset(-3.4, 3.4); T.dir(6); T.step(10); const x0 = T.A().x; T.step(30); const f = (T.A().x - x0) * 2; T.dir(4); T.step(10); const x1 = T.A().x; T.step(30); const b = (x1 - T.A().x) * 2; T.dir(5);
    return { ok: Math.abs(f - 3.96) < 0.1 && Math.abs(b - 2.86) < 0.1, info: `forward ${f.toFixed(2)} back ${b.toFixed(2)}` };
  });
