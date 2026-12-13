// Links between players' browsers, for online play (js/online.js).
//
// No server of ours: the same setup as the owner's other online games (Knock//Back, BLOCKADE, Overlord).
// - Browsers connect to each other directly (WebRTC, through PeerJS: the free PeerJS service only introduces them).
//   A room's host can be reached at a name made from the room's code; everyone else connects to the host, and the two
//   fighters of a fight also connect to each other (or go through the host when they can't).
// - Open rooms are listed on two free public MQTT brokers: each host keeps a short note there (the room's name, the
//   host's name, how many are in it, its rules), which the broker wipes when the host's browser goes away. Never a
//   password.
// Both libraries come with the game (vendor/peerjs, vendor/mqtt), with the public copies as a fallback.
//
// For tests, window.HLV_NET can point PeerJS at another signalling server ({ peer: { host, port, path, secure } }),
// the list at other brokers ({ brokers: [...] }), or say { local: true }: pages of one browser then talk over a
// BroadcastChannel, with no network at all ({ lag: ms, jitter: ms, loss: 0..1 } make it a worse network: the loss
// applies to links opened unreliable, as the fight's is; noDirect: true refuses the fighters' own link, so a fight goes
// through the host).

const PEER_JS = ['vendor/peerjs/peerjs.min.js', 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js', 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js'];
const MQTT_JS = ['vendor/mqtt/mqtt.min.js', 'https://unpkg.com/mqtt@5.10.1/dist/mqtt.min.js', 'https://cdn.jsdelivr.net/npm/mqtt@5.10.1/dist/mqtt.min.js'];
const BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
export const PREFIX = 'hlversus-room-';
const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const PART = 30000;                     // characters in one piece of a long message (a fight's buttons for a late watcher)

const cfg = () => (typeof window !== 'undefined' && window.HLV_NET) || {};
export const isLocal = () => !!cfg().local;
export const makeCode = () => Array.from({ length: 5 }, () => ALPHA[Math.floor(Math.random() * ALPHA.length)]).join('');
export const validCode = c => /^[A-Z0-9]{5}$/.test(String(c || ''));
export const rid = () => Math.floor(Math.random() * 2147483647).toString(36) + Math.floor(Math.random() * 2147483647).toString(36);

function loadScript(urls, ok) {
  return new Promise((res, rej) => {
    if (ok()) return res();
    let i = 0;
    const next = () => {
      if (i >= urls.length) return rej(new Error('Couldn\'t load what online play needs. Check your internet connection.'));
      const s = document.createElement('script'); s.src = urls[i++]; s.async = true;
      s.onload = () => (ok() ? res() : next()); s.onerror = next; document.head.appendChild(s);
    };
    next();
  });
}
const PeerC = () => window.Peer || (window.peerjs && window.peerjs.Peer);
const loadPeer = () => loadScript(PEER_JS, () => !!PeerC());
const loadMqtt = () => loadScript(MQTT_JS, () => !!window.mqtt);

// What went wrong, in words a player can act on (PeerJS error types).
export const why = e => ({
  'peer-unavailable': 'No room with that code. Its host may have closed it, or check the code.',
  network: 'Couldn\'t reach the service that connects players. Check your connection and try again.',
  'server-error': 'The service that connects players is having trouble. Try again in a minute.',
  'socket-error': 'Couldn\'t reach the service that connects players. Check your connection and try again.',
  'socket-closed': 'Lost the service that connects players. Try again.',
  'browser-incompatible': 'This browser can\'t connect to other players. Try Chrome, Edge, Firefox or Safari.',
  webrtc: 'The connection failed. Some networks (school or work Wi-Fi, some mobile data) block it.',
  'unavailable-id': 'That room code is taken. Try again.',
})[e && e.type] || (e && e.message && !e.type ? e.message : 'Connection problem' + (e && e.type ? ` (${e.type})` : '') + '. Try again.');

/* ---------------------------------------------------------------------------------------------- one link
   A link to one other player: messages are objects, sent as JSON; a long one goes in pieces and is put back together
   on the other side (a data channel takes a limited size at once). */
