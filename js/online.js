// Online play: rooms of up to six (two fight, the rest watch and wait their turn), a public room list, room codes,
// chat, and fights played over the network. The same design as the owner's Knock//Back (js/online.js there), fitted
// to this game.
//
// - Links: js/net.js (WebRTC through PeerJS; the room list on public MQTT brokers; a BroadcastChannel stand-in for
//   tests). The host's browser keeps the room and passes it to everyone whenever it changes.
// - A fight: the two fighters link directly (through the host when they can't), measure the ping and agree on an input
//   delay; then each sends only its buttons, a frame at a time. The fight is deterministic (game.js "online"): every
//   screen steps the same frames with the same buttons and sees the same fight. A frame runs once both fighters'
//   buttons for it are in (lockstep); your own buttons are taken D frames ahead (the input delay, from the ping), so
//   theirs normally arrive in time. Versus's scenes (supers, intros, the rounds) run as live sequences that can't be
//   rewound, so there is no rollback (Knock//Back's guessing ahead): the delay does that job instead.
// - Fingerprints of the fight are compared every half second; if two screens ever differ (they shouldn't: different
//   browsers' maths is the one risk), the first fighter's numbers are copied to the other's at an agreed frame, and a
//   fight that keeps falling out of step is called off.
// - Watchers replay the fight from both fighters' buttons as the host passes them on (a few frames behind; someone
//   who comes in late catches up from the start, quickly and quietly).
// - A version check: every screen in a room runs the same code (a fingerprint of the game's own files), or the fight
//   couldn't play the same; the room list shows only rooms on your version.

import * as Net from './net.js';

let A = null;                                  // the game (game.js initOnline): its fight, screens and helpers
let VERSION = 'hlv-1';
let N = null;                                  // the session: the room you're in (or the menus of the online screen)
let G = null;                                  // the fight on your screen: yours, or one you watch

const STEP = 1 / 60, HASH_EVERY = 30, ROOM_MAX = 6, SILENT = 45000;
const ZERO = [0];
// the input delay for a ping: the frames a button needs to reach the other screen (half the round trip, plus half the
// spread of the pings measured, for a jittery line), and a little more for a lost packet sent again
const delayFor = (rtt, spread = 0) => Math.min(12, Math.max(2, Math.ceil((rtt + spread) / 2 / 16.7 + 1.2)));
const nextTask = (() => { const ch = new MessageChannel(), q = []; ch.port1.onmessage = () => { const r = q.shift(); if (r) r(); }; return () => new Promise(r => { q.push(r); ch.port2.postMessage(0); }); })();
const later = (ms, fn) => setTimeout(fn, ms);

/* ===================================================== chat
   Quick chat, and typed chat: plain text (shown as text, never as markup), 120 characters at most, no control or
   direction-flipping characters; four lines in six seconds at most. Each player can hide typed messages, mute someone
   for themselves, or turn on a swear filter (off by default); the host can switch typed chat off or mute someone for the
   whole room. */
const CHAT = ['GG!', 'Nice combo!', 'Good luck!', 'One more?', 'Ready!', 'Be right back', 'Wow!', 'Thanks for the fight!'];
const CHAT_MAX = 120;
const cleanText = t => String(t == null ? '' : t).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, '').replace(/\s+/g, ' ').trim().slice(0, CHAT_MAX);
const cleanName = t => cleanText(t).slice(0, 16);
const SWEARS = /\b(f+u+c+k|s+h+i+t|b+i+t+c+h|c+u+n+t|a+s+s+h+o+l+e|b+a+s+t+a+r+d|s+l+u+t|w+h+o+r+e|t+w+a+t|w+a+n+k|d+i+c+k+h+e+a+d|m+o+t+h+e+r+f+u+c+k)\w*/gi;
const PREFS_KEY = 'hlv.online';
const Prefs = (() => { let p = {}; try { p = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}') || {}; } catch (e) { p = {}; } return Object.assign({ name: '', pick: null, typed: true, filter: false, mute: [], autoWatch: true }, p); })();
const savePrefs = () => { try { localStorage.setItem(PREFS_KEY, JSON.stringify(Prefs)); } catch (e) { /* private mode */ } };
const shown = text => (Prefs.filter ? text.replace(SWEARS, w => w[0] + '*'.repeat(Math.max(1, w.length - 1))) : text);
const lineText = c => (c.text != null ? shown(c.text) : CHAT[c.i] || '');
const hiddenLine = c => c.text != null && (!Prefs.typed || Prefs.mute.includes(c.id));

const DENY = {
  version: 'That room is on a different version of the game. Reload the page (Ctrl+F5), ask them to do the same, and try again.',
  blocked: 'The host of that room has blocked you.',
  locked: 'That room is locked: its host isn\'t letting anyone new in.',
  full: 'That room is full.',
  pass: 'That room is private: type its password.',
  wrongpass: 'Wrong password. Try again.',
  bad: 'The room couldn\'t read your fighter. Pick again and retry.',
};

/* ===================================================== small things */
function h(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'style') e.style.cssText = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) e.append(c instanceof Node ? c : document.createTextNode(String(c)));
  return e;
}
const btn = (label, fn, cls = '', sub = null) => h('button', { type: 'button', class: cls || null, onclick: () => { A.sfx.ui(); fn(); } }, h('b', null, label), sub ? h('span', null, sub) : null);
const legend = k => (A.ROSTER[k] ? A.ROSTER[k].name : k);
const short = k => (k ? legend(k).split(' ')[0] : 'none');
const goodPick = p => !!p && A.KEYS.includes(p.pt) && (p.as == null || (A.KEYS.includes(p.as) && p.as !== p.pt));
const pickText = p => (p ? short(p.pt) + (p.as ? ' + ' + short(p.as) : '') : '');
function myPick() {
  if (goodPick(Prefs.pick)) return { pt: Prefs.pick.pt, as: Prefs.pick.as || null };
  const k = A.KEYS; return { pt: k[0], as: k[1] || null };
}
function myName() { if (!cleanName(Prefs.name)) { Prefs.name = 'Player ' + (100 + Math.floor(Math.random() * 900)); savePrefs(); } return cleanName(Prefs.name); }
const meInfo = () => ({ name: myName(), pick: myPick() });
const cleanInfo = me => (me && goodPick(me.pick) ? { name: cleanName(me.name) || 'Player', pick: { pt: me.pick.pt, as: me.pick.as || null } } : null);
let toastT = 0;
function toast(t) {
  let e = document.getElementById('oltoast');
  if (!e) { e = h('div', { id: 'oltoast', role: 'status' }); document.body.append(e); }
  e.textContent = t; e.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('show'), 3200);
}

/* ===================================================== the version
   A fingerprint of the game's own code (every script the page loaded from js/): two screens must run the same code for
   a fight to play the same on both. The room list is per version; a room refuses anyone on another. */
async function makeVersion() {
  let urls = [];
  try { urls = performance.getEntriesByType('resource').map(r => r.name).filter(u => /\/js\/[\w.-]+\.js(\?|$)/.test(u) && !/three\.(core|module)\.min\.js/.test(u)); } catch (e) { urls = []; }
  if (!urls.length) urls = ['game.js', 'engine.js', 'input.js', 'roster.js', 'online.js', 'net.js'].map(f => new URL('js/' + f, location.href).href);
  urls = [...new Set(urls.map(u => u.split('?')[0]))].sort();
  let hsh = 2166136261 >>> 0;
  for (const u of urls) {
    let t = '';
    try { const r = await fetch(u, { cache: 'force-cache' }); t = r.ok ? await r.text() : ''; } catch (e) { t = ''; }
    const s = u.slice(u.lastIndexOf('/') + 1) + '\n' + t;
    for (let i = 0; i < s.length; i++) { hsh ^= s.charCodeAt(i); hsh = Math.imul(hsh, 16777619) >>> 0; }
  }
  return 'hlv1-' + hsh.toString(36);
}

/* ===================================================== the room
   The host's browser keeps the room (N.room) and sends it to everyone whenever it changes:
     { code, hostId, name, priv, listed, locked, max, rules: { rounds, timer, secrets, intros }, rot: 'winner' | 'rotate'
       | 'host', auto, chat: 'on' | 'quick', muted, members: [{ id, name, pick, ready, sit, watch, host, rtt }],
       queue: [ids], fight: { fid, ids, names, picks, state } | null, cd, last } */
const memberOf = id => (N && N.room ? N.room.members.find(m => m.id === id) || null : null);
const roomKey = R => JSON.stringify(R, (k, v) => (k === 'rtt' || k === 'cd' ? undefined : v));
function freshN() { return { sid: Net.rid(), stage: 'menu', status: '', host: false, chat: [], form: N && N.form, codeIn: '', mem: new Map() }; }
function toMember(id, msg) { if (!N || !N.host || id === N.myId) return; const M = N.mem.get(id); if (M && M.conn && M.conn.open) M.conn.send(msg); }
function toAll(msg, except) { if (!N || !N.host) return; for (const m of N.room.members) if (!except || !except.includes(m.id)) toMember(m.id, msg); }
// a message to the host (the host's own go straight in)
function toHost(msg) { if (!N) return; if (N.host) hostGot(N.myId, msg); else if (N.conn && N.conn.open) N.conn.send(msg); }
const act = msg => toHost(msg);
function nextPair() { const R = N.room; const p = R.queue.slice(0, 2).map(memberOf); return p.length === 2 && p[0] && p[1] ? p : null; }

/* ---- the host's side */
function newRoom(o, code, id) {
  return { code, hostId: id, name: cleanText(o.name).slice(0, 24) || myName() + '\'s room', priv: !!o.priv, listed: o.listed !== false, locked: false,
    max: Math.min(ROOM_MAX, Math.max(2, o.max | 0 || ROOM_MAX)), rules: { rounds: 2, timer: 99, secrets: true, intros: true }, rot: 'winner', auto: true, chat: 'on', muted: [],
    members: [], queue: [], fight: null, cd: null, last: null };
}
function listing() {
  const R = N && N.room; if (!R || !R.listed || !N.host) return null;
  const me = memberOf(N.myId);
  return { v: VERSION, name: R.name, host: myName(), pt: me ? me.pick.pt : '', n: R.members.length, max: R.max, priv: R.priv, state: R.locked ? 'locked' : R.members.length >= R.max ? 'full' : R.fight ? 'fight' : 'open', rounds: R.rules.rounds, timer: R.rules.timer };
}
function pushRoom() {
  if (!N || !N.host) return;
  const R = N.room, key = roomKey(R);
  toAll({ t: 'room', room: R });
  if (key !== N.roomKey) { N.roomKey = key; draw(); clearTimeout(N.dirT); N.dirT = later(400, () => Net.Dir.update()); }
  else updPings();
}
function requeue() {
  const R = N.room, ok = id => { const m = memberOf(id); return m && !m.sit; };
  R.queue = R.queue.filter((id, i, a) => ok(id) && a.indexOf(id) === i);
  for (const m of R.members) if (!m.sit && !R.queue.includes(m.id)) R.queue.push(m.id);
}
function chatLine(c) {
  N.chat.push(c); if (N.chat.length > 60) N.chat.shift(); drawChat();
  if (N.stage !== 'room' && !c.sys && c.id !== N.myId && !hiddenLine(c) && !(G && !G.watch && !G.ended)) toast(c.from + ': ' + lineText(c));
}
function say(c) { if (!N.host) return; toAll({ t: 'chat', ...c }); chatLine(c); }
const sysSay = text => say({ sys: text });

