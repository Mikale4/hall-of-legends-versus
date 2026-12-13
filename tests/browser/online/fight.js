// Online fights, the harder cases, over the local test network:
//   node fight.js [url] [lag ms] [jitter ms] [loss 0..1]
// Two guests fight in a room whose host sits out and watches (the fighters link directly). Halfway, one screen's fight is
// pushed out of step on purpose: the fingerprints must catch it and the resync bring the two back together (and the
// watchers with them). A player who joins halfway catches up from the start and sees the same end. Then a rematch whose
// fighters can't link directly (it goes through the host), left halfway from the in-fight menu. Then Quick Match: the
// first player opens a room, the second lands in it, and their fight starts by itself.
const { chromium } = require('playwright');
const { bot } = require('./bot.js');
const URL = process.argv[2] || 'http://127.0.0.1:8810/';
const NETCFG = { local: true, lag: +(process.argv[3] || 0), jitter: +(process.argv[4] || 0), loss: +(process.argv[5] || 0) };
let pass = 0, fail = 0;
const ok = (c, what, extra) => { if (c) pass++; else fail++; console.log((c ? '  ok   ' : '  FAIL ') + what + (extra != null ? '  ' + (typeof extra === 'string' ? extra : JSON.stringify(extra)) : '')); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const b = await chromium.launch({ args: ['--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows'] });
  const ctx = await b.newContext({ viewport: { width: 800, height: 500 } });
  await ctx.addInitScript(c => { window.HLV_NET = c; window.__noRender = true; }, NETCFG);
  const errs = [], t0 = Date.now();
  const open = async name => {
    const p = await ctx.newPage(); p.label = name;
    p.on('pageerror', e => errs.push(name + ': ' + e.message));
    p.on('console', m => { if (m.type() === 'error') errs.push(name + ': ' + m.text()); });
    await p.goto(URL);
    await p.waitForFunction(() => window.__ready && window.__game.online, null, { timeout: 90000 });
    await p.evaluate(n => window.__game.online._t.name(n), name);
    return p;
  };
  const T = (p, fn, arg) => p.evaluate(fn, arg);
  const info = p => T(p, () => window.__game.online._t.info());
  const until = async (p, fn, arg, ms = 20000, what = '') => { try { await p.waitForFunction(fn, arg, { timeout: ms, polling: 100 }); return true; } catch (e) { console.log('  (timed out: ' + p.label + ' ' + what + ')'); return false; } };
  const stage = (p, s, ms) => until(p, s => window.__game.online._t.info().stage === s, s, ms, 'stage ' + s);
  const drive = (p, seed) => T(p, recs => {
    const G = window.__game; let i = 0; clearInterval(window.__dt);
    window.__dt = setInterval(() => {
      const r = recs[i++ % recs.length], I = G.IN[1], d = r[0];
      I.k.L = !!(d & 1); I.k.R = !!(d & 2); I.k.U = !!(d & 4); I.k.D = !!(d & 8);
      for (const c of r[1] || '') { const x = c.toUpperCase(); if (c === x) { G.inBtn(1, 'bot' + x, x, true); setTimeout(() => G.inBtn(1, 'bot' + x, x, false), 60); } }
    }, 16);
  }, bot(seed, 20000));
  const stopDrive = p => T(p, () => { clearInterval(window.__dt); const I = window.__game.IN[1]; I.k.L = I.k.R = I.k.U = I.k.D = false; });
  const joinCode = async (p, code) => { await p.click('[data-go="online"]'); await p.fill('#online .olcode', code); await p.click('#online .olbox button:has-text("Join")'); return until(p, () => ['room', 'watch'].includes(window.__game.online._t.info().stage), null, 20000, 'in the room'); };
  console.log('online fights: ' + JSON.stringify(NETCFG));

  // ---- a room: the host sits out and watches; two guests fight
  const H = await open('Hosty'), A = await open('Ash'), B = await open('Birch');
  await T(A, () => window.__game.online._t.pick({ pt: 'exodus', as: 'myriad' }));
  await T(B, () => window.__game.online._t.pick({ pt: 'palimpsest', as: 'cinnabar' }));
  await H.click('[data-go="online"]'); await H.click('text=Host a room'); await H.click('text=Create room');
  ok(await stage(H, 'room'), 'room open');
  const code = (await info(H)).code;
  await T(H, () => { const t = window.__game.online._t; t.H.rule('rounds', 1); t.H.rule('timer', 60); t.H.set('rot', 'host'); t.act({ t: 'sit', on: true }); });
  ok(await joinCode(A, code) && await joinCode(B, code), 'two guests in');
  await A.click('#online .olmine button.big'); await B.click('#online .olmine button.big');
  ok(await stage(A, 'fight', 25000) && await stage(B, 'fight', 25000), 'the guests fight');
  ok(await stage(H, 'watch', 20000), 'the host (sitting out) watches');
  const [iA, iB] = [await info(A), await info(B)];
  ok(iA.link === 'direct' && iB.link === 'direct', 'a direct link between the two guests', [iA.link, iB.link, 'D ' + iA.D]);
  await drive(A, 5); await drive(B, 6);

  // ---- out of step on purpose: Ash's screen moves Birch's fighter a little
  await until(A, () => window.__game.online._t.info().f > 600, null, 60000, 'frame 600');
  await T(A, () => { const D = window.__game.battle.duel; D.f.B.x += 0.37; });
  ok(await until(A, () => window.__game.online._t.info().syncs >= 1, null, 20000, 'resync') && await until(B, () => window.__game.online._t.info().syncs >= 1, null, 20000), 'the fingerprints catch it, and the two screens resync');
  await sleep(3000);
  const [sA, sB] = [await info(A), await info(B)];
  ok(sA.desyncs <= 2 && sB.desyncs <= 2 && sA.stage === 'fight' && sB.stage === 'fight', 'the fight goes on', { desyncs: [sA.desyncs, sB.desyncs], syncs: [sA.syncs, sB.syncs] });

  // ---- a player who joins halfway watches from the start, catching up
  await until(A, () => window.__game.online._t.info().f > 1500, null, 60000, 'frame 1500');
  const L = await open('Late');
  ok(await joinCode(L, code), 'a late player joins mid-fight');
  const lw = await stage(L, 'watch', 15000);
  ok(lw, 'and watches it');
  if (!lw) console.log('    ', JSON.stringify(await T(L, () => { const N = window.__game.online._t.N(); return { i: window.__game.online._t.info(), flog: N && N.flog && { D: N.flog.D, top: N.flog.top, over: N.flog.over, fid: N.flog.cfg.fid }, room: N && N.room && N.room.fight }; })), JSON.stringify(await T(H, () => { const N = window.__game.online._t.N(); return { flog: N.flog && { D: N.flog.D, top: N.flog.top, over: N.flog.over, fid: N.flog.cfg.fid }, fight: N.room.fight }; })));
  ok(await until(L, () => { const i = window.__game.online._t.info(); return i.watch && i.avail - i.f < 60; }, null, 30000, 'caught up'), 'catching up to the fight');

  for (;;) {
    const [a, c] = [await info(A), await info(B)];
    if ((a.ended && c.ended) || Date.now() - t0 > 400000) break;
    await sleep(500);
  }
  await stopDrive(A); await stopDrive(B);
  const [eA, eB] = [await info(A), await info(B)];
  ok(eA.ended && eB.ended && eA.f === eB.f && eA.hash === eB.hash, 'the match ends the same on both screens', { f: [eA.f, eB.f], hash: [eA.hash, eB.hash], desyncs: [eA.desyncs, eB.desyncs], syncs: [eA.syncs, eB.syncs] });
  for (const p of [H, L]) {
    const seen = await until(p, () => window.__game.online._t.info().ended, null, 40000, 'watch end');
    ok(seen, p.label + ' sees the end');
    if (!seen) console.log('    ', JSON.stringify(await T(p, () => { const N = window.__game.online._t.N(), G = window.__game.online._t.G(), L = N.flog; return { stage: N.stage, G: G && { f: G.f, ready: G.ready, busy: G.busy, ended: G.ended, same: G.log === L }, L: L && { top: L.top, D: L.D, over: !!L.over, pend: L.pend, snaps: Object.keys(L.snaps), at: G && [L.inputs[0][G.f], L.inputs[1][G.f], L.inputs[0][G.f + 1], L.inputs[1][G.f + 1]] }, net: !!window.__game.net.on, frame: !!(window.__game.net.on && window.__game.net.on.frame), battle: !!window.__game.battle }; })));
    const w = await info(p);
    ok(w.f === eA.f && w.hash === eA.hash, p.label + '\'s fight is the same (the resync copied to the watchers too)', { f: w.f, hash: w.hash });
  }

  // ---- the rematch: no direct link between them (it goes through the host); left from the menu
  for (const p of [A, B]) await T(p, () => { window.HLV_NET.noDirect = true; });
  await A.click('#result [data-ol="0"]'); await B.click('#result [data-ol="0"]');
  ok(await stage(A, 'fight', 30000) && await stage(B, 'fight', 30000), 'the rematch starts (host picks: the same two)');
  const [rA, rB] = [await info(A), await info(B)];
  ok(rA.link === 'relay' && rB.link === 'relay', 'through the host', [rA.link, rB.link, 'D ' + rA.D]);
  await drive(A, 7); await drive(B, 8);
  await until(A, () => window.__game.online._t.info().f > 500, null, 60000, 'frame 500');
  const [mA, mB] = [await info(A), await info(B)];
  ok(mA.desyncs === 0 && mB.desyncs === 0 && Math.abs(mA.f - mB.f) < 20, 'in step through the host', { f: [mA.f, mB.f], stalls: [mA.stalls, mB.stalls] });
  await stopDrive(A); await stopDrive(B);
  await A.keyboard.press('Escape');
  ok(await until(A, () => !!document.getElementById('olmenu'), null, 3000), 'Esc opens the online menu (an online fight can\'t pause)');
  ok(await T(A, () => !!window.__game.battle && !window.__game.battle.over), 'the fight goes on behind it');
  await A.click('#olmenu button:has-text("Leave the fight")');
  ok(await stage(A, 'room', 5000), 'Leave the fight: back in the room');
  ok(await stage(B, 'room', 20000), 'the other fighter is back in the room too');
  ok(await until(B, () => /left the fight/.test((document.getElementById('oltoast') || {}).textContent || ''), null, 3000), 'and told why', await T(B, () => (document.getElementById('oltoast') || {}).textContent));
  ok(await until(H, () => !window.__game.online._t.info().room.fight, null, 10000), 'the room has no fight on');
  for (const p of [A, B]) await T(p, () => { window.HLV_NET.noDirect = false; });

  // ---- Quick Match (the host closes the room first, so the list is empty)
  await H.click('#online .oltop button');
  for (const p of [L, A, B]) await stage(p, 'menu', 10000);
  const Q1 = await open('Quill'), Q2 = await open('Quince');
  await Q1.click('[data-go="online"]'); await Q1.click('#online .olquick button');
  ok(await stage(Q1, 'room', 20000), 'Quick Match with no rooms open: it opens one');
  ok((await info(Q1)).host, 'its own (public) room');
  await sleep(2500);
  await Q2.click('[data-go="online"]'); await Q2.click('#online .olquick button');
  ok(await stage(Q2, 'room', 20000), 'the second Quick Match lands in it');
  ok((await info(Q2)).code === (await info(Q1)).code, 'the same room');
  ok(await stage(Q1, 'fight', 30000) && await stage(Q2, 'fight', 30000), 'both ready: the fight starts by itself');
  await Q1.click('#olhud').catch(() => {});
  await Q1.keyboard.press('Escape'); await Q1.click('#olmenu button:has-text("Leave the fight")').catch(() => {});
  ok(errs.length === 0, 'no page errors', errs.slice(0, 5));
  console.log(`${pass} passed, ${fail} failed (${Math.round((Date.now() - t0) / 1000)} s)`);
  await b.close();
  process.exit(fail ? 1 : 0);
})();
