import { compileChar, frameData } from '../../js/engine.js';
import { MYRIAD } from '../../js/myriad.js';
const C = compileChar('myriad', MYRIAD);
const order = ['5A','5B','cC','fC','4C','dust','2A','2B','2C','3C','sweep','6A','6B','6C','command','recall','jA','jB','jC','j2C','airDust','throw','backThrow','airThrow','airBackThrow','crow','raven','murder','serpent','stag','hound','viper','viperFar','pit','jCrow','jRaven','shark','croc','deep','wings','migBack','migFwd','consume','crowEX','huntEX','leviathan','nestEX','migEX','fangsEX','throne','openCollection','devourer','everyLiving','shieldCounter'];
const S = MYRIAD.moves, B = MYRIAD.beasts;
const rows = ['| Move | Command | Start-up | Active | Recovery | On block | On hit | Damage | Guard | Notes |', '|---|---|---|---|---|---|---|---|---|---|'];
for (const id of order) {
  const m = C.moves[id]; if (!m) { console.error('missing', id); continue; }
  const s = S[id] || {}, f = frameData(m);
  const nohit = ['command', 'recall', 'blink', 'buff', 'summon'].includes(s.type) || !!s.need;
  const sg = v => v == null || nohit ? '—' : (v > 0 ? '+' + v : '' + v);
  const notes = [];
  if (s.hits > 1) notes.push(s.hits + ' hits');
  if (s.armor) notes.push(`armour ${s.armor.hits} hit${s.armor.hits > 1 ? 's' : ''} f${s.armor.from}-${s.armor.to}${s.armor.lows === false ? ' (not vs lows)' : ''}`);
  if (s.inv) for (const [k, v] of Object.entries(s.inv)) notes.push(`${k} inv f${v[0]}-${v[1]}`);
  if (s.cost || m.cost) notes.push(m.cost + ' Tension');
  if (s.charge) notes.push(`charge ${s.charge}f`);
  if (s.kara) notes.push(`kara window ${s.kara}f`);
  if (s.airOnly) notes.push('airborne rivals only');
  if (s.capture) notes.push('hit-grab');
  if (s.grabAir) notes.push('grabs airborne only');
  if (s.quake) notes.push('full-screen shockwave');
  if (s.type === 'reflect') notes.push('reflects shots');
  if (s.proj === 'barrier') notes.push(`barrier, ${s.multi.hits} hits`);
  if (s.leap) notes.push(`leaps ${s.leap.vx > 0 ? 'forward' : 'back'}; active until landing, +${s.landRc}f landing`);
  if (s.noRC) notes.push(s.noRC === true ? 'no RC' : 'no RC once caught');
  if (s.scene) notes.push(s.sceneDmg ? `cinematic on hit (${s.sceneDmg})` : 'cinematic');
  if (s.hold) notes.push(`hold ${s.hold.btn}: charged at ${s.hold.lv2}f`);
  if (s.ext) notes.push(`arm hurtbox extends f${s.ext.from}-${s.ext.to}`);
  if (s.fallback) notes.push(`no Tension: ${S[s.fallback].name}`);
  if (s.onCH && s.onCH.crumple) notes.push(`CH: crumple ${s.onCH.crumple}f`);
  if (s.guardDmg) notes.push(`guard damage ${s.guardDmg}`);
  if (s.res && s.res.cost) notes.push(`${s.res.cost} Specimen${s.res.cost > 1 ? 's' : ''}`);
  if (s.res && s.res.gain) notes.push(`+${s.res.gain} Specimen${s.res.gain > 1 ? 's' : ''}`);
  if (s.type === 'summon' && B[s.beast]) { const b = B[s.beast], h = b.hit || {}; notes.push(`creature: ${h.hits > 1 ? h.hits + '×' : ''}${h.dmg} ${h.guard || 'mid'}${h.lv ? ' lv' + h.lv : ''}`); }
  if (s.inst) notes.push(`install ${s.inst}f`);
  if (s.type === 'blink') notes.push(`moves ${s.dist} m ${s.to === 'back' ? 'back' : 'forward'}`);
  if (s.cost) {}
  const cmd = (Array.isArray(s.cmd) ? s.cmd : [s.cmd]).join(' / ');
  rows.push(`| ${s.name} | \`${cmd}\` | ${f.startup} | ${f.active} | ${f.recovery} | ${sg(f.onBlock)} | ${s.scene ? 'scene' : sg(f.onHit)} | ${(s.hits || 1) > 1 ? s.hits + '×' + s.dmg : nohit ? '—' : s.dmg ?? 0} | ${nohit ? '—' : s.guard || (s.type === 'grab' || s.kind === 'throw' ? 'throw' : 'mid')} | ${notes.join('; ')} |`);
}
console.log(rows.join('\n'));