// someone opened a link to your room
function hostConn(conn) {
  const S = N;
  conn.onData = d => { if (N === S) hostData(conn, d); };
  conn.onClose = () => { if (N === S) memberGone(conn.peer, 'left'); };
}
function hostData(conn, d) {
  if (!d || !d.t) return;
  const id = conn.peer, R = N.room, M0 = N.mem.get(id);
  if (M0) M0.heard = performance.now();
  if (!N.mem.has(id)) {                          // not in yet: the only thing they can say is hello
    if (d.t !== 'hello') return;
    const no = w => { conn.send({ t: 'deny', why: w }); later(500, () => conn.close()); };
    if (d.ver !== VERSION) return no('version');
    if (N.blocked.has(id) || N.blockedNames.has(String(d.me && d.me.name))) return no('blocked');
    if (R.locked) return no('locked');
    if (R.members.length >= R.max) return no('full');
    if (R.priv && String(d.pass || '') !== N.pass) return no(d.pass ? 'wrongpass' : 'pass');
    const info = cleanInfo(d.me); if (!info) return no('bad');
    N.mem.set(id, { conn, heard: performance.now() });
    R.members.push({ id, name: info.name, pick: info.pick, ready: false, sit: false, watch: false, host: false, rtt: 0 });
    requeue();
    conn.send({ t: 'welcome', you: id, chat: N.chat.slice(-12) });
    if (R.fight && N.flog && N.flog.D != null) conn.send({ t: 'flog', log: denseLog(N.flog) });   // a fight is on: they can watch it from the start
    sysSay(info.name + ' joined.');
    pushRoom(); return;
  }
  hostGot(id, d);
}
// what a member asks (the host's own requests come here too)
function hostGot(id, d) {
  const R = N.room, m = memberOf(id); if (!m) return;
  switch (d.t) {
    case 'me': { const info = cleanInfo(d.me); if (info && !(R.fight && R.fight.ids.includes(id))) { m.pick = info.pick; m.name = info.name; m.ready = false; } break; }
    case 'ready': m.ready = !!d.on && !m.sit; break;
    case 'sit': m.sit = !!d.on; if (m.sit) m.ready = false; break;
    case 'watching': m.watch = !!d.on; break;
    case 'chat': if (CHAT[d.i] != null) say({ from: m.name, id, i: d.i | 0 }); return;
    case 'say': {
      const text = cleanText(d.text); if (!text) return;
      const no = w => { if (id === N.myId) toast(w); else toMember(id, { t: 'chatno', why: w }); };
      if (R.chat === 'quick') { no('Typed chat is off in this room: quick chat only.'); return; }
      if ((R.muted || []).includes(id)) { no('The host muted your typed chat.'); return; }
      const M = N.mem.get(id) || (N.selfChat = N.selfChat || {}), now = performance.now();
      M.said = (M.said || []).filter(t => now - t < 6000);
      if (M.said.length >= 4) { no('Slow down a little.'); return; }
      M.said.push(now);
      say({ from: m.name, id, text });
      return;
    }
    case 'ping': toMember(id, { t: 'pong', ts: d.ts }); return;
    case 'pong': m.rtt = Math.round(performance.now() - d.ts); return;
    // (a fight's buttons keep coming for a moment after it's over: the watchers are a little behind and need them all)
    case 'sin': if (N.flog && d.fid === N.flog.cfg.fid && N.flog.cfg.ids[d.s] === id) logIn(d.fid, d.s, d.f, d.d); return;
    case 'ssnap': if (N.flog && d.fid === N.flog.cfg.fid && N.flog.cfg.ids[0] === id) { N.flog.snaps[d.at] = d.s; toAll({ t: 'ssnap', fid: d.fid, at: d.at, s: d.s }, N.flog.cfg.ids); } return;
    case 'ssync': if (N.flog && d.fid === N.flog.cfg.fid && N.flog.cfg.ids[0] === id && d.at >= 0) { N.flog.pend[d.at] = 1; toAll({ t: 'ssync', fid: d.fid, at: d.at }, N.flog.cfg.ids); } return;
    case 'fgo': if (R.fight && d.fid === R.fight.fid && R.fight.ids[0] === id) { R.fight.state = 'on'; toAll({ t: 'fgo', fid: d.fid, D: d.D }, R.fight.ids); onFgo(d.fid, d.D); } break;
    case 'fover': if (R.fight && d.fid === R.fight.fid && R.fight.ids.includes(id)) fightOver(d, id); return;
    case 'F':                                    // a fight message: for the host as a fighter, or to pass between two members
      if (!d.to) { fightData(d, 'room'); return; }
      if (R.fight && R.fight.ids.includes(id) && R.fight.ids.includes(d.to)) { if (d.to === N.myId) fightData({ t: 'F', fid: d.fid, m: d.m }, 'relay'); else toMember(d.to, { t: 'F', fid: d.fid, m: d.m, via: 'relay' }); }
      return;
    default: return;
  }
  requeue(); pushRoom();
}
function memberGone(id, how) {
  const R = N && N.room; if (!R || !N.host) return;
  N.mem.delete(id);
  const i = R.members.findIndex(m => m.id === id); if (i < 0) return;
  const m = R.members[i]; R.members.splice(i, 1);
  sysSay(m.name + (how === 'kick' ? ' was removed from the room.' : ' left.'));
  if (R.fight && R.fight.ids.includes(id)) abortFight(m.name + ' left, so the fight is off.');
  requeue(); pushRoom();
}
// the host's controls
const H = {
  rule(k, v) { N.room.rules[k] = v; pushRoom(); },
  set(k, v) {
    const R = N.room;
    if (k === 'name') R.name = cleanText(v).slice(0, 24) || R.name;
    else if (k === 'priv') { R.priv = !!v.on; N.pass = R.priv ? String(v.pass || '').slice(0, 16) : ''; }
    else if (k === 'max') R.max = Math.min(ROOM_MAX, Math.max(2, v | 0));
    else R[k] = v;
    pushRoom();
  },
  kick(id, block) {
    const m = memberOf(id); if (!m || id === N.myId) return;
    if (block) { N.blocked.add(id); N.blockedNames.add(m.name); }
    toMember(id, { t: 'kicked', block: !!block });
    const M = N.mem.get(id); later(400, () => { if (M && M.conn) M.conn.close(); });
    memberGone(id, 'kick');
  },
  mute(id) { const R = N.room; R.muted = R.muted || []; const i = R.muted.indexOf(id); if (i >= 0) R.muted.splice(i, 1); else R.muted.push(id); pushRoom(); },
  front(id) { const R = N.room; R.queue = [id].concat(R.queue.filter(x => x !== id)); requeue(); pushRoom(); },
  start(seed) { startNext(seed); },
};
// every second: pings, the auto-start countdown
function hostTick() {
  if (!N || !N.host || !N.room) return;
  const R = N.room, now = performance.now();
  if ((N.tickN = (N.tickN || 0) + 1) % 2 === 0) for (const m of R.members) toMember(m.id, { t: 'ping', ts: now });
  // a member not heard from in 45 s has gone (a link can die without closing: a laptop shut, a network lost)
  for (const [id, M] of [...N.mem]) if (now - (M.heard || now) > SILENT) { try { M.conn.close(); } catch (e) { /* fine */ } memberGone(id, 'left'); }
  const pair = nextPair(), can = !R.fight && pair && pair.every(m => m.ready);
  if (R.auto && can) { if (R.cd == null) R.cd = 5; else if (--R.cd <= 0) { R.cd = null; startNext(); return; } pushRoom(); }
  else if (R.cd != null) { R.cd = null; pushRoom(); }
  else if (N.tickN % 2 === 0) pushRoom();
}
function startNext(seed) {
  const R = N.room; if (R.fight) return;
  const pair = nextPair(); if (!pair) { toast('A fight needs two players.'); return; }
  if (!pair.every(m => m.ready)) { toast('Both fighters need to be READY.'); return; }
  R.cd = null;
  const fid = 'f' + (N.fidN = (N.fidN || 0) + 1) + Net.rid().slice(0, 4);
  const cfg = { fid, seed: seed != null ? seed >>> 0 : (Math.random() * 4294967296) >>> 0, ids: pair.map(m => m.id), names: pair.map(m => m.name), picks: pair.map(m => ({ ...m.pick })), rules: { ...R.rules } };
  R.fight = { fid, ids: cfg.ids, names: cfg.names, picks: cfg.picks, state: 'connecting' };
  pair.forEach(m => { m.ready = false; });
  toAll({ t: 'fight', cfg }); onFightCfg(cfg); pushRoom();
}
function fightOver(d, id) {
  const R = N.room, F = R.fight; if (!F) return;
  if (d.aborted) { abortFight(d.why || ((memberOf(id) || {}).name || 'A fighter') + ' left the fight.'); requeue(); pushRoom(); return; }
  const w = d.winner === 1 ? 1 : d.winner === 0 ? 0 : -1, wins = Array.isArray(d.wins) ? d.wins.slice(0, 2).map(x => x | 0) : [0, 0];
  R.fight = null; R.cd = null; R.last = { names: F.names, wins, winner: w };
  if (w >= 0) {
    const W = F.ids[w], L = F.ids[1 - w];
    if (R.rot === 'winner') R.queue = [W].concat(R.queue.filter(x => x !== W && x !== L), [L]);
    else if (R.rot === 'rotate') R.queue = R.queue.filter(x => x !== W && x !== L).concat([W, L]);
  } else if (R.rot !== 'host') R.queue = R.queue.filter(x => !F.ids.includes(x)).concat(F.ids);
  if (N.flog && N.flog.cfg.fid === F.fid) N.flog.over = R.last;
  sysSay(w >= 0 ? F.names[w] + ' beat ' + F.names[1 - w] + ' ' + wins[w] + '–' + wins[1 - w] + '.' : F.names[0] + ' and ' + F.names[1] + ' drew.');
  requeue(); pushRoom();
}
function abortFight(text) { const R = N.room, fid = R.fight.fid; R.fight = null; R.cd = null; toAll({ t: 'fabort', fid, why: text }); onAbort(fid, text); }
// the fight's buttons, kept for the watchers (and sent to them as they come)
function logIn(fid, s, f, d) { if (!flogIn(fid, s, f, d)) return; toAll({ t: 'sin', fid, s, f, d }, N.flog.cfg.ids); }
function flogIn(fid, s, f, d) {
  const L = N.flog; if (!L || L.cfg.fid !== fid || !Array.isArray(d) || !(s === 0 || s === 1) || !(f >= 0)) return false;
  const I = L.inputs[s]; d.forEach((x, k) => { if (Array.isArray(x)) I[f + k] = x; });
  while (I[L.top[s]]) L.top[s]++;
  return true;
}
function denseLog(L) { return { cfg: L.cfg, D: L.D, inputs: L.inputs.map((I, s) => Array.from({ length: L.top[s] }, (_, i) => I[i])), snaps: L.snaps, pend: L.pend, over: L.over }; }

