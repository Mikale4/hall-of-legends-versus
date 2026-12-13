// Cinnabar's frame data as a markdown table, from the data (docs/characters/cinnabar.md "Frame data"). A held version
// (tapHold) lists the frames that change in its notes; a homunculus call lists the homunculus's own hit
import { compileChar, frameData } from '../../js/engine.js';
import { CINNABAR } from '../../js/cinnabar.js';
const C = compileChar('cinnabar', CINNABAR);
const S = CINNABAR.moves, B = CINNABAR.beasts;
const rows = ['| Move | Command | Start-up | Active | Recovery | On block | On hit | Damage | Guard | Notes |', '|---|---|---|---|---|---|---|---|---|---|'];
const fr = v => ['st', 'ac', 'rc'].filter(k => v[k] != null).map(k => `${{ st: 'start-up', ac: 'active', rc: 'recovery' }[k]} ${v[k]}`).join(', ');
const bdmg = b => !b || !b.hit || !(b.hit.dmg > 0) ? null : b.hit.hits > 1 ? b.hit.hits + '×' + b.hit.dmg : '' + b.hit.dmg;
const shotDmg = b => (b.waves || []).map(w => S[w.shot] && S[w.shot].dmg).filter(Boolean);
for (const id of Object.keys(S)) {
  const s = S[id]; if (s.noList || s.sub) continue;
  const m = C.moves[id]; if (!m) { console.error('missing', id); continue; }
  const f = frameData(m), bz = s.beast && B[s.beast];
  const grp = s.group ? s.group.map(g => B[g.beast]) : bz ? [bz] : null;
  const nohit = (['form', 'command', 'move'].includes(s.type) || (s.type === 'summon' && grp && !grp.some(b => bdmg(b) || shotDmg(b).length))) && !(s.dmg > 0);
  const shot = ['shot', 'summon', 'impact'].includes(s.type);
  const sg = v => v == null || nohit || shot ? '—' : (v > 0 ? '+' + v : '' + v);   // a homunculus's (an eruption's) advantage depends on when it strikes
  const notes = [];
  if (s.only === 'shield') notes.push('out of a Shield');
  if (s.only === 'pshield') notes.push('after a Perfect Shield in Boiling Point');
  if (s.form) notes.push('Boiling Point only (spends what is left)');
  if (s.multi || s.hits > 1) notes.push((s.multi ? s.multi.hits : s.hits) + ' hits');
  if (typeof s.inv === 'number') notes.push(`invulnerable f1-${s.inv}`);
  else if (s.inv) for (const [k, v] of Object.entries(s.inv)) notes.push(`${k} inv f${v[0]}-${v[1]}`);
  if (m.cost) notes.push(m.cost + ' Tension');
  if (s.otg) notes.push('hits on the floor');
  if (s.relaunch) notes.push(s.relaunch === 'ex' ? 'relaunches (one more a combo)' : 'relaunches (once a combo)');
  if (s.otgPop) notes.push('a small bounce off the floor');
  if (s.mid) notes.push('an air attack that hits mid');
  if (s.type === 'summon' && grp) notes.push(grp.map(b => {
    const d = bdmg(b), sh = shotDmg(b);
    return `${b.name}${s.far ? ' from afar' : ''}${d ? ` (${d})` : sh.length ? ` (shards ${sh.join(', ')})` : ''}`;
  }).join(', then '));
  if (s.type === 'impact') notes.push(s.at === 'phantom' ? 'where the homunculus stands (it bursts)' : s.seq ? `${s.seq.length} eruptions in a line` : `an eruption ${s.sigil ? s.sigil.min + ' m' : ''} ahead`);
  if (s.type === 'command' || s.kind === 'command' && id === 'cat') notes.push('a waiting homunculus strikes now');
  if (s.fromDash) notes.push(`frames ${s.fromDash[0]}-${s.fromDash[1]} of her forward dash`);
  if (s.glide) notes.push(`${Math.abs(s.glide.dx)} m ${s.glide.dx < 0 ? 'back' : 'forward'}`);
  if (s.diving) notes.push('a dive');
  if (s.airOnce) notes.push('once a jump');
  if (s.heal) notes.push(`heals ${Math.round(s.heal * 100)}% (20% a round at most)`);
  if (s.tapHold) { const t = fr(s.tapHold.set); notes.push(`held at f${s.tapHold.at}: ${s.tapHold.name}${t ? ` (${t}${s.tapHold.set.dmg != null ? `, ${s.tapHold.set.hits > 1 ? s.tapHold.set.hits + '×' : ''}${s.tapHold.set.dmg}` : ''})` : ''}`); }
  if (s.hold && s.onCharged) notes.push(`hold ${s.hold.btn}: ${s.onCharged.name} at ${s.hold.lv2}f`);
  if (s.scene) notes.push('cinematic' + (s.sceneDmg ? ` (${s.sceneDmg})` : ''));
  if (s.ultimate) notes.push('ultimate');
  if (s.fallback) notes.push(`no Tension: ${S[s.fallback].name}`);
  if (s.area) notes.push('claw or thread (area)');
  if (s.formStart) notes.push(`${s.formStart.dur}f install`);
  const cmd = s.cmd == null || s.cmd === '' ? '—' : (Array.isArray(s.cmd) ? s.cmd : [s.cmd]).map(c => '`' + c + '`').join(' / ');
  const n = s.multi ? s.multi.hits : s.hits || 1;
  const sd = s.type === 'summon' && grp ? grp.map(b => bdmg(b) || shotDmg(b).join('/')).filter(Boolean).join(' + ') : null;
  const dmg = nohit ? '—' : sd ? sd : n > 1 ? n + '×' + (s.dmg ?? 0) : s.dmg ?? 0;
  rows.push(`| ${s.name} | ${cmd} | ${f.startup} | ${f.active} | ${f.recovery} | ${sg(f.onBlock)} | ${s.scene ? 'scene' : sg(f.onHit)} | ${dmg} | ${nohit ? '—' : s.guard === 'high' ? 'overhead' : s.guard || (s.type === 'grab' || s.kind === 'throw' ? 'throw' : 'mid')} | ${notes.join('; ')} |`);
}
console.log(rows.join('\n'));
