/* ============================================================================
   testbed.js -- a dev-only fighter that exercises every part of the universal
   engine: chains and Reverse Beat, proximity and command normals, a launcher
   and jump cancels, an anti-air with air invulnerability, an overhead, a low
   slide, projectiles in three strengths and EX, an invincible reversal, a
   rekka with follow-ups, a charge move, a 360 command grab, a stance, a hold
   move, a unique gauge and two Overdrives. Not in the roster: the test copy
   of the game loads it. Its numbers are test values, not balance.
   ========================================================================== */
export const TESTBED = {
  name: 'Testbed Construct', title: 'Engine test fighter', role: 'Dev', hue: '#7ad0c8', look: 'monk', stance: 'fists',
  hp: 1000, defMod: 1, atk: 120, def: 40, archetype: 'Technical all-rounder (test)',
  strengths: 'Every tool', weaknesses: 'None of them tuned', quote: 'All systems nominal.',
  ai: { style: 'all' },
  move: { walk: 3.4, back: 2.7, dash: 'run', runV: 7.2, backdash: 'hop', jump: 9.8, jumpX: 3.2, grav: 24, jumps: 2, airdash: 1, airBack: true },
  resource: { name: 'Charge', max: 100, start: 0 },
  moves: {
    '5A': { name: 'Jab', cmd: '5A', st: 4, ac: 2, rc: 8, dmg: 22, reach: 1.0, pose: 'punchR', rapid: 3, pro: 0.8, ai: ['poke'] },
    '5B': { name: 'Straight', cmd: '5B', st: 7, ac: 3, rc: 12, dmg: 32, reach: 1.25, wind: 'charge', pose: 'punchL', ai: ['poke'] },
    c5C: { name: 'Close uppercut', cmd: 'c.5C', st: 8, ac: 3, rc: 18, dmg: 42, reach: 1.0, yHi: 2.4, wind: 'crouch', pose: 'palmUp', onHit: { launch: [0.8, 7.4], state: 'lift' }, cancel: { jc: 'hit' }, ai: ['launcher'] },
    f5C: { name: 'Far kick', cmd: 'f.5C', st: 11, ac: 4, rc: 18, dmg: 46, reach: 1.55, wind: 'charge', pose: 'kick', ai: ['poke'] },
    '2A': { name: 'Low jab', cmd: '2A', st: 5, ac: 2, rc: 8, dmg: 18, guard: 'low', yHi: 0.9, reach: 0.95, pose: 'palmLow', rapid: 3, pro: 0.75, ai: ['poke'] },
    '2B': { name: 'Low kick', cmd: '2B', st: 7, ac: 3, rc: 12, dmg: 28, guard: 'low', yHi: 0.8, reach: 1.3, wind: 'crouch', pose: 'kick', ai: ['poke'] },
    '2C': { name: 'Launcher', cmd: '2C', st: 9, ac: 4, rc: 22, dmg: 40, reach: 1.1, yHi: 2.6, wind: 'crouch', pose: 'palmUp', onHit: { launch: [0.6, 10.2], state: 'launch' }, cancel: { jc: 'hit' }, ai: ['launcher'] },
    '6A': { name: 'Anti-air palm', cmd: '6A', st: 9, ac: 4, rc: 16, dmg: 34, reach: 1.0, yLo: 0.6, yHi: 2.8, inv: { air: [4, 13] }, pose: 'palmUp', onHit: { launch: [1, 6], state: 'lift' }, ai: ['antiair'] },
    '6B': { name: 'Overhead', cmd: '6B', st: 20, ac: 3, rc: 14, dmg: 38, guard: 'high', reach: 1.2, wind: 'raise', pose: 'chop', chainIn: false, cancel: { chain: false }, ai: ['mixup'] },
    '3C': { name: 'Slide', cmd: '3C', st: 10, ac: 8, rc: 20, dmg: 40, guard: 'low', yHi: 0.7, lunge: 1.6, lowProfile: [4, 18], wind: 'crouch', pose: 'kick', onHit: { kd: 'soft', state: 'down' }, ai: ['ender'] },
    jA: { name: 'Air jab', cmd: 'j.A', st: 4, ac: 3, rc: 8, dmg: 18, reach: 1.0, yLo: -0.5, yHi: 1.6, pose: 'punchR', rapid: 2 },
    jB: { name: 'Air kick', cmd: 'j.B', st: 6, ac: 4, rc: 10, dmg: 26, reach: 1.15, yLo: -0.6, yHi: 1.4, pose: 'kick', cancel: { jc: 'contact' } },
    jC: { name: 'Air hammer', cmd: 'j.C', st: 9, ac: 4, rc: 14, dmg: 36, reach: 1.2, yLo: -0.8, yHi: 1.4, wind: 'leap', pose: 'chop', cancel: { jc: 'hit' } },
    j2C: { name: 'Air spike', cmd: 'j.2C', st: 10, ac: 5, rc: 16, dmg: 40, reach: 1.0, yLo: -1.2, yHi: 0.9, wind: 'leap', pose: 'chop', onHit: { gb: true, state: 'down' }, ai: ['ender'] },

    shotA: { name: 'Spark Shot', cmd: '236A', type: 'shot', proj: 'orb', speed: 8, life: 1.4, st: 13, ac: 2, rc: 28, dmg: 40, lv: 2, wind: 'castHigh', pose: 'cast', ai: ['zoning'] },
    shotB: { name: 'Spark Shot (fast)', cmd: '236B', type: 'shot', proj: 'orb', speed: 13, life: 0.9, st: 15, ac: 2, rc: 30, dmg: 40, lv: 2, wind: 'castHigh', pose: 'cast', ai: ['zoning'] },
    shotC: { name: 'Spark Shot (heavy)', cmd: '236C', type: 'shot', proj: 'orb', speed: 10, life: 1.2, st: 18, ac: 2, rc: 30, dmg: 60, lv: 3, wind: 'castHigh', pose: 'cast', onHit: { launch: [3, 5], state: 'lift' }, ai: ['zoning'] },
    shotEX: { name: 'Spark Shot EX', cmd: '236A+C', type: 'shot', proj: 'orb', speed: 12, life: 1.2, n: 3, gap: 0.08, st: 11, ac: 2, rc: 24, dmg: 35, lv: 3, wind: 'castHigh', pose: 'cast', onHit: { launch: [2, 6], state: 'lift' }, ai: ['zoning'] },
    dpA: { name: 'Rising Fist', cmd: '623A', st: 5, ac: 8, rc: 26, dmg: 70, inv: { strike: [1, 7] }, rise: 8.5, vx: 1.2, yHi: 2.6, wind: 'crouch', pose: 'palmUp', onHit: { launch: [1.5, 9], kd: 'hard', state: 'launch' }, ai: ['reversal', 'antiair'] },
    dpC: { name: 'Rising Fist (heavy)', cmd: '623C', st: 7, ac: 10, rc: 32, dmg: 95, inv: { strike: [1, 10], throw: [1, 10] }, rise: 11, vx: 1.6, yHi: 2.8, wind: 'crouch', pose: 'palmUp', onHit: { launch: [1.5, 11], kd: 'hard', state: 'launch' }, ai: ['reversal'] },
    dpEX: { name: 'Rising Fist EX', cmd: '623A+C', st: 4, ac: 10, rc: 30, dmg: 50, hits: 2, inv: { strike: [1, 14], throw: [1, 14] }, rise: 10.5, vx: 1.4, yHi: 2.8, wind: 'crouch', pose: 'palmUp', onHit: { launch: [1.2, 11], state: 'launch' }, ai: ['reversal'] },
    rekka1: { name: 'Rush Step', cmd: '214B', st: 12, ac: 4, rc: 20, dmg: 36, lunge: 1.4, wind: 'charge', pose: 'punchR', follow: ['rekka2'], ai: ['approach'] },
    rekka2: { name: 'Rush Step: second', cmd: 'B', only: 'follow', st: 10, ac: 4, rc: 20, dmg: 36, lunge: 1.0, wind: 'charge', pose: 'punchL', follow: ['rekka3'] },
    rekka3: { name: 'Rush Step: finish', cmd: 'B', only: 'follow', st: 14, ac: 4, rc: 28, dmg: 50, lunge: 0.8, wind: 'charge', pose: 'kick', onHit: { wb: true, launch: [9, 4], state: 'reel' } },
    ram: { name: 'Sonic Ram', cmd: '[4]6C', st: 8, ac: 10, rc: 24, dmg: 70, lunge: 3.2, armor: { hits: 1, from: 1, to: 14 }, wind: 'charge', pose: 'bash', onHit: { launch: [6, 4], kd: 'hard', state: 'reel' }, ai: ['approach'] },
    suplex: { name: 'Gravity Suplex', cmd: '360C', type: 'grab', st: 3, ac: 2, rc: 40, dmg: 140, reach: 1.1, wind: 'scoop', pose: 'scoop', onHit: { kd: 'hard', launch: [1, 6], state: 'down' }, ai: ['mixup'], res: { gain: 30 } },
    iron: { name: 'Iron Stance', cmd: '22B', type: 'buff', st: 6, ac: 1, rc: 8, toStance: 'iron', wind: 'bash', pose: 'bash' },
    ironPalm: { name: 'Iron Palm', cmd: 'A', stance: 'iron', st: 10, ac: 4, rc: 18, dmg: 60, armor: 1, reach: 1.1, wind: 'charge', pose: 'palmUp', toStance: null, onHit: { crumple: 50 }, ai: ['combo'] },
    pound: { name: 'Pound', cmd: '4[C]', st: 14, ac: 4, rc: 22, dmg: 50, reach: 1.15, hold: { btn: 'C', max: 40, lv2: 30 }, onCharged: { dmg: 90, onHit: { gb: true, state: 'down' }, unblock: false, guardCrush: true }, wind: 'raise', pose: 'chop', ai: ['mixup'] },
    burn: { name: 'Overclock', cmd: '214D', type: 'buff', st: 8, ac: 1, rc: 10, res: { cost: 50 }, pow: 1.2, dur: 6 },

    od1: { name: 'Overload Barrage', cmd: '632146C', kind: 'super', st: 7, ac: 30, rc: 30, hits: 6, dmg: 32, inv: { strike: [1, 10] }, lunge: 2.2, wind: 'charge', pose: 'punchR', alt: 'punchL', onHit: { launch: [5, 7], kd: 'hard', wb: true, state: 'reel' }, ai: ['ender', 'reversal'] },
    od2: { name: 'Testbed Cannon', cmd: '236236C', kind: 'super', type: 'shot', proj: 'wave', speed: 14, life: 1.2, st: 12, ac: 2, rc: 40, dmg: 180, inv: { strike: [1, 14] }, wind: 'castHigh', pose: 'cast', onHit: { launch: [6, 6], kd: 'hard', state: 'reel' }, ai: ['zoning', 'ender'] },
  },
  assist: { name: 'Spark Support', type: 'shot', proj: 'orb', speed: 11, dmg: 0.6, n: 1, desc: 'Fires a spark across the screen.', wind: 'castHigh', pose: 'cast' },
  chase: [{ on: 'launch', to: 'down', move: 'pistol', name: 'Spark Drop', mult: 0.8 }],
};