/* ---- a member's side */
function guestGot(d) {
  if (!N || !d || !d.t) return;
  switch (d.t) {
    case 'welcome': {
      N.myId = d.you; N.stage = 'room'; N.status = ''; (d.chat || []).forEach(c => N.chat.push(c));
      const quick = N.quick; N.quick = null;
      if (quick) { Net.Dir.stopBrowse(); act({ t: 'ready', on: true }); toast('Quick Match: you\'re in a room, ready to fight.'); }
      draw(); return;
    }
    case 'deny': {
      if (N.quick) { quickFailed(); return; }
      const code = N.code; drop(N);
      N = freshN(); N.status = DENY[d.why] || 'Couldn\'t join that room.';
      if (d.why === 'pass' || d.why === 'wrongpass') { N.needPass = code; N.codeIn = code; }
      Online.open(true); return;
    }
    case 'room': { const key = roomKey(d.room); N.room = d.room; if (key !== N.roomKey) { N.roomKey = key; draw(); } else updPings(); return; }
    case 'chat': chatLine(d); return;
    case 'chatno': toast(d.why || 'Your message didn\'t go through.'); return;
    case 'ping': toHost({ t: 'pong', ts: d.ts }); return;
    case 'kicked': roomGone(d.block ? 'The host removed you from the room and blocked you.' : 'The host removed you from the room.'); return;
    case 'closed': roomGone('The host closed the room.'); return;
    case 'fight': onFightCfg(d.cfg); return;
    case 'fgo': onFgo(d.fid, d.D); return;
    case 'sin': flogIn(d.fid, d.s, d.f, d.d); return;
    case 'ssnap': if (N.flog && N.flog.cfg.fid === d.fid) N.flog.snaps[d.at] = d.s; return;
    case 'ssync': if (N.flog && N.flog.cfg.fid === d.fid) N.flog.pend[d.at] = 1; return;
    case 'flog': {
      const L = d.log; if (!L || !L.cfg) return;
      N.flog = { cfg: L.cfg, D: L.D, inputs: L.inputs.map(a => Object.assign({}, a)), top: L.inputs.map(a => a.length), snaps: L.snaps || {}, pend: L.pend || {}, over: L.over || null };
      if (Prefs.autoWatch && N.stage === 'room' && L.D != null && !L.over) startWatch(); else draw();
      return;
    }
    case 'fabort': onAbort(d.fid, d.why); return;
    case 'F': fightData(d, d.via === 'relay' ? 'relay' : 'room'); return;
    default:
  }
}
// let go of a session's links
function drop(S, now) { S.leaving = true; clearInterval(S.aliveT); clearInterval(S.tickT); const node = S.node; (now ? fn => fn() : fn => later(250, fn))(() => { try { if (S.conn) S.conn.close(); } catch (e) { /* fine */ } try { if (node) node.close(); } catch (e) { /* fine */ } }); }
// the room went away (the host closed it, you were removed, the link dropped)
function roomGone(text) {
  if (!N || N.leaving || N.host) return;
  if (N.quick && N.stage === 'joining') { quickFailed(); return; }
  if (G) endFight(true);
  drop(N);
  N = freshN(); N.status = text || 'Lost the connection to the room.';
  Online.open(true);
}
// back to the room screen (after a fight, out of one, or done watching)
function toRoom(status) {
  if (!N) return;
  if (G) endFight(true);
  N.stage = 'room'; if (status) toast(status);
  Online.open(true);
}

/* ===================================================== the fight link
   The second fighter calls the first directly (metadata: the fight's id); if that can't be made in 6 s, their
   messages go through the host instead. A fight with the host in it uses the room link. Once linked, the first
   fighter measures the ping (three round trips), picks the input delay and says go. */
function onFightCfg(cfg) {
  if (!cfg || !Array.isArray(cfg.ids) || !Array.isArray(cfg.picks) || !cfg.picks.every(goodPick)) return;
  N.flog = { cfg, D: null, inputs: [{}, {}], top: [0, 0], snaps: {}, pend: {}, over: null };
  if (G && G.watch) endFight(true);
  const side = cfg.ids.indexOf(N.myId);
  if (side < 0) { if (N.stage === 'watch') N.stage = 'room'; draw(); return; }
  openLink(cfg, side);
}
function openLink(cfg, side) {
  const S = N, other = cfg.ids[1 - side], L = N.flink = { cfg, fid: cfg.fid, side, other, mode: 'wait', conn: null, up: false, rtts: [] };
  N.stage = 'room'; draw();
  // the fight gets a link of its own between the two fighters, unordered and unreliable (a late packet doesn't hold up
  // the ones behind it; lost buttons are sent again until they're confirmed). No link: the room's own connection (you're
  // fighting the host) or the host passing it on
  const viaRoom = N.host || other === N.room.hostId; L.viaRoom = viaRoom;
  if (side === 1) {
    L.mode = 'direct';
    N.node.connect(other, { fid: cfg.fid }, { reliable: false, timeout: viaRoom ? 3000 : 6000 }).then(c => {
      if (N !== S || N.flink !== L || L.mode !== 'direct' || L.up) { c.close(); return; }
      L.conn = c;
      c.onData = d => { if (N === S) fightData(d, 'direct', c); };
      c.onClose = () => { if (N === S && N.flink === L && L.mode === 'direct' && L.conn === c) linkLost(L); };
      linkSend(L, { t: 'hi' });
    }, () => {
      if (N !== S || N.flink !== L || L.up) return;
      if (viaRoom) { L.mode = 'room'; L.conn = roomConnTo(other); } else { L.mode = 'relay'; L.conn = null; }
      linkSend(L, { t: 'hi' });
    });
  }
  const early = (N.early || []).filter(e => e[0].fid === cfg.fid); N.early = [];
  early.forEach(e => fightData(...e));
  // the link drops packets: the handshake is said again until it's through (the second fighter's hello until the go comes;
  // the first fighter's ping when its answer is lost; the go itself again whenever a hello still comes)
  const hs = setInterval(() => {
    if (N !== S || N.flink !== L || L.started) { clearInterval(hs); return; }
    if (side === 1) linkSend(L, { t: 'hi' });
    else if (L.going && performance.now() - (L.pingAt || 0) > 400) linkPing(L);
  }, 300);
  later(20000, () => { if (N === S && N.flink === L && !L.started) linkAbort(L, 'Couldn\'t connect the two fighters.'); });
}
const roomConnTo = other => (N.host ? (N.mem.get(other) || {}).conn : N.conn);
// the second fighter calling you (a fighter) directly
function fightConn(c) {
  const S = N;
  c.onData = d => { if (N === S) fightData(d, 'direct', c); };
  c.onClose = () => {
    const L = N === S && N.flink; if (!L || L.conn !== c || L.mode !== 'direct') return;
    if (!L.started) { L.mode = 'wait'; L.conn = null; L.up = false; return; }   // (they're coming through the host instead)
    linkLost(L);
  };
}
function fightData(d, via, c) {
  if (!N || !d || d.t !== 'F') return;
  const L = N.flink;
  if (!L || L.fid !== d.fid) { (N.early = N.early || []).push([d, via, c]); if (N.early.length > 60) N.early.shift(); return; }
  if (L.mode === 'wait') { if (via === 'direct') { L.mode = 'direct'; L.conn = c; } else if (via === 'relay') { L.mode = 'relay'; L.conn = null; } else if (via === 'room') { L.mode = 'room'; L.conn = roomConnTo(L.other); } }
  else if ((via === 'relay' || via === 'room') && L.mode === 'direct' && !L.up) { L.mode = via; L.conn = via === 'room' ? roomConnTo(L.other) : null; }
  L.up = true;
  linkMsg(L, d.m || {});
}
function linkSend(L, m) {
  if (!L || !N) return;
  const msg = { t: 'F', fid: L.fid, m };
  if (L.mode === 'room' || L.mode === 'direct') { if (L.conn && L.conn.open) L.conn.send(msg); }
  else if (L.mode === 'relay') { msg.to = L.other; toHost(msg); }
}
const linkPing = L => { L.pingAt = performance.now(); linkSend(L, { t: 'fp', ts: L.pingAt }); };
function linkMsg(L, m) {
  switch (m.t) {
    case 'hi':
      if (L.side !== 0) return;
      if (L.started) { if (L.go) linkSend(L, L.go); }                    // (they missed the go)
      else if (!L.going) { L.going = true; linkPing(L); }
      return;
    case 'fp': linkSend(L, { t: 'fq', ts: m.ts }); return;
    case 'fq': {
      if (L.started) { if (G && !G.watch && G.link === L) { const r = performance.now() - m.ts; G.rtt = G.rtt ? G.rtt * 0.7 + r * 0.3 : r; hud(); } return; }   // the ping, during the fight
      if (L.side !== 0) return;
      L.rtts.push(performance.now() - m.ts);
      if (L.rtts.length < 3) { linkPing(L); return; }
      const rs = L.rtts.slice().sort((a, b) => a - b), r = rs[1], D = delayFor(r, rs[2] - rs[0]);
      L.started = true; L.go = { t: 'go', D, rtt: r }; linkSend(L, L.go); toHost({ t: 'fgo', fid: L.fid, D }); beginFight(L, D, r);
      return;
    }
    case 'go': if (L.side === 1 && !L.started) { L.started = true; beginFight(L, Math.min(12, Math.max(1, m.D | 0)) || 3, +m.rtt || 0); } return;
    default: onFightMsg(m);
  }
}
// (the host's own messages are handled at once, and can end the fight on this screen before toHost returns: read what's
// needed first)
function linkLost(L) {
  if (G && !G.watch && G.cfg.fid === L.fid && !G.ended) { const t = 'Lost the connection to ' + G.cfg.names[1 - L.side] + '.'; toHost({ t: 'fover', fid: L.fid, aborted: true, why: 'The fighters lost their connection.' }); if (N) N.flink = null; toRoom(t); }
  else if (!G || G.watch) linkAbort(L, 'Couldn\'t connect the two fighters.');
}
function linkAbort(L, text) { if (!N || N.flink !== L || L.started) return; N.flink = null; toHost({ t: 'fover', fid: L.fid, aborted: true, why: text }); toRoom(text); }
// the host said the fight is off (someone left)
function onAbort(fid, text) {
  if (!N) return;
  if (N.flink && N.flink.fid === fid) N.flink = null;
  if (N.flog && N.flog.cfg.fid === fid) N.flog = null;
  if (G && G.cfg.fid === fid && !(G.ended && !G.watch)) toRoom(text);
  else { toast(text); draw(); }
}
// the input delay is known: the frames before it are empty for both, and watchers can start
function onFgo(fid, D) {
  const L = N.flog; if (!L || L.cfg.fid !== fid) return;
  L.D = D; for (let k = 0; k < D; k++) for (const s of [0, 1]) if (!L.inputs[s][k]) L.inputs[s][k] = ZERO;
  for (const s of [0, 1]) while (L.inputs[s][L.top[s]]) L.top[s]++;
  if (Prefs.autoWatch && N.stage === 'room' && !G && !(N.flink && N.flink.fid === fid)) startWatch(); else draw();
}

