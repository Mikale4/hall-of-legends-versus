// Exodus's frame data as markdown tables, from the data (docs/characters/exodus.md "Frame data"): the Cantor's
// moves, the Colossus's, and the moves of both forms
import { compileChar, frameData } from '../../js/engine.js';
import { EXODUS } from '../../js/exodus.js';
const C = compileChar('exodus', EXODUS);
const S = EXODUS.moves;
const head = ['| Move | Command | Start-up | Active | Recovery | On block | On hit | Damage | Guard | Notes |', '|---|---|---|---|---|---|---|---|---|---|'];
const tables = { Cantor: [...head], Colossus: [...head], 'Both forms': [...head] };
for (const id of Object.keys(S)) {
  const s = S[id]; if (s.noList) continue;
  const m = C.moves[id]; if (!m) { console.error('missing', id); continue; }
  const f = frameData(m);
  const nohit = ['move', 'xform', 'dom', 'bar', 'form', 'absorb'].includes(s.type) && !(s.dmg > 0);   // stances, walls, installs: no hit of their own
  const sg = v => v == null || nohit || s.type === 'field' ? '—' : (v > 0 ? '+' + v : '' + v);
  const notes = [];
  if (s.only === 'follow') notes.push('follow-up');
  if (s.hits > 1) notes.push(s.hits + ' hits');
  if (typeof s.inv === 'number') notes.push(`invulnerable f1-${s.inv}`);
  else if (s.inv) for (const [k, v] of Object.entries(s.inv)) notes.push(`${k} inv f${v[0]}-${v[1]}`);
  if (s.lowProfile) notes.push(`low profile f${s.lowProfile[0]}-${s.lowProfile[1]}`);
  if (m.cost) notes.push(m.cost + ' Tension');
  if (s.res && s.res.cost) notes.push(s.res.cost + ' bead' + (s.res.cost > 1 ? 's' : ''));
  if (s.stream) notes.push(`held: a bead every ${s.stream.gap}f, up to ${s.stream.max} more`);
  if (s.type === 'shot') notes.push(s.n > 1 ? `shot, ${s.n} beads` : 'shot');
  if (s.type === 'field') notes.push(s.kind === 'super' ? 'a field (Event Horizon)' : 'a field (the Mandala)');
  if (s.type === 'bar') notes.push(`a wall: ${s.bar.hp} hp, ${s.bar.dur / 60} s`);
  if (s.hold) notes.push(`hold ${s.hold.btn}: charged at ${s.hold.lv2}f`);
  if (s.holdAc && !s.stream) notes.push(s.holdAc.btn ? `hold ${s.holdAc.btn}: up to ${s.holdAc.max}f` : `held: up to ${s.holdAc.max}f`);
  if (s.absorb) notes.push(`takes ${Math.round((1 - (s.absorb.cut ?? 0)) * 100)}% from the front`);
  if (s.glide && s.glide.dx) notes.push(`travels ${s.glide.dx} m`);
  if (s.cool) notes.push(s.coolFree ? 'through the cooldown (restarts it)' : `cooldown ${s.cool}f`);
  if (s.cgCost) notes.push(`${s.cgCost} gauge`);
  if (s.airMax) notes.push(`${s.airMax} a jump`);
  if (s.airOnce) notes.push('once a jump');
  if (s.pierce) notes.push('through a wall or decoy');
  if (s.guardCrush) notes.push('crushes the guard');
  if (s.noRC) notes.push(s.noRC === true ? 'no RC' : 'no RC unless it hit');
  if (s.scene) notes.push('cinematic');
  if (s.fallback) notes.push(`no Tension: ${S[s.fallback].name}`);
  if (s.area) notes.push('area');
  if (s.type === 'xform') notes.push('changes form');
  if (s.type === 'dom') notes.push(`+${s.dom.add} gauge, ${s.dom.domT / 60} s stronger`);
  if (s.type === 'form') notes.push(`${s.formStart.name}: ${s.formStart.dur / 60} s`);
  const cmd = s.cmd == null ? '—' : (Array.isArray(s.cmd) ? s.cmd : [s.cmd]).map(c => '`' + c + '`').join(' / ');
  const dmg = (s.hits || 1) > 1 ? s.hits + '×' + s.dmg : s.n > 1 ? s.n + '×' + s.dmg : nohit ? '—' : s.dmg ?? 0;
  const guard = nohit ? '—' : s.guard || (s.type === 'grab' || s.kind === 'throw' ? 'throw' : 'mid');
  const t = s.anyForm ? 'Both forms' : s.altForm ? 'Colossus' : 'Cantor';
  tables[t].push(`| ${s.name} | ${cmd} | ${f.startup} | ${f.active} | ${f.recovery} | ${sg(f.onBlock)} | ${s.scene ? 'scene' : sg(f.onHit)} | ${dmg} | ${guard} | ${notes.join('; ')} |`);
}
for (const [k, rows] of Object.entries(tables)) console.log(`### ${k}\n\n${rows.join('\n')}\n`);