export class Conn {
  constructor(raw, peerId, meta) {
    this.raw = raw; this.peer = peerId; this.meta = meta || {};
    this.open = false; this.dead = false; this.parts = new Map();
    this.onData = null; this.onClose = null; this.onOpen = null;
  }
  send(msg) {
    if (!this.open) return false;
    const s = JSON.stringify(msg);
    try {
      if (s.length <= PART) this.raw.send(s);
      else {
        const id = rid(), n = Math.ceil(s.length / PART);
        for (let i = 0; i < n; i++) this.raw.send(JSON.stringify({ _p: id, i, n, s: s.slice(i * PART, (i + 1) * PART) }));
      }
      return true;
    } catch (e) { return false; }
  }
  got(data) {
    let m;
    try { m = typeof data === 'string' ? JSON.parse(data) : data; } catch (e) { return; }
    if (!m || typeof m !== 'object') return;
    if (m._p) {
      const P = this.parts.get(m._p) || { n: m.n, got: 0, s: [] };
      if (!(m.n > 0 && m.n < 2000 && m.i >= 0 && m.i < m.n) || P.s[m.i] != null) return;
      P.s[m.i] = String(m.s); P.got++;
      this.parts.set(m._p, P);
      if (P.got < P.n) return;
      this.parts.delete(m._p);
      try { m = JSON.parse(P.s.join('')); } catch (e) { return; }
    }
    try { if (this.onData) this.onData(m); } catch (e) { console.error(e); }
  }
  opened() { if (this.open || this.dead) return; this.open = true; if (this.onOpen) this.onOpen(); }
  closed() { if (this.dead) return; this.open = false; this.dead = true; if (this.onClose) this.onClose(); }
  close() { try { this.raw.close(); } catch (e) { /* gone */ } this.closed(); }
}

/* ---------------------------------------------------------------------------------------------- local (tests)
   Pages of one browser, over a BroadcastChannel: the same calls, no network. */
class LocalNet {
  constructor() {
    this.ch = new BroadcastChannel('hlversus-local');
    this.nodes = new Map();             // id -> node, this page's
    this.conns = new Map();             // link id -> Conn
    this.ch.onmessage = e => this.got(e.data);
    this.taps = [];                     // (the room list listens in too)
    // a page going away lets its links go, as a browser's do
    addEventListener('pagehide', () => { this.closing = true; for (const n of [...this.nodes.values()]) n.close(); });
  }
  post(m) {
    const C = cfg();
    let lag = (C.lag || 0) + (C.jitter ? Math.random() * C.jitter : 0);
    if (m.k === 'msg' && m.lossy && C.loss && Math.random() < C.loss) return;
    if (this.closing) lag = 0;                                       // (the page is going: no later for it)
    // a reliable link keeps its order, as WebRTC's does: no message overtakes one sent before it on the same link
    if (lag > 0 && !(m.k === 'msg' && m.lossy)) { const k = m.cid || m.k, now = performance.now(); this.due = this.due || new Map(); lag = Math.max(lag, (this.due.get(k) || 0) - now); this.due.set(k, now + lag); }
    const go = () => { this.ch.postMessage(m); this.got(m); };      // (a channel never hears itself: this page's own nodes too)
    if (lag > 0) setTimeout(go, lag); else go();
  }
  got(m) {
    if (!m) return;
    for (const t of this.taps) t(m);
    if (m.k === 'connect' && this.nodes.has(m.to) && !(cfg().noDirect && m.meta && m.meta.fid)) {   // (noDirect: as a network that blocks a direct link between two players)
      const N = this.nodes.get(m.to), c = this.wrap(m.cid, m.to, m.from, m.meta, m.lossy);
      this.post({ k: 'accept', cid: m.cid, to: m.from, from: m.to });
      c.opened(); if (N.onConn) N.onConn(c);
    } else if (m.k === 'accept' && this.nodes.has(m.to)) { const c = this.conns.get(m.cid + '@' + m.to); if (c && !c.open) c.opened(); }
    else if (m.k === 'msg' && this.nodes.has(m.to)) { const c = this.conns.get(m.cid + '@' + m.to); if (c) c.got(m.s); }
    else if (m.k === 'bye' && this.nodes.has(m.to)) { const c = this.conns.get(m.cid + '@' + m.to); this.conns.delete(m.cid + '@' + m.to); if (c) c.closed(); }
    else if (m.k === 'gone' && m.to && this.nodes.has(m.to)) { for (const [k, c] of this.conns) if (c.peer === m.from && k.endsWith('@' + m.to)) { this.conns.delete(k); c.closed(); } }
  }
  // a link with id cid as seen from node me (to other)
  wrap(cid, me, other, meta, lossy) {
    const net = this;
    const raw = { send: s => net.post({ k: 'msg', cid, to: other, from: me, s, lossy }), close: () => { net.post({ k: 'bye', cid, to: other, from: me }); net.conns.delete(cid + '@' + me); } };
    const c = new Conn(raw, other, meta);
    this.conns.set(cid + '@' + me, c);
    return c;
  }
}
let local = null;
const localNet = () => (local = local || new LocalNet());
// (first, before online.js's own goodbyes: what a closing page says goes out at once)
if (typeof addEventListener === 'function') addEventListener('pagehide', () => { if (local) local.closing = true; });

