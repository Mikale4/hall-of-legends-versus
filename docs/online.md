# Online play

How online play works (`js/online.js`, `js/net.js`, the `online` engine hooks in `js/game.js`), what it relies on in the
engine, and what isn't done. It follows the owner's other online games (Knock//Back's `js/online.js`, Overlord's
`js/net/link.js`): the same links, room list, room codes, rooms of six, host controls and chat, fitted to this game.

## What a player sees

- **Title → Online.** Your name, your fighter and assist (kept between visits), Quick Match, Host a room, Join by code,
  and the room list.
- **Quick Match** puts you in the best open public room, ready to fight; with none, it opens a public room of your
  own, ready, for the next person who presses it.
- **Hosting:** a room name, public or private (password), shown in the list or code only, 2-6 players.
- **The room:**
  - Its code, with a Copy button.
  - The fight on now, or who is next and the 5-second countdown.
  - The members' cards: fighter and assist, HOST / YOU / FIGHTING / NEXT UP / #n IN LINE / READY / WATCHING / MUTED, and
    their ping.
  - READY, Sit out, and "Watch fights automatically".
  - Chat.
  - Your name and fighter: change them any time you aren't fighting; a change takes your READY off.
  - The rules: rounds to win, the round timer, hidden techniques, intros, rotation, auto-start.
  - Leave the room (Close the room, for the host). Esc, Backspace or the pad's B asks first: press it again within 2.5
    seconds to go.
- **Host controls:**
  - Rules, rotation (winner stays, both rotate, host picks), auto-start.
  - Name, private and password, listed, locked, chat (typed and quick, or quick only), room size.
  - Per member: ▲ Next (fights next), Mute (typed chat, for the whole room), Kick, Block.
- **A fight:**
  - The normal fight screen, with a strip at the bottom: "ONLINE · vs NAME · ping · delay D", and "waiting for NAME…"
    while held up.
  - Esc (or the Menu button) opens Back to the fight / Leave the fight: an online fight can't pause.
  - The result card's buttons: Ready for another, Back to the room, Leave the room.
  - Watchers see "WATCHING · A vs B", and go back to the room by themselves six seconds after the end.
- **Chat:**
  - Eight quick lines, and typed lines: plain text, 120 characters, control and direction-flipping characters removed,
    4 lines in 6 seconds.
  - Each player can hide typed lines, mute someone for themselves, or filter swear words (off by default).
- **Messages** say what happened in words a player can act on: the room is on another version, full, locked, private,
  a wrong password, blocked, the host closed it, removed, the other fighter left, the connection was lost, the two
  games fell out of step.

## The links (`js/net.js`)

- **WebRTC through PeerJS** (the free PeerJS cloud only introduces players):
  - A room's host is reachable at `hlversus-room-<CODE>`; members connect to the host.
  - A room message is JSON. A long one goes in 30,000-character pieces.
- **The fight link:** the two fighters of a fight link directly (unreliable and unordered, so a late packet never holds
  up the next).
  - When that can't be made in 6 s (3 s when one of them hosts), messages go over the room link (fighting the host) or
    through the host (between two members).
- **The room list:**
  - Each host keeps a retained note on two free public MQTT brokers (`broker.emqx.io`, `broker.hivemq.com`): the
    room's name, the host's name, the host's fighter, players, state, rules. Never a password.
  - The topic is `hlversus/<version>/rooms/<CODE>`; the broker removes it when the host goes (its last will).
  - Notes older than 45 s are ignored.
- **The libraries come with the game** (`vendor/peerjs` 1.5.4, `vendor/mqtt` 5.10.1, both MIT), with unpkg and
  jsDelivr as fallbacks. The GitHub Pages site serves them from the repo; the claude.ai artifact doesn't carry them and
  loads them from unpkg or jsDelivr.
- **The version:** a fingerprint of every script the page loaded from `js/` (`hlv1-…`).
  - The room list is per version; a room refuses a player on another version ("Reload the page").
  - Every push changes it, so friends need the same deploy (a reload).
- **Test mode:** `window.HLV_NET = { local: true }` makes the pages of one browser talk over a BroadcastChannel, with no
  network.
  - `lag`, `jitter` and `loss` (loss applies to the unreliable fight link) make it a worse network.
  - `noDirect` refuses the fighters' own link, so a fight goes through the host.

## The room protocol