/* ===================================================== a fight on your screen */
const sideOf = i => (i === 0 ? 'A' : 'B');
function matchOpts(cfg, local, extra) {
  return { A: cfg.picks[0], B: cfg.picks[1], names: { A: cfg.names[0], B: cfg.names[1] }, local: local >= 0 ? sideOf(local) : null, seed: cfg.seed, rules: cfg.rules || {},
    menu: () => Online.menu(), ...extra };
}
function beginFight(L, D, rtt) {
  const cfg = L.cfg, side = L.side;
  N.stage = 'fight';
  if (G) endFight(true);
  const g = G = { cfg, local: side, D, f: 0, acc: 0, inputs: [{}, {}], mine: {}, theirs: {}, hashFloor: -1, ready: false, ended: false, busy: false,
    syncAt: null, snap: null, waitT: 0, remF: null, remAt: 0, adv: 0, raw: null, radv: null, lastSkip: 0, rtt, link: L, peerAck: 0, conf: 0, lastTx: 0,
    syncs: 0, desyncs: 0, resends: 0, skips: 0, stalls: 0, out: [], outF: 0 };
  g.tx = msg => linkSend(L, msg);
  for (let k = 0; k < D; k++) { g.inputs[0][k] = ZERO; g.inputs[1][k] = ZERO; }
  hud();
  A.net.begin(matchOpts(cfg, side, {
    frame: dt => fightFrame(g, dt),
    onOver: (win, info) => matchOver(g, win, info),
    resultBtns: () => [['Ready for another', false, () => { toRoom(); act({ t: 'ready', on: true }); }], ['Back to the room', true, () => toRoom()], ['Leave the room', true, () => Online.leave()]],
  })).then(ok => { if (G === g) { g.ready = !!ok; if (!ok) toRoom('The fight couldn\'t start.'); } });
}
function endFight(quiet) {
  if (!G) return;
  const L = G.link, watch = G.watch;
  if (G.menu) G.menu.remove();
  G = null;
  hud();
  A.net.end(true);
  if (watch && N) act({ t: 'watching', on: false });
  if (L && L.mode === 'direct' && L.conn) { const c = L.conn; later(3000, () => { if (!N || N.flink !== L) c.close(); }); }
  if (!quiet) Online.open(true);
}
// the other fighter's messages
function onFightMsg(d) {
  if (!G || G.watch || !d) return;
  switch (d.t) {
    case 'in': {
      const I = G.inputs[1 - G.local]; if (!Array.isArray(d.d) || !(d.f >= 0)) return;
      d.d.forEach((x, k) => { if (!I[d.f + k] && Array.isArray(x)) I[d.f + k] = x; });
      while (I[G.conf]) G.conf++;
      if (d.ack != null && d.ack > G.peerAck) G.peerAck = d.ack;
      if (d.cur != null && (G.remF == null || d.cur >= G.remF)) { G.remF = d.cur; G.remAt = performance.now(); if (d.adv != null) G.radv = d.adv; }
      if (d.sync != null) onFightMsg({ t: 'resync', at: d.sync });      // (the first fighter's resync point, in case its own message was lost)
      return;
    }
    case 'h': checkHash(d.f, d.h); return;
    case 'desync': if (G.local === 0) scheduleResync(); return;
    case 'resync':
      if (G.local !== 1 || d.at <= G.hashFloor || (G.syncAt != null && d.at < G.syncAt)) return;
      if (d.at < G.f) { outOfStep(); return; }
      G.syncAt = d.at; if (G.snap && G.snap.at !== d.at) G.snap = null; return;
    case 'snap': if (G.local === 1 && d.at > G.hashFloor && (!G.snap || d.at >= G.snap.at)) { G.snap = d; if (G.syncAt == null && d.at >= G.f) G.syncAt = d.at; } return;
    case 'needsnap': if (G.local === 0 && G.lastSnap && G.lastSnap.at === d.at) G.tx(G.lastSnap); return;
    case 'left': if (!G.ended) { const t = G.cfg.names[1 - G.local] + ' left the fight.'; toHost({ t: 'fover', fid: G.cfg.fid, aborted: true, why: t }); toRoom(t); } return;
    default:
  }
}
function fightLost() { if (!G || G.watch) return; const L = G.link, t = 'Lost the connection to ' + G.cfg.names[1 - G.local] + '.'; toHost({ t: 'fover', fid: G.cfg.fid, aborted: true, why: 'The fighters lost their connection.' }); if (N && N.flink === L) N.flink = null; toRoom(t); }
function outOfStep() {
  if (!G || G.watch || G.ended) return;
  const t = 'The two games fell out of step, so the fight is off. Both of you: reload the page, and use the same browser if it happens again.';
  G.tx({ t: 'left' }); toHost({ t: 'fover', fid: G.cfg.fid, aborted: true, why: 'The fight fell out of step.' }); toRoom(t);
}

/* ------------------------------------------------------ the frame
   Every screen frame: as many fight frames as real time says (four at most), each once both fighters' buttons for it
   are in; your own buttons are taken for D frames ahead. A task between frames lets every scene take its next step. */
async function fightFrame(g, dt) {
  if (G !== g || g.ended) return;
  g.acc = Math.min(g.acc + dt, STEP * 8);
  if (g.busy || !g.ready) { hudWait(g, dt, !g.ready); return; }
  g.busy = true;
  let n = 0, waiting = false;
  try {
    // keep in step (as GGPO's time sync): each side says how far ahead of the other's last frame it is; half the difference
    // is how far ahead this screen really is (the ping cancels out). Ahead: hold back a frame now and then
    if (g.remF != null) { g.raw = g.f - (g.remF + (performance.now() - g.remAt) * 0.06); if (g.radv != null) g.adv = g.adv * 0.9 + (g.raw - g.radv) / 2 * 0.1; }
    const r = 1 - g.local;
    while (G === g && !g.ended && g.acc >= STEP && n < 4) {
      if (g.syncAt != null && g.f >= g.syncAt && !barrier(g)) { waiting = true; break; }
      if (!g.inputs[r][g.f]) { waiting = true; break; }
      const now = performance.now();
      if (g.adv > 1 && now - g.lastSkip > 200) { g.lastSkip = now; g.adv -= 1; g.acc -= STEP; g.skips++; continue; }
      const k = g.f + g.D;
      if (!g.inputs[g.local][k]) { const x = A.net.capture(); g.inputs[g.local][k] = x; if (!g.out.length) g.outF = k; g.out.push(x); }
      A.net.step(g.inputs[0][g.f], g.inputs[1][g.f]);
      g.f++; g.acc -= STEP; n++;
      if (g.f % HASH_EVERY === 0) { const hsh = A.net.hash(); g.mine[g.f] = hsh; g.tx({ t: 'h', f: g.f, h: hsh }); checkHash(g.f); }
      await nextTask();
    }
    if (G !== g) return;
    const now = performance.now();
    if (g.out.length || (waiting && now - g.lastTx > 50)) { if (!g.out.length) g.resends++; sendIns(g, now); }
    if (g.out.length) { toHost({ t: 'sin', fid: g.cfg.fid, s: g.local, f: g.outF, d: g.out }); g.out = []; }
    if (now - (g.pingAt || 0) > 2000) { g.pingAt = now; linkPing(g.link); }
    for (const i of [0, 1]) { const keep = (i === g.local ? Math.min(g.f, g.peerAck) : g.f) - 60; for (const q in g.inputs[i]) if (+q < keep) delete g.inputs[i][q]; }
    if (g.f % 600 === 0) for (const M of [g.mine, g.theirs]) for (const q in M) if (+q < g.f - 600) delete M[q];   // (a fingerprint whose pair was lost)
  } finally { g.busy = false; }
  if (waiting && n === 0) { g.waitT += dt; g.stalls++; } else g.waitT = 0;
  hudWait(g, 0, false);
  if (g.waitT > 15 && !g.ended) fightLost();
}
// our buttons they haven't confirmed (up to 40 frames' worth), with how far we have theirs and where we are
function sendIns(g, now) {
  const mine = g.inputs[g.local], top = g.f - 1 + g.D, from = Math.max(g.peerAck, top - 39, 0), d = [];
  for (let k = from; k <= top; k++) d.push(mine[k] || ZERO);
  g.tx({ t: 'in', f: from, d, ack: g.conf, cur: g.f, adv: g.raw == null ? null : Math.round(g.raw * 10) / 10, sync: g.local === 0 ? g.syncAt : undefined }); g.lastTx = now;
}
// the match is over (the same frame on both screens): tell the host, the result card shows (game.js)
function matchOver(g, win, info) {
  if (G !== g || g.ended) return;
  g.ended = true;
  const w = win === 'A' ? 0 : win === 'B' ? 1 : -1;
  toHost({ t: 'fover', fid: g.cfg.fid, winner: w, wins: [info.wins.A, info.wins.B] });
  sendIns(g, performance.now());                 // (their last frames may still need ours)
  hud();
}