/* ---------------------------------------------------------------------------------------------- a node
   You, on the network: open(id) takes a name others can reach (a room's host: PREFIX + code; null: any free name).
   node.onConn(conn) for each link someone opens to you; node.connect(id, meta, { reliable }) opens one (resolves once
   it's open, or fails with words to show); node.close() lets go of everything. A name already taken fails with
   e.taken. */
export async function open(id) {
  if (isLocal()) {
    const L = localNet(), me = id || 'L' + rid();
    if (id && L.nodes.has(id)) { const e = new Error(why({ type: 'unavailable-id' })); e.taken = true; throw e; }
    // (another page holding the name: ask; whoever has it answers, as PeerJS would refuse it)
    if (id) {
      const taken = await new Promise(res => {
        const t = setTimeout(() => { L.taps.splice(L.taps.indexOf(tap), 1); res(false); }, 150);
        const tap = m => { if (m.k === 'have' && m.id === id) { clearTimeout(t); L.taps.splice(L.taps.indexOf(tap), 1); res(true); } };
        L.taps.push(tap); L.post({ k: 'who', id });
      });
      if (taken) { const e = new Error(why({ type: 'unavailable-id' })); e.taken = true; throw e; }
    }
    const node = {
      id: me, onConn: null, closed: false,
      connect(to, meta, o = {}) {
        const cid = rid(), lossy = o.reliable === false, c = L.wrap(cid, me, to, meta, lossy);
        return new Promise((res, rej) => {
          const t = setTimeout(() => { L.conns.delete(cid + '@' + me); rej(Object.assign(new Error(why({ type: 'peer-unavailable' })), { type: 'peer-unavailable' })); }, o.timeout || 4000);
          c.onOpen = () => { clearTimeout(t); res(c); };
          L.post({ k: 'connect', cid, to, from: me, meta, lossy });
        });
      },
      close() { if (node.closed) return; node.closed = true; L.nodes.delete(me); L.taps.splice(L.taps.indexOf(node.tap), 1); for (const [k, c] of [...L.conns]) if (k.endsWith('@' + me)) { L.conns.delete(k); L.post({ k: 'gone', to: c.peer, from: me }); c.closed(); } },
    };
    node.tap = m => { if (m.k === 'who' && m.id === me && !node.closed) L.post({ k: 'have', id: me }); };
    L.taps.push(node.tap);
    L.nodes.set(me, node);
    return node;
  }
  await loadPeer();
  const P = PeerC(), peer = new P(id || undefined, { debug: 0, ...(cfg().peer || {}) });
  const myId = await new Promise((res, rej) => {
    const t = setTimeout(() => { shut(peer); rej(new Error(why({ type: 'network' }))); }, 15000);
    peer.on('open', i => { clearTimeout(t); res(i); });
    peer.on('error', e => { clearTimeout(t); shut(peer); const x = new Error(why(e)); x.type = e.type; x.taken = e.type === 'unavailable-id'; rej(x); });
  });
  const node = {
    id: myId, onConn: null, peer,
    connect(to, meta, o = {}) {
      return new Promise((res, rej) => {
        const dc = peer.connect(to, { reliable: o.reliable !== false, serialization: 'raw', metadata: meta || {} });
        const c = wrapDc(dc, to, meta);
        let done = false;
        const fail = e => { if (done) return; done = true; clearTimeout(t); peer.off && peer.off('error', perr); try { dc.close(); } catch (x) { /* fine */ } rej(Object.assign(new Error(why(e)), { type: e.type })); };
        const t = setTimeout(() => fail({ type: 'peer-unavailable' }), o.timeout || 12000);
        const perr = e => { if (e.type === 'peer-unavailable' && String(e.message || '').includes(to)) fail(e); };
        peer.on('error', perr);
        c.onOpen = () => { if (done) return; done = true; clearTimeout(t); peer.off && peer.off('error', perr); res(c); };
      });
    },
    close() { shut(peer); },
  };
  peer.on('connection', dc => { const c = wrapDc(dc, dc.peer, dc.metadata); if (node.onConn) node.onConn(c); });
  peer.on('error', () => { /* (each call reports its own) */ });
  // the line to the service that introduces players dropped: back on it in a moment, unless let go of meanwhile
  peer.on('disconnected', () => setTimeout(() => { try { if (!peer.shut && !peer.destroyed && peer.disconnected) peer.reconnect(); } catch (e) { /* fine */ } }, 1500));
  return node;
}
// (destroy() says "disconnected" before it counts as destroyed: the reconnect above must not bring it back)
function shut(peer) { if (!peer || peer.shut) return; peer.shut = true; try { peer.destroy(); } catch (e) { /* gone */ } }
function wrapDc(dc, peerId, meta) {
  const c = new Conn(dc, peerId, meta);
  dc.on('open', () => c.opened());
  dc.on('data', d => c.got(d));
  dc.on('close', () => c.closed());
  dc.on('error', () => c.closed());
  if (dc.open) c.opened();
  return c;
}