The host's browser keeps the room and sends it to everyone whenever it changes.

- **A member sends:**
  - `hello {ver, me, pass}`, `me` (name and pick), `ready`, `sit`, `watching`.
  - `chat {i}` (quick), `say {text}`, `ping` / `pong`.
  - During a fight: `sin` (its buttons, for the watchers), `ssync` / `ssnap` (a resync, for the watchers), `fgo`,
    `fover`, and `F` (a fight message for the host to pass on).
- **The host sends:**
  - `welcome`, `deny {why}`, `room`, `chat`, `chatno`, `ping`, `kicked`, `closed`.
  - `fight {cfg}` (the fight's id, seed, the two fighters, their picks and names, the rules), `fgo {D}`, `fabort`.
  - `sin`, `ssync`, `ssnap`, `flog` (the whole fight so far, for someone who comes in during it), and `F`.
- **The host checks a hello** in this order: version, blocked, locked, full, password, a readable pick.
- **Every second:** the countdown (5 s once both of the next pair are READY, if auto-start is on); every 2 s, pings.
- **Silence:** a member not heard from in 45 s is dropped; members ping every 5 s and leave a room not heard from in
  45 s (a laptop shut or a network lost doesn't always close a link).
- **Closing the tab** tells the room at once (the host closes the room; a fighter leaves the fight).
- **Rotation after a fight:**
  - Winner stays: the winner first, the loser last.
  - Both rotate: both to the back.
  - Host picks: the queue stays, and the host moves people up with ▲ Next.

## The fight: delay-based lockstep

Every screen runs the same fight from the same buttons. Only buttons cross the network, never positions.

- **Why not rollback** (Knock//Back's approach): this game's rounds, intros, supers, cinematics and victory scenes run as
  live sequences (`async` functions waiting on the game clock), and a running sequence can't be saved and rewound. So
  a frame runs only once both fighters' buttons for it are in, and each side's own buttons are taken D frames ahead
  (the input delay).
- **The input delay D** comes from the ping:
  - The first fighter measures three round trips when the link opens.
  - D = ⌈(median + spread) / 2 / 16.7 ms + 1.2⌉ frames, clamped to 2-12. For example, 60 ms gives 3, 110 ms gives 5,
    and a jittery 130 ms gives 6.
  - Both use it for the whole match.
- **A frame's buttons** are `[directions, events]`:
  - directions: bits 1 left, 2 right, 4 up, 8 down;
  - events: the presses (upper case) and releases (lower case) of A-E and S, in order, the shortcuts already split.
  - `[0]` when nothing is held.
- **Input messages:** every frame a side sends every one of its buttons the other hasn't confirmed (40 frames at most),
  with how far it has the other's and its current frame. While held up, it sends again every 50 ms, so a lost packet
  costs a frame, not a stall.
- **Time sync** (as GGPO's): each side reports how far ahead of the other it thinks it is. Half the difference is how far
  ahead it really is (the ping cancels out). A side more than a frame ahead holds back a frame now and then (at most
  every 200 ms).
- **Fingerprints:** every 30 frames each side sends a hash of the whole fight (`netHash`: the match, the round, every
  plain field of both fighters and their units, the move in progress, every list of shots, creatures, traps and
  fields).
- **Resync:**
  - If two fingerprints differ, the first fighter names a frame (now + D + 20).
  - Every input message it sends carries that frame, in case the first word of it was lost.
  - At that frame it sends its fight by value (`netValue`); the second fighter writes it over its own (`netRestore`),
    asking again if it doesn't come.
  - Watchers are told the frame first, through the host, ahead of the buttons for it, and wait there for the copy.
  - More than three resyncs in a match: "The two games fell out of step" and the fight is off.
  - `netRestore` writes back every plain value and the positions in a list when both have as many. A difference in
    which move or creature exists can't be copied, and then the fingerprints say so again.
- **Watchers:**
  - They replay from both fighters' buttons as the host passes them on, a few frames behind the newest.
  - Someone who comes in during a fight gets the whole log and catches up quietly, up to 600 frames a screen frame,
    with the sound off.
- **Ending:** the match ends on the same frame everywhere. The fighters tell the host the winner and the score; the room
  records it and rotates.
- **Leaving and losing the link:** a fighter who leaves sends `left`. Nothing from the other side for 15 s means the
  connection is lost. Either way both go back to the room and are told why.

## What the engine guarantees (`js/game.js`)

- **`netReset(seed)`** at the start of an online match: the clock, hitstop, slow-motion and the id counters (`blN`,
  `useN`, `entN`) go to 0; the scene queue and the contact lists are emptied; the fight's random numbers are seeded
  (mulberry32).
- **`srnd`:** every chance that decides something in a fight (the CPU's choices, which victory scene plays) draws from
  it; `rnd` (`Math.random`) is only for looks: sparks, dust, petals.
- **`netStep(a, b)`** runs one fixed 1/60 s step with both players' buttons. Slow-motion is the same as offline
  (`simulate`).
- **A macrotask between steps** (`online.js`, a MessageChannel), so every scene step the frame finished runs before the
  next frame, the same on every screen.
- **Hit detection is data:** positions, boxes and frame counts, not the drawn pose. Poses, the camera, the HUD's
  animated bars (`trail`, `hpShow`, `ohSeen`, `blHud`) and anything timed by real time stay out of the fight and out of
  the fingerprint (`NET_LOCAL`).
- **A room's rules** replace the player's own settings for the match (rounds, timer, hidden techniques, intros; auto
  off) and are put back after; they are never saved. Your own fighter is player 1 (your keys and pad); the other
  fighter has no keys on your screen.

**Standing rule for new fighters:** anything that decides a fight must come from the fight's own state: `srnd`, never
`Math.random`, `performance.now` or a pose. `tests/browser/online/det.js` runs every fighter as point and as assist
through long seeded matches on two separate browser pages and compares the whole fight every 30 frames; rerun it after
adding a fighter or changing the engine, with every fighter as point and as assist:

```bash
node tests/browser/online/det.js http://127.0.0.1:8810/ 14000 "bulwark/myriad:ordeal/caprice,halcyon/crucible:exodus/ruckus,elegy/cinnabar:palimpsest/bulwark,myriad/ordeal:caprice/halcyon,crucible/exodus:ruckus/elegy,cinnabar/palimpsest:bulwark/exodus" 23
```

## Tests

`tests/browser/online/`, against the real build (port 8810); `tests/README.md` lists them.

- `det.js`: the determinism check above.
- `room.js`: three pages (a host and two guests) over the local network, 47 checks:
  - the room list, joining by the list and by code;
  - chat (cleaning, quick lines, the filter, the rate limit, quick-only);
  - READY and the countdown;
  - a whole match driven by a button-masher on both fighters' keys, which must end on the same frame with the same
    fingerprint on both screens and the watcher's;
  - the result and the rotation;
  - a second fight left by closing the tab;
  - the password, kick and block, closing the room.
- `fight.js`: the harder cases, 30 checks:
  - a fight pushed out of step on purpose and resynced (the watchers too);
  - a player who joins halfway and catches up;
  - a rematch through the host (no direct link);
  - leaving from the in-fight menu;
  - Quick Match.
- Both also run with lag, jitter and loss: `room.js` passes at 40 ms lag, 30 ms jitter and 10 % loss, and `fight.js` at
  that and at 80 ms, 40 ms jitter and 15 % loss.
- They draw nothing (`window.__noRender`): this machine draws in software and several pages at once would crawl.

## Not done

- **Not tried over the real internet from here.** The test machine's network allows neither the PeerJS service nor the
  MQTT brokers, so every test ran on the local stand-in. The real path (PeerJS and MQTT, the same libraries and the same
  calls as Knock//Back and Overlord) needs two real browsers.
- **No rollback.** Remote players feel the input delay (2-4 frames on a nearby connection, more farther away). Rollback
  would need the round flow rewritten as a state machine that can be saved and restored.
- **No in-fight rematch without the room.** "Ready for another" goes back through the room's READY and countdown.
- **The fight's ping on the strip is measured, but D is fixed for the match.**
- **One unexplained stall.** Once, in a `fight.js` run at 40 ms lag, 30 ms jitter and 10 % loss, the player who joined
  halfway stopped catching up (held at one frame till the fight ended). The cause wasn't found, and three later runs at
  that setting passed; `fight.js` now prints the watcher's state if it happens again.
- **A fight between two browsers whose maths differ in the last bit** (rare, but possible between engines) resyncs; if
  it keeps happening the fight is called off. No such difference has been seen between two Chromium pages.