/* ------------------------------------------- fingerprints and resync */
function checkHash(f, theirs) {
  const g = G; if (!g || g.watch) return;
  if (theirs != null) g.theirs[f] = theirs;
  const a = g.mine[f], b = g.theirs[f];
  if (a == null || b == null) return;
  delete g.mine[f]; delete g.theirs[f];
  if (a !== b && f > g.hashFloor && g.syncAt == null) {
    g.desyncs++;
    if (g.desyncs > 3) { outOfStep(); return; }
    if (g.local === 0) scheduleResync(); else g.tx({ t: 'desync', f });
  }
}
// (the watchers hear of it too, through the host, before any of the buttons for that frame: they wait there for the copy)
function scheduleResync() { const g = G; if (!g || g.syncAt != null) return; g.syncAt = g.f + g.D + 20; g.tx({ t: 'resync', at: g.syncAt }); toHost({ t: 'ssync', fid: g.cfg.fid, at: g.syncAt }); }
// the agreed frame: the first fighter sends its fight by value and the second takes it (the watchers too)
function barrier(g) {
  if (g.f > g.syncAt) { g.syncAt = null; return true; }
  if (g.local === 0) {
    const s = A.net.value(); g.lastSnap = { t: 'snap', at: g.syncAt, s }; g.tx(g.lastSnap); toHost({ t: 'ssnap', fid: g.cfg.fid, at: g.syncAt, s });
    g.hashFloor = g.syncAt; g.syncAt = null; g.syncs++; return true;
  }
  if (!g.snap || g.snap.at !== g.syncAt) {
    if (g.snap && g.snap.at < g.syncAt) g.snap = null;
    const now = performance.now(); if (now - (g.askAt || 0) > 300) { g.askAt = now; g.tx({ t: 'needsnap', at: g.syncAt }); }   // (lost on the way)
    return false;
  }
  A.net.restore(g.snap.s); g.hashFloor = g.syncAt; g.snap = null; g.syncAt = null; g.syncs++;
  return true;
}

/* ===================================================== watching a fight
   A watcher's screen replays the fight from both fighters' buttons as the host passes them on: a frame runs once
   both fighters' buttons for it are in, a few frames behind the newest (so it doesn't stutter). Come in late and it
   catches up from the start, quietly and fast. */
function startWatch() {
  const L = N && N.flog; if (!L || L.D == null || L.over || (G && !G.watch)) return;
  if (G) endFight(true);
  N.stage = 'watch';
  const g = G = { watch: true, cfg: L.cfg, log: L, f: 0, acc: 0, waitT: 0, ready: false, busy: false, ended: false };
  hud();
  A.net.begin(matchOpts(L.cfg, -1, {
    frame: dt => watchFrame(g, dt),
    onOver: () => { if (G === g) { g.ended = true; hud(); later(6000, () => { if (G === g && N && N.stage === 'watch') toRoom(); }); } },
    resultBtns: () => [['Back to the room', false, () => toRoom()]],
  })).then(ok => { if (G === g) { g.ready = !!ok; if (!ok) toRoom(); } });
  act({ t: 'watching', on: true });
}
async function watchFrame(g, dt) {
  if (G !== g || g.busy || !g.ready || g.ended) return;
  g.busy = true;
  try {
    const L = g.log, avail = Math.min(L.top[0], L.top[1]), lag = avail - g.f;
    if (lag > 150) {                              // far behind (came in late): catch up quietly, ten seconds of fight a frame
      A.quiet(true);
      try { let k = 0; while (G === g && !g.ended && g.f < avail - 8 && k < 600 && canStep(g)) { watchStep(g); k++; await nextTask(); } } finally { A.quiet(false); }
      hudWait(g, 0, true);
      return;
    }
    // a few frames behind the newest: a touch faster when further back, a touch slower when nearly caught up
    g.acc = Math.min(g.acc + dt * (lag > 24 ? 1.5 : lag < 6 ? 0.85 : 1), STEP * 6);
    let n = 0;
    while (G === g && !g.ended && g.acc >= STEP && g.f < avail && n < 4 && canStep(g)) { watchStep(g); g.acc -= STEP; n++; await nextTask(); }
    if (n === 0 && g.f >= avail) g.waitT += dt; else g.waitT = 0;
    hudWait(g, 0, false);
  } finally { g.busy = false; }
}
const canStep = g => !g.log.pend[g.f] || !!g.log.snaps[g.f];
function watchStep(g) {
  const L = g.log, f = g.f, snap = L.snaps[f];
  if (snap) A.net.restore(snap);                 // (the fighters resynced here)
  A.net.step(L.inputs[0][f] || ZERO, L.inputs[1][f] || ZERO);
  g.f++;
}

/* ===================================================== in-fight UI */
function hud() {
  let e = document.getElementById('olhud');
  if (!G) { if (e) e.remove(); return; }
  if (!e) { e = h('div', { id: 'olhud' }); document.body.append(e); }
  const c = G.cfg;
  e.className = G.watch ? 'spect' : '';
  e.replaceChildren(
    h('span', null, G.watch ? 'WATCHING · ' + c.names[0] + ' vs ' + c.names[1] + ' · Esc: back to the room' : 'ONLINE · vs ' + c.names[1 - G.local] + ' · ' + Math.round(G.rtt || 0) + ' ms · delay ' + G.D),
    h('b', null, G.watch ? 'catching up…' : 'waiting for ' + c.names[1 - G.local] + '…'));
}
function hudWait(g, dt, on) { const e = document.getElementById('olhud'); if (e && G === g) e.classList.toggle('wait', !!on || g.waitT > 0.5); }
const Online = {
  menu() {
    if (!G) return;
    if (G.menu) { G.menu.remove(); G.menu = null; A.popKeys(G.menuKeys); return; }
    const g = G, close = () => { if (g.menu) { g.menu.remove(); g.menu = null; A.popKeys(g.menuKeys); } };
    const box = h('div', { class: 'pc', role: 'dialog', 'aria-label': 'Online' },
      h('h2', null, g.watch ? 'Watching' : 'Online'),
      h('p', { class: 'olnote' }, g.watch ? g.cfg.names[0] + ' vs ' + g.cfg.names[1] + '. You can come back and watch again from the room.' : 'The fight keeps going: an online fight can\'t be paused.'),
      g.watch ? [btn('Keep watching', close), btn('Back to the room', () => { close(); toRoom(); }, 'ghost')]
        : [btn('Back to the fight', close), btn('Leave the fight', () => { close(); if (!G) return; G.tx({ t: 'left' }); toHost({ t: 'fover', fid: G.cfg.fid, aborted: true, why: G.cfg.names[G.local] + ' left the fight.' }); toRoom(); }, 'ghost')]);
    g.menu = h('div', { id: 'olmenu' }, box);
    document.body.append(g.menu);
    g.menuKeys = A.pushKeys(e => { if (!e.repeat && (e.code === 'Escape' || e.code === 'Backspace')) { e.preventDefault(); close(); return; } A.navKeys(e, box); });
    A.focusIn(box.querySelector('button'));
  },
};

/* ===================================================== the lobby */
let updPings = () => {}, drawChat = () => {};
function draw() {
  if (!N || !N.redraw) return;
  if (N.stage === 'fight' || N.stage === 'watch') return;
  if (pressing) { N.later = true; return; }      // not between a press and its click: the button would be gone
  N.redraw();
}
let pressing = false;
addEventListener('pointerdown', e => { pressing = !!(e.target && e.target.closest && e.target.closest('#online')); }, true);
const released = () => { if (!pressing) return; pressing = false; setTimeout(() => { if (N && N.later) { N.later = false; draw(); } }, 0); };
addEventListener('pointerup', released, true); addEventListener('pointercancel', released, true);
// a redraw keeps what you were doing: the text in every box (data-k), the box or button you were on, the caret
function keepFocus(el) {
  const a = document.activeElement;
  if (!a || !el.contains(a)) return () => {};
  const k = a.dataset && a.dataset.k, sel = k && a.selectionStart != null ? [a.selectionStart, a.selectionEnd] : null;
  const bs = [...el.querySelectorAll('button')], txt = a.tagName === 'BUTTON' ? a.textContent : null, nth = txt != null ? bs.filter(b => b.textContent === txt).indexOf(a) : -1;
  return () => {
    let e = null;
    if (k) e = el.querySelector('[data-k="' + CSS.escape(k) + '"]');
    else if (txt != null) e = [...el.querySelectorAll('button')].filter(b => b.textContent === txt)[Math.max(0, nth)] || null;
    if (!e || e.disabled) return;
    e.focus({ preventScroll: true });
    if (sel && e.setSelectionRange) try { e.setSelectionRange(sel[0], sel[1]); } catch (x) { /* fine */ }
  };
}
const STATE_TXT = { open: 'OPEN', full: 'FULL', fight: 'FIGHTING', locked: 'LOCKED' };
const ROT_TXT = [['winner', 'Winner stays'], ['rotate', 'Both rotate'], ['host', 'Host picks']];
const timerTxt = t => (t ? t + ' s' : 'no clock');

