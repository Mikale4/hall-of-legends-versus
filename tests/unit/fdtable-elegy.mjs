// Elegy's frame data as a markdown table, from the data (docs/characters/elegy.md "Frame data"). A move's Eternal
// Twilight version (twi) lists the frames that change in its notes; held levels list where each level comes
import { compileChar, frameData } from '../../js/engine.js';
import { ELEGY } from '../../js/elegy.js';
const C = compileChar('elegy', ELEGY);
const S = ELEGY.moves, B = ELEGY.beasts;
const rows = ['| Move | Command | Start-up | Active | Recovery | On block | On hit | Damage | Guard | Notes |', '|---|---|---|---|---|---|---|---|---|---|'];
const fr = v => ['st', 'ac', 'rc'].filter(k => v[k] != null).map(k => `${{ st: 'start-up', ac: 'active', rc: 'recovery' }[k]} ${v[k]}`).join(', ');
for (const id of Object.keys(S)) {
  const s = S[id]; if (s.noList) continue;
  const m = C.moves[id]; if (!m) { console.error('missing', id); continue; }
  const f = frameData(m), bz = s.beast && B[s.beast];
  const nohit = (['form', 'command', 'move', 'recall', 'tele'].includes(s.type) || (s.type === 'summon' && bz && !(bz.hit && bz.hit.dmg > 0))) && !(s.dmg > 0);
  const shot = ['shot', 'party', 'summon', 'impact'].includes(s.type) || s.beam;
  const sg = v => v == null || nohit || shot ? '—' : (v > 0 ? '+' + v : '' + v);   // a shot's (a creature's, an impact's) advantage depends on where it lands
  const notes = [];
  if (s.only === 'follow') notes.push('follow-up');
  if (s.multi || s.hits > 1) notes.push((s.multi ? s.multi.hits : s.hits) + ' hits');
  if (typeof s.inv === 'number') notes.push(`invulnerable f1-${s.inv}`);
  else if (s.inv) for (const [k, v] of Object.entries(s.inv)) notes.push(`${k} inv f${v[0]}-${v[1]}`);
  if (s.lowProfile) notes.push(`low profile f${s.lowProfile[0]}-${s.lowProfile[1]}`);
  if (m.cost) notes.push(m.cost + ' Tension');
  if (s.blightApply) notes.push(s.blightLast ? 'Blights (last hit)' : 'Blights');
  if (s.blight === false) notes.push('never triggers the Blight');
  if (s.anchor) notes.push(s.anchor.ex ? 'leaves an Overdrive moth' : 'leaves a moth');
  if (s.type === 'shot' && !s.beam) notes.push('shot');
  if (s.beam) notes.push(`${s.beam.len} m beam`);
  if (s.type === 'summon' && bz) notes.push(bz.path === 'owl' ? (s.pair ? 'two owls (straight, then to the moth)' : 'an owl (to the moth, or straight)') : bz.field ? `${s.places ? `gardens at ${s.places.join(', ')}` : `a garden at ${s.place}`} m (thorns after ${bz.delay}f)` : bz.name);
  if (s.type === 'impact') notes.push(s.at === 'anchor' ? `at the moth${s.anchorUse === 'consume' ? ' (uses it)' : s.anchorUse && s.anchorUse.age ? ` (costs it ${s.anchorUse.age}f)` : ''}` : s.at === 'sigil' ? 'where they stood' : `at ${s.at}`);
  if (s.type === 'tele') notes.push('to the moth (or a feint)');
  if (s.tapHold) notes.push(`held at f${s.tapHold.at}: ${s.tapHold.name}`);
  if (s.hold && s.hold.lv) notes.push(`hold ${s.hold.btn}: ${s.hold.lv.map(l => `${l.name || 'level'} at ${l.at}f`).join(', ')}`);
  else if (s.hold) notes.push(`hold ${s.hold.btn}: charged at ${s.hold.lv2}f`);
  if (s.cool) notes.push(`not again for ${s.cool}f`);
  if (s.airOnce) notes.push('once a jump');
  if (s.scene) notes.push('cinematic');
  if (s.fallback) notes.push(`no Tension: ${S[s.fallback].name}`);
  if (s.area) notes.push('carried by its crescent or thorns (area)');
  if (s.type === 'party') notes.push(`${s.party.length} flowers`);
  if (s.formStart) notes.push(`${s.formStart.dur}f install`);
  if (s.twi) { const t = fr(s.twi); if (t) notes.push(`Twilight: ${t}`); }
  const cmd = s.cmd == null || s.cmd === '' ? '—' : (Array.isArray(s.cmd) ? s.cmd : [s.cmd]).map(c => '`' + c + '`').join(' / ');
  const n = s.multi ? s.multi.hits : s.n || s.hits || 1;
  const bd = bz && bz.hit ? (bz.hit.hits > 1 ? bz.hit.hits + '×' + bz.hit.dmg : bz.hit.dmg) : null;
  const dmg = nohit ? '—' : s.type === 'summon' && bd != null ? bd : n > 1 ? n + '×' + (s.dmg ?? 0) : s.dmg ?? 0;
  rows.push(`| ${s.name} | ${cmd} | ${f.startup} | ${f.active} | ${f.recovery} | ${sg(f.onBlock)} | ${s.scene ? 'scene' : sg(f.onHit)} | ${dmg} | ${nohit ? '—' : s.guard || (s.type === 'grab' || s.kind === 'throw' ? 'throw' : 'mid')} | ${notes.join('; ')} |`);
}
console.log(rows.join('\n'));
