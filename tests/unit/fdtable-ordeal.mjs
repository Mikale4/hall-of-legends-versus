// Ordeal's frame data as a markdown table, from the data (docs/characters/ordeal.md "Frame data")
import { compileChar, frameData } from '../../js/engine.js';
import { ORDEAL } from '../../js/ordeal.js';
const C = compileChar('ordeal', ORDEAL);
const S = ORDEAL.moves;
const order = Object.keys(S).filter(k => !S[k].noList && S[k].type !== 'vigil');
const rows = ['| Move | Command | Start-up | Active | Recovery | On block | On hit | Damage | Guard | Notes |', '|---|---|---|---|---|---|---|---|---|---|'];
for (const id of order) {
  const m = C.moves[id]; if (!m) { console.error('missing', id); continue; }
  const s = S[id] || {}, f = frameData(m);
  const nohit = ['move'].includes(s.type) || (s.type === 'shot' && false);
  const sg = v => v == null || nohit ? '—' : (v > 0 ? '+' + v : '' + v);
  const notes = [];
  if (s.only === 'follow') notes.push('follow-up');
  if (s.hits > 1) notes.push(s.hits + ' hits');
  if (s.inv) for (const [k, v] of Object.entries(s.inv)) notes.push(`${k} inv f${v[0]}-${v[1]}`);
  if (m.cost) notes.push(m.cost + ' Tension');
  if (s.awake) notes.push('awakened only');
  if (s.type === 'shot') notes.push(`shot${s.n > 1 ? ' ×' + s.n : ''}`);
  if (s.hold) notes.push(`hold ${s.hold.btn}: ` + (Array.isArray(s.hold.lv) ? s.hold.lv.map(l => `${l.name || 'charged'} at ${l.at}f`).join(', ') : `charged at ${s.hold.lv2}f`) + ` (most ${s.hold.max}f)`);

  if (s.leap) notes.push(`vault; follow-ups f${s.fwin[0]}-${s.fwin[1]}, +${s.landRc}f landing if none`);
  if (s.glide) notes.push(`glides ${s.glide.dx} m${s.glide.dx < 0 ? ' back' : ''}`);
  if (s.minY) notes.push(`needs ${s.minY} m of height`);
  if (s.airOnce) notes.push('once a jump');
  if (s.noRC) notes.push(s.noRC === true ? 'no RC' : 'no RC unless it hit');
  if (s.scene) notes.push(s.sceneDmg ? `cinematic on hit (${s.sceneDmg}${s.sceneLow ? ', more at low health' : ''})` : 'cinematic');
  if (s.lowHp) notes.push('needs 25% health or less');
  if (s.fallback) notes.push(`no Tension: ${S[s.fallback].name}`);
  if (s.fcon) notes.push('target combo: only on contact');
  if (s.area) notes.push('area: hits both sides');
  if (s.lowProfile) notes.push(`low profile f${s.lowProfile[0]}-${s.lowProfile[1]}`);
  const cmd = (Array.isArray(s.cmd) ? s.cmd : [s.cmd]).join(' / ');
  rows.push(`| ${s.name} | \`${cmd}\` | ${f.startup} | ${f.active} | ${f.recovery} | ${sg(f.onBlock)} | ${s.scene ? 'scene' : sg(f.onHit)} | ${(s.hits || 1) > 1 ? s.hits + '×' + s.dmg : nohit ? '—' : s.dmg ?? 0} | ${nohit ? '—' : s.guard || (s.type === 'grab' || s.kind === 'throw' ? 'throw' : 'mid')} | ${notes.join('; ')} |`);
}
console.log(rows.join('\n'));