Online.open = keep => {
  if (!keep || !N) { if (N) Online.leave(true); N = freshN(); }
  const el = document.getElementById('online');
  A.lobby();
  const render = () => {
    if (!N) return;
    const R = N.room, host = N.host, V = N.vals = N.vals || {};
    if (N.valsFor !== N.stage + (N.code || '')) { N.valsFor = N.stage + (N.code || ''); for (const k in V) delete V[k]; }
    const val = (k, v) => (k in V ? V[k] : v);
    const seg = (label, val, opts, set, on = true) => h('div', { class: 'olseg' }, h('span', null, label), h('div', null, ...opts.map(([v, t]) => h('button', { type: 'button', class: String(val) === String(v) ? 'on' : null, disabled: !on, onclick: () => { A.sfx.ui(); set(v); } }, t))));
    const field = (label, input, extra) => h('label', { class: 'olfield' }, h('span', null, label), input, extra || null);
    // your fighter and assist: any time you're not in the fight on now (it takes your READY off)
    const inFight = !!(R && R.fight && R.fight.ids.includes(N.myId)), wasReady = !!(R && (memberOf(N.myId) || {}).ready);
    const pick = myPick();
    const setPick = p => {
      if (!goodPick(p)) return;
      Prefs.pick = p; savePrefs();
      if (R) { act({ t: 'me', me: meInfo() }); if (wasReady) toast('Press READY again.'); }
      render();
    };
    const tile = (k, role) => {
      const on = role === 'pt' ? pick.pt === k : (pick.as || null) === k;
      const off = inFight || (role === 'as' && k === pick.pt);
      return h('button', { type: 'button', class: 'olpick' + (on ? ' on' : ''), disabled: off, title: k ? legend(k) : 'No assist',
        onclick: () => { A.sfx.ui(); if (role === 'pt') setPick({ pt: k, as: pick.as === k ? null : pick.as }); else setPick({ pt: pick.pt, as: k }); } },
        k ? h('img', { src: A.portrait(k), alt: '' }) : h('i', null, '–'), h('small', null, k ? short(k) : 'None'));
    };
    const picker = h('div', { class: 'olselect' },
      h('h3', null, 'Your fighter'),
      R ? h('p', { class: 'olhint' }, inFight ? 'You\'re in the fight that\'s on: you can switch after it.' : 'Switch any time you\'re not fighting. Switching takes your READY off.') : null,
      h('div', { class: 'olsub' }, 'Legend: ', h('b', null, legend(pick.pt))),
      h('div', { class: 'olgrid' }, ...A.KEYS.map(k => tile(k, 'pt'))),
      h('div', { class: 'olsub' }, 'Assist: ', h('b', null, pick.as ? legend(pick.as) : 'none')),
      h('div', { class: 'olgrid' }, ...A.KEYS.map(k => tile(k, 'as')), tile(null, 'as')));
    const nameIn = h('input', { type: 'text', maxlength: 16, class: 'olinput', value: val('name', myName()), autocomplete: 'off', 'aria-label': 'Your name', 'data-k': 'name',
      onchange: e => { delete V.name; const v = cleanName(e.target.value); if (!v) { e.target.value = myName(); return; } Prefs.name = v; savePrefs(); if (N.room) act({ t: 'me', me: meInfo() }); } });
    let body;
    if (N.stage === 'menu') {
      const code = h('input', { type: 'text', maxlength: 5, placeholder: 'CODE', class: 'olinput olcode', autocomplete: 'off', value: N.codeIn || '', 'aria-label': 'Room code', 'data-k': 'code',
        oninput: e => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); N.codeIn = e.target.value; } });
      const pass = N.needPass ? h('input', { type: 'password', maxlength: 16, placeholder: 'PASSWORD', class: 'olinput', autocomplete: 'off', 'aria-label': 'Password', 'data-k': 'jpass', value: val('jpass', '') }) : null;
      const join = () => { const c = code.value.trim().toUpperCase(); if (c.length !== 5) { N.status = 'Room codes are five letters and numbers.'; render(); return; } Online.join(c, pass ? pass.value : ''); };
      [code, pass].forEach(x => x && x.addEventListener('keydown', e => { if (e.key === 'Enter') join(); }));
      body = [
        h('p', { class: 'olnote' }, 'Rooms hold up to six: two fight, everyone else watches and waits for their turn. Join a room from the list, host your own, or join a private room by its code.'),
        field('Your name', nameIn),
        h('div', { class: 'olquick' }, btn('Quick Match', () => Online.quick(), 'big', 'Into an open public room, ready to fight, or open one and wait')),
        h('div', { class: 'olrow' },
          h('div', { class: 'olbox' }, h('h3', null, 'Host'), h('p', null, 'Make a room: public or private (with a password), your rules.'), btn('Host a room', () => { N.stage = 'create'; N.status = ''; render(); }, 'big')),
          h('div', { class: 'olbox' }, h('h3', null, 'Join by code'), h('p', null, N.needPass ? 'Room ' + N.needPass + ' needs its password.' : 'Got a code from a friend?'), code, pass, btn('Join', join, 'big'))),
        h('div', { class: 'olrooms' }, h('div', { class: 'olroomshead' }, h('h3', null, 'Rooms'), N.dirEl = h('small', null, '')), N.listEl = h('div', { class: 'ollist' })),
        picker,
        h('p', { class: 'olfine' }, 'Your browsers connect to each other directly (WebRTC); the free PeerJS service only introduces you. Like any peer-to-peer game, the people in your room can see your IP address. The room list is kept on free public MQTT services: anyone can read a listed room\'s name, its host\'s name and its rules (never its password). Some school, work or mobile networks block this kind of connection. Rooms show only to players on the same version of the game: if a friend\'s room is missing, both of you reload the page.')];
    } else if (N.stage === 'create') {
      const f = N.form = N.form || { name: myName() + '\'s room', priv: false, pass: '', listed: true, max: ROOM_MAX };
      const name = h('input', { type: 'text', maxlength: 24, class: 'olinput', value: f.name, 'data-k': 'rname', 'aria-label': 'Room name', oninput: e => { f.name = e.target.value; } });
      const pass = h('input', { type: 'text', maxlength: 16, class: 'olinput', value: f.pass, placeholder: 'password', autocomplete: 'off', 'data-k': 'rpass', 'aria-label': 'Password', oninput: e => { f.pass = e.target.value; } });
      const go = () => { if (f.priv && !f.pass.trim()) { N.status = 'A private room needs a password.'; render(); return; } Online.create({ name: f.name, priv: f.priv, pass: f.pass.trim(), listed: f.listed, max: f.max }); };
      body = [
        h('h3', { class: 'olh' }, 'New room'),
        field('Room name', name),
        seg('Type', f.priv, [[false, 'Public'], [true, 'Private (password)']], v => { f.priv = v === true || v === 'true'; render(); }),
        f.priv ? field('Password', pass, h('small', null, 'Tell your friends. People in the list see a lock and have to type it.')) : null,
        seg('Room list', f.listed, [[true, 'Show it in the list'], [false, 'Code only']], v => { f.listed = v === true || v === 'true'; render(); }),
        seg('Players', f.max, [2, 3, 4, 5, 6].map(n => [n, String(n)]), v => { f.max = +v; render(); }),
        h('p', { class: 'olnote' }, 'You can change all of this, and the fight rules, from inside the room.'),
        h('div', { class: 'olbtns' }, btn('Create room', go, 'big'), btn('Back', () => { N.stage = 'menu'; N.status = ''; render(); }, 'ghost'))];
    } else if (N.stage === 'joining' || N.stage === 'creating' || N.stage === 'quick') {
      body = [h('p', { class: 'olwait' }, N.stage === 'quick' ? 'Quick Match: looking for an open room…' : N.stage === 'creating' ? 'Opening your room…' : (N.quick ? 'Quick Match: joining ' : 'Joining room ') + N.code + '…'), btn('Cancel', () => Online.open(), 'ghost')];
    } else if (N.stage === 'room' && R) {
      const me = memberOf(N.myId) || {}, F = R.fight, pair = nextPair(), fighting = F && F.ids.includes(N.myId);
      const qpos = id => R.queue.indexOf(id);
      let now;
      if (F) {
        now = [h('b', null, (F.state === 'on' ? 'Now fighting: ' : 'Starting: ') + F.names[0] + ' vs ' + F.names[1]),
          fighting ? h('small', null, 'Connecting you to ' + F.names[1 - F.ids.indexOf(N.myId)] + '…')
            : N.flog && N.flog.D != null && !G ? btn('Watch', () => startWatch(), 'big') : h('small', null, 'Getting the fight ready…')];
      } else if (pair) {
        const waiting = pair.filter(m => !m.ready).map(m => m.name);
        now = [h('b', null, (R.cd != null ? 'Next fight in ' + R.cd + ': ' : 'Next up: ') + pair[0].name + ' vs ' + pair[1].name),
          h('small', null, waiting.length ? 'Waiting for ' + waiting.join(' and ') + ' to press READY.' : R.auto ? 'Both ready: starting…' : host ? 'Both ready.' : 'Both ready: waiting for the host.'),
          host && !R.auto ? btn('Start fight', () => H.start(), 'big' + (waiting.length ? ' off' : '')) : null];
      } else now = [h('b', null, 'Waiting for players'), h('small', null, 'A fight needs two players who aren\'t sitting out.')];
      const card = m => {
        const tags = [];
        if (m.host) tags.push(['HOST', 'h']); if (m.id === N.myId) tags.push(['YOU', 'y']);
        if (F && F.ids.includes(m.id)) tags.push(['FIGHTING', 'f']); else if (m.sit) tags.push(['SITTING OUT', 's']); else if (qpos(m.id) >= 0) tags.push([qpos(m.id) < 2 ? 'NEXT UP' : '#' + (qpos(m.id) + 1) + ' IN LINE', 'q']);
        if (m.ready) tags.push(['READY', 'r']); if (m.watch) tags.push(['WATCHING', 'w']);
        if ((R.muted || []).includes(m.id)) tags.push(['MUTED', 's']); else if (m.id !== N.myId && Prefs.mute.includes(m.id)) tags.push(['MUTED BY YOU', 's']);
        const can = host && m.id !== N.myId;
        return h('div', { class: 'olmem' + (m.ready ? ' ready' : '') },
          h('img', { src: A.portrait(m.pick.pt), alt: '' }),
          h('div', { class: 'olmemt' }, h('b', null, m.name), h('small', null, legend(m.pick.pt) + (m.pick.as ? ' · assist ' + short(m.pick.as) : ' · no assist')),
            h('div', { class: 'oltags' }, ...tags.map(([t, c]) => h('em', { class: 'olt ' + c }, t)))),
          h('span', { class: 'olmping', 'data-id': m.id }, m.host ? '' : (m.rtt ? m.rtt + ' ms' : '')),
          can ? h('div', { class: 'olmact' }, h('button', { type: 'button', title: 'Fight next', onclick: () => H.front(m.id) }, '▲ Next'), h('button', { type: 'button', title: 'Mute their typed chat for the whole room', onclick: () => H.mute(m.id) }, (R.muted || []).includes(m.id) ? 'Unmute' : 'Mute'), h('button', { type: 'button', onclick: () => H.kick(m.id, false) }, 'Kick'), h('button', { type: 'button', onclick: () => H.kick(m.id, true) }, 'Block'))
            : m.id !== N.myId ? h('div', { class: 'olmact' }, h('button', { type: 'button', title: 'Hide their typed messages (just for you)', onclick: () => { const L = Prefs.mute, i = L.indexOf(m.id); if (i >= 0) L.splice(i, 1); else L.push(m.id); savePrefs(); render(); } }, Prefs.mute.includes(m.id) ? 'Unmute' : 'Mute')) : null);
      };
      const empties = Array.from({ length: Math.max(0, R.max - R.members.length) }, () => h('div', { class: 'olmem empty' }, h('small', null, 'Open slot')));
      const rules = R.rules;
      const hostName = h('input', { type: 'text', maxlength: 24, class: 'olinput', value: val('hname', R.name), 'data-k': 'hname', 'aria-label': 'Room name' });
      const hostPass = h('input', { type: 'text', maxlength: 16, class: 'olinput', value: val('hpass', host ? N.pass || '' : ''), placeholder: 'password', autocomplete: 'off', 'data-k': 'hpass', 'aria-label': 'Password' });
      const typedOk = R.chat !== 'quick' && !(R.muted || []).includes(N.myId);
      const box = h('input', { type: 'text', maxlength: CHAT_MAX, class: 'olinput olsay', placeholder: typedOk ? 'Say something…' : R.chat === 'quick' ? 'Typed chat is off in this room' : 'The host muted your typed chat', disabled: !typedOk, value: N.draft || '', autocomplete: 'off', enterkeyhint: 'send', 'aria-label': 'Chat message', 'data-k': 'say',
        oninput: e => { N.draft = e.target.value; } });
      const sendIt = () => { const t = cleanText(box.value); if (!t) return; act({ t: 'say', text: t }); N.draft = ''; box.value = ''; box.focus(); };
      box.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); sendIt(); } });
      body = [
        h('div', { class: 'olhead' },
          h('div', null, h('h2', null, R.name), h('div', { class: 'olbadges' }, h('em', { class: R.priv ? 'priv' : 'pub' }, R.priv ? 'PRIVATE' : 'PUBLIC'), R.listed ? null : h('em', null, 'CODE ONLY'), R.locked ? h('em', { class: 'lock' }, 'LOCKED') : null, h('span', null, R.members.length + '/' + R.max + ' players · ' + (rules.rounds === 1 ? '1 round' : 'first to ' + rules.rounds) + ' · ' + timerTxt(rules.timer)))),
          h('div', { class: 'olcodebox' }, h('small', null, 'ROOM CODE'), h('b', null, R.code), btn('Copy', () => { try { navigator.clipboard.writeText(R.code); toast('Copied ' + R.code + (R.priv ? ' (they\'ll need the password too)' : '')); } catch (e) { /* fine */ } }, 'ghost small'))),
        h('div', { class: 'olnow' + (F ? ' live' : '') }, ...now),
        R.last && !F ? h('p', { class: 'ollast' }, R.last.winner >= 0 ? 'Last fight: ' + R.last.names[R.last.winner] + ' beat ' + R.last.names[1 - R.last.winner] + ' ' + R.last.wins[R.last.winner] + '–' + R.last.wins[1 - R.last.winner] : 'Last fight: a draw') : null,
        h('div', { class: 'olmembers' }, ...R.members.map(card), ...empties),
        h('div', { class: 'olmine' },
          btn(me.ready ? 'READY ✓' : 'READY', () => act({ t: 'ready', on: !me.ready }), 'big' + (me.ready ? ' on' : '') + (fighting || me.sit ? ' off' : '')),
          btn(me.sit ? 'Sitting out' : 'Sit out', () => act({ t: 'sit', on: !me.sit }), 'ghost' + (me.sit ? ' on' : '')),
          h('label', { class: 'olcheck' }, h('input', { type: 'checkbox', checked: Prefs.autoWatch, onchange: e => { Prefs.autoWatch = e.target.checked; savePrefs(); } }), 'Watch fights automatically')),
        h('div', { class: 'olchat' }, N.chatEl = h('div', { class: 'olchatlog', 'aria-live': 'polite' }),
          h('div', { class: 'olsayrow' }, box, btn('Send', sendIt, 'small' + (typedOk ? '' : ' off'))),
          h('div', { class: 'olchatbtns' }, ...CHAT.map((t, i) => h('button', { type: 'button', onclick: () => act({ t: 'chat', i }) }, t))),
          h('div', { class: 'olchatprefs' },
            h('label', { class: 'olcheck' }, h('input', { type: 'checkbox', checked: Prefs.typed, onchange: e => { Prefs.typed = e.target.checked; savePrefs(); drawChat(); } }), 'Show typed messages'),
            h('label', { class: 'olcheck' }, h('input', { type: 'checkbox', checked: Prefs.filter, onchange: e => { Prefs.filter = e.target.checked; savePrefs(); drawChat(); } }), 'Filter swear words'))),
        field('Your name', nameIn),
        picker,
        h('div', { class: 'olset' }, h('h3', null, 'Rules' + (host ? '' : ' (the host sets these)')),
          seg('Rounds to win', rules.rounds, [[1, '1'], [2, '2'], [3, '3']], v => H.rule('rounds', +v), host),
          seg('Round timer', rules.timer, [[99, '99 s'], [60, '60 s'], [0, 'No clock']], v => H.rule('timer', +v), host),
          seg('Hidden techniques', rules.secrets, [[true, 'On'], [false, 'Off']], v => H.rule('secrets', v === true || v === 'true'), host),
          seg('Intros', rules.intros, [[true, 'On'], [false, 'Off']], v => H.rule('intros', v === true || v === 'true'), host),
          seg('Rotation', R.rot, ROT_TXT, v => H.set('rot', v), host),
          seg('Auto-start', R.auto, [[true, 'On (5 s after both are ready)'], [false, 'Off (the host starts)']], v => H.set('auto', v === true || v === 'true'), host)),
        host ? h('div', { class: 'olset' }, h('h3', null, 'Room'),
          field('Name', hostName, btn('Save', () => { delete V.hname; H.set('name', hostName.value); }, 'ghost small')),
          seg('Type', R.priv, [[false, 'Public'], [true, 'Private (password)']], v => { const on = v === true || v === 'true'; if (on && !(N.pass || hostPass.value.trim())) { toast('Type a password first, then press Save.'); return; } H.set('priv', { on, pass: on ? N.pass || hostPass.value.trim() : '' }); }),
          field('Password', hostPass, btn(R.priv ? 'Save' : 'Make private', () => { const p = hostPass.value.trim(); if (!p) { toast('A private room needs a password.'); return; } delete V.hpass; H.set('priv', { on: true, pass: p }); toast(R.priv ? 'Password changed.' : 'The room is private now.'); }, 'ghost small')),
          seg('Room list', R.listed, [[true, 'Show it in the list'], [false, 'Code only']], v => H.set('listed', v === true || v === 'true')),
          seg('New players', R.locked, [[false, 'Let them in'], [true, 'Locked']], v => H.set('locked', v === true || v === 'true')),
          seg('Chat', R.chat || 'on', [['on', 'Typed and quick chat'], ['quick', 'Quick chat only']], v => H.set('chat', v)),
          seg('Room size', R.max, [2, 3, 4, 5, 6].map(n => [n, String(n)]), v => H.set('max', +v))) : null,
        h('div', { class: 'olbtns' }, btn(host ? 'Close the room' : 'Leave the room', () => Online.leave(), 'ghost danger'))];
    } else return;
    const sc = el.querySelector('.olpanel'), y = sc ? sc.scrollTop : 0, back = keepFocus(el);
    el.replaceChildren(h('div', { class: 'olpanel', role: 'dialog', 'aria-label': 'Online' },
      h('div', { class: 'oltop' }, h('h1', null, 'Online'), btn(N.stage === 'room' ? (host ? 'Close room' : 'Leave room') : 'Back', () => (N.stage === 'create' ? (N.stage = 'menu', render()) : N.stage === 'room' ? Online.leave() : Online.leave()), 'ghost small')),
      ...body, N.status ? h('p', { class: 'olstatus', role: 'alert' }, N.status) : null));
    const sc2 = el.querySelector('.olpanel'); if (sc2 && y) sc2.scrollTop = y;
    if (N.stage === 'menu') { N.listKey = null; fillList(); }
    drawChat();
    back();
  };
  // the room list, redrawn in place as rooms come and go
  const fillList = () => {
    if (!N || N.stage !== 'menu' || !N.listEl) return;
    if (pressing) { N.later = true; return; }
    const D = Net.Dir, rooms = [...D.rooms.values()].sort((a, b) => (a.state === 'open' ? 0 : 1) - (b.state === 'open' ? 0 : 1) || b.n - a.n || a.name.localeCompare(b.name));
    N.dirEl.textContent = D.state === 'up' ? rooms.length + (rooms.length === 1 ? ' room' : ' rooms') : D.state === 'down' ? 'Couldn\'t reach the room list. You can still host a room and join by code.' : 'Looking for rooms…';
    // (each host's note comes again every few seconds: redraw only when something shown changed, so a button doesn't
    // move away under the pointer)
    const key = D.state + '|' + N.passFor + '|' + rooms.map(r => [r.code, r.name, r.host, r.pt, r.n, r.max, r.priv, r.state, r.rounds, r.timer].join('/')).join(';');
    if (key === N.listKey && N.listEl.isConnected && N.listEl.childNodes.length) return;
    N.listKey = key;
    const back = keepFocus(N.listEl);
    N.listEl.replaceChildren();
    if (!rooms.length) { N.listEl.append(h('p', { class: 'olempty' }, D.state === 'up' ? 'No rooms open right now. Host one!' : '')); return; }
    for (const r of rooms) {
      const cant = r.state === 'full' || r.state === 'locked', open = N.passFor === r.code;
      const pass = open ? h('input', { type: 'password', maxlength: 16, placeholder: 'PASSWORD', class: 'olinput olrpass', autocomplete: 'off', 'data-k': 'lpass', 'aria-label': 'Password for ' + r.name, value: (N.vals || {}).lpass || '' }) : null;
      const go = () => { if (r.priv && !open) { N.passFor = r.code; fillList(); const i = N.listEl.querySelector('.olrpass'); if (i) i.focus(); return; } Online.join(r.code, pass ? pass.value : ''); };
      if (pass) pass.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
      N.listEl.append(h('div', { class: 'olroom' + (cant ? ' off' : '') },
        A.KEYS.includes(r.pt) ? h('img', { src: A.portrait(r.pt), alt: '' }) : h('i'),
        h('div', { class: 'olroomt' }, h('b', null, r.name), h('small', null, 'Host ' + r.host + ' · ' + (r.rounds === 1 ? '1 round' : 'first to ' + (r.rounds | 0 || 2)) + ' · ' + timerTxt(r.timer | 0))),
        r.priv ? h('em', { class: 'olt priv' }, 'PRIVATE') : null,
        h('span', { class: 'olroomn' }, (r.n | 0) + '/' + (r.max | 0)),
        h('em', { class: 'olt st-' + r.state }, STATE_TXT[r.state] || ''),
        pass, btn(open ? 'Go' : 'Join', go, 'small' + (cant ? ' off' : ''))));
    }
    back();
  };
  updPings = () => {
    if (!N || !N.room) return;
    document.querySelectorAll('#online .olmping').forEach(e => { const m = memberOf(e.dataset.id); if (m && !m.host) e.textContent = m.rtt ? m.rtt + ' ms' : ''; });
    if (N.stage === 'room') { const b = document.querySelector('#online .olnow b'); const R = N.room, p = nextPair(); if (b && !R.fight && p) b.textContent = (R.cd != null ? 'Next fight in ' + R.cd + ': ' : 'Next up: ') + p[0].name + ' vs ' + p[1].name; }
  };
  drawChat = () => {
    if (!N || !N.chatEl || !document.body.contains(N.chatEl)) return;
    N.chatEl.replaceChildren(...N.chat.filter(x => !hiddenLine(x)).slice(-30).map(c => (c.sys ? h('div', { class: 'sys' }, c.sys) : h('div', { class: c.text != null ? 'typed' : null }, h('b', null, c.from + ': '), lineText(c)))));
    N.chatEl.scrollTop = 1e6;
  };
  N.redraw = render;
  Net.Dir.onChange = () => fillList();
  if (N.stage === 'menu' || N.stage === 'quick') Net.Dir.browse(); else if (!N.host && !N.quick) Net.Dir.stopBrowse();
  el.oninput = e => { const k = e.target && e.target.dataset && e.target.dataset.k; if (k && N && N.vals && !['code', 'say', 'rname', 'rpass'].includes(k)) N.vals[k] = e.target.value; };
  // Esc / Backspace / your B key: back a step; in a room only when pressed twice (one stray key shouldn't close a room)
  const back = () => {
    if (!N) return;
    if (N.stage === 'create') { N.stage = 'menu'; N.status = ''; render(); return; }
    if (N.stage === 'room') {
      const now = performance.now();
      if (now - (N.backAt || 0) < 2500) { Online.leave(); return; }
      N.backAt = now; toast(N.host ? 'Press again to close the room.' : 'Press again to leave the room.'); return;
    }
    Online.leave();
  };
  A.setKeys(e => A.navKeys(e, el, back));
  render();
};

