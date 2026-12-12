// Crucible's frame data as a markdown table, from the data (docs/characters/crucible.md "Frame data")
import { compileChar, frameData } from '../../js/engine.js';
import { CRUCIBLE } from '../../js/crucible.js';
const C = compileChar('crucible', CRUCIBLE);
const S = CRUCIBLE.moves;
const order = Object.keys(S).filter(k => !S[k].noList || /^(rp[ABC]E|wave)/.test(k));
const rows = ['| Move | Command | Start-up | Active | Recovery | On block | On hit | Damage | Guard | Notes |', '|---|---|---|---|---|---|---|---|---|---|'];
for (const id of order) {
  const m = C.moves[id]; if (!m) { console.error('missing', id); continue; }
  const s = S[id] || {}, f = frameData(m);
  const nohit = ['move', 'refill', 'form', 'absorb', 'meteor'].includes(s.type) && !(s.dmg > 0);   // stances, installs: no hit of their own
  const sg = v => v == null || nohit || s.leap || s.diving || s.rise ? '—' : (v > 0 ? '+' + v : '' + v);   // leaps and rises: it depends on the landing
  const notes = [];
  if (s.only === 'follow') notes.push('follow-up');
  if (s.sub) notes.push(s.empUse ? 'Tempered (spends the Temper)' : 'the landing hit of an Anvil Fall that missed');
  if (s.hits > 1) notes.push(s.hits + ' hits');
  if (typeof s.inv === 'number') notes.push(`invulnerable f1-${s.inv}`);
  else if (s.inv) for (const [k, v] of Object.entries(s.inv)) notes.push(`${k} inv f${v[0]}-${v[1]}`);
  if (m.cost) notes.push(m.cost + ' Tension');
  if (s.res && s.res.cost) notes.push(s.res.cost + ' kinetic stock' + (s.res.cost > 1 ? 's' : ''));
  if (s.type === 'shot') notes.push(`shot, ${s.multi ? s.multi.hits + ' hits' : '1 hit'}, weaker with distance`);
  if (s.hold && Array.isArray(s.hold.lv)) notes.push(`hold ${s.hold.btn}: ` + s.hold.lv.map(l => `${l.name} at ${l.at}f`).join(', ') + ` (most ${s.hold.max}f); D calls it off`);
  else if (s.hold) notes.push(`hold ${s.hold.btn}: charged at ${s.hold.lv2}f`);
  if (s.holdAc) notes.push(`hold D: up to ${s.holdAc.max}f`);
  if (s.absorb) notes.push(`takes ${Math.round((1 - s.absorb.cut) * 100)}% from the front; Perfect f${s.st}-${s.st + s.absorb.perfect - 1}`);
  if (s.leap) notes.push(`leap at f${s.leap.at}; +${s.landRc}f landing`);
  if (s.diving) notes.push(`dives; +${s.landRc}f landing`);
  if (s.rise) notes.push(`rises; +${s.landRc}f landing`);
  if (s.glide && s.glide.dx) notes.push(`travels ${s.glide.dx} m`);
  if (s.travelJc) notes.push('rocket jump');
  if (s.cool) notes.push(s.coolFree ? `through the cooldown (restarts it)` : `cooldown ${s.cool}f`);
  if (s.ohGain) notes.push(`Overhealth ${Math.round(s.ohGain * 100)}%`);
  if (s.onHit && s.onHit.wst) notes.push(`wall stagger ${s.onHit.wst}f`);
  if (s.airOnce) notes.push('once a jump');
  if (s.airMax) notes.push(`${s.airMax} a jump`);
  if (s.noRC) notes.push(s.noRC === true ? 'no RC' : 'no RC unless it hit');
  if (s.scene) notes.push(s.sceneDmg ? `cinematic on hit (${s.sceneDmg})` : 'cinematic');
  if (s.fallback) notes.push(`no Tension: ${S[s.fallback].name}`);
  if (s.area) notes.push('area: hits both sides');
  if (s.type === 'refill') notes.push('cooldowns halved, 2 stocks back');
  if (s.type === 'form') notes.push(`${s.formStart.dur / 60} s install`);
  if (s.type === 'meteor') notes.push(`aim ${s.meteor.aim}f; zones ${s.meteor.zones.map(z => `${z.r} m ${z.dmg}`).join(', ')}`);
  const cmd = s.cmd == null ? '—' : (Array.isArray(s.cmd) ? s.cmd : [s.cmd]).map(c => '`' + c + '`').join(' / ');
  const dmg = (s.hits || 1) > 1 ? s.hits + '×' + s.dmg : nohit ? '—' : s.dmg ?? 0;
  rows.push(`| ${s.name}${/^wave/.test(id) ? ' (' + id.slice(4) + ')' : ''} | ${cmd} | ${f.startup} | ${f.active} | ${f.recovery} | ${sg(f.onBlock)} | ${s.scene ? 'scene' : sg(f.onHit)} | ${dmg} | ${nohit ? '—' : s.guard || (s.type === 'grab' || s.kind === 'throw' ? 'throw' : 'mid')} | ${notes.join('; ')} |`);
}
console.log(rows.join('\n'));
