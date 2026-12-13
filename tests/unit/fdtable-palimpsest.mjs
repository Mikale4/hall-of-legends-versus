// Palimpsest's frame data as markdown tables, from the data (docs/characters/palimpsest.md "Frame data"): the
// Humanoid Form's moves, the Primordial Form's, and the moves of both forms (supers are Humanoid only)
import { compileChar, frameData } from '../../js/engine.js';
import { PALIMPSEST } from '../../js/palimpsest.js';
const C = compileChar('palimpsest', PALIMPSEST);
const S = PALIMPSEST.moves, B = PALIMPSEST.beasts || {};
const head = ['| Move | Command | Start-up | Active | Recovery | On block | On hit | Damage | Guard | Notes |', '|---|---|---|---|---|---|---|---|---|---|'];
const tables = { Humanoid: [...head], Primordial: [...head], 'Both forms': [...head] };
const bdmg = b => !b || !b.hit || !(b.hit.dmg > 0) ? null : b.hit.hits > 1 ? b.hit.hits + '×' + b.hit.dmg : '' + b.hit.dmg;
for (const id of Object.keys(S)) {
  const s = S[id]; if (s.noList || s.sub) continue;
  const m = C.moves[id]; if (!m) { console.error('missing', id); continue; }
  const f = frameData(m), bz = s.beast && B[s.beast];
  const nohit = ['move', 'xform', 'form', 'assim', 'ward', 'recon', 'command'].includes(s.type) && !(s.dmg > 0)
    || (s.type === 'blink' && !(s.dmg > 0)) || (s.type === 'summon' && !bdmg(bz));
  const later = ['shot', 'summon', 'impact', 'field'].includes(s.type);   // an advantage that depends on when it strikes
  const sg = v => v == null || nohit || later ? '—' : (v > 0 ? '+' + v : '' + v);
  const notes = [];
  if (s.form === 'tide') notes.push(`Spring Tide only${s.instCost ? ` (spends ${s.instCost / 60} s of it)` : ''}`);
  if (s.hits > 1) notes.push(s.hits + ' hits');
  if (typeof s.inv === 'number') notes.push(`invulnerable f1-${s.inv}`);
  else if (s.inv) for (const [k, v] of Object.entries(s.inv)) notes.push(`${k} inv f${v[0]}-${v[1]}`);
  if (s.lowProfile) notes.push(`low profile f${s.lowProfile[0]}-${s.lowProfile[1]}`);
  if (m.cost) notes.push(m.cost + ' Tension');
  if (s.res && s.res.cost) notes.push(s.res.cost + ' Essence');
  if (s.resNeed) notes.push(`needs ${s.resNeed} Essence${s.resAll ? ' (spends it all)' : ''}`);
  if (s.spaceCost) notes.push(`${s.spaceCost} Essence as a cancel`);
  if (s.type === 'shot') notes.push(s.n > 1 ? `shot, ${s.n} in one volley` : 'shot');
  if (s.type === 'impact') notes.push(s.at === 'zone' ? 'strikes from above: 4 close, 5 mid, 6 far' : 'strikes from above');
  if (s.type === 'field') notes.push('a gravity field' + (s.field && s.field.erupt ? ` (erupts at ${s.field.erupt.at}f)` : ''));
  if (s.type === 'summon' && bz) notes.push(`${bz.name || s.beast}${bdmg(bz) ? ` (${bdmg(bz)})` : ''}`);
  if (s.type === 'command') notes.push('the familiar strikes');
  if (s.type === 'assim' && s.assim) notes.push('absorbs ' + [s.assim.proj && 'projectiles', s.assim.strike && 'strikes', s.assim.greater && 'anything but throws and supers'].filter(Boolean).join(' and ') + (s.assim.essence ? `: +${s.assim.essence} Essence` : '') + (s.assim.ana ? `, +${s.assim.ana} Analysis` : ''));
  if (s.type === 'ward' && s.ward) notes.push(`absorbs ${s.ward.n} projectile hit${s.ward.n > 1 ? 's' : ''}, ${s.ward.dur / 60} s`);
  if (s.type === 'recon') notes.push('restores recoverable health (twice a round)');
  if (s.type === 'blink') notes.push(`teleport ${s.to}`);
  if (s.hold6) notes.push('hold 6: a further version');
  if (s.linger) notes.push('stops and stays');
  if (s.breakShots) notes.push('destroys ordinary projectiles it meets');
  if (s.glide && s.glide.dx) notes.push(`travels ${s.glide.dx} m`);
  if (s.airOnce) notes.push('once a jump');
  if (s.oncePerCombo) notes.push('once a combo');
  if (s.ess) notes.push(`+${s.ess} Essence`);
  if (s.anaFull) notes.push('completes the Analysis');
  if (s.scene) notes.push('cinematic' + (s.sceneDmg ? ` (${s.sceneDmg})` : ''));
  if (s.ultimate) notes.push('ultimate' + (s.lowHp ? ` (below ${s.lowHp * 100}% health in Spring Tide)` : ''));
  if (s.type === 'counter') notes.push('counter');
  if (s.type === 'xform') notes.push('changes form');
  if (s.type === 'form') notes.push('Spring Tide: 15 s');
  if (s.area) notes.push('area');
  const cmd = s.cmd == null || s.cmd === '' ? '—' : (Array.isArray(s.cmd) ? s.cmd : [s.cmd]).map(c => '`' + c + '`').join(' / ');
  const n = s.hits || s.n || 1;
  const dmg = nohit ? '—' : s.type === 'summon' && bz ? bdmg(bz) : n > 1 ? n + '×' + (s.dmg ?? 0) : s.dmg ?? 0;
  const guard = nohit ? '—' : s.guard === 'high' ? 'overhead' : s.guard || (s.type === 'grab' || s.kind === 'throw' ? 'throw' : 'mid');
  const t = s.anyForm ? 'Both forms' : s.altForm ? 'Primordial' : 'Humanoid';
  tables[t].push(`| ${s.name} | ${cmd} | ${f.startup} | ${f.active} | ${f.recovery} | ${sg(f.onBlock)} | ${s.scene ? 'scene' : sg(f.onHit)} | ${dmg} | ${guard} | ${notes.join('; ')} |`);
}
for (const [k, rows] of Object.entries(tables)) console.log(`### ${k}\n\n${rows.join('\n')}\n`);