/* hosting: the room opens under a fresh code */
Online.create = async o => {
  const S0 = N; N.stage = 'creating'; N.status = ''; draw();
  Net.Dir.stopBrowse();
  for (let tries = 0; tries < 5; tries++) {
    const code = Net.makeCode();
    let node;
    try { node = await Net.open(Net.PREFIX + code); } catch (e) {
      if (N !== S0) return;
      if (e.taken) continue;
      N.stage = 'create'; N.status = e.message; draw(); return;
    }
    if (N !== S0) { node.close(); return; }
    Object.assign(N, { node, code, myId: node.id, host: true, pass: o.priv ? String(o.pass || '').slice(0, 16) : '', mem: new Map(), blocked: new Set(), blockedNames: new Set(), stage: 'room', status: '' });
    N.room = newRoom(o, code, node.id);
    const me = meInfo();
    N.room.members.push({ id: node.id, name: me.name, pick: me.pick, ready: false, sit: false, watch: false, host: true, rtt: 0 });
    const S = N;
    node.onConn = c => { if (N !== S) { c.close(); return; } if (c.meta && c.meta.fid) fightConn(c); else hostConn(c); };
    requeue(); clearInterval(N.tickT); N.tickT = setInterval(hostTick, 1000);
    Net.Dir.host(code, listing);
    sysSay('Room open. Its code is ' + code + '.');
    if (o.quick) { act({ t: 'ready', on: true }); sysSay('Opened by Quick Match: waiting for someone to join.'); }
    Online.open(true);
    return;
  }
  if (N === S0) { N.stage = 'create'; N.status = 'Couldn\'t open a room. Try again.'; draw(); }
};
/* joining: by code (with a password for a private room) */
Online.join = async (code, pass, quickNow) => {
  if (N && N.room) Online.leave(true);
  if (!N) N = freshN();
  if (!quickNow) Net.Dir.stopBrowse();
  const S = N; Object.assign(N, { stage: 'joining', host: false, code, status: '', needPass: null, passFor: null, quick: quickNow ? N.quick : null }); draw();
  let node, conn;
  try { node = await Net.open(null); } catch (e) { if (N === S) { N.stage = 'menu'; N.status = e.message; Online.open(true); } return; }
  if (N !== S) { node.close(); return; }
  N.node = node; N.myId = node.id;
  node.onConn = c => { if (N === S && c.meta && c.meta.fid) fightConn(c); else c.close(); };
  try { conn = await node.connect(Net.PREFIX + code, { room: true }, { reliable: true, timeout: N.quick ? 7000 : 12000 }); } catch (e) {
    if (N === S) { if (N.quick) quickFailed(); else roomGone(e.type === 'peer-unavailable' ? 'No answer from room ' + code + '. It may have closed, or check the code.' : e.message); }
    return;
  }
  if (N !== S) { conn.close(); return; }
  N.conn = conn; N.heard = performance.now();
  conn.onData = d => { if (N === S) { N.heard = performance.now(); guestGot(d); } };
  N.aliveT = setInterval(() => {
    if (N !== S) { clearInterval(S.aliveT); return; }
    if (S.stage === 'joining') return;
    toHost({ t: 'ping', ts: performance.now() });
    if (performance.now() - S.heard > SILENT) roomGone('Lost the connection to the room.');
  }, 5000);
  conn.onClose = () => { if (N === S) roomGone(N.stage === 'joining' ? 'Couldn\'t join room ' + code + '.' : 'Lost the connection to the room.'); };
  conn.send({ t: 'hello', ver: VERSION, me: meInfo(), pass: pass || '' });
  later(N.quick ? 7000 : 12000, () => { if (N === S && N.stage === 'joining') roomGone('No answer from room ' + code + '. It may have closed, or check the code.'); });
};
Online.leave = (quiet, now) => {
  if (!N) return;
  const S = N;
  if (G) { if (!G.watch && !G.ended) { G.tx({ t: 'left' }); toHost({ t: 'fover', fid: G.cfg.fid, aborted: true, why: G.cfg.names[G.local] + ' left the room.' }); } endFight(true); }
  if (S.host) { toAll({ t: 'closed' }); Net.Dir.stopHost(); clearInterval(S.tickT); }
  Net.Dir.stopBrowse();
  drop(S, now);
  N = null;
  if (!quiet) A.openTitle();
};

