// The key binder, end to end against the real build: rebinding, moves between slots and players, cancel,
// clear, refused keys, pad buttons (a fake pad), reset, persistence across a reload, and the new keys
// working in a fight, including a rebind made from the pause menu mid-match.
const { chromium } = require('playwright');
const url = process.argv[2] || 'http://127.0.0.1:8810/index.html';
const SK = 'hall-of-legends-vs';
let pass = 0, fail = 0;
const ok = (name, c, info) => { if (c) pass++; else fail++; console.log((c ? 'PASS ' : 'FAIL ') + name + (info !== undefined ? ' :: ' + JSON.stringify(info) : '')); };

(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 760 } });
  await ctx.addInitScript(() => {
    window.__pad = { connected: true, index: 0, id: 'fake pad', mapping: 'standard', buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] };
    window.__padOn = false;
    navigator.getGamepads = () => (window.__padOn ? [window.__pad] : []);
  });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const boot = async () => { await p.goto(url); await p.waitForFunction(() => window.__game && document.querySelector('#title button'), null, { timeout: 60000 }); };
  const store = () => p.evaluate(k => JSON.parse(localStorage.getItem(k) || 'null'), SK);
  const binds = async () => (await store()).binds;
  const msg = () => p.textContent('.bmsg');
  const slot = (pl, a, s) => `.kb[data-pl="${pl}"][data-a="${a}"][data-s="${s}"]`;
  const lab = (pl, a, s) => p.textContent(slot(pl, a, s));
  const pick = async (pl, a, s) => { await p.click(slot(pl, a, s)); await p.waitForTimeout(60); };
  const key = async code => { await p.keyboard.press(code); await p.waitForTimeout(80); };
  const padPress = async j => {
    await p.evaluate(j => { window.__pad.buttons[j] = { pressed: true, value: 1 }; }, j); await p.waitForTimeout(120);
    await p.evaluate(j => { window.__pad.buttons[j] = { pressed: false, value: 0 }; }, j); await p.waitForTimeout(120);
  };
  const owners = B => { const seen = {}, dup = []; for (const pl of [1, 2]) for (const [a, ks] of Object.entries(B.key[pl])) ks.forEach((k, s) => { if (!k) return; if (seen[k]) dup.push(k); seen[k] = `${pl}:${a}:${s}`; }); return dup; };

  await boot();
  await p.evaluate(k => localStorage.removeItem(k), SK);
  await boot();

  // open from the title
  await p.click('[data-go="keys"]'); await p.waitForTimeout(250);
  ok('Controls opens from the title with 68 slots', (await p.$$eval('.kb', bs => bs.length)) === 68);
  ok('defaults shown: P1 A is J', (await lab(1, 'A', 0)) === 'J', await lab(1, 'A', 0));

  // a plain rebind
  await pick(1, 'A', 0);
  ok('picking a slot waits for a key', (await lab(1, 'A', 0)).includes('Press') && (await msg()).startsWith('Press a key for player 1 A'), await msg());
  await key('KeyQ');
  ok('Q bound to P1 A', (await lab(1, 'A', 0)) === 'Q' && (await binds()).key[1].A[0] === 'KeyQ', await msg());

  // the same key elsewhere moves
  await pick(1, 'B', 0); await key('KeyQ');
  let B = await binds();
  ok('Q moves from P1 A to P1 B', B.key[1].B[0] === 'KeyQ' && B.key[1].A[0] === null && /it was player 1 A/.test(await msg()), await msg());
  ok('warning: P1 has no key for A', /No key for A: player 1/.test(await p.textContent('.bwarn').catch(() => '')));
  await pick(1, 'B', 0); await key('KeyQ');
  ok('same key again: "already"', /already player 1 B/.test(await msg()), await msg());

  // cancel two ways, clear, refused keys
  await pick(1, 'C', 0); await key('Escape');
  B = await binds();
  ok('Esc cancels and keeps the key', (await msg()) === 'Cancelled.' && B.key[1].C[0] === 'KeyL', await msg());
  await pick(1, 'C', 0); await pick(1, 'C', 0);
  ok('clicking the waiting slot again cancels', (await msg()) === 'Cancelled.' && (await lab(1, 'C', 0)) === 'L');
  await pick(1, 'C', 1); await key('KeyX');
  ok('alt key slot: X bound to P1 C', (await binds()).key[1].C[1] === 'KeyX', await msg());
  await pick(1, 'C', 1); await key('Backspace');
  ok('Backspace clears the slot', (await binds()).key[1].C[1] === null && /Cleared player 1 C \(alt key\)/.test(await msg()), await msg());
  await pick(1, 'D', 0); await key('Tab');
  ok('Tab is refused and the slot still waits', /can't be used/.test(await msg()) && (await lab(1, 'D', 0)).includes('Press'), await msg());
  await key('Escape');
  ok('after a refusal Esc still cancels', (await msg()) === 'Cancelled.' && (await binds()).key[1].D[0] === 'KeyI');

  // across players
  await pick(1, 'E', 1); await key('Comma');
  B = await binds();
  ok('P2\'s Comma moves to P1 E (alt)', B.key[1].E[1] === 'Comma' && B.key[2].A[0] === null && /it was player 2 A/.test(await msg()), await msg());
  ok('P2 keeps fighting on its other A key (Numpad1): no warning for P2', B.key[2].A[1] === 'Numpad1' && !(await p.$$eval('.bwarn', w => w.map(x => x.textContent).join('|'))).includes('player 2'));
  ok('no key is held twice', owners(B).length === 0, owners(B));

  // pad buttons through a fake pad
  await p.evaluate(() => { window.__padOn = true; }); await p.waitForTimeout(150);
  await pick(1, 'A', 'pad');
  ok('pad slot waits for a pad button', /Press a pad button for player 1 A \(pad\)/.test(await msg()), await msg());
  await padPress(8);
  ok('Back (8) bound to P1 A (pad)', (await binds()).pad[1].A === 8 && (await lab(1, 'A', 'pad')) === 'Back', await msg());
  await pick(1, 'B', 'pad'); await padPress(8);
  B = await binds();
  ok('Back moves from P1 A to P1 B (pad)', B.pad[1].B === 8 && B.pad[1].A == null && /it was player 1 A \(pad\)/.test(await msg()), await msg());
  await pick(1, 'C', 'pad'); await padPress(9);
  ok('Start cancels a pad pick', (await msg()) === 'Cancelled.' && (await binds()).pad[1].C === 1, await msg());
  await pick(1, 'C', 'pad'); await key('KeyQ');
  ok('a key press while waiting for a pad button is ignored', /Waiting for a pad button/.test(await msg()) && (await binds()).key[1].B[0] === 'KeyQ', await msg());
  await key('Escape');
  await p.evaluate(() => { window.__padOn = false; }); await p.waitForTimeout(100);

  // persistence
  await p.click('#controls .mx'); await p.waitForTimeout(150);
  await boot();
  B = await binds();
  ok('after a reload the bindings are kept', B.key[1].B[0] === 'KeyQ' && B.key[1].E[1] === 'Comma' && B.pad[1].B === 8);
  await p.click('[data-go="keys"]'); await p.waitForTimeout(250);
  ok('and the screen shows them', (await lab(1, 'B', 0)) === 'Q' && (await lab(1, 'B', 'pad')) === 'Back');

  // reset player 1
  await p.click('[data-reset="1"]'); await p.waitForTimeout(150);
  B = await binds();
  const D = { up: ['KeyW', null], A: ['KeyJ', null], B: ['KeyK', null], E: ['KeyO', null] };
  ok('reset puts P1 back on the defaults', Object.entries(D).every(([a, v]) => JSON.stringify(B.key[1][a]) === JSON.stringify(v)) && B.pad[1].A === 2 && B.pad[1].B === 3, { A: B.key[1].A, E: B.key[1].E, pad: B.pad[1] });
  ok('reset leaves P2 alone (Comma is free, not given back)', B.key[2].A[0] === null && B.key[2].A[1] === 'Numpad1', B.key[2].A);
  ok('no key is held twice after the reset', owners(B).length === 0, owners(B));
  await p.click('[data-reset="2"]'); await p.waitForTimeout(150);
  ok('reset P2: Comma back on P2 A', (await binds()).key[2].A[0] === 'Comma');

  // the new keys work in a fight
  await pick(1, 'B', 0); await key('KeyQ');
  await p.click('#controls .mx'); await p.waitForTimeout(150);
  await p.evaluate(() => window.__game.startMatch({ mode: 'training', A: { pt: 'bulwark', as: null }, B: { pt: 'bulwark', as: null } }));
  await p.waitForFunction(() => { const b = window.__game.battle; return b && b.duel && b.duel.f.A && b.duel.f.A.mode === 'idle'; }, null, { timeout: 30000 });
  await p.waitForTimeout(800);
  // the moves that start after a press (the fighter idle first; a move already running doesn't count)
  const moveAfter = async code => {
    await p.waitForFunction(() => { const F = window.__game.battle.duel.f.A; return F.mode === 'idle' && !F.mv; }, null, { timeout: 15000 });
    const tok = await p.evaluate(() => {
      const tok = (window.__tok || 0) + 1; window.__tok = tok; window.__seen = []; let was = null;
      const t = () => { if (window.__tok !== tok) return; const F = window.__game.battle.duel.f.A, id = F.mode === 'atk' && F.mv ? F.mv.id : null; if (id && id !== was) window.__seen.push(id); was = id; requestAnimationFrame(t); };
      t(); return tok;
    });
    await p.keyboard.down(code); await p.waitForTimeout(70); await p.keyboard.up(code); await p.waitForTimeout(900);
    return p.evaluate(tok => { window.__tok = tok + 1; return window.__seen; }, tok);
  };
  let seen = await moveAfter('KeyQ');
  ok('in a fight, Q now does B (5B)', seen.includes('5B'), seen);
  seen = await moveAfter('KeyK');
  ok('and the old B key (K) does nothing', seen.length === 0, seen);
  seen = await moveAfter('KeyJ');
  ok('untouched keys still work (J: 5A)', seen.includes('5A'), seen);

  // a rebind from the pause menu applies at once
  await p.evaluate(() => window.__game.togglePause(true)); await p.waitForTimeout(200);
  await p.click('[data-p="keys"]'); await p.waitForTimeout(250);
  ok('Controls opens from the pause menu', await p.isVisible('#controls.show'));
  await pick(1, 'C', 0); await key('KeyZ');
  await p.click('#controls .mx'); await p.waitForTimeout(150);
  await p.evaluate(() => window.__game.togglePause(false)); await p.waitForTimeout(400);
  seen = await moveAfter('KeyZ');
  ok('mid-match rebind: Z does C at once', seen.some(id => /C$/.test(id)), seen);

  // clean up
  await p.evaluate(k => localStorage.removeItem(k), SK);
  ok('no page errors', errs.length === 0, errs);
  console.log(`${pass}/${pass + fail} passed`);
  await b.close();
})();
