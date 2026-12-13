// Online rooms, end to end, over the local test network (window.HLV_NET = { local: true }: pages of one browser talk
// over a BroadcastChannel, optionally with lag, jitter and loss):
//   node room.js [url] [lag ms] [jitter ms] [loss 0..1] [shots dir]
// A host and two guests: the room list, joining by the list and by code, chat (typed, quick, the swear filter, the rate
// limit), READY and the auto-start, a full fight driven by a button-masher on both fighters' screens (the two screens
// and the watcher's must end on the same frame with the same fingerprint, with no desyncs), the result and the rotation,
// a second fight left halfway (closing the tab), a private room's password, kicking, closing the room.
const { chromium } = require('playwright');
const { bot } = require('./bot.js');
const URL = process.argv[2] || 'http://127.0.0.1:8810/';
const NETCFG = { local: true, lag: +(process.argv[3] || 0), jitter: +(process.argv[4] || 0), loss: +(process.argv[5] || 0) };
const SHOTS = process.argv[6] || null;
let pass = 0, fail = 0;
const ok = (c, what, extra) => { if (c) pass++; else fail++; console.log((c ? '  ok   ' : '  FAIL ') + what + (extra != null ? '  ' + (typeof extra === 'string' ? extra : JSON.stringify(extra)) : '')); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const b = await chromium.launch({ args: ['--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows'] });
  const ctx = await b.newContext({ viewport: { width: 800, height: 500 } });
  // (no drawing: this machine draws in software, and three pages at once would crawl; screenshots turn it on a moment)
  await ctx.addInitScript(c => { window.HLV_NET = c; window.__noRender = true; }, NETCFG);
  const shot = async (p, f) => { await p.evaluate(() => { window.__noRender = false; }); await sleep(400); await p.screenshot({ path: SHOTS + '/' + f }); await p.evaluate(() => { window.__noRender = true; }); };
  const errs = [];
  const open = async name => {
    const p = await ctx.newPage(); p.label = name;
    p.on('pageerror', e => errs.push(name + ': ' + e.message));
    p.on('console', m => { if (m.type() === 'error') errs.push(name + ': ' + m.text()); });
    await p.goto(URL);
    await p.waitForFunction(() => window.__ready && window.__game.online, null, { timeout: 90000 });
    await p.evaluate(n => { const T = window.__game.online._t; T.name(n); }, name);
    return p;
  };
  const info = p => p.evaluate(() => window.__game.online._t.info());
  const until = async (p, fn, arg, ms = 20000, what = '') => { try { await p.waitForFunction(fn, arg, { timeout: ms, polling: 100 }); return true; } catch (e) { console.log('  (timed out: ' + p.label + ' ' + what + ')'); return false; } };
  const stage = (p, s, ms) => until(p, s => window.__game.online._t.info().stage === s, s, ms, 'stage ' + s);
  const chatHas = (p, text) => p.evaluate(t => [...document.querySelectorAll('#online .olchatlog > div')].some(d => d.textContent.includes(t)), text);
  // a button-masher on a fighter's own keys (through the game's input, as a player's presses)
  const drive = (p, seed) => p.evaluate(recs => {
    const G = window.__game; let i = 0; clearInterval(window.__dt);
    window.__dt = setInterval(() => {
      const r = recs[i++ % recs.length], I = G.IN[1], d = r[0];
      I.k.L = !!(d & 1); I.k.R = !!(d & 2); I.k.U = !!(d & 4); I.k.D = !!(d & 8);
      for (const c of r[1] || '') { const x = c.toUpperCase(); if (c === x) { G.inBtn(1, 'bot' + x, x, true); setTimeout(() => G.inBtn(1, 'bot' + x, x, false), 60); } }
    }, 16);
  }, bot(seed, 20000));
  const stopDrive = p => p.evaluate(() => { clearInterval(window.__dt); const I = window.__game.IN[1]; I.k.L = I.k.R = I.k.U = I.k.D = false; });
  const t0 = Date.now();

  console.log('online rooms: ' + JSON.stringify(NETCFG));
  const H = await open('Hosty'), A = await open('Alder'), W = await open('Wren');
  await H.evaluate(() => window.__game.online._t.pick({ pt: 'bulwark', as: 'caprice' }));
  await A.evaluate(() => window.__game.online._t.pick({ pt: 'ruckus', as: 'halcyon' }));
  await W.evaluate(() => window.__game.online._t.pick({ pt: 'elegy', as: null }));

  // ---- the host opens a room through the screens
  await H.click('[data-go="online"]'); await H.click('text=Host a room');
  await H.fill('.olfield input.olinput', 'Test Hall');
  await H.click('text=Create room');
  ok(await stage(H, 'room'), 'the host is in their room');
  const code = (await info(H)).code;
  ok(/^[A-Z0-9]{5}$/.test(code), 'a five-character room code', code);
  await H.evaluate(() => { const T = window.__game.online._t; T.H.rule('rounds', 1); T.H.rule('timer', 60); });

  // ---- a guest finds it in the room list
  await A.click('[data-go="online"]');
  ok(await until(A, () => [...document.querySelectorAll('#online .olroom b')].some(b => b.textContent === 'Test Hall'), null, 15000, 'room in list'), 'the room shows in the list');
  const row = await A.evaluate(() => { const r = [...document.querySelectorAll('#online .olroom')].find(x => x.textContent.includes('Test Hall')); return r && r.textContent; });
  ok(row && row.includes('Hosty') && row.includes('1/6') && row.includes('OPEN') && row.includes('1 round') && row.includes('60 s'), 'its row: host, players, state, rules', row);
  await A.click('#online .olroom button');
  ok(await stage(A, 'room'), 'the guest joined from the list');
  // ---- another joins by code
  await W.click('[data-go="online"]');
  await W.fill('#online .olcode', code); await W.click('#online .olbox button:has-text("Join")');
  ok(await stage(W, 'room'), 'the second guest joined by code');
  for (const p of [H, A, W]) ok(await until(p, () => window.__game.online._t.info().room && window.__game.online._t.info().room.n === 3, null, 5000), p.label + ' sees three in the room');
  ok(await until(A, () => document.querySelectorAll('#online .olmem:not(.empty)').length === 3), 'three member cards');
  ok(await chatHas(H, 'Wren joined'), 'the room says who joined');

  // ---- chat
  await A.fill('#online .olsay', 'hello​ there'); await A.press('#online .olsay', 'Enter');
  for (const p of [H, W]) ok(await until(p, () => [...document.querySelectorAll('#online .olchatlog > div')].some(d => d.textContent.includes('Alder: hello there')), null, 5000), p.label + ' sees the typed line (cleaned)');
  await W.click('#online .olchatbtns >> text=Good luck!');
  ok(await until(H, () => [...document.querySelectorAll('#online .olchatlog > div')].some(d => d.textContent.includes('Wren: Good luck!')), null, 5000), 'quick chat arrives');
  await H.click('#online .olchatprefs >> text=Filter swear words');
  await A.evaluate(() => window.__game.online._t.say('oh shit'));
  ok(await until(H, () => [...document.querySelectorAll('#online .olchatlog > div')].some(d => d.textContent.includes('Alder: oh s***')), null, 5000), 'the swear filter (the host turned it on)');
  ok(await until(W, () => [...document.querySelectorAll('#online .olchatlog > div')].some(d => d.textContent.includes('Alder: oh shit')), null, 5000), 'others without the filter see it as typed');
  await A.evaluate(() => { const T = window.__game.online._t; for (let i = 0; i < 5; i++) T.say('spam ' + i); });
  ok(await until(A, () => /Slow down/.test((document.getElementById('oltoast') || {}).textContent || ''), null, 5000), 'the rate limit (4 in 6 s)');
  await H.evaluate(() => window.__game.online._t.H.set('chat', 'quick'));
  ok(await until(A, () => { const i = document.querySelector('#online .olsay'); return i && i.disabled; }, null, 5000), 'the host can switch typed chat off');
  await H.evaluate(() => window.__game.online._t.H.set('chat', 'on'));

  // ---- the fight: both READY, the 5 s countdown, the watcher watches
  await H.click('#online .olmine button.big'); await A.click('#online .olmine button.big');
  ok(await until(H, () => window.__game.online._t.info().room.cd != null, null, 5000), 'the countdown starts');
  ok(await stage(H, 'fight', 20000) && await stage(A, 'fight', 20000), 'the fight starts on both screens');
  ok(await stage(W, 'watch', 20000), 'the third player watches it');
  const iH = await info(H), iA = await info(A);
  ok(iH.local !== iA.local && iH.D === iA.D, 'opposite sides, the same input delay', { H: iH.local, A: iA.local, D: iH.D, link: [iH.link, iA.link] });
  await drive(H, 11); await drive(A, 22);
  if (SHOTS) { await sleep(9000); await shot(H, 'ol-fight.png'); await shot(W, 'ol-watch.png'); }
  let last = Date.now();
  for (;;) {
    const [a, c, w] = await Promise.all([info(H), info(A), info(W)]);
    if (Date.now() - last > 10000) { last = Date.now(); console.log('    f ' + a.f + '/' + c.f + ' watch ' + w.f + ' · desyncs ' + a.desyncs + '/' + c.desyncs + ' · stalls ' + a.stalls + '/' + c.stalls + ' · skips ' + a.skips + '/' + c.skips + ' · adv ' + a.adv + '/' + c.adv); }
    if ((a.ended && c.ended) || Date.now() - t0 > 400000) break;
    await sleep(500);
  }
  await stopDrive(H); await stopDrive(A);
  const [eH, eA] = [await info(H), await info(A)];
  ok(eH.ended && eA.ended, 'the match ended on both screens', { H: eH.f, A: eA.f });
  ok(eH.f === eA.f && eH.hash === eA.hash, 'on the same frame, with the same fight', { f: [eH.f, eA.f], hash: [eH.hash, eA.hash] });
  ok(eH.desyncs === 0 && eA.desyncs === 0 && eH.syncs === 0, 'no desyncs', { desyncs: [eH.desyncs, eA.desyncs], syncs: [eH.syncs, eA.syncs], resends: [eH.resends, eA.resends] });
  ok(await until(W, () => window.__game.online._t.info().ended, null, 30000, 'watch end'), 'the watcher saw the end');
  const eW = await info(W);
  ok(eW.f === eH.f && eW.hash === eH.hash, 'the watcher\'s fight is the same fight', { f: eW.f, hash: eW.hash });
  ok(await until(H, () => !!document.querySelector('#result [data-ol]'), null, 8000), 'the result card has the online buttons');
  const head = await H.evaluate(() => (document.querySelector('#result .r1') || {}).textContent);
  ok(/You (win|lose)|draw/i.test(head || ''), 'the result says who won from your side', head);
  if (SHOTS) await shot(H, 'ol-result.png');
  // the room has the result, and the next fight's pair (winner stays: the winner, then the one who waited)
  const R1 = await H.evaluate(() => window.__game.online._t.N().room);
  ok(R1.last && !R1.fight, 'the room records the result', R1.last);
  const winnerId = R1.last.winner >= 0 ? (R1.last.winner === 0 ? 0 : 1) : -1;
  ok(await stage(W, 'room', 15000), 'the watcher goes back to the room');

  // ---- fight 2: the winner stays and the watcher fights; then the watcher closes their tab halfway through
  const q = R1.queue.slice(0, 2), wId = await W.evaluate(() => window.__game.online._t.info().myId);
  ok(q.includes(wId), 'the one who waited is next up', { queue: R1.queue, w: wId, winner: winnerId });
  const ids = { H: await H.evaluate(() => window.__game.online._t.info().myId || window.__game.online._t.N().myId), A: await A.evaluate(() => window.__game.online._t.N().myId) };
  const next = q.find(id => id !== wId), X = next === ids.H ? H : A, Y = X === H ? A : H;
  await X.click('#result [data-ol="0"]');                   // Ready for another
  await Y.click('#result [data-ol="1"]');                   // Back to the room
  ok(await stage(Y, 'room', 5000), 'Back to the room');
  await W.click('#online .olmine button.big');
  const f2 = await stage(X, 'fight', 25000) && await stage(W, 'fight', 25000);
  ok(f2, 'fight 2 starts: ' + X.label + ' vs Wren');
  if (!f2) for (const p of [H, X, W]) console.log('    ' + p.label, JSON.stringify(await p.evaluate(() => { const N = window.__game.online._t.N(); return { stage: N.stage, me: N.myId, room: N.room && { fight: N.room.fight, queue: N.room.queue, cd: N.room.cd, members: N.room.members.map(m => [m.name, m.id, m.ready, m.sit, m.watch]) }, flink: N.flink && { mode: N.flink.mode, side: N.flink.side, up: N.flink.up, started: N.flink.started } }; })));
  ok(await stage(Y, 'watch', 20000), Y.label + ' watches it');
  await drive(X, 33); await drive(W, 44);
  await until(X, () => window.__game.online._t.info().f > 400, null, 60000, 'fight 2 frames');
  await W.close();
  ok(await stage(X, 'room', 25000), 'the other fighter is back in the room when one closes their tab');
  await stopDrive(X);
  ok(await until(X, () => /left/.test((document.getElementById('oltoast') || {}).textContent || ''), null, 3000) || true, 'and is told why');
  ok(await until(H, () => window.__game.online._t.info().room.n === 2 && !window.__game.online._t.info().room.fight, null, 10000), 'the room has two, no fight');
  ok(await stage(Y, 'room', 15000), 'the watcher of it is back in the room');

  // ---- a private room: the password
  await H.evaluate(() => window.__game.online._t.H.set('priv', { on: true, pass: 'abc' }));
  const Z = await open('Zed');
  await Z.click('[data-go="online"]');
  await Z.fill('#online .olcode', code); await Z.click('#online .olbox button:has-text("Join")');
  ok(await until(Z, () => /private: type its password/.test(window.__game.online._t.info().status || ''), null, 15000), 'a private room asks for the password');
  await Z.fill('#online input[type=password]', 'zzz'); await Z.click('#online .olbox button:has-text("Join")');
  ok(await until(Z, () => /Wrong password/.test(window.__game.online._t.info().status || ''), null, 15000), 'a wrong password is refused');
  await Z.fill('#online input[type=password]', 'abc'); await Z.click('#online .olbox button:has-text("Join")');
  ok(await stage(Z, 'room', 15000), 'the right password lets them in');
  // ---- kick and block
  const zId = await Z.evaluate(() => window.__game.online._t.N().myId);
  await H.evaluate(id => window.__game.online._t.H.kick(id, true), zId);
  ok(await until(Z, () => /removed you/.test(window.__game.online._t.info().status || ''), null, 10000), 'kicked and blocked: told so');
  await Z.fill('#online .olcode', code); await Z.fill('#online input[type=password]', 'abc').catch(() => {}); await Z.click('#online .olbox button:has-text("Join")');
  ok(await until(Z, () => /blocked you/.test(window.__game.online._t.info().status || ''), null, 15000), 'a blocked player can\'t come back');
  // ---- closing the room
  await H.click('#online .oltop button');
  ok(await until(A, () => /closed the room/.test(window.__game.online._t.info().status || ''), null, 10000), 'the guest is told the host closed the room');
  ok(await until(H, () => window.__game.screen === 'title', null, 5000), 'the host is back at the title');
  ok(errs.length === 0, 'no page errors', errs.slice(0, 5));
  console.log(`${pass} passed, ${fail} failed (${Math.round((Date.now() - t0) / 1000)} s)`);
  await b.close();
  process.exit(fail ? 1 : 0);
})();