/* ===================================================== quick match
   Into the best open public room (one with someone waiting comes first), ready to fight; if there's none, or none
   answers, a public room of your own, ready, for the next person who presses Quick Match. */
Online.quick = async () => {
  if (N && N.room) Online.leave(true);
  if (!N) N = freshN();
  const S0 = N; Object.assign(N, { stage: 'quick', status: '', quick: { tried: new Set() } }); Online.open(true);
  const D = Net.Dir, t0 = performance.now();
  while (N === S0 && performance.now() - t0 < 8000) {                // the list fills in about a second once it's up
    if (D.state === 'down') break;
    if (D.state === 'up' && (D.rooms.size || performance.now() - (D.upAt || t0) > 1800)) break;
    await new Promise(r => setTimeout(r, 200));
  }
  if (N !== S0) return;
  if (D.state !== 'up') { N.quick = null; N.stage = 'menu'; N.status = 'Couldn\'t reach the room list, so Quick Match can\'t find anyone. Host a room and share its code instead.'; Online.open(true); return; }
  quickNext();
};
function quickNext() {
  const Q = N.quick; if (!Q) return;
  // someone waiting on their own first, then any open room, then one mid-fight with a seat (you're next in line)
  const rank = r => (r.state === 'open' ? (r.n === 1 ? 0 : 1) : 2);
  const rooms = [...Net.Dir.rooms.values()].filter(r => (r.state === 'open' || r.state === 'fight') && !r.priv && r.n < r.max && !Q.tried.has(r.code))
    .sort((a, b) => rank(a) - rank(b) || a.n - b.n || b.ts - a.ts);
  if (!rooms.length) { N.quick = null; Online.create({ name: (myName() + '\'s quick match').slice(0, 24), priv: false, listed: true, max: ROOM_MAX, quick: true }); toast('No open rooms: opened one. Waiting for someone to join.'); return; }
  Q.tried.add(rooms[0].code); Online.join(rooms[0].code, '', true);
}
function quickFailed() {
  const Q = N.quick; drop(N);
  N = freshN(); N.quick = Q; N.stage = 'quick'; Online.open(true);
  Net.Dir.browse(); quickNext();
}

Online.running = () => !!G;
Online.version = () => VERSION;
// (tests)
Online._t = {
  N: () => N, G: () => G, H, act, say: text => act({ t: 'say', text }), Prefs, cleanText, shown, Dir: Net.Dir, tick: () => hostTick(),
  pick: p => { Prefs.pick = p; savePrefs(); if (N && N.room) act({ t: 'me', me: meInfo() }); draw(); },
  name: n => { Prefs.name = n; savePrefs(); if (N && N.room) act({ t: 'me', me: meInfo() }); draw(); },
  info: () => (G && !G.watch ? { f: G.f, conf: G.conf, D: G.D, local: G.local, syncs: G.syncs, desyncs: G.desyncs, resends: G.resends, skips: G.skips, stalls: G.stalls, adv: Math.round(G.adv * 100) / 100, ended: G.ended, hash: A.net.hash(), stage: N && N.stage, link: G.link && G.link.mode, ready: G.ready }
    : G && G.watch ? { watch: true, f: G.f, avail: Math.min(G.log.top[0], G.log.top[1]), ended: G.ended, hash: A.net.hash(), stage: N && N.stage, ready: G.ready }
      : { stage: N && N.stage, code: N && N.code, status: N && N.status, myId: N && N.myId, host: !!(N && N.host), room: N && N.room ? { n: N.room.members.length, fight: N.room.fight && N.room.fight.state, queue: N.room.queue.length, cd: N.room.cd, last: N.room.last } : null }),
};

export async function initOnline(api) {
  A = api;
  // closing the tab or the browser: the room hears at once (the host closes it, a fighter leaves the fight)
  addEventListener('pagehide', () => { if (N) Online.leave(true, true); });
  try { VERSION = await makeVersion(); } catch (e) { /* keep the plain one */ }
  Net.Dir.setTopic(VERSION);
  Net.Dir.check = r => r.v === VERSION;
  return Online;
}
export { Online };
