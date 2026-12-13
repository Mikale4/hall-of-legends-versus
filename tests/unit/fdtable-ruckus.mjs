// Ruckus's frame data as a markdown table, from the data (docs/characters/ruckus.md "Frame data"). A move with a version
// in each energy mode (modeSet) or in Sugar Rush (rush) lists the frames that change in its notes
import { compileChar, frameData } from '../../js/engine.js';
import { RUCKUS } from '../../js/ruckus.js';
const C = compileChar('ruckus', RUCKUS);
const S = RUCKUS.moves;
const rows = ['| Move | Command | Start-up | Active | Recovery | On block | On hit | Damage | Guard | Notes |', '|---|---|---|---|---|---|---|---|---|---|'];
const fr = v => ['st', 'ac', 'rc'].filter(k => v[k] != null).map(k => `${{ st: 'start-up', ac: 'active', rc: 'recovery' }[k]} ${v[k]}`).join(', ');
for (const id of Object.keys(S)) {
  const s = S[id]; if (s.noList) continue;
  const m = C.moves[id]; if (!m) { console.error('missing', id); continue; }
  const f = frameData(m);
  const nohit = ['emode', 'form', 'command', 'summon', 'move'].includes(s.type) && !(s.dmg > 0);   // a mode switch, an install, a command, a toad: no hit of its own
  const shot = ['shot', 'party'].includes(s.type) || s.beam;
  const sg = v => v == null || nohit || shot || s.hop ? '—' : (v > 0 ? '+' + v : '' + v);   // a shot's advantage depends on the distance
  const notes = [];
  if (s.only === 'follow') notes.push('follow-up');
  if (s.mode) notes.push(`${s.mode === 'rapid' ? 'Rapid' : 'Heavy'} mode only`);
  if (s.multi || s.hits > 1) notes.push((s.multi ? s.multi.hits : s.hits) + ' hits');
  if (typeof s.inv === 'number') notes.push(`invulnerable f1-${s.inv}`);
  else if (s.inv) for (const [k, v] of Object.entries(s.inv)) notes.push(`${k} inv f${v[0]}-${v[1]}`);
  if (s.lowProfile) notes.push(`low profile f${s.lowProfile[0]}-${s.lowProfile[1]}`);
  if (m.cost) notes.push(m.cost + ' Tension');
  if (s.res && s.res.cost) notes.push(s.res.cost + ' toad stock');
  if (s.type === 'summon') notes.push(s.places ? `toads at ${s.places.join(', ')} m` : `a toad at ${s.place} m`);
  if (s.type === 'shot') notes.push(s.n > 1 ? `shot, ${s.n} pellets` : s.blast ? (s.bounce ? `bounces ${s.bounce.n}, then bursts (${s.blast.dmg})` : `bursts (${s.blast.dmg})`) : s.beam ? 'a beam' : 'shot');
  if (s.stream) notes.push(`held: a pellet every ${s.stream.gap}f, up to ${s.stream.max} more`);
  if (s.beam) notes.push(`${s.beam.len} m at ${s.beam.ang}°`);
  if (s.type === 'party') notes.push(`${s.party.length} drops`);
  if (s.hold) notes.push(`hold ${s.hold.btn}: charged at ${s.hold.lv2}f`);
  if (s.onHit && s.onHit.slow) notes.push(`slows them ${s.onHit.slow.t}f`);
  if (s.airOnce) notes.push('once a jump');
  if (s.scene) notes.push('cinematic');
  if (s.fallback) notes.push(`no Tension: ${S[s.fallback].name}`);
  if (s.area) notes.push('area: hits both sides');
  if (s.modeSet) for (const [k, v] of Object.entries(s.modeSet)) { const t = fr(v); if (t) notes.push(`${k === 'rapid' ? 'Rapid' : 'Heavy'}: ${t}`); }
  if (s.rush) { const t = fr(s.rush); if (t) notes.push(`Sugar Rush: ${t}`); }
  if (s.xcNeed) notes.push(`needs ${s.xcNeed} Excitement`);
  if (s.type === 'form' && !s.xcNeed) notes.push('Sugar Rush now (over a running one: time back)');
  const cmd = s.cmd == null || s.cmd === '' ? '—' : (Array.isArray(s.cmd) ? s.cmd : [s.cmd]).map(c => '`' + c + '`').join(' / ');
  const n = s.multi ? s.multi.hits : s.n || s.hits || 1;
  const dmg = nohit ? '—' : n > 1 ? n + '×' + (s.dmg ?? 0) : s.blast && !s.dmg ? s.blast.dmg : s.dmg ?? 0;
  rows.push(`| ${s.name} | ${cmd} | ${f.startup} | ${f.active} | ${f.recovery} | ${sg(f.onBlock)} | ${s.scene ? 'scene' : sg(f.onHit)} | ${dmg} | ${nohit ? '—' : s.guard || (s.type === 'grab' || s.kind === 'throw' ? 'throw' : 'mid')} | ${notes.join('; ')} |`);
}
console.log(rows.join('\n'));