/* ---------------------------------------------------------------------------------------------- the room list
   Each host keeps a note about its room (retained, refreshed every 10 s) on two free public MQTT brokers; the broker
   deletes it when the host's browser goes away (its "last will"). The list subscribes to all of them. */
export const Dir = {
  topic: '', rooms: new Map(), subs: null, pub: null, state: 'off', onChange: null, check: null,
  setTopic(v) { Dir.topic = 'hlversus/' + v + '/rooms/'; },
  changed() { try { if (Dir.onChange) Dir.onChange(); } catch (e) { console.error(e); } },
  got(code, r) {
    if (!validCode(code)) return;
    if (!r) { if (Dir.rooms.delete(code)) Dir.changed(); return; }
    if (typeof r !== 'object' || typeof r.name !== 'string' || typeof r.host !== 'string' || (Dir.check && !Dir.check(r))) return;
    if (!(Math.abs(Date.now() - r.ts) < 45000)) return;
    const old = Dir.rooms.get(code);
    if (old && old.ts > r.ts) return;
    Dir.rooms.set(code, { ...r, code, name: r.name.slice(0, 24), host: r.host.slice(0, 24), seen: performance.now() });
    Dir.changed();
  },
  prune() { const now = performance.now(); let ch = false; for (const [k, r] of Dir.rooms) if (now - r.seen > 35000) { Dir.rooms.delete(k); ch = true; } if (ch) Dir.changed(); },
  async browse() {
    if (Dir.subs) return;
    Dir.subs = []; Dir.state = 'connecting'; Dir.changed();
    clearInterval(Dir.pruneT); Dir.pruneT = setInterval(Dir.prune, 4000);
    if (isLocal()) {
      const L = localNet(), tap = m => { if (m.k === 'room' && m.topic === Dir.topic) Dir.got(m.code, m.info); };
      L.taps.push(tap);
      Dir.subs = [{ end: () => { const i = L.taps.indexOf(tap); if (i >= 0) L.taps.splice(i, 1); } }];
      Dir.state = 'up'; Dir.upAt = performance.now(); Dir.changed();
      L.post({ k: 'roomask', topic: Dir.topic });
      return;
    }
    try { await loadMqtt(); } catch (e) { if (Dir.subs) { Dir.subs = null; Dir.state = 'down'; Dir.changed(); } return; }
    if (!Dir.subs) return;                                      // stopped meanwhile
    Dir.subs = (cfg().brokers || BROKERS).map(url => {
      const c = window.mqtt.connect(url, { clientId: 'hlvl_' + rid(), keepalive: 30, reconnectPeriod: 5000, connectTimeout: 8000, clean: true });
      c.on('connect', () => { c.subscribe(Dir.topic + '+'); if (Dir.state !== 'up') { Dir.state = 'up'; Dir.upAt = performance.now(); Dir.changed(); } });
      c.on('message', (t, m) => { const s = String(m); let r = null; try { r = s ? JSON.parse(s) : null; } catch (e) { return; } Dir.got(t.slice(Dir.topic.length), r); });
      c.on('error', () => {});
      return c;
    });
    setTimeout(() => { if (Dir.subs && Dir.state === 'connecting') { Dir.state = 'down'; Dir.changed(); } }, 10000);
  },
  stopBrowse() {
    clearInterval(Dir.pruneT);
    for (const c of Dir.subs || []) { try { c.end(true); } catch (e) { /* fine */ } }
    Dir.subs = null; Dir.rooms.clear(); Dir.state = 'off';
  },
  // hosting: the note about your room, kept fresh; gone when you close it (or your browser goes away)
  async host(code, info) {
    Dir.stopHost();
    const topic = Dir.topic + code, P = Dir.pub = { topic, code, info, clients: [] };
    if (isLocal()) {
      const L = localNet();
      const say = () => { const i = P.info(); L.post({ k: 'room', topic: Dir.topic, code, info: i ? { ...i, ts: Date.now() } : null }); };
      const tap = m => { if (m.k === 'roomask' && m.topic === Dir.topic && Dir.pub === P) say(); };
      L.taps.push(tap);
      P.say = say; P.t = setInterval(say, 2000); say();
      P.clients = [{ end: () => { const i = L.taps.indexOf(tap); if (i >= 0) L.taps.splice(i, 1); L.post({ k: 'room', topic: Dir.topic, code, info: null }); } }];
      return;
    }
    try { await loadMqtt(); } catch (e) { return; }
    if (Dir.pub !== P) return;
    P.clients = (cfg().brokers || BROKERS).map(url => {
      const c = window.mqtt.connect(url, { clientId: 'hlvh_' + rid(), keepalive: 30, reconnectPeriod: 5000, connectTimeout: 8000, clean: true, will: { topic, payload: '', retain: true, qos: 0 } });
      c.on('connect', () => Dir.publish(c)); c.on('error', () => {});
      return c;
    });
    P.t = setInterval(() => Dir.update(), 10000);
  },
  publish(c) { const P = Dir.pub; if (!P) return; const i = P.info(); try { c.publish(P.topic, i ? JSON.stringify({ ...i, ts: Date.now() }) : '', { retain: true, qos: 0 }); } catch (e) { /* fine */ } },
  update() { const P = Dir.pub; if (!P) return; if (P.say) { P.say(); return; } for (const c of P.clients) if (c.connected) Dir.publish(c); },
  stopHost() {
    const P = Dir.pub; if (!P) return; Dir.pub = null; clearInterval(P.t);
    for (const c of P.clients) {
      if (P.say) { try { c.end(); } catch (e) { /* fine */ } continue; }
      try { if (c.connected) c.publish(P.topic, '', { retain: true, qos: 0 }); } catch (e) { /* fine */ }
      setTimeout(() => { try { c.end(true); } catch (e) { /* fine */ } }, 600);
    }
  },
};
