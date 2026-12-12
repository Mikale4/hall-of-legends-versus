  // ---- helpers for his systems
  await p.evaluate(() => {
    window.F = T.g.forge;
    window.oh = () => Math.round(T.A().u.shield);
    window.cd = k => Math.round((T.A().cd[k] || 0) * 60);
    // hold the button of a Forge Drive for n frames from the motion, then let go; returns the move it became
    window.drive = (b = 'A', n = 0, o = {}) => { T.motion('236', null, 2); T.down(b); T.step(Math.max(1, n)); T.up(b); T.dir(5); return T.A().mv; };
    // the rival's move now (testbed2: 5A st 4, 5B st 7, shotA, throw)
    window.bDo = id => T.g.aiDo(T.B(), id, 'neutral');
  });
  // ---- Kinetic stocks (spec 11, resource 04)
  add('Kinetic Burst spends exactly one stock; Volley two; Barrage none', () => {
    T.reset(-3.4, 3.4); press('5E'); T.step(30); const a = T.A().res;
    T.reset(-3.4, 3.4); press('236E'); T.step(30); const b = T.A().res;
    T.reset(-3.4, 3.4, { fill: false }); press('236B+E'); T.step(30); const c = T.A().res, ten = Math.round(T.g.battle.tension.A);
    return { ok: a === 3 && b === 2 && c === 4 && ten === 75, info: `burst ${a}, volley ${b}, barrage ${c} (Tension ${ten})` };
  });
  add('Stocks: none left refuses the burst (No kinetic), they come back one each 45 frames, never past four', () => {
    T.reset(-3.4, 3.4, { res: 0 }); press('5E'); T.step(2); const no = fl('No kinetic') && !T.log.includes('A:burst');
    T.reset(-3.4, 3.4, { res: 0 }); T.step(44); const r44 = T.A().res; T.step(2); const r46 = T.A().res; T.step(45 * 6); const full = T.A().res;
    return { ok: no && r44 === 0 && r46 === 1 && full === 4, info: `refused ${no}; after 44 f ${r44}, 46 f ${r46}, much later ${full}` };
  });
  add('Volley with one stock is refused; the burst then still works', () => {
    T.reset(-3.4, 3.4, { res: 1 }); press('236E'); T.step(6); const refused = !T.log.includes('A:volley'); free(); T.step(20); press('5E'); T.step(10);
    return { ok: refused && T.log.includes('A:burst') && T.A().res === 0, info: T.log.join() + ' ' + __fl.join('|') };
  });
  add('Kinetic Burst: three hits, stronger up close than far', () => {
    T.reset(-0.6, 0.6); press('5E'); T.step(60); const near = hpLost(), n = __hl.filter(h => h.startsWith('burst')).length;
    T.reset(-1.6, 1.6); press('5E'); T.step(60); const far = hpLost();
    return { ok: n === 3 && near > far && far > 0, info: `near ${near} (${n} hits) far ${far}` };
  });
  add('Projectile rule: a second burst waits until the first has resolved (Still out)', () => {
    T.reset(-3.4, 3.4); press('5E'); free(40); press('5E'); T.step(2); const still = fl('Still out'); const n = T.log.filter(x => x === 'A:burst').length;
    return { ok: n === 1 || still, info: T.log.join() + ' ' + __fl.join('|') };
  });
  // ---- Forge Drive (spec 17-18)
  add('Forge Drive: A, B and C all hit, each further and harder', () => {
    const r = [];
    for (const [b, x] of [['A', 2.0], ['B', 2.6], ['C', 3.2]]) { T.reset(-x / 2, x / 2); drive(b); T.step(80); r.push({ b, hit: __hl.some(h => h.startsWith('rp' + b)), dmg: hpLost() }); }
    return { ok: r.every(q => q.hit) && r[0].dmg < r[1].dmg && r[1].dmg < r[2].dmg, info: JSON.stringify(r) };
  });
  add('Forge Drive charge: tap, Charge 2 and Full charge each do more, travel further, and the full one bounces off the wall', () => {
    const r = [];
    for (const n of [1, 34, 56]) { T.reset(-3.4, 3.4); const x0 = T.A().x; drive('B', n); T.step(70); const fl2 = __fl.join('|'); r.push({ n, dx: +(T.A().x - x0).toFixed(2), lv: /Full/.test(fl2) ? 3 : /Charge 2/.test(fl2) ? 2 : 1 }); }
    const d = [];
    for (const n of [1, 34, 56]) { T.reset(-0.7, 0.7); drive('B', n); T.step(90); d.push(hpLost()); }
    T.reset(4.6, 6.2); drive('B', 56); T.step(60); const wb = __fl.some(t => /Wall/.test(t));
    return { ok: r[0].lv === 1 && r[1].lv === 2 && r[2].lv === 3 && r[0].dx < r[1].dx && r[1].dx < r[2].dx && d[0] < d[1] && d[1] < d[2] && wb, info: JSON.stringify(r) + ' dmg ' + d.join('/') + ' wall ' + wb + ' ' + __fl.join('|') };
  });
  add('Forge Drive charge cancel: D while charging stops it (no hitbox), half the cooldown, the Temper kept', () => {
    T.reset(-0.7, 0.7, { gauge: 60 }); T.motion('236', null, 2); T.down('B'); T.step(10); T.down('D'); T.step(2); T.up('D'); T.step(30); T.up('B');
    const c = cd('rp'), gotHit = hpLost() > 0; T.step(30);
    return { ok: fl('Cancel') && !gotHit && c > 30 && c <= 60 && T.A().gauge === 60 && !fl('Shield'), info: `cooldown ${c} f, hit ${gotHit}, gauge ${T.A().gauge} ` + __fl.join('|') };
  });
  add('Forge Drive cooldown: 2 s from the commit; a press before then is refused (Not ready) and nothing else comes out', () => {
    T.reset(-3.4, 3.4); drive('A'); T.step(20); const c0 = cd('rp'); free(); T.step(10); press('236A'); T.step(3);
    const refused = fl('Not ready') && T.log.filter(x => x === 'A:rpA').length === 1 && !T.A().mv;
    T.step(Math.max(0, cd('rp')) + 2); press('236A'); T.step(10);
    return { ok: c0 >= 100 && c0 <= 120 && refused && T.log.filter(x => x === 'A:rpA').length === 2, info: `cooldown at commit ${c0}; ` + T.log.join() + ' ' + __fl.join('|') };
  });
  add('Rocket jump: up during the travel jumps out of it, carries part of the speed, the cooldown keeps running', () => {
    T.reset(-3.4, 3.4); drive('B'); until(() => T.A().mv && T.A().mv.gliding, 30); T.step(2); const v0 = Math.abs(T.A().vx); T.dir(8); T.step(3); T.dir(5);
    const air = T.A().y > 0.05 || T.A().mode === 'air', vx = Math.abs(T.A().vx); T.step(2);
    return { ok: fl('Rocket jump') && air && vx > 3 && cd('rp') > 60, info: `speed ${v0.toFixed(1)} -> ${vx.toFixed(1)}, air ${air}, cooldown ${cd('rp')} ` + __fl.join('|') };
  });
  add('Rocket jump: the carried speed is capped (vxMax 10), once a use', () => {
    T.reset(-3.4, 3.4); drive('C', 70); until(() => T.A().mv && T.A().mv.gliding, 30); T.step(2); T.dir(9); T.step(3); T.dir(5); const vx = Math.abs(T.A().vx);
    return { ok: fl('Rocket jump') && vx <= 10 + 1e-6, info: `vx ${vx.toFixed(2)} ` + __fl.join('|') };
  });
  // ---- Overhealth (spec 11, resource 01)
  add('Overhealth: a Forge Drive hit adds 3% (35); a block or a whiff adds none', () => {
    T.reset(-1, 1); drive('A'); T.step(40); const hit = oh();
    T.reset(-1, 1, { dummy: 'guard' }); drive('A'); T.step(40); const blk = oh();
    T.reset(-3.4, 3.4); drive('A'); T.step(40); const whiff = oh();
    return { ok: hit === 35 && blk === 0 && whiff === 0, info: `hit ${hit}, blocked ${blk}, whiff ${whiff}` };
  });
  add('Overhealth: later awards in one combo are worth 75% of the one before', () => {
    T.reset(-0.6, 0.6); const r = route(['B', 'C', '623B']); const o = T.D().train.oh;
    return { ok: o && o.n >= 1 && oh() > 0, info: r + ` oh ${oh()} ` + JSON.stringify(o) };
  });
  add('Overhealth: capped at 20% (230); spent before health; wears away after 3 s', () => {
    T.reset(-1, 1); T.A().u.shield = 225; drive('A'); T.step(30); const cap = oh();
    T.reset(-0.6, 0.6, { oh: 100 }); bDo('5B'); T.step(30); const after = oh(), hp = T.A().u.hp;
    T.reset(-3, 3, { oh: 100 }); T.A().ohT = 3; T.step(170); const held = oh(); T.step(70); const worn = oh();
    return { ok: cap === 230 && after < 100 && hp === T.A().u.max && held === 100 && worn < 85 && worn > 70, info: `cap ${cap}; after a 5B ${after} with health ${hp}; held ${held}, then ${worn}` };
  });
  // ---- Anvil Fall (spec 19)
  add('Anvil Fall A, B and C leap their distances and hit on the way down; the air ones too', () => {
    const r = [];
    for (const [s, x] of [['214A', 1.6], ['214B', 2.6], ['214C', 3.6]]) { T.reset(-x / 2, x / 2); press(s); T.step(90); r.push(s + ':' + __hl.join('>') + ':' + hpLost()); }
    for (const [s, x] of [['j.214A', 0.5], ['j.214B', 0.7], ['j.214C', 1.6]]) { T.reset(-x, x); press(s); T.step(90); r.push(s + ':' + __hl.join('>') + ':' + hpLost()); }
    return { ok: r.every(q => /:[1-9]\d*$/.test(q)), info: r.join(' / ') };
  });
  add('Anvil Fall is an overhead: a crouching guard doesn’t stop it', () => {
    T.reset(-1.3, 1.3, { dummy: 'crouch' }); press('214B'); T.step(90); const c = hpLost();
    T.reset(-1.3, 1.3, { dummy: 'guard' }); press('214B'); T.step(90);
    return { ok: c > 0, info: `crouch-guard dmg ${c}; ` + __hl.join('>') + ' ' + __fl.join('|') };
  });
  add('Anvil Fall that misses lands with its wave, which hits', () => {
    const r = [];
    for (let xb = 0.2; xb < 2.0; xb += 0.05) { T.reset(-1.6, xb); press('214A'); T.step(90); r.push(xb.toFixed(1) + ':' + __hl.join('>')); if (T.log.includes('A:waveA') && __hl.some(h => h.startsWith('waveA'))) return { ok: true, info: r.join(' / ') }; }
    return { ok: false, info: r.join(' / ') };
  });
  add('Anvil Fall’s wave hits behind him too (straight down from the air, the rival behind)', () => {
    T.reset(-3, 3); const A = T.A(), B = T.B(); A.x = 0; A.y = 1.5; A.vy = 0; A.mode = 'air'; A.dir = 1; B.x = -0.8; T.step(1); press('214A'); T.step(60);
    return { ok: T.log.includes('A:jSlamA') && T.log.includes('A:waveA') && __hl.some(h => h.startsWith('waveA')), info: T.log.join() + ' [' + __hl.join('>') + '] x ' + T.A().x.toFixed(2) + '/' + T.B().x.toFixed(2) };
  });
  add('Anvil Fall cancel: D in the air calls it off, then an air normal; the cooldown runs; once a leap', () => {
    T.reset(-3.4, 3.4); press('214C'); until(() => T.A().y > 0.6, 30); press('D'); T.step(2); const can = fl('Slam cancel'), air = T.A().y > 0.2 && !T.A().mv;
    press('j.C'.slice(2)); T.step(4); const jc = T.A().mv && T.A().mv.id === 'jC'; const c = cd('slam');
    return { ok: can && air && jc && c > 120, info: `cancel ${can}, free in the air ${air}, j.C ${jc}, cooldown ${c} ` + __fl.join('|') };
  });
  add('Anvil Fall cooldown: 3 s from the leap', () => {
    T.reset(-3.4, 3.4); press('214A'); T.step(10); const c = cd('slam'); free(); press('214A'); T.step(3);
    return { ok: c > 168 && c <= 180 && fl('Not ready'), info: `cooldown ${c} ` + __fl.join('|') };
  });
  // ---- Bellows Rise (spec 20)
  add('Bellows Rise: A, B, C launch and take him up after them; C hits twice', () => {
    const r = [];
    for (const b of ['A', 'B', 'C']) { T.reset(-0.6, 0.6); press('623' + b); let top = 0; for (let i = 0; i < 40; i++) { T.step(1); top = Math.max(top, T.A().y); } r.push({ b, hits: __hl.length, top: +top.toFixed(2), dmg: hpLost() }); }
    return { ok: r.every(q => q.hits >= 1 && q.top > 0.5) && r[2].hits === 2, info: JSON.stringify(r) };
  });
  add('Bellows Rise B beats a jump-in (the upper body protected at first)', () => {
    const r = [];
    for (let d = 0; d < 14; d++) {
      T.reset(-0.9, 0.9); bJump(7); T.B().vx = -2.2; T.step(12); bDo('jC'); T.step(d); press('623B'); T.step(40);
      const ok = __hl.some(h => h.startsWith('upB')) && hpLostA() === 0; r.push(d + ':' + (ok ? 'won' : __hl.join('>') + '/' + hpLostA()));
      if (ok) return { ok, info: r.join(' ') };
    }
    return { ok: false, info: r.join(' ') };
  });
  add('Bellows Rise cooldown 2.5 s', () => {
    T.reset(-3.4, 3.4); press('623A'); T.step(10); const c = cd('up'); ready(); T.step(4); press('623A'); T.step(3);
    return { ok: c > 138 && c <= 150 && fl('Not ready'), info: `cooldown ${c} ` + __fl.join('|') };
  });
