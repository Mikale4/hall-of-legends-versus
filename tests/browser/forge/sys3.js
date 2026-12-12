  await p.evaluate(() => {
    // a reversal: the motion in, the rival's 5B (start-up 7) begins, k frames later the button: the 5B lands on his frame 7 - k
    window.rev = (cmd, k = 3, id = '5B') => { const m = /^(\d+)([A-E](?:\+[A-E])?)$/.exec(cmd); T.reset(-0.6, 0.6); T.motion(m[1], null, 2); bDo(id); T.step(k); for (const b of m[2].split('+')) T.down(b); T.step(3); for (const b of m[2].split('+')) T.up(b); T.dir(5); };
  });
  // ---- EX (spec 23): Tension, cooldowns
  add('Every EX spends 25 Tension (Overclocked Systems needs something to give back)', () => {
    const EX = [['236A+C', 'rpEX'], ['214A+C', 'slamEX'], ['623A+C', 'upEX'], ['214B+D', 'pbEX'], ['236B+E', 'barrage'], ['22A+C', 'shatter'], ['421A+C', 'overclock'], ['j.214A+C', 'jSlamEX']];
    const bad = [];
    for (const [cmd, id] of EX) { T.reset(-3, 3, { fill: false, res: id === 'overclock' ? 0 : 4 }); press(cmd); T.step(12); const t = Math.round(T.g.battle.tension.A); if (!T.log.includes('A:' + id) || t !== 75) bad.push(`${cmd}: ${T.log.join()} ${t}`); T.up('D'); }
    return { ok: !bad.length, info: bad.join('; ') || 'all eight' };
  });
  add('Without the Tension, each EX does its plain version', () => {
    const EX = [['236A+C', 'rpA'], ['214A+C', 'slamA'], ['623A+C', 'upA'], ['214B+D', 'pb'], ['236B+E', 'volley'], ['22A+C', 'gz'], ['j.214A+C', 'jSlamA']];
    const bad = [];
    for (const [cmd, id] of EX) { T.reset(-3, 3, { fill: false, ten: 10 }); press(cmd); T.step(12); if (!T.log.includes('A:' + id)) bad.push(`${cmd}: ${T.log.join()}`); T.up('D'); }
    return { ok: !bad.length, info: bad.join('; ') || 'all seven' };
  });
  add('The EX Forge Drive, Anvil Fall, Bellows Rise and Absolute Quench work through their cooldowns and start them again', () => {
    const r = [];
    for (const [cmd, id, k] of [['236A+C', 'rpEX', 'rp'], ['214A+C', 'slamEX', 'slam'], ['623A+C', 'upEX', 'up'], ['214B+D', 'pbEX', 'pb']]) {
      T.reset(-3, 3); T.A().cd[k] = 2; press(cmd); T.step(30); r.push(id + ':' + T.log.includes('A:' + id) + ':' + cd(k)); T.up('D');
    }
    return { ok: r.every(q => /:true:(\d+)$/.test(q) && +q.split(':')[2] > 60), info: r.join(' ') };
  });
  add('Overclocked Systems halves every cooldown and gives back two stocks; refused when there is nothing to give', () => {
    T.reset(-3, 3, { res: 1 }); Object.assign(T.A().cd, { rp: 2, slam: 3, pb: 3, up: 2.5 }); press('421A+C'); T.step(30);
    const c = ['rp', 'slam', 'pb', 'up'].map(cd), res = T.A().res;
    T.reset(-3, 3, { res: 4 }); press('421A+C'); T.step(6); const refused = fl('Already full') && !T.log.includes('A:overclock');
    return { ok: c[0] < 70 && c[1] < 100 && c[2] < 100 && c[3] < 85 && res === 3 && refused, info: `cooldowns ${c.join('/')}, stocks ${res}; refused when full ${refused} ` + __fl.join('|') };
  });
  add('Absolute Quench: 15% through, more Temper', () => {
    quench('5B', 10, '214B+D'); const ab = T.D().train.absorb, hp = hpLostA(); T.up('D');
    return { ok: T.log.includes('A:pbEX') && ab && Math.round(ab.gain) === 31 && hp > 0 && hp <= 8, info: `hp ${hp} ` + JSON.stringify(ab) + ' ' + T.log.join() };
  });
  add('Overdrive Bellows Rise is invulnerable as it starts (beats a meaty 5B), three hits', () => {
    rev('623A+C', 3); T.step(150);
    return { ok: __hl.filter(h => h.startsWith('upEX')).length === 3 && hpLostA() === 0, info: __hl.join('>') + ` his hp lost ${hpLostA()}` };
  });
  add('Kinetic Barrage: six hits, the last lifts them', () => {
    T.reset(-0.7, 0.7, { fill: false }); press('236B+E'); T.step(150);
    return { ok: __hl.filter(h => h.startsWith('barrage')).length === 6 && fl('Lift'), info: __hl.join('>') + ' ' + __fl.join('|') };
  });
  add('Ground Zero and Earth Shatter hit both sides', () => {
    T.reset(-0.6, 0.6); T.A().dir = -1; T.step(1); press('22C'); T.step(50); const a = __hl.some(h => h.startsWith('gz'));
    T.reset(-0.6, 0.6); T.A().dir = -1; T.step(1); press('22A+C'); T.step(60); const b = __hl.filter(h => h.startsWith('shatter')).length;
    return { ok: a && b === 3, info: `gz ${a}, shatter ${b} hits` };
  });
  // ---- Dominion Step, the command grab
  add('Dominion Step: a step in, then any ground normal or the grab out of it; not twice in a row', () => {
    T.reset(-1.6, 1.6); const x0 = T.A().x; press('22B'); T.step(8); press('5B'); T.step(30); const a = T.log.join(), dx = T.A().x - x0;
    T.reset(-3, 3); press('22B'); T.step(14); press('22B'); T.step(4); const twice = T.log.filter(x => x === 'A:dstep').length;
    return { ok: a === 'A:dstep,A:5B' && dx > 1 && twice === 1, info: `${a} dx ${dx.toFixed(2)}; twice: ${twice} ` + __fl.join('|') };
  });
  add('Gravitational Crush: a command grab (beats a guard, not teched), its scene, 165 damage; out of reach it whiffs', () => {
    T.reset(-0.5, 0.5, { dummy: 'guard', tech: true }); press('632146B'); const s = sceneRun(); const d = hpLost();
    T.reset(-1.4, 1.4); press('632146B'); T.step(60); const miss = hpLost() === 0 && fl('Whiff');
    return { ok: s.sc && s.sc.id === 'crush' && d >= 150 && miss, info: `scene ${JSON.stringify(s)} dmg ${d}; far: whiff ${miss}` };
  });
  // ---- supers (spec 24)
  add('Fist of Dominion: the punch lands, then its scene; one bar of Tension', () => {
    T.reset(-1.6, 1.6, { fill: false }); press('236236C'); T.step(2); const t = Math.round(T.g.battle.tension.A); const s = sceneRun(900); const d = hpLost();
    return { ok: s.sc && s.sc.id === 'fist' && d >= 300 && t === 50, info: `scene ${JSON.stringify(s)} dmg ${d} Tension ${t}` };
  });
  add('Rising Catastrophe: invulnerable rising start (beats a meaty 5B), then its scene', () => {
    rev('236236B', 3); const s = sceneRun(900);
    return { ok: s.sc && s.sc.id === 'catastrophe' && hpLost() >= 250 && hpLostA() === 0, info: `scene ${JSON.stringify(s)} dmg ${hpLost()} his hp lost ${hpLostA()}` };
  });
  add('Unbreakable Will: Tempered at once with Forge Drive back, 8 s, cooldowns faster, then it ends', () => {
    T.reset(-3, 3); T.A().cd.rp = 2; T.A().cd.slam = 3; press('214214D'); until(() => T.A().form, 60); const on = T.A().emp && cd('rp') === 0;
    const s0 = cd('slam'); T.step(60); const s1 = cd('slam');
    T.step(480); const off = !T.A().form;
    return { ok: on && s0 - s1 >= 85 && off && fl('Will spent'), info: `on ${on}, slam ${s0} -> ${s1} in 60 f; off ${off} ` + __fl.join('|') };
  });
  add('Unbreakable Will: Overhealth up to 25%, and its end takes back what’s over 20%', () => {
    T.reset(-3, 3); press('214214D'); until(() => T.A().form, 60); T.A().u.shield = 280; T.step(2); const cap = oh();
    T.step(500); const after = oh();
    return { ok: cap > 260 && cap <= 288 && after <= 230, info: `during ${cap}, after ${after}` };
  });
